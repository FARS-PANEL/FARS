# FARS PANEL Node

This source distribution forks the GPLv3 PasarGuard Node implementation. The
upstream license and source notices are retained. The FARS installer builds and
runs its own image from the bundled source. The upstream gRPC protocol and
protobuf service names are retained for panel interoperability. The panel
continues to use its existing client bridge library.

Run `sudo bash install-node.sh install` from the extracted full panel release.
Docker Engine, Compose v2, and outbound access to the build dependencies are
required. Restarting or rerunning the installer reuses the saved API key and
certificate. The node control port is 62050 by default. Allow access to it from
the panel host. Use the certificate and API key printed by the installer in
the panel’s Nodes form and select gRPC.
