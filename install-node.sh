#!/usr/bin/env bash
set -euo pipefail

if [[ -z ${BASH_SOURCE[0]:-} && ${1:-} == install ]]; then shift; set -- node "$@"; fi
# Online bootstrap for bash -c. Local installation uses the extracted bundle.
if [[ -z ${BASH_SOURCE[0]:-} && ( ${1:-} == install || ${1:-} == node ) ]]; then
  (
    set -euo pipefail
    umask 077
    work=$(mktemp -d)
    trap 'rm -rf -- "$work"' EXIT
    if ! command -v python3 >/dev/null; then
      apt-get update -qq
      DEBIAN_FRONTEND=noninteractive apt-get install -y -qq python3
    fi
    echo 'FARS PANEL 1.3.2 | Downloading verified release...'
    curl -fsSL --retry 3 --connect-timeout 15 --max-time 600 --proto '=https' --proto-redir '=https' \
      https://github.com/FARS-PANEL/FARS/releases/download/v1.3.2/FARS-PANEL-1.3.2.zip -o "$work/release.zip"
    (cd "$work" && echo '58410dabd16e09b4178d98631cbef2891a366f2870d0257c350425bdacc9098a  release.zip' | sha256sum -c --status -)
    python3 -m zipfile -e "$work/release.zip" "$work"
    root="$work/fars-panel"
    curl -fsSL --retry 3 --max-time 60 --proto '=https' --proto-redir '=https' https://raw.githubusercontent.com/FARS-PANEL/FARS/main/fars-ui.sh -o "$root/fars-ui.sh"
    (cd "$root" && echo 'a811ce068877616ad7ae34320d69faeb7f5fdc9a0623011efd2ec91775965770  fars-ui.sh' | sha256sum -c --status -) || { echo 'Installer verification failed' >&2; exit 1; }
    printf '%s\n' "$BASH_EXECUTION_STRING" > "$root/install-node.sh" 
    chmod +x "$root/fars-panel" "$root/"*.sh
    if [[ $1 == node ]]; then
      if [[ ${2:-} == --help || ${2:-} == -h ]]; then bash "$root/install-node.sh" --help; exit 0; fi
      install -d -m 0700 /opt/fars-node-bundles
      base=$(mktemp -d /opt/fars-node-bundles/v1.3.2.XXXXXXXX)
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


die() { printf 'FARS PANEL: %s\n' "$*" >&2; exit 1; }

case "${1:-}" in
  -h|--help) printf 'Usage: %s install [node IPv4 address or DNS name]\n' "${0##*/}"; exit 0 ;;
  install) shift ;;
  *) die 'Use install-node.sh install [address].' ;;
esac
[[ $# -le 1 ]] || die 'Enter a single node address.'
[[ $(id -u) == 0 ]] || die 'Run with sudo.'
base=$(cd -- "$(dirname -- "${BASH_SOURCE[0]:-./install-node.sh}")" && pwd)
source_dir=$base/deploy/fars-node
for part in compose.yml Dockerfile go.mod go.sum Makefile; do
  [[ -s $source_dir/$part ]] || die 'Extract the complete FARS PANEL bundle before installing a node.'
done
port=${FARS_NODE_PORT:-62050}
[[ $port =~ ^[1-9][0-9]{0,4}$ && $port -le 65535 ]] || die 'Invalid node port'
node_ui=0
node_stage(){
  if ((node_ui)); then
    finish_step
    ui_step "$1" "$2" >&3
    step "$3" "$(($1*25))"
  fi
}
node_exit(){
  local rc=$?
  if [[ -n ${stage:-} ]]; then rm -rf -- "$stage"; fi
  if ((node_ui && rc)); then
    finish_step FAILED
    printf 'Node installation failed. Log: %s\n' "$log" >&4
  fi
  exit "$rc"
}
stage=''
trap node_exit EXIT
if [[ -f $base/fars-ui.sh && -t 1 ]]; then
  . "$base/fars-ui.sh"
  exec 3>&1 4>&2
  log=$(mktemp /var/log/fars-node.XXXXXXXX || mktemp)
  exec >>"$log" 2>&1
  node_ui=1
  UI_TOTAL=4
  ui_banner 'FARS NODE' 1.3.2 >&3
fi
node_stage 1 Prerequisites 'System packages and Docker'
bash "$base/deploy/installer/prerequisites.sh"
docker compose version >/dev/null || die 'Docker Compose v2 is required.'
docker info >/dev/null || die 'Docker Engine is unavailable.'

node_stage 2 'Node security' 'Address, TLS and API key'
data=/var/lib/fars-node
umask 077
install -d -m 0700 -- "$data"
exec 9>"$data/.install.lock"
flock -n 9 || die 'Another node installation is running.'

detect_node_address() {
  local local_address public_address
  local_address=$(ip -4 route get 1.1.1.1 2>/dev/null |
    awk '{for (i=1; i<NF; i++) if ($i=="src") {print $(i+1); exit}}' || true)
  if python3 -c 'from ipaddress import IPv4Address; import sys
try: sys.exit(not IPv4Address(sys.argv[1]).is_global)
except ValueError: sys.exit(1)' "$local_address"; then
    printf '%s\n' "$local_address"
    return
  fi
  public_address=$(curl -4fsS --noproxy '*' --connect-timeout 3 --max-time 5 https://api.ipify.org 2>/dev/null || true)
  python3 - "$public_address" "$local_address" <<'PYTHON'
import sys
from ipaddress import IPv4Address
for value in sys.argv[1:]:
    try:
        address = IPv4Address(value)
    except ValueError:
        continue
    if not address.is_unspecified and not address.is_multicast:
        print(address)
        break
else:
    print("127.0.0.1")
PYTHON
}

address=${1:-${FARS_NODE_ADDRESS:-}}
if [[ -z $address && -s $data/server.crt ]]; then
  address=$(openssl x509 -in "$data/server.crt" -noout -ext subjectAltName |
    sed -nE 's/^[[:space:]]*(IP Address:|DNS:)([^,[:space:]]+).*/\2/p' | head -n 1)
fi
if [[ -z $address ]]; then
  address=$(detect_node_address)
fi
san=$(python3 - "$address" <<'PYTHON'
import ipaddress
import re
import sys

address = sys.argv[1]
try:
    print("IP:" + str(ipaddress.IPv4Address(address)))
except ValueError:
    label = r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    if len(address) > 253 or not re.fullmatch(rf"(?:{label}\.)+{label}", address) or address.replace(".", "").isdigit():
        sys.exit("Enter a valid IPv4 address or DNS name.")
    print("DNS:" + address)
PYTHON
) || die 'A node address is required.'

if [[ -e $data/server.crt || -e $data/server.key ]]; then
  [[ -s $data/server.crt && -s $data/server.key ]] || die 'Existing node certificate pair is incomplete.'
  verify_flag=-checkhost
  [[ $san != IP:* ]] || verify_flag=-checkip
  openssl x509 -in "$data/server.crt" -noout "$verify_flag" "$address" |
    grep -q 'does match certificate' || die 'Existing node certificate belongs to a different address.'
else
  stage=$(mktemp -d "$data/.tls.XXXXXX")
  openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj '/CN=FARS PANEL Node' \
    -addext "subjectAltName=$san" -keyout "$stage/server.key" -out "$stage/server.crt"
  mv -- "$stage/server.key" "$stage/server.crt" "$data/"
fi

if [[ ! -s $data/node.env ]]; then
  if ss -H -ltn "sport = :$port" | grep -q .; then die 'Node port in use'; fi
  printf 'FARS_NODE_KEY=%s\nFARS_NODE_PORT=%s\nFARS_NODE_DATA=%s\n' \
    "$(python3 -c 'from uuid import uuid4; print(uuid4())')" "$port" "$data" > "$data/node.env"
fi

port=$(sed -n 's/^FARS_NODE_PORT=//p' "$data/node.env")
[[ $port =~ ^[1-9][0-9]{0,4}$ && $port -le 65535 ]] || die 'Invalid saved port'
if [[ -n ${FARS_NODE_PORT:-} && $port != "$FARS_NODE_PORT" ]]; then
  die "Existing installation uses port $port. Configuration preserved."
fi
export FARS_NODE_PORT="$port"
node_stage 3 'FARS Node' 'Building and starting node'
docker compose --env-file "$data/node.env" -p fars-node -f "$source_dir/compose.yml" up -d --build --wait --wait-timeout 90
node_stage 4 'Health check' 'Checking TLS connection'
python3 - "$port" "$address" <<'CHECK'
import socket, ssl, sys, time
ctx = ssl.create_default_context(cafile='/var/lib/fars-node/server.crt')
ctx.set_alpn_protocols(['h2'])
for attempt in range(45):
    try:
        with socket.create_connection(('127.0.0.1', int(sys.argv[1])), 3) as sock:
            with ctx.wrap_socket(sock, server_hostname=sys.argv[2]) as tls:
                if tls.selected_alpn_protocol() == 'h2':
                    break
    except OSError:
        pass
    time.sleep(2)
else:
    sys.exit('Node TLS readiness check failed')
CHECK
if ((node_ui)); then
  finish_step
  exec >&3 2>&4
  ui_box 'FARS Node installed' "Address $address" "Port $port" 'Protocol gRPC'
  ui_done
fi
printf '\nFARS PANEL Node started. Register %s in Nodes with connection type gRPC.\n' "$address"
grep '^FARS_NODE_PORT=' "$data/node.env"
printf 'Certificate: %s/server.crt\nAPI key: sudo sed -n "s/^FARS_NODE_KEY=//p" %s/node.env\n' "$data" "$data"
