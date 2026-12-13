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

source_dir=''
if [[ -f ${BASH_SOURCE[0]:-} ]]; then
  source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/deploy/fars-node
fi
if [[ -z $source_dir || ! -f $source_dir/compose.yml || ! -f $source_dir/go.mod ]]; then
  ref=${FARS_NODE_REF:-v0.5.1}
  [[ $ref =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ ]] || die 'FARS_NODE_REF must be a version tag.'
  command -v curl >/dev/null || die 'curl is required for online installation.'
  command -v python3 >/dev/null || die 'Python 3 is required to extract the node release.'
  cache=/var/lib/fars-node/releases/${ref#v}-auto-address
  if [[ ! -f $cache/install-node.sh || ! -f $cache/deploy/fars-node/compose.yml || ! -f $cache/deploy/fars-node/go.mod ]]; then
    umask 077
    install -d -m 0700 -- /var/lib/fars-node/releases
    work=$(mktemp -d /var/lib/fars-node/releases/.download.XXXXXX)
    trap 'rm -rf -- "$work"' EXIT
    asset=FARS-PANEL-node-${ref#v}.zip
    curl -fsSL --retry 3 --connect-timeout 15 --max-time 120 --max-filesize 16000000 \
      --proto '=https' --proto-redir '=https' \
      "https://github.com/FARS-PANEL/FARS/releases/download/$ref/$asset" -o "$work/node.zip" ||
      die "Could not download $asset from release $ref."
    python3 - "$work/node.zip" "$work" <<'PYTHON'
import shutil
import stat
import sys
import zipfile
from pathlib import Path, PurePosixPath

prefix = PurePosixPath("fars-panel-node")
with zipfile.ZipFile(sys.argv[1]) as archive:
    entries = archive.infolist()
    if len(entries) > 4000 or sum(entry.file_size for entry in entries) > 64000000:
        sys.exit("Unexpected node release size")
    for entry in entries:
        path = PurePosixPath(entry.filename)
        kind = stat.S_IFMT(entry.external_attr >> 16)
        if prefix not in path.parents or ".." in path.parts or "\\" in entry.filename or kind not in (0, stat.S_IFREG, stat.S_IFDIR):
            sys.exit("Unsafe entry in node release")
        if entry.is_dir():
            continue
        target = Path(sys.argv[2]).joinpath(*path.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        with archive.open(entry) as source, target.open("xb") as output:
            shutil.copyfileobj(source, output)
        if entry.external_attr >> 16 & 0o111:
            target.chmod(0o700)
PYTHON
    [[ -f $work/fars-panel-node/install-node.sh && -f $work/fars-panel-node/deploy/fars-node/compose.yml &&
       -f $work/fars-panel-node/deploy/fars-node/go.mod ]] || die 'Node release is incomplete.'
    if [[ ! -e $cache ]]; then
      mv -nT -- "$work/fars-panel-node" "$cache"
    fi
    [[ -f $cache/install-node.sh && -f $cache/deploy/fars-node/compose.yml && -f $cache/deploy/fars-node/go.mod ]] ||
      die "Node release cache is incomplete: $cache"
  fi
  bash "$cache/install-node.sh" install "$@"
  exit
fi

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
