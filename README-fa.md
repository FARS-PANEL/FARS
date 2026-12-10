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

### ساخت و اجرای FARS PANEL از این فایل

داشبورد ساخته‌شده داخل آرشیو است. اگر کد را از GitHub کلون کرده‌اید، ابتدا داشبورد را با Bun بسازید:

```bash
(cd dashboard && bun install --frozen-lockfile)
./build_dashboard.sh
```

```bash
cp -n .env.example .env
docker compose up --build -d
```

[راهنمای تنظیم ضریب مصرف اینباند و نصب نود سازگار](deploy/inbound-usage/README.md)

در بخش «مدیران»، مالک پنل می‌تواند هنگام ایجاد یا ویرایش یک مدیر، گزینهٔ «دسترسی ایجاد و مدیریت مدیر زیرمجموعه» را فعال کند. مدیرِ دارای این دسترسی فقط زیرمجموعه‌های مستقیم خودش را مدیریت می‌کند. اگر سهمیهٔ مدیر بالادست محدود است، مجموع سهمیه‌های اختصاص‌یافته به زیرمجموعه‌ها نمی‌تواند از سقف آن بیشتر شود. ساختار دیتابیس در شروع عادی نسخهٔ جدید به‌روزرسانی می‌شود.

برای مدیران غیرمالک می‌توانید «مدت اعتبار مدیر» را به روز تعیین کنید. مدت از زمان ذخیرهٔ مقدار جدید شروع می‌شود و کادر خالی یا مقدار صفر به‌معنی اعتبار نامحدود است. پس از پایان اعتبار، ورود و دسترسی مدیریتی حساب مسدود می‌شود و سرویس کاربرانش به وضعیت قبلی ادامه می‌دهد.

### پس از نصب

کلید یک‌بارمصرف ساخت حساب مالک را بگیرید و آن را در صفحهٔ ورود داشبورد وارد کنید.

```bash
docker compose exec fars-panel fars-panel-cli generate-temp-key
```

[گروه تلگرام](https://t.me/FARSPANELVPN)
