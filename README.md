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

**TimescaleDB**

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database timescaledb
```

**SQLite**

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database sqlite
```

**MySQL**

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database mysql
```

**MariaDB**

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database mariadb
```

**PostgreSQL**

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database postgresql
```

If you downloaded the complete archive, extract it and run this command from the project directory. Replace the database name to select another backend.

```bash
sudo bash ./install.sh install --database sqlite
```

Configuration is stored in `/opt/fars-panel/.env`, and Docker volumes hold persistent data. Use these commands for logs and the one-time owner setup key.

```bash
sudo /opt/fars-panel/compose.sh logs -f fars-panel
sudo /opt/fars-panel/compose.sh exec fars-panel fars-panel-cli generate-temp-key
```

The dashboard listens on the server’s loopback interface on port 8000. Forward the port from your computer and open `http://127.0.0.1:8000/dashboard/`. For public access, configure an HTTPS reverse proxy.

```bash
ssh -L 8000:127.0.0.1:8000 user@server
```

[Usage coefficients and compatible node setup](deploy/inbound-usage/README.md)

[Telegram group](https://t.me/FARSPANELVPN)
