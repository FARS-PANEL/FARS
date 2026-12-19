### Install FARS PANEL

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database mysql
```

### Install FARS Node

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ node
```

> FARS PANEL 1.3.2 · Fresh install from the extracted directory · `sudo bash ./install.sh install --database mysql`

<p align="center">
  <a href="https://github.com/FARS-PANEL/FARS" target="_blank" rel="noopener noreferrer">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="dashboard/public/statics/favicon/logo.png">
      <img width="160" height="160" src="dashboard/public/statics/favicon/logo-dark.png">
    </picture>
  </a>
</p>

<h1 align="center">🛡️ FARS PANEL</h1>

<p align="center">
    <strong>Unified & Censorship-Resistant Proxy Management Solution</strong>
</p>

---

<br/>
<p align="center">
    <a href="https://github.com/FARS-PANEL/FARS/actions/workflows/build.yml" target="_blank">
        <img src="https://img.shields.io/github/actions/workflow/status/FARS-PANEL/FARS/build.yml?style=flat-square" />
    </a>

    <a href="https://github.com/FARS-PANEL/FARS/blob/main/LICENSE" target="_blank">
        <img src="https://img.shields.io/github/license/FARS-PANEL/FARS?style=flat-square" />
    </a>

    <a href="https://github.com/FARS-PANEL/FARS" target="_blank">
        <img src="https://img.shields.io/github/stars/FARS-PANEL/FARS?style=social" />
    </a>
</p>

<p align="center">
 <a href="./README-fa.md">
 🇮🇷 فارسی
 </a>
  /
  <a href="./README-zh-cn.md">
 🇨🇳 简体中文
 </a>
   /
  <a href="./README-ru.md">
 🇷🇺 Русский
 </a>
</p>

## 📋 Table of Contents

> **Quick Navigation** - Jump to any section below

-   [📖 Overview](#-overview)
    -   [🤔 Why using FARS PANEL?](#-why-using-fars-panel)
        -   [✨ Features](#-features)
-   [🚀 Installation guide](#-installation-guide)

---

# 📖 Overview

> **What is FARS PANEL?**

FARS PANEL is a powerful proxy management tool that offers an intuitive and efficient interface for handling hundreds of proxy accounts. Built with Python and React.js it combines performance, scalability, and ease of use to simplify large-scale proxy management. It supports both [Xray-core](https://github.com/XTLS/Xray-core) and [WireGuard](https://www.wireguard.com/) for maximum performance.

---

## 🤔 Why using FARS PANEL?

> **Simple, Powerful, Reliable**

FARS PANEL is a user-friendly, feature-rich, and reliable proxy management tool. It allows you to create and manage multiple proxies for your users without the need for complex configuration. With its built-in web interface, you can easily monitor activity, modify settings, and control user access limits — all from one convenient dashboard.

---

### ✨ Features

<div align="left">

**🌐 Web Interface & API**
- Built-in **Web UI** dashboard
- Fully **REST API** backend
- **Multi-Node** support for infrastructure distribution

**🔐 Protocols & Security**
- Supports **Vmess**, **VLESS**, **Trojan**, **Shadowsocks**, **WireGuard** and **Hysteria2**
- **TLS** and **REALITY** support
- **Multi-protocol** for a single user

**👥 User Management**
- **Multi-user** on a single inbound
- **Multi-inbound** on a **single port** (fallbacks support)
- **Traffic** and **expiry date** limitations
- **Periodic** traffic limit (daily, weekly, etc.)
- **HWID/device limits** for hardware-bound access control

**🔗 Subscriptions & Sharing**
- **Subscription link** compatible with **V2ray**, **Clash** and **ClashMeta**
- Automated **Share link** and **QRcode** generator
- System monitoring and **traffic statistics**

**🛠️ Tools & Customization**
- Customizable xray configuration
- Integrated **Telegram Bot**
- **Command Line Interface (CLI)**
- **Multi-language** support
- **Multi-admin** support with **RBAC** for granular permissions and scoped access

</div>

---

# 🚀 Installation guide

### Quick install

Run the command for your preferred database on a Linux server. The installer provisions Docker if needed, builds the dashboard, and starts the database and panel.

**MySQL**

```bash
sudo bash ./install.sh install --database mysql
```

If you downloaded the complete archive, extract it and run this command from the project directory. Replace the database name to select another backend.

```bash
sudo bash ./install.sh install --database mysql
```

Configuration is stored in `/opt/fars-panel/.env`, and Docker volumes hold persistent data. Use these commands for logs and the one-time owner setup key.

```bash
sudo /opt/fars-panel/compose.sh logs -f fars-panel
sudo /opt/fars-panel/compose.sh exec fars-panel fars-panel-cli generate-temp-key
```

### Install FARS PANEL Node

Extract the same panel ZIP on the node host and run from fars-panel:

```bash
sudo bash install.sh node
```

The panel and node share one release. Package repositories and image registries must be reachable.

The installer builds the node image from the bundled source and detects the node address automatically and reuses the address of an existing node certificate. Register the node under **Nodes** with **gRPC**, port **62050**, and the certificate and API key from the paths shown by the installer. To install on the panel host, use `sudo fars-panel install-node`.

### Terminal management menu

After installing, run `sudo fars-panel` to open the management menu. It shows service status and can start, stop, or restart the panel, show logs, and generate the owner key.

If you already installed FARS PANEL with the installer, run this command from the new archive to add the menu without restarting the panel.

```bash
sudo bash ./install.sh repair-menu
```

For manual Docker Compose installations, `repair-menu` discovers the project and Compose files from the panel container. If multiple projects exist, select one with `sudo env FARS_COMPOSE_PROJECT=NAME fars-panel`. Management commands operate on the selected services. Backup, restore, update and automatic uninstall require installer metadata.

Run `sudo fars-panel help` for the complete command list. `tui` opens the same terminal menu.

```bash
sudo fars-panel status
sudo fars-panel restart --no-logs
sudo fars-panel logs --no-follow
sudo fars-panel backup
sudo fars-panel restore /path/to/backup.zip --check
sudo fars-panel backup-service enable '0 3 * * *'
```

Backup briefly stops running services for a consistent snapshot. The ZIP contains data and confidential installation settings. `restore --check` only validates the archive. Use `--fresh` on an empty server. Restore a FARS PANEL backup on the same database engine and CPU architecture.

Scheduled backups require cron and stay local by default. To enable optional Telegram delivery, set `BOT_TOKEN` and `CHAT_ID` in `/opt/fars-panel/.backup-telegram.env` with permissions set to 600.

The dashboard listens on the server’s loopback interface on port 8000. Forward the port from your computer and open `http://127.0.0.1:8000/dashboard/`. For public access, configure an HTTPS reverse proxy.

```bash
ssh -L 8000:127.0.0.1:8000 user@server
```

### Server terminal

Terminal is below Nodes. After installing the local socket, the panel owner session provides access to a restricted host account.

[Host terminal installation](deploy/terminal/README.md)

[Set up phpMyAdmin for MySQL](deploy/phpmyadmin/README.md)

[Usage coefficients and compatible node setup](deploy/inbound-usage/README.md)

[Telegram group](https://t.me/FARSPANELVPN)
