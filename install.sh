#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s install --database <timescaledb|sqlite|mysql|mariadb|postgresql>\n' "${0##*/}"
  printf '       %s repair-menu\n' "${0##*/}"
  printf 'Optional environment variables: FARS_INSTALL_DIR, FARS_PANEL_PORT, FARS_REF, FARS_COMMAND_DIR\n'
}

die() {
  printf 'FARS PANEL: %s\n' "$*" >&2
  exit 1
}

repair_menu=false
if [[ ${1:-} == repair-menu ]]; then
  [[ $# -eq 1 ]] || { usage >&2; exit 2; }
  repair_menu=true
  shift
fi

database=timescaledb
if [[ ${1:-} == install ]]; then
  shift
  case "${1:-}" in
    '') ;;
    -h|--help) usage; exit 0 ;;
    --database)
      [[ $# -eq 2 && -n $2 && $2 != -* ]] || { usage >&2; exit 2; }
      database=$2
      ;;
    *) usage >&2; exit 2 ;;
  esac
else
  [[ $# -le 1 ]] || { usage >&2; exit 2; }
  database=${1:-timescaledb}
fi
case "$database" in
  -h|--help) usage; exit 0 ;;
  sqlite)
    overlay=''
    image=''
    scheme=''
    ;;
  timescaledb|postgresql)
    overlay=postgres
    image=postgres:17
    if [[ $database == timescaledb ]]; then
      image=timescale/timescaledb:latest-pg17
    fi
    scheme=postgresql+asyncpg
    db_port=5432
    ;;
  mysql|mariadb)
    overlay=mysql
    image=mysql:8.4
    if [[ $database == mariadb ]]; then
      image=mariadb:11.4
    fi
    scheme=mysql+asyncmy
    db_port=3306
    ;;
  *) usage >&2; exit 2 ;;
esac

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

command -v curl >/dev/null || die 'Install curl and rerun this command.'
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
  elif $repair_menu || [[ ! -f $manager_source ]]; then
    manager_source=$work/fars-panel
    curl -fsSL --retry 3 "https://raw.githubusercontent.com/FARS-PANEL/FARS/$ref/fars-panel" -o "$manager_source"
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
      curl -fsSL --retry 3 "https://raw.githubusercontent.com/FARS-PANEL/FARS/$ref/fars-panel" -o "$manual_manager"
    fi
    bash -n "$manual_manager"
    bash "$manual_manager" status >/dev/null
    mkdir -p -- "$command_dir"
    install -b -m 755 -- "$manual_manager" "$manager_command"
  fi
  printf 'FARS PANEL: The management menu is ready. Run: sudo fars-panel\n'
  exit 0
fi

command -v openssl >/dev/null || die 'Install OpenSSL and rerun this command.'
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  [[ $(id -u) == 0 ]] || die 'Installing Docker requires root. Rerun with sudo.'
  curl -fsSL --retry 3 https://get.docker.com -o "$work/docker-install.sh"
  sh "$work/docker-install.sh"
fi
docker info >/dev/null 2>&1 || die 'Docker Engine is unavailable. Start Docker and check your permissions.'
docker compose version >/dev/null 2>&1 || die 'Docker Compose v2 is required.'

if [[ ! -f $install_dir/.installer.env ]]; then
  mkdir "$work/source"
  if [[ -n $source_dir && -f $source_dir/deploy/installer/compose.yml ]]; then
    tar -C "$source_dir" --exclude=.git --exclude=.env --exclude=.installer.env --exclude=node_modules -cf - . |
      tar -C "$work/source" -xf -
  else
    curl -fsSL --retry 3 "https://codeload.github.com/FARS-PANEL/FARS/tar.gz/$ref" -o "$work/source.tar.gz"
    tar -xzf "$work/source.tar.gz" --strip-components=1 -C "$work/source"
  fi
  [[ -f $work/source/Dockerfile && -f $work/source/deploy/installer/compose.yml && -f $work/source/.env.example ]] ||
    die 'The selected GitHub ref does not contain the FARS PANEL installer.'

  if [[ ! -f $work/source/dashboard/build/index.html ]]; then
    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$work/source:/project" -w /project oven/bun:1.3.9       bash -c 'cd dashboard && bun install --frozen-lockfile && cd .. && bash build_dashboard.sh'
  fi
  [[ -f $work/source/dashboard/build/index.html ]] || die 'Dashboard build did not produce index.html.'

  password=''
  root_password=''
  database_url=sqlite+aiosqlite:////var/lib/pasarguard/db.sqlite3
  if [[ -n $overlay ]]; then
    password=$(openssl rand -hex 24)
    if [[ $overlay == mysql ]]; then
      root_password=$(openssl rand -hex 24)
    fi
    database_url="$scheme://fars_panel:$password@database:$db_port/fars_panel"
  fi

  (
    umask 077
    printf 'UVICORN_HOST=0.0.0.0\nUVICORN_PORT=8000\nSQLALCHEMY_DATABASE_URL=%s\n' "$database_url" > "$work/source/.env"
    printf 'FARS_DATABASE=%s\nPANEL_PORT=%s\nDB_IMAGE=%s\nDB_PASSWORD=%s\nDB_ROOT_PASSWORD=%s\n' \
      "$database" "$panel_port" "$image" "$password" "$root_password" > "$work/source/.installer.env"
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
  if [[ -n $overlay ]]; then
    printf ' -f deploy/installer/%s.yml' "$overlay"
  fi
  printf ' "$@"\n'
}
if [[ ! -x $install_dir/compose.sh ]]; then
  write_launcher > "$install_dir/compose.sh"
  chmod 755 "$install_dir/compose.sh"
fi
install_manager
"$install_dir/compose.sh" up -d --build --wait --wait-timeout 240

printf '\nFARS PANEL (%s) is running at http://127.0.0.1:%s/dashboard/\n' "$database" "$panel_port"
printf 'Management menu: sudo fars-panel\n'
printf 'Owner setup key: sudo fars-panel owner-key\n'
printf 'Logs: sudo %q logs -f fars-panel\n' "$install_dir/compose.sh"
