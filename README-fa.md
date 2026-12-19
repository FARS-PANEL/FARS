### نصب تک‌خطی پنل

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ install --database mysql
```

### نصب تک‌خطی نود

```bash
sudo bash -c "$(curl -fsSL https://raw.githubusercontent.com/FARS-PANEL/FARS/main/install.sh)" @ node
```

> FARS PANEL 1.3.2 · نصب تازه از پوشهٔ استخراج‌شده · `sudo bash ./install.sh install --database mysql`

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
    <strong>راه‌حل یکپارچه و مقاوم در برابر سانسور برای مدیریت پروکسی</strong>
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

## 📋 فهرست مطالب

> **ناوبری سریع** - به هر بخش زیر پرش کنید

-   [📖 بررسی اجمالی](#-بررسی-اجمالی)
    -   [🤔 چرا از FARS PANEL استفاده کنیم؟](#-چرا-از-fars-panel-استفاده-کنیم)
        -   [✨ ویژگی‌ها](#-ویژگیها)
-   [🚀 راهنمای نصب](#-راهنمای-نصب)

---

# 📖 بررسی اجمالی

> **FARS PANEL چیست؟**

FARS PANEL یک ابزار قدرتمند مدیریت پروکسی است که رابط کاربری بصری و کارآمدی برای مدیریت صدها حساب پروکسی ارائه می‌دهد. این ابزار با Python و React.js ساخته شده و عملکرد، مقیاس‌پذیری و سهولت استفاده را برای ساده‌سازی مدیریت پروکسی در مقیاس بزرگ ترکیب می‌کند. این ابزار هم از [Xray-core](https://github.com/XTLS/Xray-core) و هم از [WireGuard](https://www.wireguard.com/) برای حداکثر عملکرد پشتیبانی می‌کند.

---

## 🤔 چرا از FARS PANEL استفاده کنیم؟

> **ساده، قدرتمند، قابل اعتماد**

FARS PANEL یک ابزار مدیریت پروکسی کاربرپسند، غنی از ویژگی و قابل اعتماد است. این ابزار به شما امکان ایجاد و مدیریت چندین پروکسی برای کاربران بدون نیاز به پیکربندی پیچیده را می‌دهد. با رابط کاربری وب داخلی آن، می‌توانید به راحتی فعالیت‌ها را نظارت کنید، تنظیمات را تغییر دهید و محدودیت‌های دسترسی کاربران را کنترل کنید — همه از یک داشبورد مناسب.

---

### ✨ ویژگی‌ها

<div align="right">

**🌐 رابط کاربری وب و API**
- داشبورد **Web UI** داخلی
- بک‌اند کاملاً **REST API**
- پشتیبانی از **Multi-Node** برای توزیع زیرساخت

**🔐 پروتکل‌ها و امنیت**
- پشتیبانی از **Vmess**، **VLESS**، **Trojan**، **Shadowsocks**، **WireGuard** و **Hysteria2**
- پشتیبانی از **TLS** و **REALITY**
- **چند پروتکل** برای یک کاربر

**👥 مدیریت کاربران**
- **چند کاربر** روی یک inbound
- **چند inbound** روی **یک پورت** (پشتیبانی از fallbacks)
- محدودیت‌های **ترافیک** و **تاریخ انقضا**
- محدودیت ترافیک **دوره‌ای** (روزانه، هفتگی و غیره)
- محدودیت **HWID/دستگاه** برای کنترل دسترسی مبتنی بر سخت‌افزار

**🔗 اشتراک‌ها و اشتراک‌گذاری**
- **لینک اشتراک** سازگار با **V2ray**، **Clash** و **ClashMeta**
- تولیدکننده خودکار **لینک اشتراک** و **QRcode**
- نظارت بر سیستم و **آمار ترافیک**

**🛠️ ابزارها و سفارشی‌سازی**
- پیکربندی قابل تنظیم xray
- **ربات تلگرام** یکپارچه
- **رابط خط فرمان (CLI)**
- پشتیبانی از **چند زبان**
- پشتیبانی از **چند ادمین** با **RBAC** برای دسترسی‌های دقیق و محدوده‌بندی‌شده

</div>

---

# 🚀 راهنمای نصب

### نصب آسان

روی سرور لینوکسی، فقط دستور پایگاه دادهٔ دلخواهت را اجرا کن. نصب‌کننده Docker را در صورت نیاز آماده می‌کند و داشبورد و پایگاه داده را راه می‌اندازد.

**MySQL**

```bash
sudo bash ./install.sh install --database mysql
```

اگر بستهٔ کامل را دانلود کرده‌ای، آن را استخراج کن و از پوشهٔ پروژه دستور زیر را اجرا کن. برای انتخاب پایگاه دادهٔ دیگر، نام آن را جایگزین کن.

```bash
sudo bash ./install.sh install --database mysql
```

تنظیمات در `/opt/fars-panel/.env` و داده‌ها در Volumeهای Docker نگه‌داری می‌شوند. برای مشاهدهٔ لاگ و ساخت کلید یک‌بارمصرف مالک، دستورهای زیر را اجرا کن.

```bash
sudo /opt/fars-panel/compose.sh logs -f fars-panel
sudo /opt/fars-panel/compose.sh exec fars-panel fars-panel-cli generate-temp-key
```

### منوی مدیریت در ترمینال

بعد از نصب، با `sudo fars-panel` منوی مدیریت باز می‌شود. از منو می‌توانی وضعیت سرویس را ببینی، پنل را اجرا، متوقف یا بازراه‌اندازی کنی، لاگ‌ها را بخوانی و کلید مالک بسازی.

اگر نسخهٔ قبلی با نصب‌کنندهٔ FARS PANEL نصب شده، از داخل پوشهٔ بستهٔ جدید دستور زیر را اجرا کن تا منو بدون راه‌اندازی مجدد پنل نصب شود.

```bash
sudo bash ./install.sh repair-menu
```

در نصب دستی Docker Compose، فرمان `repair-menu` نام پروژه و مسیر فایل‌های Compose را از کانتینر پنل پیدا می‌کند. اگر بیش از یک پروژه وجود دارد، با `sudo env FARS_COMPOSE_PROJECT=NAME fars-panel` پروژه را انتخاب کن. فرمان‌های سرویس در نصب دستی هم کار می‌کنند. عملیات پشتیبان‌گیری و بازیابی، به‌روزرسانی و حذف خودکار به اطلاعات نصب خودکار نیاز دارند.

فهرست کامل فرمان‌ها با `sudo fars-panel help` باز می‌شود. `tui` هم همان منوی ترمینال را باز می‌کند.

```bash
sudo fars-panel status
sudo fars-panel restart --no-logs
sudo fars-panel logs --no-follow
sudo fars-panel backup
sudo fars-panel restore /path/to/backup.zip --check
sudo fars-panel backup-service enable '0 3 * * *'
```

برای بازیابی SQL، ZIP، گواهی و انتقال از پاسارگارد [راهنمای بازیابی](RECOVERY-fa.md) را ببینید. نسخهٔ کامل حاوی داده‌های محرمانه است. پیش از ارسال به تلگرام از خصوصی بودن مقصد مطمئن شوید.

پشتیبان‌گیری زمان‌بندی‌شده به cron نیاز دارد. به‌صورت پیش‌فرض فایل محلی می‌ماند. برای ارسال اختیاری به تلگرام، `BOT_TOKEN` و `CHAT_ID` را در فایل `/opt/fars-panel/.backup-telegram.env` با دسترسی ۶۰۰ تنظیم کن.

داشبورد روی پورت ۸۰۰۰ خود سرور در دسترس است. از کامپیوتر خودت با SSH پورت را منتقل کن و سپس `http://127.0.0.1:8000/dashboard/` را باز کن. برای دسترسی عمومی یک پراکسی HTTPS تنظیم کن.

```bash
ssh -L 8000:127.0.0.1:8000 user@server
```

### ترمینال سرور

گزینهٔ «ترمینال» زیر «گره‌ها» قرار دارد. پس از نصب سوکت محلی، نشست مالک پنل دسترسی به حساب محدود میزبان را فراهم می‌کند.

[Host terminal installation](deploy/terminal/README.md)

[راهنمای راه‌اندازی phpMyAdmin برای MySQL](deploy/phpmyadmin/README.md)

[راهنمای ضریب مصرف و نصب نود سازگار](deploy/inbound-usage/README.md)

در بخش «مدیران»، مالک پنل می‌تواند هنگام ایجاد یا ویرایش یک مدیر، گزینهٔ «دسترسی ایجاد و مدیریت مدیر زیرمجموعه» را فعال کند. مدیرِ دارای این دسترسی فقط زیرمجموعه‌های مستقیم خودش را مدیریت می‌کند. اگر سهمیهٔ مدیر بالادست محدود است، مجموع سهمیه‌های اختصاص‌یافته به زیرمجموعه‌ها نمی‌تواند از سقف آن بیشتر شود. ساختار دیتابیس در شروع عادی نسخهٔ جدید به‌روزرسانی می‌شود.

برای مدیران غیرمالک می‌توانید «مدت اعتبار مدیر» را به روز تعیین کنید. مدت از زمان ذخیرهٔ مقدار جدید شروع می‌شود و کادر خالی یا مقدار صفر به‌معنی اعتبار نامحدود است. پس از پایان اعتبار، ورود و دسترسی مدیریتی حساب مسدود می‌شود و سرویس کاربرانش به وضعیت قبلی ادامه می‌دهد.

[گروه تلگرام](https://t.me/FARSPANELVPN)

### نصب و به‌روزرسانی با بستهٔ محلی

ZIP کامل را استخراج کنید. برای نصب تازه، داخل پوشه‌ای که `install.sh` در آن است اجرا کنید:

```bash
sudo bash install.sh install --database mysql
```

برای به‌روزرسانی پنل موجود از همان پوشه اجرا کنید:

```bash
sudo bash ./fars-panel update --from "$PWD"
sudo bash ./fars-panel install-script
```

سورس پنل از بستهٔ محلی خوانده می‌شود. در صورت نیاز، مرحلهٔ ساخت وابستگی‌ها
و ایمیج‌ها را از رجیستری‌های مربوط دریافت می‌کند. سرور برای مواردی که در
کش موجود نیستند به اینترنت نیاز دارد.


### نصب نود فارس پنل

بستهٔ کامل Release را روی سرور نود استخراج کنید. از داخل پوشه‌ای که
`install-node.sh` و `deploy/fars-node` را دارد، اجرا کنید:

```bash
sudo bash install.sh node
```

نصب‌کننده ایمیج نود را از سورس داخل بسته می‌سازد. روی سرور پنل گزینهٔ
**Install node** نیز همین فایل را اجرا می‌کند. بعد از ساخت نود، گواهی و کلید
API را از مسیرهای اعلام‌شده بردارید و در بخش **Nodes** با نوع gRPC ثبت کنید.
