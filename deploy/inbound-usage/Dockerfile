FROM --platform=$BUILDPLATFORM golang:1.27.3-alpine AS builder
ARG TARGETOS
ARG TARGETARCH
RUN apk add --no-cache curl patch

WORKDIR /xray-source
RUN curl -fsSL https://codeload.github.com/XTLS/Xray-core/tar.gz/1b1647cd9ddf | tar -xz --strip-components=1
COPY xray-inbound-usage.patch xray-user-speed.patch xray-user-ip-limit.patch ./
RUN patch -p1 < xray-inbound-usage.patch && patch -p1 < xray-user-speed.patch && patch -p1 < xray-user-ip-limit.patch
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -buildvcs=false -trimpath -ldflags="-s -w" -o /xray ./main

WORKDIR /node-source
RUN curl -fsSL https://codeload.github.com/PasarGuard/node/tar.gz/739eab94a9343d9f0035baf7162796844109f4c4 | tar -xz --strip-components=1
COPY node-user-speed.patch node-user-ip-limit.patch ./
RUN patch -p1 < node-user-speed.patch && patch -p1 < node-user-ip-limit.patch
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -buildvcs=false -trimpath -ldflags="-s -w" -o /fars-node ./cmd/node

FROM pasarguard/node:latest
COPY --from=builder /fars-node /app/main
COPY --from=builder /xray /usr/local/bin/xray
