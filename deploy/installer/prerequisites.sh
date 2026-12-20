#!/usr/bin/env bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
[[ $EUID == 0 ]] || { echo "Run the installer as root" >&2; exit 1; }
. /etc/os-release
if [[ $ID == ubuntu || $ID == debian ]]; then
  if command -v docker >/dev/null && docker compose version >/dev/null 2>&1 &&
     docker buildx version >/dev/null 2>&1 && docker info >/dev/null 2>&1 &&
     (for tool in curl openssl python3 flock nft ip ss tar gzip crontab; do command -v "$tool" >/dev/null || exit 1; done) &&
     [[ -s /etc/ssl/certs/ca-certificates.crt ]]; then
    exit 0
  fi
  apt-get -o Acquire::Retries=3 update
  apt-get -o Acquire::Retries=3 install -y --no-install-recommends ca-certificates curl openssl python3 util-linux iproute2 nftables tar gzip cron
  if ! docker compose version >/dev/null 2>&1 || ! docker buildx version >/dev/null 2>&1; then
    if [[ $ID == ubuntu ]] && ! dpkg-query -W docker-ce >/dev/null 2>&1 &&
       apt-cache show docker-compose-v2 >/dev/null 2>&1 && apt-cache show docker-buildx >/dev/null 2>&1; then
      apt-get install -y docker.io docker-compose-v2 docker-buildx
    else
      tmp=$(mktemp)
      trap 'rm -f "$tmp"' EXIT
      curl -fsSL --retry 3 https://get.docker.com -o "$tmp"
      sh "$tmp"
    fi
  fi
  docker info >/dev/null 2>&1 || systemctl enable --now docker
  docker compose version
  docker buildx version
  docker info >/dev/null
fi
