#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
filters=(--filter label=com.docker.compose.service=fars-panel)
if [[ -n ${FARS_COMPOSE_PROJECT:-} ]]; then filters+=(--filter "label=com.docker.compose.project=$FARS_COMPOSE_PROJECT"); fi
cid=$(docker ps -q "${filters[@]}")
[[ $cid =~ ^[0-9a-f]{12}$ ]] || { echo 'Select exactly one running panel via FARS_COMPOSE_PROJECT';exit 1; }
if ! docker exec "$cid" python -c 'import asyncio,sys; from app.personal_subscription import premium_active; sys.exit(0 if asyncio.run(premium_active()) else 1)'; then
    echo 'Local auto-enrollment requires active Premium. Use setup-cores after activation.' >&2
    exit 0
fi
  if [[ ! -e /var/lib/fars-node/node.env && ! -e /var/lib/fars-node/.local-enroll && -z $(docker ps -a --format '{{.Names}}'|grep -E '^(node|fars-node.*|pasarguard-node.*)$' || :) ]]; then
    gw=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{println .Gateway}}{{end}}' "$cid"|head -1)
    [[ -n $gw ]] || gw=127.0.0.1
    FARS_LOCAL_BIND="$gw" bash ./install-node.sh install "$gw" </dev/null
    touch /var/lib/fars-node/.local-enroll
  fi
  if [[ -f /var/lib/fars-node/.local-enroll ]]; then
    python3 - <<'PY' | docker exec -i "$cid" python -m register_local
from pathlib import Path
import json
d=Path('/var/lib/fars-node')
e=dict(l.split('=',1) for l in (d/'node.env').read_text().splitlines() if '=' in l)
print(json.dumps(dict(address=e['FARS_NODE_ADDRESS'],port=int(e['FARS_NODE_PORT']),api_port=int(e['FARS_NODE_API_PORT']),api_key=e['FARS_NODE_KEY'],connection_type=e['FARS_NODE_PROTOCOL'],server_ca=(d/'server.crt').read_text())))
PY
    mv /var/lib/fars-node/.local-enroll /var/lib/fars-node/.registered
    docker restart "$cid"
  else echo 'Existing node preserved. Use Nodes for manual enrollment.';fi
