#! /bin/bash
set -e
cd "$(dirname "$0")/dashboard"
if [[ ! -f ../Ad.ntml ]]; then
    echo "Missing Ad.ntml" >&2
    exit 1
fi
VITE_BASE_API=/ bun run build
cp ./build/index.html ./build/404.html
