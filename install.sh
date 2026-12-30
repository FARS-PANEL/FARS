#!/usr/bin/env bash
set -euo pipefail

standalone=0
if [[ -z ${BASH_SOURCE[0]:-} || ! -f $(dirname -- "${BASH_SOURCE[0]:-./install.sh}")/fars-ui.sh ]];then standalone=1;fi
# Online bootstrap for bash -c. Local installation uses the extracted bundle.
if [[ $standalone == 1 && ( ${1:-} == install || ${1:-} == node ) ]]; then
  (
    set -euo pipefail
    umask 077
    work=$(mktemp -d)
    trap 'rm -rf -- "$work"' EXIT
    if ! command -v python3 >/dev/null; then
      apt-get update -qq
      DEBIAN_FRONTEND=noninteractive apt-get install -y -qq python3
    fi
    repo=FARS-PANEL/FARS
    fetch(){ curl -fsSL --retry 3 --connect-timeout 15 --max-time 600 --proto '=https' --proto-redir '=https' "$@"; }
    ref=${FARS_REF:-latest}
    if [[ $ref == latest ]];then
      fetch "https://api.github.com/repos/$repo/releases/latest" -o "$work/meta"
      ref=$(python3 -c 'import json,sys;r=json.load(open(sys.argv[1]));print(r["tag_name"] if not r["draft"] and not r["prerelease"] else "")' "$work/meta")
    fi
    [[ $ref =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Invalid release tag: $ref" >&2;exit 1; }
    asset="FARS-PANEL-${ref#v}.zip"
    url="https://github.com/$repo/releases/download/$ref/$asset"
    echo "FARS | Target $ref | Checking $asset"
    digest=''
    if [[ -s $work/meta ]];then
      digest=$(python3 -c 'import json,sys; print(next((a.get("digest") or "" for a in json.load(open(sys.argv[1]))["assets"] if a["name"]==sys.argv[2]),"").split(":")[-1])' "$work/meta" "$asset")
    fi
    if [[ -z $digest ]];then
      fetch "$url.sha256" -o "$work/hash" || fetch "https://raw.githubusercontent.com/$repo/main/$asset.sha256" -o "$work/hash"
      digest=$(awk 'NR==1{print $1}' "$work/hash")
    fi
    [[ $digest =~ ^[0-9a-f]{64}$ ]] || { echo 'Missing SHA256' >&2;exit 1; }
    fetch "$url" -o "$work/release.zip"
    (cd "$work" && echo "$digest  release.zip" | sha256sum -c -)
    python3 -m zipfile -e "$work/release.zip" "$work"
    root="$work/fars-panel"
    grep -Fxq "__version__ = \"${ref#v}\"" "$root/app/version.py" || { echo 'Release version mismatch' >&2; exit 1; }
    [[ ! -e $root/sales.payload ]] || exit 1
    export FARS_REF="$ref"
    chmod +x "$root/fars-panel" "$root/"*.sh
    if [[ $1 == node ]]; then
      if [[ ${2:-} == --help || ${2:-} == -h ]]; then bash "$root/install-node.sh" --help; exit 0; fi
      install -d -m 0700 /opt/fars-node-bundles
      base=$(mktemp -d /opt/fars-node-bundles/"$ref".XXXXXXXX)
      mkdir -p "$base/deploy/installer"
      cp "$root/fars-ui.sh" "$root/install-node.sh" "$base/"
      cp "$root/deploy/installer/prerequisites.sh" "$base/deploy/installer/"
      cp -a "$root/deploy/fars-node" "$base/deploy/"
      shift
      bash "$base/install-node.sh" install "$@"
    else
      bash "$root/install.sh" "$@"
    fi
  )
  exit $?
fi


usage() {
  printf 'Usage: %s install [--method docker|native|binary] [--database mysql] [--no-logs]\n' "${0##*/}"
  printf '       %s upgrade (Native/Binary 1.4.8)\n' "${0##*/}"
  printf '       %s repair-menu\n' "${0##*/}"
  printf '       %s node [IPv4 or DNS name]\n' "${0##*/}"
  printf 'Optional environment variables: FARS_INSTALL_DIR, FARS_PANEL_PORT, FARS_REF, FARS_COMMAND_DIR\n'
}

die() {
  printf 'FARS PANEL: %s\n' "$*" >&2
  exit 1
}


if [[ ${1:-} == node ]]; then
  if [[ ${2:-} == --help || ${2:-} == -h ]]; then usage; exit 0; fi
  shift
  exec bash "$(dirname -- "${BASH_SOURCE[0]}")/install-node.sh" install "$@"
fi
if [[ ${1:-} == upgrade ]];then exec python3 "$(dirname -- "${BASH_SOURCE[0]}")/deploy/runtime/manage.py" upgrade;fi
if [[ ${1:-} == method || ( ${1:-install} == install && ${2:-} != --help && ${2:-} != -h ) ]]; then
  . "$(dirname -- "${BASH_SOURCE[0]}")/deploy/runtime/choose.sh"
fi
repair_menu=false
if [[ ${1:-} == repair-menu ]]; then
  [[ $# -eq 1 ]] || { usage >&2; exit 2; }
  repair_menu=true
  shift
fi

database=mysql
show_install_log=yes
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
      -n|--no-logs) show_install_log=no ;;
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
ref=${FARS_REF:-v1.5.0}
[[ $install_dir == /* && $install_dir != / ]] || die 'FARS_INSTALL_DIR must be an absolute installation directory.'
[[ $panel_port =~ ^[1-9][0-9]{0,4}$ && $panel_port -le 65535 && $panel_port != 80 && $panel_port != 443 ]] || die 'Choose a panel port other than 80 or 443.'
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
  elif [[ -e $install_dir && ! -f $install_dir/docker-compose.yml && ! -f $install_dir/compose.yml ]]; then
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


exec 3>&1 4>&2
. "$source_dir/fars-ui.sh"
log=$(mktemp /var/log/fars-install.XXXXXXXX 2>/dev/null || mktemp)
exec >>"$log" 2>&1
export DEBIAN_FRONTEND=noninteractive
finish_install() {
  local rc=$?
  if (( rc )); then
    finish_step FAILED
    printf '\nInstallation failed. Log: %s\n' "$log" >&4
  else
    finish_step
  fi
  if [[ $show_install_log == yes && -s ${combined_log_ref:-} ]]; then
    local node_log
    IFS= read -r node_log < "$combined_log_ref" || node_log=''
    printf '\n  FARS PANEL\n' >&3
    ui_install_log >&3 || :
    if [[ -f $node_log && ! -L $node_log ]]; then
      printf '\n  FARS NODE\n' >&3
      log="$node_log" ui_install_log >&3 || :
    fi
  else
    ui_install_log >&3 || :
  fi
  if ((rc == 0)) && [[ -n ${panel_url:-} ]]; then printf '  Panel: %s\n' "$panel_url" >&3; fi
  cleanup
  exit "$rc"
}
trap finish_install EXIT
ui_banner 'FARS PANEL' 1.5.0 >&3
ui_step 1 Prerequisites >&3

prepare_low_memory_host() (
  local memory swap available swap_file=/swap-fars-panel
  read -r memory swap < <(awk '/^MemTotal:/ {mem=$2} /^SwapTotal:/ {swap=$2} END {print mem, swap}' /proc/meminfo)
  [[ $memory -lt 1572864 && $swap -eq 0 ]] || return 0
  [[ $(id -u) == 0 ]] || return 1
  exec 9>/run/lock/fars-panel-swap.lock
  flock 9 || return 1
  if ! awk -v file="$swap_file" '$1 == file {found=1} END {exit !found}' /proc/swaps; then
    if [[ ! -e $swap_file && ! -L $swap_file ]]; then
      available=$(df -Pk / | awk 'NR==2 {print $4}')
      [[ $available -ge 3145728 ]] || return 1
      umask 077
      local temporary
      temporary=$(mktemp /swap-fars-panel.XXXXXX) || return 1
      trap 'rm -f -- "$temporary"' EXIT
      if ! fallocate -l 2G "$temporary"; then
        dd if=/dev/zero of="$temporary" bs=1M count=2048 status=none || return 1
      fi
      mkswap "$temporary" >/dev/null || return 1
      ln -T -- "$temporary" "$swap_file" || return 1
      rm -- "$temporary" || return 1
    fi
    [[ -f $swap_file && ! -L $swap_file && $(stat -c '%u:%a' "$swap_file") == 0:600 ]] || return 1
    swapon "$swap_file" || return 1
  fi
  if ! awk -v file="$swap_file" '$1 == file {found=1} END {exit !found}' /etc/fstab; then
    printf '\n%s none swap sw 0 0\n' "$swap_file" >> /etc/fstab || return 1
  fi
  echo "Swap enabled"
)

step "System prerequisites"
if [[ $EUID == 0 && -f $source_dir/deploy/installer/prerequisites.sh ]]; then
  bash "$source_dir/deploy/installer/prerequisites.sh"
fi
missing_tools=()
for tool in curl openssl python3 tar; do
  command -v "$tool" >/dev/null || missing_tools+=("$tool")
done
if ! command -v crontab >/dev/null && [[ $(id -u) == 0 ]] && command -v apt-get >/dev/null; then
  missing_tools+=(cron)
fi
if (( ${#missing_tools[@]} )); then
  [[ $(id -u) == 0 ]] && command -v apt-get >/dev/null ||
    die "Missing system packages: ${missing_tools[*]}. Automatic setup needs root and apt-get."
  step "Package index"
  apt-get update
  for package in ca-certificates "${missing_tools[@]}"; do
    step "$package"
    apt-get install -y --no-install-recommends "$package"
  done
fi
step "Docker + Compose v2"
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
finish_step
if ! prepare_low_memory_host; then
  printf 'FARS PANEL: Could not configure swap automatically. Low memory may prevent startup.\n' >&2
fi

if [[ -f $install_dir/.installer.env && -x $install_dir/compose.sh && -n $source_dir &&
    -f $source_dir/Dockerfile && -f $source_dir/uv.lock && ! $source_dir -ef $install_dir ]]; then
  step "Updating the managed installation from the extracted bundle"
  FARS_INSTALL_DIR=$install_dir bash "$source_dir/fars-panel" update --from "$source_dir"
  install_manager
  exit 0
fi

panel_project_rows() {
  local format=$1 rows
  rows=$(docker ps -a --filter label=com.docker.compose.service=fars-panel \
    --format "{{.State}}|{{.Label \"com.docker.compose.oneoff\"}}|$format") || return 1
  awk -F '[|]' -v wanted="${FARS_COMPOSE_PROJECT:-}" -v path="${FARS_INSTALL_DIR:-}" '
    BEGIN { sub(/\/$/, "", path) }
    tolower($2)=="true" {next}
    {
      state=$1
      sub(/^[^|]*[|][^|]*[|]/,"")
      count=split($0,f,"\t")
      if (!length(f[1]) || (wanted!="" && f[1]!=wanted)) next
      sub(/\/$/, "", f[2])
      if (count>1 && path!="" && f[2]!=path && f[2]!=path "/deploy/installer") next
      if(state=="running" || state=="restarting" || state=="paused") live[++n]=$0
      else other[++m]=$0
    }
    END {
      if(n) {for(i=1;i<=n;i++)print live[i]}
      else {for(i=1;i<=m;i++)print other[i]}
    }
  ' <<< "$rows"
}

if [[ ! -f $install_dir/.installer.env ]]; then
  projects=$(panel_project_rows '{{.Label "com.docker.compose.project"}}' | sort -u)
  if [[ -n $projects ]]; then
    if [[ $projects == *$'\n'* && -z ${FARS_COMPOSE_PROJECT:-} ]]; then
      die 'Multiple FARS PANEL projects found. Set FARS_COMPOSE_PROJECT to the installation to update.'
    fi
    selected_project=${FARS_COMPOSE_PROJECT:-$projects}
    if [[ -n $source_dir && -f $source_dir/Dockerfile && -f $source_dir/uv.lock ]]; then
      step "Updating existing Docker Compose project $selected_project"
      FARS_COMPOSE_PROJECT="$selected_project" bash "$source_dir/fars-panel" update --from "$source_dir"
      exit 0
    fi
    existing_release_url="https://github.com/FARS-PANEL/FARS/releases/download/$ref/FARS-PANEL-${ref#v}.zip"
    [[ $ref =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'FARS_REF must be a release tag.'
    step "Downloading release to update existing Docker Compose project $selected_project"
    curl -fsSL --retry 3 --connect-timeout 15 --max-time 300 --proto '=https' --proto-redir '=https' \
      "$existing_release_url" -o "$work/existing-release.zip" || die 'Could not download the prepared release ZIP.'
    python3 - "$work/existing-release.zip" "$work/release-manager" <<'PY_MANAGER'
from pathlib import Path
from sys import argv
from zipfile import ZipFile

with ZipFile(argv[1]) as archive:
    if archive.namelist().count("fars-panel/fars-panel") != 1:
        raise SystemExit("FARS PANEL: The release management script is missing or ambiguous.")
    info = archive.getinfo("fars-panel/fars-panel")
    if info.file_size > 1024 * 1024:
        raise SystemExit("FARS PANEL: The release management script is unexpectedly large.")
    data = archive.read(info)
    if not data.startswith(b"#!/usr/bin/env bash\n") or b"# Managed by the FARS PANEL installer" not in data:
        raise SystemExit("FARS PANEL: Invalid management script in the release.")
    Path(argv[2]).write_bytes(data)
PY_MANAGER
    FARS_COMPOSE_PROJECT="$selected_project" bash "$work/release-manager" update --from "$work/existing-release.zip"
    exit 0
  fi
fi

if [[ ! -f $install_dir/.installer.env && -e $install_dir ]]; then
  [[ -d $install_dir && -z $(ls -A -- "$install_dir") ]] || die 'The installation directory is already in use.'
fi

fresh_install=false
if [[ ! -f $install_dir/.installer.env ]]; then
  fresh_install=true
  step "Preparing release files in $install_dir"
  mkdir "$work/source"
  if [[ -n $source_dir && -f $source_dir/deploy/installer/compose.yml ]]; then
    tar -C "$source_dir" --exclude=.git --exclude=.env --exclude=.installer.env --exclude=node_modules -cf - . |
      tar -C "$work/source" -xf -
  elif [[ -n $source_dir ]]; then
    die 'Run install.sh from the complete extracted FARS PANEL bundle.'
  else
    [[ $ref =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'FARS_REF must be a release tag, such as v1.5.0.'
    release_zip="FARS-PANEL-${ref#v}.zip"
    step "Downloading the prepared FARS PANEL release $ref"
    curl -fsSL --retry 3 --connect-timeout 15 --max-time 300 --proto '=https' --proto-redir '=https' \
      "https://github.com/FARS-PANEL/FARS/releases/download/$ref/$release_zip" -o "$work/release.zip" ||
      die "Could not download $release_zip. Publish the complete ZIP as an asset of release $ref."
    python3 - "$work/release.zip" "$work/source" <<'PYTHON'
import shutil
import stat
import sys
import zipfile
from pathlib import Path, PurePosixPath

required = {"Dockerfile", "deploy/installer/compose.yml", ".env.example",
            "fars-panel", "dashboard/build/index.html", "dashboard/build/statics/Ad.ntml"}
try:
    with zipfile.ZipFile(sys.argv[1]) as archive:
        entries = archive.infolist()
        if len(entries) > 40000 or sum(item.file_size for item in entries) > 1024**3:
            raise ValueError("archive exceeds the supported size")
        names = set()
        for item in entries:
            path = PurePosixPath(item.filename)
            kind = stat.S_IFMT(item.external_attr >> 16)
            if (not path.parts or path.is_absolute() or "\\" in item.filename or ".." in path.parts
                    or kind not in (0, stat.S_IFREG, stat.S_IFDIR) or path in names):
                raise ValueError("unsafe or duplicate archive entry")
            names.add(path)
        roots = {path.parent for path in names if path.name == "Dockerfile"
                 and all(path.parent / name in names for name in required)}
        if len(roots) != 1:
            raise ValueError("the ZIP must contain a complete panel with a prebuilt dashboard")
        root = roots.pop()
        ignored = {".git", ".env", ".installer.env", "node_modules", "compose.sh", "__pycache__"}
        for item in entries:
            path = PurePosixPath(item.filename)
            if root != path and root not in path.parents:
                continue
            relative = path.relative_to(root)
            if not relative.parts or ignored.intersection(relative.parts):
                continue
            target = Path(sys.argv[2]).joinpath(*relative.parts)
            if item.is_dir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(item) as source, target.open("xb") as output:
                    shutil.copyfileobj(source, output)
                target.chmod(0o755 if item.external_attr >> 16 & 0o111 else 0o644)
except (ValueError, OSError, RuntimeError, zipfile.BadZipFile) as error:
    sys.exit(f"FARS PANEL: Invalid release ZIP: {error}")
PYTHON
  fi
  [[ -f $work/source/Dockerfile && -f $work/source/deploy/installer/compose.yml && -f $work/source/.env.example ]] ||
    die 'The selected GitHub ref does not contain the FARS PANEL installer.'

  if [[ ! -f $work/source/dashboard/build/index.html ]]; then
    step "Building the dashboard"
    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$work/source:/project" -w /project oven/bun:1.3.9       bash -c 'cd dashboard && bun install --frozen-lockfile && cd .. && bash build_dashboard.sh'
  fi
  [[ -f $work/source/dashboard/build/index.html ]] || die 'Dashboard build did not produce index.html.'

  finish_step
  args=()
  dashboard_path=/dashboard/
  password=''
  {
  if [[ -t 0 ]] || { [[ -t 3 ]] && { exec </dev/tty; } 2>/dev/null; }; then
    while true; do
      ui_step 2 'Panel security'
      ui_menu || exit 1
      choice=$UI_CHOICE
      case "$choice" in
        1)
          ui_ask 'Panel domain' '' host || exit 1
          ui_ask 'Contact email' '' email || exit 1
          if [[ ! $host =~ ^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ || ! $email =~ ^[^[:space:]@]+@[^[:space:]@]+\.[a-zA-Z]{2,}$ ]]; then
            echo '  Invalid domain or email. Try again.'
            continue
          fi
          args=(ssl "$host" "$email" --panel)
          ;;
        2)
          ui_ask 'Panel IPv4' '' host || exit 1
          if ! python3 -c 'import ipaddress,sys;ipaddress.IPv4Address(sys.argv[1])' "$host" 2>/dev/null; then
            echo '  Invalid IPv4. Try again.'
            continue
          fi
          args=(ssl-ip "$host")
          ;;
        3) break ;;
        *) continue ;;
      esac
      break

    done
    ui_step 3 'MySQL account'
    while true; do
      ui_ask Password 'Enter = generate' password secret || exit 1
      if [[ $password != *"'"* && $password != *'\'* && ${#password} -le 128 ]]; then break; fi
      echo "  Max 128 characters. Avoid single quotes and backslashes."
    done
    ui_step 4 'Panel settings'
    while true; do
      label='Local panel port'
      if (( ${#args[@]} )); then label='Public HTTPS port (HTTP-01 uses 80, 443 stays free)'; fi
      ui_ask "$label" "$panel_port" value || exit 1
      value=${value:-$panel_port}
      if [[ $value =~ ^[1-9][0-9]{0,4}$ && $value -le 65535 && $value != 80 && $value != 443 ]] &&
         python3 -c 'import socket,sys;socket.socket().bind(("0.0.0.0",int(sys.argv[1])))' "$value" 2>/dev/null; then
        panel_port=$value
        break
      fi
      echo "  Ports 80 and 443 are reserved. Choose another available port."
    done
    while true; do
      ui_ask 'Panel path' /dashboard/ value || exit 1
      value=${value:-dashboard}
      value=${value#/}; value=${value%/}
      if [[ $value =~ ^[a-zA-Z0-9_-]{1,64}$ && ! $value =~ ^(api|statics|sub|health|docs|redoc)$ ]]; then
        dashboard_path="/$value/"
        break
      fi
      echo "  Use one path segment with letters, digits, - or _."
    done
    ui_box 'Review installation' "Docker | MySQL | $ref" "Port $panel_port" "Path $dashboard_path"
    ui_ask 'Continue installation? y/N' N value || exit 1
    [[ $value == [yY] || $value == yes ]] || exit 1
  fi
  } >&3 2>&4
  [[ -n $password ]] || password=$(openssl rand -hex 24)
  encoded=$(printf %s "$password" | python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.stdin.read(),safe=""))')
  password="'$password'"
  root_password=$(openssl rand -hex 24)
  phpmyadmin_key=$(openssl rand -hex 32)
  phpmyadmin_reader=$(openssl rand -hex 32)
  public_port=''
  if (( ${#args[@]} )); then
    public_port=$panel_port
    panel_port=$(python3 - "$public_port" <<'PORT'
import socket,sys
for port in range(18000,18100):
    if port == int(sys.argv[1]): continue
    with socket.socket() as sock:
        try: sock.bind(('127.0.0.1',port))
        except OSError: continue
        print(port)
        break
else: sys.exit('No available loopback port')
PORT
)
  fi
  phpmyadmin_port=8089
  if [[ $panel_port == 8089 || $public_port == 8089 ]]; then phpmyadmin_port=8090; fi
  phpmyadmin_url=${FARS_PHPMYADMIN_URL:-}
  panel_origin=${FARS_PANEL_FRAME_ORIGIN:-}
  if [[ -n $phpmyadmin_url || -n $panel_origin ]]; then
    origin_pattern='https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?'
    [[ $phpmyadmin_url =~ ^$origin_pattern/?$ && $panel_origin =~ ^$origin_pattern$ ]] ||
      die 'Set both FARS_PHPMYADMIN_URL and FARS_PANEL_FRAME_ORIGIN to HTTPS origins.'
    [[ ${phpmyadmin_url%/} != "$panel_origin" ]] ||
      die 'phpMyAdmin and the panel require separate HTTPS origins.'
  fi
  database_url="mysql+asyncmy://fars_panel:$encoded@database:3306/fars_panel"

  step "Writing the panel and database settings"
  (
    umask 077
    sed -E '/^[[:space:]]*(UVICORN_HOST|UVICORN_PORT|DASHBOARD_PATH|SQLALCHEMY_DATABASE_URL)[[:space:]]*=/d' \
      "$work/source/.env.example" > "$work/source/.env"
    printf '\n# Values generated by the installer\nUVICORN_HOST=0.0.0.0\nUVICORN_PORT=8000\nSQLALCHEMY_DATABASE_URL=%s\n' \
      "$database_url" >> "$work/source/.env"
    if [[ -n ${PANEL_URL_PREFIX:-} ]]; then
      [[ $PANEL_URL_PREFIX =~ ^https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?/?$ ]] || die 'Invalid PANEL_URL_PREFIX'
      sed -i '/^[[:space:]]*PANEL_URL_PREFIX[[:space:]]*=/d' "$work/source/.env"
      printf 'PANEL_URL_PREFIX=%s\n' "${PANEL_URL_PREFIX%/}" >> "$work/source/.env"
    fi
    if [[ ${FARS_MASTER_URL:-} =~ ^https://[a-zA-Z0-9.-]+(:[0-9]+)?$ ]]; then
      printf 'FARS_MASTER_URL=%s\n' "$FARS_MASTER_URL" >> "$work/source/.env"
    fi
    printf 'DASHBOARD_PATH=%s\n' "$dashboard_path" >> "$work/source/.env"
    printf 'FARS_DATABASE=%s\nPANEL_PORT=%s\nDB_IMAGE=%s\nDB_PASSWORD=%s\nDB_ROOT_PASSWORD=%s\n' \
      "$database" "$panel_port" "$image" "$password" "$root_password" > "$work/source/.installer.env"
    if [[ -n $public_port ]]; then printf 'FARS_HTTPS_PORT=%s\n' "$public_port" >> "$work/source/.installer.env"; fi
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
  step "Panel tools"
  bash "$install_dir/deploy/installer/enable-tools.sh" "$install_dir"
fi
step "Registering the fars-panel command"
install_manager
step "Starting services and waiting for health checks"
if ! "$install_dir/compose.sh" up -d --build --wait --wait-timeout 600; then
  "$install_dir/compose.sh" ps --all >&2 || true
  "$install_dir/compose.sh" logs --tail 60 fars-panel >&2 || true
  die 'The panel did not become healthy. Installation files and database volumes were retained.'
fi
if grep -Fq 'deploy/phpmyadmin/compose.yml' "$install_dir/compose.sh"; then
  if ! grep -q '^FARS_PANEL_FRAME_ORIGIN=https://' "$install_dir/.installer.env"; then
    phpmyadmin_port=$(sed -n 's/^FARS_PHPMYADMIN_PORT=//p' "$install_dir/.installer.env")
    printf 'FARS PANEL: phpMyAdmin is listening locally on port %s. Browser access requires a separate HTTPS origin.\n' "${phpmyadmin_port:-8089}"
  fi
  step "Provisioning read-only database access for delegated roles"
  bash "$install_dir/deploy/phpmyadmin/provision-reader.sh" "$install_dir"
fi


finish_step
exec >&3 2>&4
if $fresh_install; then
  panel_url="http://127.0.0.1:$panel_port$dashboard_path"
  if (( ${#args[@]} )); then
      step "Panel SSL"
      if FARS_INSTALL_DIR=$install_dir bash "$install_dir/fars-panel" "${args[@]}" >>"$log" 2>&1; then
        finish_step
        panel_url="https://$host:$public_port$dashboard_path"
      else
      finish_step FAILED
      printf '  Check DNS, ports and SSL settings. Log: %s\n' "$log" >&4
      if grep -Eq '^UVICORN_SSL_CERTFILE=/' "$install_dir/.env"; then
        echo '  Local TLS configured. Public HTTPS could not be verified.' >&4
        exit 1
      fi
      exit 1
      fi
  fi
  if [[ -n ${PANEL_URL_PREFIX:-} ]]; then panel_url="${PANEL_URL_PREFIX%/}$dashboard_path"; fi
  case ${args[0]:-} in
    ssl) security="Let's Encrypt" ;;
    ssl-ip) security='Self-signed' ;;
    *) security='Local HTTP' ;;
  esac
  ui_box 'FARS PANEL installed' "Panel   $panel_url" "SSL     $security" 'Command fars-panel'
  ui_step 5 'Local node'
  bash "$install_dir/setup-cores.sh" || { echo 'Panel installed, core setup incomplete. Check setup-cores.sh output.' >&2; exit 1; }

fi
printf '  Management: sudo fars-panel\n  Owner key: sudo fars-panel owner-key\n'
ui_done
