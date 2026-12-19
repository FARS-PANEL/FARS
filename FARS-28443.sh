#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/fars-panel
domain=${FARS_TLS_DOMAIN:?set FARS_TLS_DOMAIN}
[[ "$domain" =~ ^[A-Za-z0-9.-]+$ && "$domain" != *..* ]] || exit 1
export FARS_TLS_DOMAIN
certdir=/var/lib/pasarguard/certs/$domain
yml=deploy/installer/compose.yml
for tool in docker curl openssl python3 ss; do command -v "$tool" >/dev/null; done
test -f .env && test -f .installer.env && test -f "$yml" && test -f compose.sh || exit 1
if [[ -n $(ss -H -ltn 'sport = :28443') ]]; then echo 'Port 28443 already in use'; exit 1; fi
if docker ps --format '{{.Names}}' | grep -Eq '^pasarguard-pasarguard-[0-9]+$'; then echo 'Stop PasarGuard first'; exit 1; fi
cd "$certdir"
openssl x509 -in fullchain.pem -checkend 0 -noout
openssl verify -verify_hostname "$domain" -untrusted fullchain.pem fullchain.pem
a=$(openssl x509 -in fullchain.pem -pubkey -noout | openssl pkey -pubin -outform DER | sha256sum)
b=$(openssl pkey -in privkey.pem -passin pass: -pubout -outform DER | sha256sum)
[[ $a == "$b" ]] || { echo 'Certificate/key mismatch'; exit 1; }
cd /opt/fars-panel
bash compose.sh config -q
save=$(mktemp -d /root/fars-before-28443.XXXXXXXX)
cp -p .env .installer.env "$yml" "$save/"
echo "Backup: $save"
cat > "$save/restore.sh" <<'RESTORE'
#!/usr/bin/env bash
set -eu
save=$(cd "$(dirname "$0")" && pwd)
cd /opt/fars-panel
cp -p "$save/.env" "$save/.installer.env" .
cp -p "$save/compose.yml" deploy/installer/compose.yml
if [[ ${1:-} != config-only ]]; then
 bash compose.sh up -d --no-deps --no-build --force-recreate fars-panel
fi
RESTORE
mode=config-only
rollback() {
 rc=$?
 trap - EXIT
 if ((rc)); then
   echo "Setup failed. Restoring settings from $save" >&2
   bash "$save/restore.sh" "$mode" || echo "Check $save/restore.sh" >&2
 fi
 exit "$rc"
}
trap rollback EXIT
python3 - <<'PY'
from pathlib import Path
import re
y=Path('deploy/installer/compose.yml')
s=y.read_text()
old='127.0.0.1:${PANEL_PORT:-8000}:8000'
mount='      - panel-data:/var/lib/pasarguard'
if s.count(old)!=1 or s.count(mount)!=1: raise SystemExit('Unexpected Compose layout')
s=s.replace(old,'0.0.0.0:${PANEL_PORT:-8000}:8000')
import os;src='/var/lib/pasarguard/certs/'+os.environ['FARS_TLS_DOMAIN']
s=s.replace(mount,mount+''.join(f'\n      - "{src}/{n}:/run/fars-tls/{n}:ro"' for n in ('fullchain.pem','privkey.pem')))
def update(file,values):
 p=Path(file)
 lines=[l for l in p.read_text().splitlines() if not re.match(r'^\s*(?:export\s+)?(?:'+'|'.join(values)+r')\s*=',l)]
 p.write_text('\n'.join(lines+[k+'='+v for k,v in values.items() if v is not None])+'\n')
update('.env',dict(UVICORN_PORT='8000',UVICORN_UDS=None,UVICORN_SSL_CERTFILE='/run/fars-tls/fullchain.pem',UVICORN_SSL_KEYFILE='/run/fars-tls/privkey.pem',UVICORN_SSL_CA_TYPE='public'))
update('.installer.env',dict(PANEL_PORT='28443'))
y.write_text(s)
PY
unset PANEL_PORT
bash compose.sh config --format json | python3 -c '
import sys,json
s=json.load(sys.stdin)["services"]["fars-panel"]
p=s["ports"]
e=s["environment"]
if not (len(p)==1 and str(p[0]["published"])=="28443" and str(p[0]["target"])=="8000" and str(e.get("UVICORN_PORT"))=="8000" and e.get("UVICORN_SSL_CERTFILE")=="/run/fars-tls/fullchain.pem" and e.get("UVICORN_SSL_KEYFILE")=="/run/fars-tls/privkey.pem"): sys.exit("Unexpected panel settings")
'
mode=restart
bash compose.sh up -d --no-deps --no-build --force-recreate --wait --wait-timeout 240 fars-panel
curl --noproxy '*' --resolve "$domain:28443:127.0.0.1" --max-time 12 -fsS "https://$domain:28443/health" | python3 -c 'import json,sys;sys.exit(0 if json.load(sys.stdin).get("status")=="ok" else 1)'
trap - EXIT
echo "HTTPS OK: https://$domain:28443/health"
echo "Rollback: bash $save/restore.sh"
