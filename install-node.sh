#!/usr/bin/env bash
set -euo pipefail

die() { printf 'FARS PANEL: %s\n' "$*" >&2; exit 1; }

case "${1:-}" in
  -h|--help) printf 'Usage: %s install [node IPv4 address or DNS name]\n' "${0##*/}"; exit 0 ;;
  install) shift ;;
  *) die 'Use install-node.sh install [address].' ;;
esac
[[ $# -le 1 ]] || die 'Enter a single node address.'
[[ $(id -u) == 0 ]] || die 'Run with sudo.'
docker compose version >/dev/null || die 'Docker Engine and Compose v2 are required.'
docker info >/dev/null || die 'Docker Engine is unavailable.'

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/deploy/fars-node
[[ -f $source_dir/compose.yml && -f $source_dir/go.mod ]] ||
  die 'Run this script from the extracted full FARS PANEL release.'

address=${1:-}
if [[ -z $address && -t 0 ]]; then
  read -r -p 'Node address used by the panel (IPv4 or DNS): ' address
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

data=/var/lib/fars-node
umask 077
install -d -m 0700 -- "$data"
exec 9>"$data/.install.lock"
flock -n 9 || die 'Another node installation is running.'

if [[ -e $data/server.crt || -e $data/server.key ]]; then
  [[ -s $data/server.crt && -s $data/server.key ]] || die 'Existing node certificate pair is incomplete.'
  verify_flag=-checkhost
  [[ $san != IP:* ]] || verify_flag=-checkip
  openssl x509 -in "$data/server.crt" -noout "$verify_flag" "$address" |
    grep -q 'does match certificate' || die 'Existing node certificate belongs to a different address.'
else
  stage=$(mktemp -d "$data/.tls.XXXXXX")
  trap 'rm -rf -- "$stage"' EXIT
  openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj '/CN=FARS PANEL Node' \
    -addext "subjectAltName=$san" -keyout "$stage/server.key" -out "$stage/server.crt"
  mv -- "$stage/server.key" "$stage/server.crt" "$data/"
fi

if [[ ! -s $data/node.env ]]; then
  printf 'FARS_NODE_KEY=%s\nFARS_NODE_PORT=62050\nFARS_NODE_DATA=%s\n' \
    "$(python3 -c 'from uuid import uuid4; print(uuid4())')" "$data" > "$data/node.env"
fi

docker compose --env-file "$data/node.env" -p fars-node -f "$source_dir/compose.yml" up -d --build --wait --wait-timeout 90
printf '\nFARS PANEL Node started. Register %s in Nodes with connection type gRPC.\n' "$address"
grep '^FARS_NODE_PORT=' "$data/node.env"
printf 'Certificate: %s/server.crt\nAPI key: sudo sed -n "s/^FARS_NODE_KEY=//p" %s/node.env\n' "$data" "$data"
