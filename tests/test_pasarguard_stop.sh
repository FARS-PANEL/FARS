#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(sed -n '/^pasarguard_running() {/,/^portable_restore() (/p' fars-panel | sed '$d')"
die() { echo "$*" >&2; exit 1; }
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
docker() {
  [[ $1 == ps && $state != unavailable ]] || return 1
  if [[ $state != stopped ]]; then echo "pasarguard-pasarguard-1 pasarguard pasarguard"; fi
  echo "fars-panel-fars-panel-1 fars-panel fars-panel"
}
pasarguard() {
  [[ $* == down ]] || exit 2
  echo "$*" >>"$d/calls"
  case $state in
    running) state=stopped ;;
    failed) return 1 ;;
  esac
}
state=running
stop_pasarguard_for_migration
stop_pasarguard_for_migration
[[ $(cat "$d/calls") == down ]]
for state in failed stillrunning unavailable; do
  if (stop_pasarguard_for_migration); then exit 1; fi
done
[[ $(wc -l <"$d/calls") == 3 ]]
echo "Stop checks passed"
