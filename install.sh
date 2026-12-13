#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s install [--database mysql] [--no-logs]\n' "${0##*/}"
  printf '       %s repair-menu\n' "${0##*/}"
  printf 'Optional environment variables: FARS_INSTALL_DIR, FARS_PANEL_PORT, FARS_REF, FARS_COMMAND_DIR\n'
}

die() {
  printf 'FARS PANEL: %s\n' "$*" >&2
  exit 1
}

step() {
  printf '\n[FARS PANEL] %s\n' "$*"
}

repair_menu=false
if [[ ${1:-} == repair-menu ]]; then
  [[ $# -eq 1 ]] || { usage >&2; exit 2; }
  repair_menu=true
  shift
fi

database=mysql
show_logs=true
if [[ ${1:-} == install ]]; then
  shift
  while [[ $# -gt 0 ]]; do
    case "$1" in
      -h|--help) usage; exit 0 ;;
      --database)
        [[ $# -ge 2 && -n $2 && $2 != -* ]] || { usage >&2; exit 2; }
        database=$2
        shift
        ;;
      -n|--no-logs) show_logs=false ;;
      *) usage >&2; exit 2 ;;
    esac
    shift
  done
else
  [[ $# -le 1 ]] || { usage >&2; exit 2; }
  database=${1:-mysql}
fi
case "$database" in
  -h|--help) usage; exit 0 ;;
  mysql) ;;
  *) die 'Only MySQL is supported. Use install --database mysql.' ;;
esac
image=mysql:8.4

install_dir=${FARS_INSTALL_DIR:-/opt/fars-panel}
panel_port=${FARS_PANEL_PORT:-8000}
ref=${FARS_REF:-main}
[[ $install_dir == /* && $install_dir != / ]] || die 'FARS_INSTALL_DIR must be an absolute installation directory.'
[[ $panel_port =~ ^[1-9][0-9]{0,4}$ && $panel_port -le 65535 ]] || die 'Invalid FARS_PANEL_PORT.'
[[ $ref =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ && $ref != *..* ]] || die 'Invalid FARS_REF.'

command_dir=${FARS_COMMAND_DIR:-/usr/local/bin}
[[ $command_dir == /* && $command_dir != / ]] || die 'FARS_COMMAND_DIR must be an absolute directory.'
manager_command=$command_dir/fars-panel
if [[ -e $manager_command || -L $manager_command ]]; then
  if [[ -L $manager_command ]] ||
    { ! grep -Fxq '# Managed by the FARS PANEL installer' "$manager_command" &&
      { ! $repair_menu || ! grep -Fxq 'FARS PANEL — Management' "$manager_command"; }; }; then
    die "Cannot replace an existing command at $manager_command."
  fi
fi

source_dir=''
if [[ -f ${BASH_SOURCE[0]:-} ]]; then
  source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
fi

if ! $repair_menu; then
  if [[ -f $install_dir/.installer.env ]]; then
    installed_database=$(sed -n 's/^FARS_DATABASE=//p' "$install_dir/.installer.env")
    [[ $database == "$installed_database" ]] || die 'This installation already uses a different database. Migrate its data before switching.'
    panel_port=$(sed -n 's/^PANEL_PORT=//p' "$install_dir/.installer.env")
  elif [[ -e $install_dir ]]; then
    [[ -d $install_dir && -z $(ls -A -- "$install_dir") ]] || die 'The installation directory is already in use.'
  fi
fi

work=$(mktemp -d)
stage=''
cleanup() {
  rm -rf -- "$work"
  if [[ -n $stage ]]; then rm -rf -- "$stage"; fi
}
trap cleanup EXIT

install_manager() {
  local manager_source=$install_dir/fars-panel
  if [[ -n $source_dir && -f $source_dir/fars-panel ]]; then
    manager_source=$source_dir/fars-panel
  elif [[ ! -f $manager_source ]]; then
    die 'The local bundle is missing the fars-panel management command.'
  fi
  bash -n "$manager_source"
  if [[ $manager_source -ef $install_dir/fars-panel ]]; then
    chmod 755 -- "$install_dir/fars-panel"
  else
    install -m 755 -- "$manager_source" "$install_dir/fars-panel"
  fi
  {
    printf '#!/usr/bin/env bash\n# Managed by the FARS PANEL installer\n'
    printf 'export FARS_INSTALL_DIR=${FARS_INSTALL_DIR:-%q}\n' "$install_dir"
    printf 'exec %q "$@"\n' "$install_dir/fars-panel"
  } > "$work/fars-panel-launcher"
  mkdir -p -- "$command_dir"
  install -m 755 -- "$work/fars-panel-launcher" "$manager_command"
}

if $repair_menu; then
  if [[ -f $install_dir/.installer.env && -x $install_dir/compose.sh ]]; then
    install_manager
  else
    manual_manager=$work/fars-panel
    if [[ -n $source_dir && -f $source_dir/fars-panel ]]; then
      cp -- "$source_dir/fars-panel" "$manual_manager"
    else
      die 'Run repair-menu from the extracted FARS PANEL bundle.'
    fi
    bash -n "$manual_manager"
    bash "$manual_manager" status >/dev/null
    mkdir -p -- "$command_dir"
    install -b -m 755 -- "$manual_manager" "$manager_command"
  fi
  printf 'FARS PANEL: The management menu is ready. Run: sudo fars-panel\n'
  exit 0
fi

step "Installation settings: $database on port $panel_port"
step "Checking Docker Engine and Compose"
missing_tools=()
for tool in curl openssl python3; do
  command -v "$tool" >/dev/null || missing_tools+=("$tool")
done
if ! command -v crontab >/dev/null && [[ $(id -u) == 0 ]] && command -v apt-get >/dev/null; then
  missing_tools+=(cron)
fi
if (( ${#missing_tools[@]} )); then
  [[ $(id -u) == 0 ]] && command -v apt-get >/dev/null ||
    die "Missing system packages: ${missing_tools[*]}. Automatic setup needs root and apt-get."
  step "Installing required system packages: ${missing_tools[*]}"
  apt-get update
  apt-get install -y --no-install-recommends ca-certificates "${missing_tools[@]}"
fi
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  [[ $(id -u) == 0 ]] || die 'Installing Docker requires root. Rerun with sudo.'
  docker_os=$(
    if [[ -r /etc/os-release ]]; then
      . /etc/os-release
      printf '%s:%s' "${ID:-}" "${VERSION_CODENAME:-}"
    fi
  )
  if [[ $docker_os == ubuntu:focal ]]; then
    step "Installing Docker and Compose from the Docker APT repository for Ubuntu 20.04"
    apt-get update
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ca-certificates curl
    if [[ ! -s /etc/apt/sources.list.d/docker.list ]]; then
      install -m 0755 -d /etc/apt/keyrings
      curl -fsSL --retry 3 https://download.docker.com/linux/ubuntu/gpg -o "$work/docker.asc"
      install -m 0644 "$work/docker.asc" /etc/apt/keyrings/docker.asc
      printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu focal stable\n' \
        "$(dpkg --print-architecture)" > /etc/apt/sources.list.d/docker.list
      apt-get update
    fi
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      docker-ce docker-ce-cli containerd.io docker-compose-plugin docker-buildx-plugin
    if command -v systemctl >/dev/null && ! docker info >/dev/null 2>&1; then
      systemctl enable --now docker
    fi
  else
    curl -fsSL --retry 3 https://get.docker.com -o "$work/docker-install.sh"
    sh "$work/docker-install.sh"
  fi
fi
docker info >/dev/null 2>&1 || die 'Docker Engine is unavailable. Start Docker and check your permissions.'
docker compose version >/dev/null 2>&1 || die 'Docker Compose v2 is required.'

if [[ -f $install_dir/.installer.env && -x $install_dir/compose.sh && -n $source_dir &&
    -f $source_dir/Dockerfile && -f $source_dir/uv.lock && ! $source_dir -ef $install_dir ]]; then
  step "Updating the managed installation from the extracted bundle"
  FARS_INSTALL_DIR=$install_dir bash "$source_dir/fars-panel" update --from "$source_dir"
  install_manager
  exit 0
fi

if [[ ! -f $install_dir/.installer.env ]]; then
  step "Preparing release files in $install_dir"
  mkdir "$work/source"
  if [[ -n $source_dir && -f $source_dir/deploy/installer/compose.yml ]]; then
    tar -C "$source_dir" --exclude=.git --exclude=.env --exclude=.installer.env --exclude=node_modules -cf - . |
      tar -C "$work/source" -xf -
  elif [[ -n $source_dir ]]; then
    die 'Run install.sh from the complete extracted FARS PANEL bundle.'
  else
    curl -fsSL --retry 3 "https://codeload.github.com/FARS-PANEL/FARS/tar.gz/$ref" -o "$work/source.tar.gz"
    tar -xzf "$work/source.tar.gz" --strip-components=1 -C "$work/source"
  fi
  [[ -f $work/source/Dockerfile && -f $work/source/deploy/installer/compose.yml && -f $work/source/.env.example ]] ||
    die 'The selected GitHub ref does not contain the FARS PANEL installer.'

  if [[ ! -f $work/source/dashboard/build/index.html ]]; then
    step "Building the dashboard"
    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$work/source:/project" -w /project oven/bun:1.3.9       bash -c 'cd dashboard && bun install --frozen-lockfile && cd .. && bash build_dashboard.sh'
  fi
  [[ -f $work/source/dashboard/build/index.html ]] || die 'Dashboard build did not produce index.html.'

  password=$(openssl rand -hex 24)
  root_password=$(openssl rand -hex 24)
  phpmyadmin_key=$(openssl rand -hex 32)
  phpmyadmin_reader=$(openssl rand -hex 32)
  phpmyadmin_port=8089
  if [[ $panel_port == 8089 ]]; then phpmyadmin_port=8090; fi
  phpmyadmin_url=${FARS_PHPMYADMIN_URL:-}
  panel_origin=${FARS_PANEL_FRAME_ORIGIN:-}
  if [[ -n $phpmyadmin_url || -n $panel_origin ]]; then
    origin_pattern='https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?'
    [[ $phpmyadmin_url =~ ^$origin_pattern/?$ && $panel_origin =~ ^$origin_pattern$ ]] ||
      die 'Set both FARS_PHPMYADMIN_URL and FARS_PANEL_FRAME_ORIGIN to HTTPS origins.'
    [[ ${phpmyadmin_url%/} != "$panel_origin" ]] ||
      die 'phpMyAdmin and the panel require separate HTTPS origins.'
  fi
  database_url="mysql+asyncmy://fars_panel:$password@database:3306/fars_panel"

  step "Writing the panel and database settings"
  (
    umask 077
    printf 'UVICORN_HOST=0.0.0.0\nUVICORN_PORT=8000\nSQLALCHEMY_DATABASE_URL=%s\n' "$database_url" > "$work/source/.env"
    printf 'FARS_DATABASE=%s\nPANEL_PORT=%s\nDB_IMAGE=%s\nDB_PASSWORD=%s\nDB_ROOT_PASSWORD=%s\n' \
      "$database" "$panel_port" "$image" "$password" "$root_password" > "$work/source/.installer.env"
    if [[ -n ${phpmyadmin_key:-} ]]; then
      printf 'FARS_PHPMYADMIN_SIGNON_KEY=%s\nFARS_PHPMYADMIN_READER_PASSWORD=%s\nFARS_PHPMYADMIN_PORT=%s\n' \
        "$phpmyadmin_key" "$phpmyadmin_reader" "$phpmyadmin_port" >> "$work/source/.installer.env"
      if [[ -n $phpmyadmin_url ]]; then
        printf 'FARS_PHPMYADMIN_URL=%s\n' "$phpmyadmin_url" >> "$work/source/.env"
        printf 'FARS_PANEL_FRAME_ORIGIN=%s\n' "$panel_origin" >> "$work/source/.installer.env"
      fi
    fi
  )
  parent=$(dirname -- "$install_dir")
  mkdir -p -- "$parent"
  stage=$(mktemp -d -- "$parent/.fars-panel.XXXXXX")
  cp -a -- "$work/source/." "$stage/"
  mv -T -- "$stage" "$install_dir"
  stage=''
fi

write_launcher() {
  printf '#!/usr/bin/env bash\nset -euo pipefail\ncd -- "$(dirname -- "$0")"\n'
  printf 'exec docker compose --env-file .installer.env -p fars-panel -f deploy/installer/compose.yml'
  printf ' -f deploy/installer/mysql.yml'
  printf ' "$@"\n'
}
if [[ ! -x $install_dir/compose.sh ]]; then
  write_launcher > "$install_dir/compose.sh"
  chmod 755 "$install_dir/compose.sh"
fi
if [[ -f $install_dir/deploy/installer/enable-tools.sh ]]; then
  bash "$install_dir/deploy/installer/enable-tools.sh" "$install_dir"
fi
step "Registering the fars-panel command"
install_manager
step "Starting services and waiting for health checks"
"$install_dir/compose.sh" up -d --build --wait --wait-timeout 240
if grep -Fq 'deploy/phpmyadmin/compose.yml' "$install_dir/compose.sh"; then
  if ! grep -q '^FARS_PANEL_FRAME_ORIGIN=https://' "$install_dir/.installer.env"; then
    phpmyadmin_port=$(sed -n 's/^FARS_PHPMYADMIN_PORT=//p' "$install_dir/.installer.env")
    printf 'FARS PANEL: phpMyAdmin is listening locally on port %s. Browser access requires a separate HTTPS origin.\n' "${phpmyadmin_port:-8089}"
  fi
  step "Provisioning read-only database access for delegated roles"
  bash "$install_dir/deploy/phpmyadmin/provision-reader.sh" "$install_dir"
fi

printf '\nFARS PANEL (%s) is running at http://127.0.0.1:%s/dashboard/\n' "$database" "$panel_port"
printf 'Management menu: sudo fars-panel\n'
printf 'Owner setup key: sudo fars-panel owner-key\n'
printf 'Logs: sudo %q logs -f fars-panel\n' "$install_dir/compose.sh"

if $show_logs; then
  step "Panel logs"
  if [[ -t 0 && -t 1 ]]; then
    printf 'Press Ctrl+C to stop following logs.\n'
    "$install_dir/compose.sh" logs --tail 80 --follow fars-panel
  else
    "$install_dir/compose.sh" logs --tail 80 fars-panel
  fi
fi
