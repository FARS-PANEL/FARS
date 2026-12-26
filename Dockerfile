ARG PYTHON_VERSION=3.14

FROM python:3.12-slim-bookworm AS farsbot
COPY sales-requirements.txt /tmp/sales-requirements.txt
RUN python -m pip install --no-cache-dir -r /tmp/sales-requirements.txt

FROM ghcr.io/astral-sh/uv:python$PYTHON_VERSION-bookworm-slim AS builder
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    libc6-dev \
    && rm -rf /var/lib/apt/lists/*

ENV UV_PYTHON_DOWNLOADS=0

WORKDIR /build
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --frozen --no-install-project --no-dev
ADD . /build
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-dev


FROM python:$PYTHON_VERSION-slim-bookworm

COPY --from=builder /build /code
COPY --from=farsbot /usr/local/ /opt/fars-python/
COPY sales_runtime.py /code/sales_runtime.py
RUN PYTHONHOME=/opt/fars-python LD_LIBRARY_PATH=/opt/fars-python/lib /opt/fars-python/bin/python3.12 -c "import aiogram,httpx,aiosqlite,aiohttp,asyncssh,telethon"
WORKDIR /code

ENV PATH="/code/.venv/bin:$PATH"

# Keep the runtime trust store explicit. Outbound notification clients use it
# without replacing Python's process-wide SSLContext.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN /usr/local/bin/python -m pip install --no-cache-dir --target=/opt/fars-ssh paramiko==4.0.0

RUN ln -s /var/lib/pasarguard /var/lib/fars-panel

COPY cli_wrapper.sh /usr/bin/fars-panel-cli
RUN chmod +x /usr/bin/fars-panel-cli

COPY tui_wrapper.sh /usr/bin/fars-panel-tui
RUN chmod +x /usr/bin/fars-panel-tui

# Copy healthcheck script
COPY healthcheck.sh /code/healthcheck.sh
RUN chmod +x /code/healthcheck.sh

RUN chmod +x /code/start.sh

ENTRYPOINT ["/code/start.sh"]

RUN test -s /code/warp-plus.pack
