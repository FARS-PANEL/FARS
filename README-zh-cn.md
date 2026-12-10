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

### 从此归档构建并运行 FARS PANEL

发布归档包含已构建的仪表板。如果从 GitHub 克隆了仓库，请先使用 Bun 构建仪表板：

```bash
(cd dashboard && bun install --frozen-lockfile)
./build_dashboard.sh
```

```bash
cp -n .env.example .env
docker compose up --build -d
```

### 安装后

生成一次性的所有者配置密钥，并在仪表板登录页输入。

```bash
docker compose exec fars-panel fars-panel-cli generate-temp-key
```

[Telegram 群组](https://t.me/FARSPANELVPN)
