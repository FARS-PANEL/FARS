#!/usr/bin/env bash
set -euo pipefail

[[ $(id -u) == 0 ]] || { echo 'Run this installer with sudo.' >&2; exit 1; }
[[ -x /usr/bin/python3 && -d /run/systemd/system ]] || { echo 'Python 3 and a running systemd are required.' >&2; exit 1; }

[[ $# -eq 0 || ( $# -eq 1 && ( $1 == --enable-root || $1 == --owner-only ) ) ]] || { echo 'Usage: install.sh [--enable-root|--owner-only]' >&2; exit 2; }

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
install -D -m 644 "$source_dir/host-pty.py" /usr/local/lib/fars-terminal/host-pty.py
if [[ ${1:-} == --enable-root || ${1:-} == --owner-only ]]; then
  install -m 644 "$source_dir/fars-terminal-root.socket" "$source_dir/fars-terminal-root@.service" /etc/systemd/system/
  systemctl daemon-reload
  systemctl enable --now fars-terminal-root.socket
fi
if [[ ${1:-} == --owner-only ]]; then
  exit 0
fi

if ! id fars-terminal >/dev/null 2>&1; then
  useradd --system --user-group --home-dir /var/lib/fars-terminal --shell /usr/sbin/nologin fars-terminal
fi
expected_home=/var/lib/fars-terminal
if [[ $(id -u fars-terminal) == 0 || $(getent passwd fars-terminal | cut -d: -f6) != "$expected_home" ||
      $(id -gn fars-terminal) != fars-terminal || $(id -Gn fars-terminal) != fars-terminal ]]; then
  echo 'The fars-terminal account is not a dedicated unprivileged account.' >&2
  exit 1
fi
install -d -m 750 -o fars-terminal -g fars-terminal "$expected_home"
install -m 644 "$source_dir/fars-terminal.socket" "$source_dir/fars-terminal@.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now fars-terminal.socket
echo 'The host socket is ready. Start the panel with the deploy/terminal/compose.yml overlay.'

