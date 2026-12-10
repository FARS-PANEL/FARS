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
    <strong>Унифицированное решение для управления прокси, устойчивое к цензуре</strong>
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

## 📋 Содержание

> **Быстрая навигация** - Перейдите к любому разделу ниже

-   [📖 Обзор](#-обзор)
    -   [🤔 Зачем использовать FARS PANEL?](#-зачем-использовать-fars-panel)
        -   [✨ Функции](#-функции)
-   [🚀 Руководство по установке](#-руководство-по-установке)

---

# 📖 Обзор

> **Что такое FARS PANEL?**

FARS PANEL — это мощный инструмент управления прокси-серверами, который предлагает интуитивно понятный и эффективный интерфейс для работы с сотнями прокси-аккаунтов. Построенный на Python и React.js, он сочетает производительность, масштабируемость и простоту использования для упрощения управления прокси в больших масштабах. Он поддерживает и [Xray-core](https://github.com/XTLS/Xray-core), и [WireGuard](https://www.wireguard.com/) для максимальной производительности.

---

## 🤔 Зачем использовать FARS PANEL?

> **Простой, Мощный, Надежный**

FARS PANEL — это удобный, многофункциональный и надежный инструмент управления прокси-серверами. Он позволяет создавать и управлять несколькими прокси для ваших пользователей без необходимости сложной настройки. С помощью встроенного веб-интерфейса вы можете легко отслеживать активность, изменять настройки и контролировать ограничения доступа пользователей — все из одного удобного панели управления.

---

### ✨ Функции

<div align="left">

**🌐 Веб-интерфейс и API**
- Встроенная панель управления **Web UI**
- Полностью функциональный бэкенд **REST API**
- Поддержка **Multi-Node** для распределения инфраструктуры

**🔐 Протоколы и безопасность**
- Поддержка **Vmess**, **VLESS**, **Trojan**, **Shadowsocks**, **WireGuard** и **Hysteria2**
- Поддержка **TLS** и **REALITY**
- **Мультипротокол** для одного пользователя

**👥 Управление пользователями**
- **Мультипользователь** на одном inbound
- **Мультиinbound** на **одном порту** (поддержка fallbacks)
- Ограничения по **трафику** и **сроку действия**
- **Периодические** ограничения трафика (ежедневно, еженедельно и т.д.)
- Ограничения **HWID/устройств** для контроля доступа по оборудованию

**🔗 Подписки и обмен**
- **Ссылка подписки** совместимая с **V2ray**, **Clash** и **ClashMeta**
- Автоматический генератор **ссылок для обмена** и **QR-кодов**
- Мониторинг системы и **статистика трафика**

**🛠️ Инструменты и настройка**
- Настраиваемая конфигурация xray
- Встроенный **Telegram Bot**
- **Интерфейс командной строки (CLI)**
- Поддержка **многоязычности**
- Поддержка **множественных администраторов** с **RBAC** для детальных прав и ограниченных областей доступа

</div>

---

# 🚀 Руководство по установке

### Быстрая установка

На сервере Linux выполните команду для нужной базы данных. Установщик при необходимости устанавливает Docker, собирает интерфейс и запускает панель и базу данных.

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

Если вы скачали полный архив, распакуйте его и выполните команду из каталога проекта. Для выбора другой базы замените её имя.

```bash
sudo bash ./install.sh install --database sqlite
```

Настройки хранятся в `/opt/fars-panel/.env`, данные — в томах Docker. Эти команды выводят журнал и создают одноразовый ключ владельца.

```bash
sudo /opt/fars-panel/compose.sh logs -f fars-panel
sudo /opt/fars-panel/compose.sh exec fars-panel fars-panel-cli generate-temp-key
```

### Меню управления в терминале

После установки команда `sudo fars-panel` открывает меню управления. В нём можно проверить статус, запустить, остановить или перезапустить панель, просмотреть журнал и создать ключ владельца.

Если панель установлена предыдущей версией установщика, выполните эту команду из нового архива, чтобы добавить меню без перезапуска панели.

```bash
sudo bash ./install.sh repair-menu
```

При ручной установке Docker Compose команда `repair-menu` определяет проект и файлы Compose по контейнеру панели. Если проектов несколько, выберите нужный командой `sudo env FARS_COMPOSE_PROJECT=NAME fars-panel`. Резервное копирование, восстановление, обновление и автоматическое удаление требуют метаданных установщика.

Полный список команд доступен через `sudo fars-panel help`. Команда `tui` открывает то же меню.

```bash
sudo fars-panel status
sudo fars-panel restart --no-logs
sudo fars-panel logs --no-follow
sudo fars-panel backup
sudo fars-panel restore /path/to/backup.zip --check
sudo fars-panel backup-service enable '0 3 * * *'
```

Для согласованного снимка резервное копирование ненадолго останавливает службы. ZIP содержит данные и конфиденциальные настройки установки. `restore --check` только проверяет архив. На пустом сервере используйте `--fresh`. Восстанавливайте архив FARS PANEL на той же СУБД и архитектуре процессора.

Для резервных копий по расписанию требуется cron. По умолчанию файлы сохраняются локально. Чтобы отправлять их в Telegram, укажите `BOT_TOKEN` и `CHAT_ID` в файле `/opt/fars-panel/.backup-telegram.env` с правами 600.

Панель доступна на порту 8000 локального интерфейса сервера. Настройте перенаправление SSH и откройте `http://127.0.0.1:8000/dashboard/`. Для публичного доступа настройте обратный прокси HTTPS.

```bash
ssh -L 8000:127.0.0.1:8000 user@server
```

### Терминал сервера

Терминал находится под разделом узлов. После установки локального сокета владелец входит в ограниченную учётную запись хоста.

[Host terminal installation](deploy/terminal/README.md)

[Коэффициенты трафика и установка совместимого узла](deploy/inbound-usage/README.md)

[Группа в Telegram](https://t.me/FARSPANELVPN)
