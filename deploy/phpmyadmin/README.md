# phpMyAdmin داخل پنل

این سرویس اختیاری برای نصب مدیریت‌شده با MySQL است. نمایش داخل پنل به Docker Compose نسخهٔ ۲٫۲۳٫۱ یا جدیدتر نیاز دارد.

۱. برای phpMyAdmin یک زیردامنهٔ HTTPS جدا از پنل، روی همان دامنهٔ پایه، تنظیم کن. مثلاً اگر پنل روی `https://panel.example.com` است، phpMyAdmin را روی `https://db.example.com` قرار بده و به `http://127.0.0.1:8089` پراکسی کن. پراکسی باید هدر Host اصلی، `X-Forwarded-Proto: https` و هدرهای امنیتی پاسخ را حفظ کند. روی زیردامنهٔ phpMyAdmin هدر X-Frame-Options دیگری اضافه نکن.

۲. در `.env` پنل، نشانی HTTPS مربوط به phpMyAdmin را تعریف کن.

```dotenv
FARS_PHPMYADMIN_URL=https://db.example.com/
```

۳. سورس نسخهٔ جدید را در مسیر ساخت پروژه به‌روز کن و تنظیمات فعلی را نگه دار. نصب تازهٔ MySQL کلید ورود را خودکار در `.installer.env` می‌سازد. اگر قبلاً نصب کرده‌ای و کلید وجود ندارد، آن را یک‌بار بساز:

```bash
sudo bash -c 'umask 077; file=/opt/fars-panel/.installer.env; test -f "$file" && { grep -q "^FARS_PHPMYADMIN_SIGNON_KEY=" "$file" || printf "FARS_PHPMYADMIN_SIGNON_KEY=%s\n" "$(openssl rand -hex 32)" >> "$file"; }'
```

این فایل باید شامل رمز دیتابیس مدیریت‌شدهٔ فعلی و کلید باشد. فایل تکمیلی را به **همان پروژهٔ Docker Compose فعلی** اضافه کن. آدرس خود پنل را بدون مسیر در `FARS_PANEL_FRAME_ORIGIN` بده.

```bash
sudo env FARS_PANEL_FRAME_ORIGIN=https://panel.example.com \
  /opt/fars-panel/compose.sh -f /absolute/path/to/deploy/phpmyadmin/compose.yml \
  up -d --build fars-panel phpmyadmin
```

به‌جای نمونه‌ها از نشانی‌ها و مسیرهای خودت استفاده کن. می‌توانی `FARS_PANEL_FRAME_ORIGIN` را در فایل متغیرهای Compose همان پروژه ذخیره کنی. سرویس فقط به دیتابیس `database` وصل می‌شود و پورت وب فقط روی localhost باز است. در نصب دستی، اگر دیتابیس نام دیگری دارد، نام سرویس را در فایل تکمیلی تطبیق بده.

۴. با حساب مالک FARS PANEL وارد شو، در منو phpMyAdmin را باز کن و «اتصال به phpMyAdmin» را بزن. حساب مدیریت‌شدهٔ دیتابیس در سمت سرور استفاده می‌شود و نام کاربری یا رمز دیتابیس به مرورگر فرستاده نمی‌شود. مجوز اولیه ۳۰ ثانیه اعتبار دارد و یک‌بار مصرف است. نشست phpMyAdmin پس از ۱۵ دقیقه منقضی می‌شود.

این فایل تکمیلی برای حساب دیتابیس `fars_panel` تنظیم شده است و ورود بدون رمز را از طریق نشانی مستقیم ارائه نمی‌دهد. برای دیتابیس دستی باید همین حساب یا معادل سازگار آن را در سمت سرور تنظیم کنی.

## Managed installations and role access

The standard MySQL installer and managed update launch the internal phpMyAdmin service
and provisions its database accounts. Supply `FARS_PHPMYADMIN_URL` and
`FARS_PANEL_FRAME_ORIGIN` to the installer environment if the separate HTTPS
origins are already configured. The reverse proxy still needs to route the
phpMyAdmin origin to the loopback port set by `FARS_PHPMYADMIN_PORT` in
`.installer.env`. The default is 8089. When the panel itself uses 8089, the
installer assigns phpMyAdmin port 8090.

The owner has database access through the panel session. Under **Admin Roles →
Server tools**, **phpMyAdmin (read-only usage data)** grants the other role access
through the `fars_console_reader` account. This account can read panel-wide
node, user and outbound usage tables. Grant this permission only to roles
authorized to see usage across the panel. Previously issued phpMyAdmin
sessions expire within 15 minutes after access is removed.
