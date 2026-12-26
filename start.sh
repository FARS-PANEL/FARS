#!/usr/bin/env bash

ROLE="${ROLE:-all-in-one}"

if [ "${ROLE}" = "node" ]; then
    exec python node_worker.py
elif [ "${ROLE}" = "scheduler" ]; then
    exec python scheduler_worker.py
else
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting ${ROLE}..."
    python check_mysql.py --startup || exit 1
    if [[ "$ROLE" == all-in-one || "$ROLE" == backend ]]; then
        PYTHONHOME=/opt/fars-python LD_LIBRARY_PATH=/opt/fars-python/lib /opt/fars-python/bin/python3.12 /code/sales_runtime.py &
    fi
    python /code/vpn142.py &
    exec python main.py
fi
