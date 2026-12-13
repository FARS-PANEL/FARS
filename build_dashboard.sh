#! /bin/bash
set -e
cd "$(dirname "$0")/dashboard"
if [[ ! -f ../ad.html ]]; then
    echo "Missing ad.html" >&2
    exit 1
fi
VITE_BASE_API=/ bun run build
cp ./build/index.html ./build/404.html
