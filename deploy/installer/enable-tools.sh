#!/usr/bin/env bash
set -euo pipefail

install_dir=$1
# Also called by previously installed management scripts after copying a release.
if [[ -f $install_dir/deploy/refresh_env.py && -f $install_dir/.env ]]; then
  python3 "$install_dir/deploy/refresh_env.py" "$install_dir/.env" "$install_dir/.env.example"
fi
launcher=$install_dir/compose.sh
settings=$install_dir/.installer.env
database=$(sed -n 's/^FARS_DATABASE=//p' "$settings")
expected=$(cat <<'LAUNCHER'
#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
exec docker compose --env-file .installer.env -p fars-panel -f deploy/installer/compose.yml
LAUNCHER
)
[[ $database == mysql ]] || exit 0
expected+=' -f deploy/installer/mysql.yml'
original=$(cat "$launcher")
without_tools=${original// -f deploy\/terminal\/compose.yml/}
without_tools=${without_tools// -f deploy\/phpmyadmin\/compose.yml/}
# Preserve operator-maintained launchers.
[[ $without_tools == "$expected"' "$@"' ]] || exit 0

terminal_needs_setup() {
  [[ $original != *' -f deploy/terminal/compose.yml'* ||
      ! -S /run/fars-terminal/terminal.sock ||
      ! -S /run/fars-terminal/root.sock ]] && return 0
  local unit
  for unit in fars-terminal.socket fars-terminal@.service fars-terminal-root.socket fars-terminal-root@.service; do
    cmp -s "$install_dir/deploy/terminal/$unit" "/etc/systemd/system/$unit" || return 0
  done
  ! cmp -s "$install_dir/deploy/terminal/host-pty.py" /usr/local/lib/fars-terminal/host-pty.py
}

if terminal_needs_setup &&
  [[ $(id -u) == 0 && -x /usr/bin/python3 && -d /run/systemd/system ]] &&
  endpoint=$(docker context inspect --format '{{.Endpoints.docker.Host}}') &&
  [[ ${DOCKER_HOST:-$endpoint} == unix://* ]] &&
  security=$(docker info --format '{{json .SecurityOptions}}') &&
  [[ $security != *rootless* && $security != *userns* ]]; then
  if bash "$install_dir/deploy/terminal/install.sh" --enable-root ||
     systemctl is-active --quiet fars-terminal-root.socket; then
    if [[ $original != *' -f deploy/terminal/compose.yml'* ]]; then
      original=${original%' "$@"'}' -f deploy/terminal/compose.yml "$@"'
    fi
  else
    printf 'FARS PANEL: Host terminal setup did not complete.\n' >&2
  fi
fi

if [[ -f $install_dir/deploy/phpmyadmin/compose.yml && ( $database == mysql || $database == mariadb ) ]]; then
  if [[ $original != *' -f deploy/phpmyadmin/compose.yml'* ]]; then
    original=${original%' "$@"'}' -f deploy/phpmyadmin/compose.yml "$@"'
  fi
  panel_port=$(sed -n 's/^PANEL_PORT=//p' "$settings")
  php_port=8089
  if [[ $panel_port == 8089 ]]; then php_port=8090; fi
  (
    umask 077
    for key in FARS_PHPMYADMIN_SIGNON_KEY FARS_PHPMYADMIN_READER_PASSWORD; do
      if ! grep -q "^${key}=" "$settings"; then
        printf '\n%s=%s\n' "$key" "$(openssl rand -hex 32)" >> "$settings"
      fi
    done
    if ! grep -q '^FARS_PHPMYADMIN_PORT=' "$settings"; then
      printf '\nFARS_PHPMYADMIN_PORT=%s\n' "$php_port" >> "$settings"
    fi
  )
fi

if [[ $original != "$(cat "$launcher")" ]]; then
  stage=$(mktemp "$install_dir/.compose.XXXXXX")
  trap 'rm -f -- "$stage"' EXIT
  printf '%s\n' "$original" > "$stage"
  chmod --reference="$launcher" "$stage"
  mv -f -- "$stage" "$launcher"
fi
