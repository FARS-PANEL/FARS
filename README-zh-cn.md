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
    <strong>统一且抗审查的代理管理解决方案</strong>
</p>

---

<br/>
<p align="center">
    <a href="https://github.com/FARS-PANEL/FARS/actions/workflows/build.yml">
        <img src="https://img.shields.io/github/actions/workflow/status/FARS-PANEL/FARS/build.yml?style=flat-square" />
    </a>

    <a href="./LICENSE">
        <img src="https://img.shields.io/github/license/FARS-PANEL/FARS?style=flat-square" />
    </a>


    <a href="https://github.com/FARS-PANEL/FARS">
        <img src="https://img.shields.io/github/stars/FARS-PANEL/FARS?style=social" />
    </a>
</p>

<p align="center">
 <a href="./README.md">
 🇺🇸 English
 </a>
 /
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

## 📋 目录

> **快速导航** - 跳转到下面的任何部分

-   [📖 概述](#-概述)
    -   [🤔 为什么要使用 FARS PANEL？](#-为什么要使用-fars-panel)
        -   [✨ 功能](#-功能)
-   [🚀 安装指南](#-安装指南)

---

# 📖 概述

> **什么是 FARS PANEL？**

FARS PANEL 是一个强大的代理管理工具，为处理数百个代理账户提供直观高效的界面。使用 Python 和 React.js 构建，它结合了性能、可扩展性和易用性，简化大规模代理管理。它同时支持 [Xray-core](https://github.com/XTLS/Xray-core) 与 [WireGuard](https://www.wireguard.com/)，以实现最大性能。

---

## 🤔 为什么要使用 FARS PANEL？

> **简单、强大、可靠**

FARS PANEL 是一个用户友好、功能丰富且可靠的代理管理工具。它允许您为用户创建和管理多个代理，无需复杂配置。通过其内置的 Web 界面，您可以轻松监控活动、修改设置和控制用户访问限制——所有这些都来自一个便捷的仪表板。

---

### ✨ 功能

<div align="left">

**🌐 Web 界面和 API**
- 内置 **Web UI** 仪表板
- 完全功能的 **REST API** 后端
- **多节点** 支持用于基础设施分发

**🔐 协议和安全**
- 支持 **Vmess**、**VLESS**、**Trojan**、**Shadowsocks**、**WireGuard** 与 **Hysteria2**
- **TLS** 和 **REALITY** 支持
- 单个用户的 **多协议**

**👥 用户管理**
- 单个 inbound 上的 **多用户**
- **单个端口** 上的 **多 inbound**（支持 fallbacks）
- **流量** 和 **过期日期** 限制
- **周期性** 流量限制（每日、每周等）
- **HWID/设备限制**，用于基于硬件的访问控制

**🔗 订阅和分享**
- 与 **V2ray**、**Clash** 和 **ClashMeta** 兼容的 **订阅链接**
- 自动 **分享链接** 和 **二维码** 生成器
- 系统监控和 **流量统计**

**🛠️ 工具和自定义**
- 可自定义的 xray 配置
- 集成的 **Telegram Bot**
- **命令行界面 (CLI)**
- **多语言** 支持
- 支持带 **RBAC** 的 **多管理员**，可配置细粒度权限和访问范围

</div>

---

# 🚀 安装指南

### 快速安装

在 Linux 服务器上运行所选数据库对应的命令。安装脚本会按需安装 Docker、构建面板界面并启动面板和数据库。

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

如果下载了完整压缩包，请解压后在项目目录中运行以下命令。替换数据库名称即可选择其他后端。

```bash
sudo bash ./install.sh install --database sqlite
```

配置存放在 `/opt/fars-panel/.env`，持久数据存放在 Docker 卷中。使用以下命令查看日志并创建一次性所有者密钥。

```bash
sudo /opt/fars-panel/compose.sh logs -f fars-panel
sudo /opt/fars-panel/compose.sh exec fars-panel fars-panel-cli generate-temp-key
```

### 终端管理菜单

安装后运行 `sudo fars-panel` 即可打开管理菜单。菜单支持查看状态、启动、停止或重启面板、查看日志和生成所有者密钥。

如果已经通过旧版安装脚本安装了面板，请在新压缩包目录运行以下命令，无需重启面板即可添加菜单。

```bash
sudo bash ./install.sh repair-menu
```

对于手动 Docker Compose 安装，`repair-menu` 会通过面板容器识别项目及 Compose 文件。有多个项目时，请用 `sudo env FARS_COMPOSE_PROJECT=NAME fars-panel` 选择。备份、恢复、更新和自动卸载需要安装器元数据。

运行 `sudo fars-panel help` 查看完整命令列表。`tui` 打开同一个终端菜单。

```bash
sudo fars-panel status
sudo fars-panel restart --no-logs
sudo fars-panel logs --no-follow
sudo fars-panel backup
sudo fars-panel restore /path/to/backup.zip --check
sudo fars-panel backup-service enable '0 3 * * *'
```

为保持快照一致，备份会短暂停止正在运行的服务。ZIP 包含数据和机密安装配置。`restore --check` 仅验证压缩包。空服务器上请使用 `--fresh`。恢复 FARS PANEL 备份时应使用相同的数据库引擎和 CPU 架构。

定时备份需要 cron，默认保存到本地。若需发送到 Telegram，请在权限为 600 的 `/opt/fars-panel/.backup-telegram.env` 中设置 `BOT_TOKEN` 和 `CHAT_ID`。

面板监听服务器本地的 8000 端口。通过 SSH 转发端口后打开 `http://127.0.0.1:8000/dashboard/`。需要公开访问时，请配置 HTTPS 反向代理。

```bash
ssh -L 8000:127.0.0.1:8000 user@server
```

### 服务器终端

终端位于节点下方。安装本地套接字后，所有者可通过面板会话访问主机受限账户。

[Host terminal installation](deploy/terminal/README.md)

[流量倍率与兼容节点安装](deploy/inbound-usage/README.md)

[Telegram 群组](https://t.me/FARSPANELVPN)
