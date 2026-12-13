FROM golang:1.27.3-alpine AS builder
RUN apk add --no-cache ca-certificates curl make
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 make NAME=fars-node build && \
    CGO_ENABLED=0 go build -trimpath -o /usr/local/bin/xray github.com/xtls/xray-core/main && \
    make install_geofiles

FROM alpine:latest
LABEL org.opencontainers.image.source="https://github.com/FARS-PANEL/FARS"
RUN apk add --no-cache ca-certificates wireguard-tools nftables iproute2 procps
COPY --from=builder /src/fars-node /usr/local/bin/fars-node
COPY --from=builder /usr/local/bin/xray /usr/local/bin/xray
COPY --from=builder /usr/local/share/xray /usr/local/share/xray
ENTRYPOINT ["/usr/local/bin/fars-node"]
