(()=>{const s=document.createElement('style');s.textContent='[data-sidebar=content]>.master-entry,[data-sidebar=content]>[data-farsai]{display:flex!important;align-items:center!important;justify-content:flex-start!important;box-sizing:border-box!important;flex:none!important;gap:9px!important;margin:0 1px!important;padding:4px 6px!important;height:34px!important;min-height:34px!important;color:inherit!important;background:transparent!important;box-shadow:none!important;border:none!important;border-radius:9px!important;cursor:pointer!important;font:inherit!important;font-size:13px!important;font-weight:400!important;white-space:nowrap!important;line-height:20px!important}\n[data-sidebar=content]>.master-entry{margin-top:8px!important}\n[data-sidebar=content]>[data-farsai]{margin-top:0!important}\n[data-sidebar=content]>.master-entry:is(:hover,:focus-visible),[data-sidebar=content]>[data-farsai]:is(:hover,:focus-visible){background:rgba(95,134,221,.18)!important}\n[data-sidebar=content]>.master-entry+*,[data-sidebar=content]>[data-farsai]+*{margin-block-start:2px}\n';document.head.append(s)})();
(()=>{
const farsFa=()=>/^fa/i.test(localStorage.getItem('i18nextLng')||document.documentElement.lang||(document.documentElement.dir==='rtl'?'fa':'en'));

const dialog=document.createElement('dialog')
dialog.className='master-license-dialog'
dialog.setAttribute('aria-label','FARS PANEL Premium')
dialog.style.cssText='padding:0;margin:auto;max-height:92dvh;border:0;border-radius:23px;background:transparent;overflow:hidden;width:min(94vw,440px);box-shadow:0 30px 80px #0008'
const host=document.createElement('div')
dialog.append(host)
document.body.append(dialog)
const root=host.attachShadow({mode:'closed'})
const $=s=>root.querySelector(s)
const paths={spark:'M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z',x:'M6 6l12 12M18 6L6 18',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21c1-8 15-8 16 0',plus:'M12 5v14M5 12h14',refresh:'M20 12a8 8 0 1 1-2.6-5.9M20 4v4h-4',copy:'M9 9h11v11H9zM5 15V5h10',renew:'M3 5h18v16H3zM8 3v4M16 3v4M3 10h18M12 14v4M10 16h4',toggle:'M8 5v14M16 5v14',play:'M7 4l13 8-13 8z',link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',reset:'M5 11h14v10H5zM8 11V8a4 4 0 0 1 7.5-2',delete:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',check:'M4 12l5 5L20 6',key:'M14 10a5 5 0 1 0 0-.1M14 10L4 20m2-2 2 2m1-5 2 2',shield:'M12 3l8 3v6q0 6-8 10-8-4-8-10V6zM9 12l2 2 4-5'}
const ic=k=>'<svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='spark'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
root.innerHTML=`<style>
*{box-sizing:border-box} [hidden]{display:none!important}
.wrap{--line:#223a6b;--mu:#a4b8da;--in:#090f21;--btn:#15244a;--green:#57e4b7;--amber:#fbd66a;--red:#ff90a4;--card:linear-gradient(155deg,#142244,#0a1123);font:13px/1.65 system-ui,Tahoma,sans-serif;color:#eef3fc;background:linear-gradient(170deg,#0f1a36,#080e22);border:1px solid var(--line);border-radius:23px;max-height:92dvh;display:flex;flex-direction:column;overflow:hidden}
:host-context(html:not(.dark)) .wrap{--line:#cfdbef;--in:#f1f6ff;--btn:#edf3ff;--mu:#506488;--card:linear-gradient(155deg,#fff,#f4f8ff);--green:#087455;--amber:#925300;--red:#be2041;background:#edf3ff;color:#152746}
button,input{font:inherit;color:inherit;border:1px solid var(--line);border-radius:11px;background:var(--btn);min-width:0}
button,.flex{display:flex;align-items:center;gap:6px}button{justify-content:center;cursor:pointer;padding:7px 10px;white-space:nowrap}button:hover{border-color:#609fff}button:disabled{opacity:.55;cursor:wait}svg{flex:none}
:focus-visible{outline:2px solid #609fff;outline-offset:1px}h2,h3,h4,p{margin:0}h3,h4{font-size:15px}h2{font-size:16px;letter-spacing:.3px}
header{margin:12px 12px 0;padding:14px;color:#fff;display:flex;gap:11px;align-items:center;border-radius:18px;border:1px solid #395c9d;background:radial-gradient(90% 200% at 100% 0%,#6366f177,transparent 65%),radial-gradient(80% 180% at 0% 100%,#22d3ee40,transparent 65%),#10204a}
header small{color:#c6dbff;font-size:12px}.logo,.av{display:grid;place-items:center;flex:none;width:43px;height:43px;border-radius:14px;background:linear-gradient(135deg,#367bff,#8639ec);box-shadow:0 0 18px #6666ff70;color:white;font-weight:bold}.logo svg{width:24px;height:24px}
#close{background:#ffffff12;border:1px solid #ffffff30;width:38px;height:38px;margin-inline-start:auto}
.body{padding:12px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.stats,.two,.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-bottom:12px}
.stats div,.meta div,.inl,.made{border-radius:13px;background:var(--in);border:1px solid var(--line);padding:8px;min-width:0}
.stats div{text-align:center;padding:7px 1px}.stats b,small{display:block}.stats b{font-size:19px}small,label{color:var(--mu);font-size:11.5px}.stats small{font-size:10.5px}
.active,.ok{--c:var(--green)}.suspended,.warn{--c:var(--amber)}.expired,.danger{--c:var(--red)}
.stats i{display:inline-block;background:var(--c);height:7px;width:7px;border-radius:50%;margin-inline-end:4px}
.card,article{position:relative;background:var(--card);border-radius:18px;border:1px solid var(--line);padding:14px;margin-bottom:11px;box-shadow:inset 0 1px #98baff20;min-width:0}
article{overflow:hidden}article:before{content:'';position:absolute;inset-block:0;inset-inline-start:0;background:var(--c);width:4px;box-shadow:0 0 14px var(--c)}
label{display:block;margin:10px 0 5px;font-size:12.5px}input{width:100%;padding:0 11px;background:var(--in);height:44px;font-size:14px}
.field{position:relative}.field svg{position:absolute;top:14px;inset-inline-start:12px;color:var(--mu)}.field input{padding-inline-start:39px}
.two,.meta{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.step{display:grid;grid-template-columns:36px 1fr 36px;background:var(--in);border-radius:12px;border:1px solid var(--line);overflow:hidden}.step button,.step input{border:0;border-radius:0;text-align:center;padding:0;font-size:16px}.step button{font-size:19px}
input[type=number]{appearance:textfield}input::-webkit-inner-spin-button{appearance:none}
.chips,.actions,.line{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.chips{margin:9px 0 12px}.chips button,.chip{font-size:12px;border-radius:99px;background:var(--in);padding:5px 10px;color:var(--mu)}button[aria-pressed=true]{background:#3562bc;color:white;border-color:#76baff}
.go{position:relative;overflow:hidden;border:0;width:100%;min-height:48px;color:white;font-weight:700;font-size:15px;border-radius:14px;background:linear-gradient(125deg,#2563eb,#7c3aed);box-shadow:0 6px 16px #454dd848,inset 0 1px #ffffff50}
.go:after{content:'';position:absolute;inset-block:0;left:0;width:30%;background:linear-gradient(100deg,transparent,#ffffff65,transparent);animation:shine 3.4s infinite;pointer-events:none}
@keyframes shine{0%{transform:translateX(-160%) skewX(-20deg)}45%,100%{transform:translateX(430%) skewX(-20deg)}}
.line{justify-content:space-between}.av{background:linear-gradient(135deg,#6366f1,#ec4899);width:39px;height:39px;box-shadow:none}.badge{color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent);border:1px solid color-mix(in srgb,var(--c) 45%,transparent);padding:3px 10px;border-radius:99px;font-size:12px;margin-inline-start:auto;flex:none}
.meta{margin:12px 0}.meta b{font-size:14px}.bar,.dots{margin-top:7px;height:6px;display:flex;gap:4px}.bar,.dots i{border-radius:4px;background:var(--btn);overflow:hidden}.bar i{background:linear-gradient(90deg,#22d3ee,#3b82f6)}.dots i{width:15px}.dots i:not(.on){background:var(--line)}.dots .on{background:#20c899}
.actions button{font-size:12px;padding:8px 10px}.ok,.warn,.danger{color:var(--c);border-color:color-mix(in srgb,var(--c) 45%,transparent)}
.inl,.made{margin-top:10px}.inl input{width:78px;height:36px;text-align:center}.inl p{margin-bottom:8px}.made{border-color:var(--green)}.made b{color:var(--green)}.made input{height:36px;font:12px monospace}
h4,.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cut{min-width:0}
output{color:var(--red);display:block;text-align:center}#toast{position:absolute;bottom:15px;left:50%;transform:translateX(-50%);border-radius:12px;background:#1a3061;color:#fff;max-width:90%;width:max-content;padding:9px 15px;z-index:5}#toast:empty{display:none}
@media(min-width:850px){.actions button{padding:8px 6px;gap:4px}.mother .columns{display:grid;grid-template-columns:340px minmax(0,1fr);gap:14px;align-items:start}.mother .card{position:sticky;top:0}.stats b{font-size:22px}}
@media(max-width:390px){header{padding:10px;gap:7px}h2{font-size:14px}.logo{width:35px;height:35px}.card,article{padding:11px}.chips button{font-size:11px;padding:5px 7px}.step{grid-template-columns:29px 1fr 29px}.actions button{padding:7px}.body{padding:10px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
@media(max-width:410px){.wrap .stats{grid-template-columns:repeat(2,minmax(0,1fr))}.wrap .body{padding:8px}.wrap header{flex-wrap:wrap}}.wrap{box-sizing:border-box;height:100%!important;max-height:100%!important;border:0!important;border-radius:0!important;padding-inline:max(0px,calc((100% - 1440px)/2))}.body{flex:1;min-height:0}header{flex:none}:host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}.wrap{background-color:#070b16}:host-context(html:not(.dark)) .wrap{background-color:#edf3ff}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}.wrap{background-color:#070b16}:host-context(html:not(.dark)) .wrap{background-color:#edf3ff}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}.wrap{background-color:#070b16}:host-context(html:not(.dark)) .wrap{background-color:#edf3ff}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}@media(max-height:720px){.mother .card{position:static}}.wrap :is(.body,.card,.stats>div){min-width:0;overflow-wrap:anywhere}#features{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:10px;margin-top:12px}
#features section{background:var(--in);border:1px solid var(--line);border-block-start:3px solid var(--tone);border-radius:14px;padding:10px 12px;min-width:0}
#features h4{font-size:13px;margin:0 0 5px}
.benefit{display:flex;align-items:flex-start;gap:8px;padding:7px 0;overflow-wrap:anywhere}
.benefit+.benefit{border-top:1px solid var(--line)}
.benefit span{display:flex;color:var(--tone);flex:none;margin-top:3px}
.benefit svg{width:15px;height:15px}
.benefit bdi{font-weight:600}
.benefit small{margin-top:2px;line-height:1.6}
#features .benefit{position:relative;align-items:flex-start}
#features .benefit>div{flex:1;min-width:0}
#features .benefit em{display:inline-block;font:600 10px/1.7 system-ui;padding:0 6px;color:#6842a2;background:#efe4ff;border-radius:9px}
:host-context(.dark) #features .benefit em{color:#dacbff;background:#35275b}
#features.free7 .benefit>*{opacity:.62}
#features.free7 .benefit::before{content:'';position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);z-index:3;display:block;width:24px;height:24px;border-radius:50%;pointer-events:none;background:var(--p7lock,#6244a8) center/15px 15px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' stroke='white' fill='none' stroke-width='2' stroke-linecap='round'%3E%3Crect x='5' y='10' width='14' height='11' rx='2'/%3E%3Cpath d='M8 10V7a4 4 0 0 1 8 0v3M12 14v3'/%3E%3C/svg%3E");box-shadow:0 2px 6px #0003}
</style><div class="wrap" dir="rtl"><header><img src="/statics/favicon/fars.svg?v=gated7" alt="" width="44" height="44" style="display:block;flex:none;object-fit:contain;direction:ltr"><div><h2 dir="ltr">FARS PANEL Premium</h2><small id="subtitle"></small></div><button id="close" aria-label="${farsFa()?'بستن':'Close'}">${ic('x')}</button></header><div class="body"></div><div id="toast" role="status"></div></div>`
const style=document.createElement('style')
style.textContent='.master-license-dialog::backdrop{background:#03060ebb;backdrop-filter:blur(5px)}'
document.head.append(style)
let timeout
function toast(text){$('#toast').textContent=text;clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').textContent='',2500)}
$('#close').onclick=()=>dialog.close()
const nf=n=>Number(n).toLocaleString((farsFa()?'fa-IR':'en-US'))
const date=n=>new Date(n*1000).toLocaleDateString((farsFa()?'fa-IR-u-ca-persian':'en-GB'),{year:'numeric',month:'2-digit',day:'2-digit'})
const doc=document.documentElement
const token=()=>localStorage.getItem('token')||''
const fa=farsFa
const tr=(a,b)=>fa()?a:b
let last='',owner=false,seq=0,sending=false
$('.body').innerHTML=`<div class="card" style="text-align:center"><div class="logo" style="margin:2px auto 10px">${ic('shield')}</div><h3 id="state"></h3><small id="desc"></small><div class="meta" hidden></div></div><div class="card" id="benefits"><h3></h3><div id="features"></div></div>
<form class="card" hidden><label for="key"></label><div class="field">${ic('key')}<input id="key" dir="ltr" type="password" placeholder="FARS-…" autocomplete="off" minlength="10" maxlength="100" required style="padding-inline:40px"></div><button style="margin-top:12px" class="go"></button></form>
<button id="reload" style="margin:auto"></button>`
$('#benefits').before($('form'))
const key=$('#key')
let shown
new MutationObserver(()=>{if(shown)display(shown)}).observe(doc,{attributes:true,attributeFilter:['lang','dir']})
function display(data){
 shown=data
 const active=data.state==='active'
 owner=!!data.owner
 doc.dataset.premium=active?'yes':'no'
 const color=localStorage.getItem('fars.surface')
 if(!active)delete doc.dataset.surfaceColor
 else if(color&&/^(blue|violet|teal|amber|rose|aurora|lagoon|sunset)$/.test(color))doc.dataset.surfaceColor=color
 $('.wrap').dir=fa()?'rtl':'ltr'
 $('#subtitle').textContent=tr('وضعیت اشتراک و فعال‌سازی','Subscription & activation')
 $('#state').textContent=active?tr('پریمیوم فعال است','Premium active'):tr('نسخه رایگان','Free edition')
 $('#state').style.color=active?'var(--green)':'inherit'
 const msgs={active:tr('همه امکانات پریمیوم در دسترس است.','All Premium features are available.'),inactive:tr('برای ارتقا کلید لایسنس را وارد کنید.','Enter your license key to upgrade.'),invalid:tr('کلید نامعتبر است.','Invalid key.'),full:tr('ظرفیت نصب تکمیل است.','Installation limit reached.'),suspended:tr('لایسنس تعلیق شده است.','License suspended.'),expired:tr('اعتبار تمام شده است.','License expired.'),unconfigured:tr('آدرس سرویس لایسنس در دسترس نیست.','License service is not configured.')}
 $('#desc').textContent=msgs[data.state]||tr('ارتباط برقرار نشد. دوباره تلاش کنید.','Service unavailable. Please retry.')
 const days=Math.max(0,Math.ceil((data.expires*1000-Date.now())/86400000))
 $('.meta').hidden=!active||!data.expires
 if(active&&data.expires){
 const f=n=>fa()?nf(n):Number(n).toLocaleString('en')
 $('.meta').innerHTML='<div><small>'+tr('تاریخ انقضا','Expires')+'</small><b>'+(fa()?date(data.expires):new Date(data.expires*1000).toLocaleDateString('en-US'))+'</b><small>'+f(days)+tr(' روز مانده',' days left')+'</small></div><div><small>'+tr('تعداد نصب','Installations')+'</small><b>'+f(data.used)+tr(' از ',' of ')+f(data.installs)+'</b><section class="bar"><i style="width:'+Math.min(100,data.used/data.installs*100)+'%"></i></section></div>'
 }
 $('#benefits h3').textContent=tr('امکانات پریمیوم','Premium features')
 const groups=[
  [tr('امنیت حساب','Account security'),'#239ee8',[
   [tr('مدیریت دستگاه‌ها','Device management'),tr('مشاهدهٔ نشست‌ها و آی‌پی‌ها، خروج تکی یا گروهی، هشدار ورود و تنظیم مهلت بی‌فعالیتی','Review sessions and IPs, sign out one or all other devices, set login alerts and idle timeout')],
   [tr('ورود با اثر انگشت یا کلید عبور','Fingerprint or passkey'),tr('ورود بدون رمز با اثر انگشت، Face ID یا Windows Hello و مدیریت چند کلید','Passwordless sign-in with fingerprint, Face ID or Windows Hello. Add and remove multiple passkeys.')]]],
  [tr('دامنه و برنامه','Domains & app'),'#16b8c5',[
   [tr('دامنه من','My Domain'),tr('اتصال دامنه اختصاصی به پنل و لینک اشتراک، بررسی DNS و انتخاب پیش‌فرض','Connect custom panel and subscription domains, check DNS and choose defaults')],
   ['FARS VPN',tr('صدور و لغو رمز برنامه و کپی اطلاعات ورود کاربران توسط مالک','Owners can issue and revoke app passwords and copy sign-in details')]]],

  [tr('ابزارهای پنل','FARS Tools'),'#528af5',[
   ['FARS Smart Doctor',tr('بررسی سلامت پنل','Panel health checks')],
   ['FARS Time Machine',tr('تاریخچهٔ تغییرات','Change history')],
   ['FARS Live Monitor',tr('پایش زندهٔ پنل','Live panel activity')],
   ['Undo Center',tr('بازگردانی تغییرات قابل لغو','Reverse supported changes')]]],
  [tr('دستیار و اشتراک‌ها','Assistant & subscriptions'),'#a271ee',[
   ['FARS AI Premium',tr('دستیار پنل با کلید API خودتان','Panel assistant using your own API key')],
   ['My Subscription',tr('تنظیم زمان به‌روزرسانی، عنوان و پیام اشتراک','Customize update intervals, profile titles and announcements')],
   [tr('ربات فروش تلگرام','Telegram sales bot'),tr('مدیریت اشتراک‌ها، دانلود بکاپ و بازیابی دیتابیس ربات','Manage subscriptions, download and restore the bot database')],
   [tr('مخفی کردن مصرف','Hide usage'),tr('پنهان کردن اطلاعات مصرف در اشتراک','Hide usage details in subscriptions')]]],
  [tr('کاربران و ظاهر پنل','Users & appearance'),'#17b89e',[
   [tr('آی‌پی و دستگاه‌ها','IP and device counts'),tr('تعداد آی‌پی‌های آنلاین و دستگاه‌های ثبت‌شده','Online IPs and registered devices per user')],
   [tr('میانبرهای ادمین','Admin shortcuts'),tr('تنظیم سریع حجم و مدت اعتبار','Set quotas and expiry dates quickly')],
   [tr('تم‌های پس‌زمینه','Background themes'),tr('انتخاب رنگ و پس‌زمینهٔ پنل','Choose panel colors and backgrounds')],
   [tr('حذف تبلیغات','Ad-free panel'),tr('نمایش پنل بدون بنر تبلیغاتی','Hide advertising banners')]]],
  [tr('مسیریابی ترافیک','Traffic routing'),'#e5a331',[
   [tr('تقسیم مساوی این‌باندها','Even inbound distribution'),tr('اختصاص یک این‌باند به هر عضو گروه','Assign one inbound to each group member')],
   ['WireGuard',tr('مسیریابی از طریق خروجی وایرگارد','Route traffic through WireGuard outbounds')],
   ...['Windscribe','Hotspot Shield','Surfshark','ExpressVPN'].map(name=>[name,tr('نصب، تست و حذف مستقل','Individual installation, testing and removal')])]]
 ]
 const vpnNote=tr('نصب انتخابی، تست اتصال و حذف مستقل هر سرویس. اتصال خودکار به اشتراک جداگانه و فایل OpenVPN سازگار نیاز دارد.','Install, test and remove each provider separately. Automatic mode requires a separate provider subscription and compatible OpenVPN profile.')
 $('#features').classList.toggle('free7',!active)
 $('#features').innerHTML=groups.map(([title,tone,rows])=>'<section style="--tone:'+tone+'"><h4>'+title+'</h4>'+rows.map(([name,detail])=>'<div class="benefit"><span aria-hidden="true">'+ic(active?'check':'spark')+'</span><div><bdi>'+name+'</bdi> <em>'+tr('پریمیوم','Premium')+'</em><small>'+detail+'</small></div></div>').join('')+'</section>').join('')
 const info=document.createElement('small');info.textContent=vpnNote;$('#features').lastElementChild.append(info)
 $('form').hidden=!owner||active
 $('label').textContent=tr('کلید لایسنس','License key')
 $('.go').innerHTML=ic('key')+tr('فعال‌سازی پریمیوم','Activate Premium')
 $('#reload').innerHTML=ic('refresh')+tr('تازه‌سازی','Refresh status')
 mount()
}
async function refresh(value=''){
 if(sending)return
 const id=++seq,auth=last=token()
 if(!auth){display({state:'inactive'});dialog.close();return}
 sending=!!value
 $('.go').disabled=$('#reload').disabled=true
 if(value)$('#desc').textContent=tr('در حال بررسی…','Checking…')
 let result
 try{
  const res=await fetch('/api/premium',{method:value?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},cache:'no-store',body:value?JSON.stringify({key:value}):undefined,signal:AbortSignal.timeout(18000)})
  if(!res.ok)throw Error()
  result=await res.json()
 }catch{result={state:'offline',owner}}
 if(id!==seq)return
 sending=false
 $('.go').disabled=$('#reload').disabled=false
 if(auth!==token())return refresh()
 display(result)
}
$('form').onsubmit=e=>{e.preventDefault();const v=key.value.trim();key.value='';if(v)refresh(v)}
$('#reload').onclick=()=>refresh()
dialog.onclose=()=>{key.value=''}
function open(){
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
 setTimeout(()=>{if(!dialog.open){window.farsOpenPage(dialog,'.master-entry');refresh()}},220)
}

function mount(){
 if(!owner){document.querySelectorAll('.master-entry').forEach(b=>b.remove());return}
 for(const el of document.querySelectorAll('[data-sidebar=content]')){
  if(el.querySelector('.master-entry'))continue
  const b=document.createElement('button')
  b.type='button';b.className='master-entry'
  b.style.cssText='margin:8px 10px 2px;padding:12px 5px;box-shadow:0 6px 16px #454dd848,inset 0 1px #ffffff50;border-radius:12px;color:white;background:linear-gradient(115deg,#2563eb,#7c3aed);font:600 13px system-ui;cursor:pointer;flex:none'
  b.innerHTML='<svg aria-hidden="true" style="box-sizing:border-box;padding:4px;flex:none;border-radius:8px;background:#392b19" width="24" height="24" viewBox="0 0 24 24"><path d="M3 6l5 4 4-7 4 7 5-4-2 11H5L3 6ZM6 21h12" fill="none" stroke="#ffbf3e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg><span dir="ltr">FARS PANEL Premium</span>'
  b.onclick=open;el.prepend(b)
 }
}
let queued=false
new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{
 queued=false
 if(last!==localStorage.getItem('token'))refresh()
 else mount()
})}).observe(document.body,{childList:true,subtree:true})
refresh()
setInterval(()=>{if(!document.hidden&&token()&&!key.value)refresh()},60000)
})()

;(()=>{
const html=document.documentElement
const style=document.createElement('style')
style.textContent=`
:root{--p7word:"Premium";--p7ink:#7041b5;--p7bg:#f4eaff;--p7lock:#663fb2}
:root[lang^=fa],:root[dir=rtl]{--p7word:"پریمیوم"}
:root.dark{--p7ink:#d7c5ff;--p7bg:#322653;--p7lock:#493579}
[data-p7]{position:relative;min-width:0}
[data-p7]::after{content:var(--p7word);display:inline-flex!important;align-items:center;font:600 10px/1.6 system-ui;color:var(--p7ink)!important;background:var(--p7bg);border-radius:8px;padding:1px 5px;margin-inline-start:auto;flex:none;white-space:nowrap;letter-spacing:normal}
[data-p7][data-p7-off]>*{opacity:.52}
[data-p7][data-p7-off]::after{opacity:.78}
[data-p7][data-p7-off]::before{content:'';position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);z-index:3;display:block;width:24px;height:24px;border-radius:50%;pointer-events:none;background:var(--p7lock,#6244a8) center/15px 15px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' stroke='white' fill='none' stroke-width='2' stroke-linecap='round'%3E%3Crect x='5' y='10' width='14' height='11' rx='2'/%3E%3Cpath d='M8 10V7a4 4 0 0 1 8 0v3M12 14v3'/%3E%3C/svg%3E");box-shadow:0 2px 6px #0003}
[data-p7-preview]{display:flex;align-items:center;gap:7px;min-height:34px;padding:5px 7px;width:100%;border:0;border-radius:9px;color:inherit;background:transparent;font:inherit;font-size:13px;text-align:start;flex:none}
[data-p7-preview] b{font-size:15px;color:var(--p7ink)}
[data-p7-preview] span{overflow-wrap:anywhere}
[data-p7-suite] summary{cursor:pointer;list-style:none;padding:6px;display:flex;align-items:center;gap:7px;font-size:13px}
[data-p7-suite] button{padding-inline-start:15px}
[data-p7-suite] summary:before{content:'⌄';color:var(--p7ink)}
[data-p7-suite][open] summary:before{content:'⌃'}
[data-p7].fp-admin-quick::after,[data-p7].fars-counts::after{grid-column:1/-1;grid-row:1;justify-self:end}
html body .fp-admin-quick[data-p7],html body .fars-counts[data-p7]{display:grid!important}
html body button.fp-split[data-p7],html body [data-post137-only=privacy][data-p7]{display:flex!important}
html body .fars-counts[data-p7-off] b,html body .fars-counts[data-p7-off] strong{visibility:hidden}
[data-p7][data-tool]{gap:5px!important;font-size:12px}
[data-p7][data-tool] span{white-space:normal;line-height:1.35}
[data-p7][data-farsai] span{white-space:nowrap}
[data-p7][data-fsales] span{white-space:normal}
[data-p7].fp-split,[data-p7][data-post137-only]{flex-wrap:wrap}
[data-p7].fp-split strong,[data-p7][data-post137-only]>div:first-child{min-width:120px;flex:1}
[data-p7-admin]>div{min-width:0;flex:1}
[data-p7][data-p7-off]::before{opacity:1!important}
[data-p7][data-p7-off]{cursor:not-allowed}
[data-p7].fp-admin-quick[data-p7-off] button{opacity:.42}
[data-p7][data-p7-preview] span{font-size:12px}
[data-p7][data-p7-preview]{min-width:0;line-height:1.5}
[data-p7].fp-split::after,[data-p7][data-post137-only]::after{order:-1}
`
document.head.append(style)
let scheduled=false
function mark(el,locked){
 if(!el.hasAttribute('data-p7'))el.setAttribute('data-p7','')
 if(locked!==el.hasAttribute('data-p7-off')){
  el.toggleAttribute('data-p7-off',locked)
  if(locked){if(!el.inert){el.inert=true;el.dataset.p7Inert='1'}}
  else if(el.dataset.p7Inert){el.inert=false;delete el.dataset.p7Inert}
 }
}
function draw(){
 scheduled=false
 const paid=html.dataset.premium==='yes'
 const fa=/^fa/i.test(html.lang||localStorage.i18nextLng)
 const owner=!!document.querySelector('.master-entry')
 const free=html.dataset.premium==='no'&&!!localStorage.token
 if(!free||!owner)document.querySelectorAll('[data-p7-stub]').forEach(x=>x.remove())
 for(const el of document.querySelectorAll('[data-farsai],[data-fsales],[data-suite] [data-tool],[data-personal=sub],.fp-admin-quick,button.fp-split,.fars-counts,[data-post137-only=privacy],[data-p7-admin],[data-p7-theme]')){
  mark(el,!paid)
 }
 if(!free||!owner)return
 function stub(parent,key,name,icon,ref,after=false){
   let el=parent.querySelector('[data-p7-preview="'+key+'"]')
   if(!el){
    el=document.createElement('button');el.type='button';el.disabled=true;el.dataset.p7Preview=key;el.dataset.p7Stub=''
    el.innerHTML='<b aria-hidden="true"></b><span dir="auto"></span>'
    el.firstChild.textContent=icon
    if(ref){if(after)ref.after(el);else ref.before(el)}else parent.append(el)
    mark(el,true)
   }
   if(el.lastChild.textContent!==name)el.lastChild.textContent=name
   return el
 }
 for(const menu of document.querySelectorAll('[data-sidebar=content],.fp-pop.aspect-square')){
   const license=menu.querySelector('.master-entry')
   if(license){
    const ai=menu.querySelector('[data-farsai]')||stub(menu,'ai','FARS AI','✦',license,true)
    if(!menu.querySelector('[data-suite],[data-p7-suite]')){
     const group=document.createElement('details')
     group.dataset.p7Suite='';group.dataset.p7Stub=''
     group.innerHTML='<summary data-p7>FARS Tools</summary>'
     ;['FARS Smart Doctor','FARS Time Machine','FARS Live Monitor','Undo Center'].forEach((name,i)=>stub(group,'t'+i,name,['✚','◷','∿','↶'][i]))
     ai.after(group)
    }
   }
   const bot=menu.querySelector('a[href*="tool=domain-home"]')
   if(bot&&!menu.querySelector('[data-fsales]'))stub(menu,'bot',fa?'ربات فروش تلگرام':'Telegram sales bot','✦',bot,true)
   const notices=menu.querySelector('a[data-sidebar=menu-sub-button][href$="/notifications"]')
   if(notices&&!menu.querySelector('[data-md-entry]'))stub(menu,'domains',fa?'دامنه من':'My Domain','◎',notices.closest('li')||notices)
   if(notices&&!menu.querySelector('[data-personal=sub]'))stub(menu,'sub',fa?'اشتراک من':'My Subscription','▤',notices.closest('li')||notices)
 }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
new MutationObserver(schedule).observe(html,{subtree:true,childList:true,attributes:true,attributeFilter:['data-premium','lang','data-post137']})
schedule()
})()
