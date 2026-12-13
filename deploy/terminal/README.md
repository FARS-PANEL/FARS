# ترمینال داخلی میزبان

این گزینه برای سرور لینوکسی دارای systemd و Docker معمولی آماده شده است. مالک پنل و مدیر دارای مجوز ترمینال می‌توانند با نشست فعلی‌شان وصل شوند. حساب ترمینال `fars-terminal` روی خود میزبان اجرا می‌شود و دسترسی root یا sudo ندارد. نصب استاندارد روی میزبان سازگار ترمینال را فعال می‌کند. در نصب دستی باید سرویس میزبان را راه‌اندازی کنید.

۱. از پوشهٔ نسخهٔ جدید، سوکت را روی **خود میزبان** نصب کن.

```bash
sudo bash deploy/terminal/install.sh
```

۲. ابتدا سورس نسخهٔ جدید را در مسیر ساخت پروژهٔ فعلی به‌روز کن و فایل تنظیمات موجود را حفظ کن. در دستور Compose **همان پروژهٔ فعلی**، فایل `deploy/terminal/compose.yml` را به انتهای فایل‌های Compose اضافه کن و کانتینر پنل را یک‌بار بازسازی کن. برای نصب مدیریت‌شده با همان لانچر پروژه، نمونهٔ دستور این است.

```bash
sudo /opt/fars-panel/compose.sh -f /absolute/path/to/deploy/terminal/compose.yml up -d --build fars-panel
```

برای پروژهٔ دستی، همان نام پروژه، مسیر پروژه و فایل‌های Compose قبلی را در فرمان حفظ کن. فایل ترمینال را بعد از فایل‌های قبلی با `-f` اضافه کن. سوکت روی شبکه باز نمی‌شود. اتصال مرورگر به داشبورد باید HTTPS باشد، یا از localhost استفاده شود. اگر پراکسی داری، مسیر `/api/system/terminal/connect` باید WebSocket را عبور بدهد و هدر Host اصلی را حفظ کند.

پس از بازسازی، «ترمینال» را در پنل باز کن و «اتصال به ترمینال» را بزن. برای خاموش کردن، فایل تکمیلی Compose را بردار و کانتینر را دوباره ایجاد کن.

The standard installer and managed update provision the terminal on Linux hosts with systemd,
local rootful Docker without user namespace remapping, and system Python 3.
Access is available to the owner and can be granted separately to other roles
using **Admin Roles → Server tools → Host terminal**. All terminal sessions use
the same unprivileged host account, including its shared home directory.

If a reverse proxy rewrites Host, set `FARS_HOST_TERMINAL_ORIGIN=https://panel.example.com` in the panel .env to the exact public HTTPS origin and recreate the panel container. The proxy must forward WebSocket upgrade requests.


When a proxy does not support WebSocket upgrades, the dashboard retries on the same origin using authenticated HTTPS requests. This fallback requires the default single panel worker. It uses the same restricted host account and permission as the WebSocket terminal.

## Owner root access

Explicitly opt in from a trusted root shell with `sudo bash deploy/terminal/install.sh --enable-root`. The panel container needs the existing terminal socket-directory mount. Only the panel owner is routed to the root socket. Administrators with ordinary terminal permission use the restricted account. Turning on the root socket gives software with root access inside the panel container a route to host root. Disable new root connections with `sudo systemctl disable --now fars-terminal-root.socket`.
