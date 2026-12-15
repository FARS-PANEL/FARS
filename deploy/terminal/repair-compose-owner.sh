#!/usr/bin/env bash
set -euo pipefail
fail() { printf 'FARS PANEL: %s\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fail 'Run this repair with sudo.'
[[ $# -ge 1 && $# -le 2 ]] || fail 'Usage: sudo bash repair-compose-owner.sh CONTAINER [ENV_FILE]'
payload=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
container=$1
endpoint=${DOCKER_HOST:-$(docker context inspect --format '{{.Endpoints.docker.Host}}')}
[[ $endpoint == unix://* ]] || fail 'A local Docker Engine is required.'
security=$(docker info --format '{{json .SecurityOptions}}')
[[ $security != *rootless* && $security != *userns* ]] || fail 'Rootful Docker without user namespace remapping is required.'
[[ -d /run/systemd/system ]] || fail 'A running systemd is required.'
command -v fars-panel >/dev/null || fail 'The fars-panel host management command is missing.'

tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
docker inspect --type container "$container" > "$tmp/container.json"
format=$'{{index .Config.Labels "com.docker.compose.service"}}\t{{index .Config.Labels "com.docker.compose.project"}}\t{{index .Config.Labels "com.docker.compose.project.working_dir"}}\t{{index .Config.Labels "com.docker.compose.project.config_files"}}'
IFS=$'\t' read -r service project directory files <<< "$(docker inspect --type container --format "$format" "$container")"
[[ $service == fars-panel && $project =~ ^[a-z0-9][a-z0-9_-]*$ && $directory == /* && -d $directory && -n $files ]] ||
  fail 'The container is missing its FARS PANEL Docker Compose labels.'
base=(docker compose --project-name "$project" --project-directory "$directory")
if [[ $# == 2 ]]; then
  base+=(--env-file "$(realpath -e -- "$2")")
else
  env_file=$(docker inspect --type container --format '{{index .Config.Labels "com.docker.compose.project.environment_file"}}' "$container")
  if [[ -n $env_file && $env_file != '<no value>' ]]; then
    IFS=, read -ra environments <<< "$env_file"
    for file in "${environments[@]}"; do
      [[ $file == /* ]] || file=$directory/$file
      [[ -f $file ]] || fail "Compose environment file is missing: $file"
      base+=(--env-file "$file")
    done
  fi
fi
overlay=$directory/fars-panel-owner-terminal.override.yml
IFS=, read -ra configurations <<< "$files"
for file in "${configurations[@]}"; do
  [[ $file == /* ]] || file=$directory/$file
  [[ -f $file ]] || fail "Compose file is missing: $file"
  [[ $file == "$overlay" ]] || base+=(-f "$file")
done
[[ ! -e $overlay ]] || cmp -s "$overlay" "$payload/compose.yml" ||
  fail "A different override already exists at $overlay."

base+=(-f "$payload/compose.yml")
"${base[@]}" config --format json > "$tmp/config.json"
python3 - "$tmp/container.json" "$tmp/config.json" <<'PY'
import json
import sys
from pathlib import Path

old = json.loads(Path(sys.argv[1]).read_text())[0]
config = json.loads(Path(sys.argv[2]).read_text())
panel = config["services"]["fars-panel"]
metadata = config.get("volumes", {})
old_mounts = {m["Destination"]: m for m in old["Mounts"] if m["Destination"] != "/run/fars-terminal"}
new_mounts = {m["target"]: m for m in panel.get("volumes", []) if m["target"] != "/run/fars-terminal"}
if old_mounts.keys() != new_mounts.keys():
    sys.exit("FARS PANEL: Panel data mount paths differ from the running container. Recreate stopped.")
for target, existing in old_mounts.items():
    mapped = new_mounts[target]
    source = mapped.get("source")
    kind = mapped["type"]
    if kind == "volume":
        source = metadata.get(source, {}).get("name", source)
        expected = existing.get("Name")
    else:
        expected = existing.get("Source")
    if kind != existing["Type"] or source != expected or bool(mapped.get("read_only")) == existing["RW"]:
        sys.exit(f"FARS PANEL: Mount differs at {target}. Recreate stopped.")
old_env = dict(item.split("=", 1) for item in old["Config"]["Env"] if "=" in item)
for key in ("SQLALCHEMY_DATABASE_URL", "UVICORN_SSL_CERTFILE", "UVICORN_SSL_KEYFILE"):
    new_value = panel.get("environment", {}).get(key)
    if (None if new_value is None else str(new_value)) != old_env.get(key):
        sys.exit(f"FARS PANEL: {key} differs. Rerun with the original Compose environment file.")
if panel.get("user") and panel["user"] not in ("root", "0", "0:0", "root:root"):
    sys.exit("FARS PANEL: The panel service has a non-root container user.")
PY

if ! systemctl is-active --quiet fars-terminal-root.socket ||
   [[ ! -S /run/fars-terminal/root.sock ]] ||
   ! cmp -s "$payload/host-pty.py" /usr/local/lib/fars-terminal/host-pty.py ||
   ! cmp -s "$payload/fars-terminal-root.socket" /etc/systemd/system/fars-terminal-root.socket ||
   ! cmp -s "$payload/fars-terminal-root@.service" /etc/systemd/system/fars-terminal-root@.service; then
  bash "$payload/install.sh" --owner-only
fi
systemctl is-active --quiet fars-terminal-root.socket && [[ -S /run/fars-terminal/root.sock ]] ||
  fail 'The host root socket did not start.'
if [[ ! -e $overlay ]]; then
  install -m 644 -- "$payload/compose.yml" "$overlay"
fi
base[-1]=$overlay
"${base[@]}" up -d --no-deps --no-build --pull never --force-recreate --wait --wait-timeout 240 fars-panel
"${base[@]}" exec -T fars-panel sh -ec '
  test "$FARS_HOST_TERMINAL_ENABLED" = true
  test -S /run/fars-terminal/root.sock
  test -w /run/fars-terminal/root.sock
'
printf 'FARS PANEL: Owner terminal ready for project %s. Reopen the panel over HTTPS as the owner.\n' "$project"
printf 'FARS PANEL: Keep the override in the Compose file list for future manual recreates: %s\n' "$overlay"
