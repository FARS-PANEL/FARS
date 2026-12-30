(()=>{
if(window.__farsSalesFixed)return
window.__farsSalesFixed=true
const host=document.createElement('div')
document.body.append(host)
const r=host.attachShadow({mode:'open'}),q=s=>r.querySelector(s)
const fa=()=>/^fa/i.test(localStorage.getItem('i18nextLng')||document.documentElement.lang||(document.documentElement.dir==='rtl'?'fa':'en'))
const tr=(a,b)=>fa()?b:a
const logo='<img src="/statics/favicon/fars.svg?v=gated7" alt="" width="44" height="44" style="display:block;flex:none;object-fit:contain;direction:ltr">'
r.innerHTML=`<style>
*{box-sizing:border-box}dialog{pointer-events:auto;font:14px/1.8 Tahoma,system-ui,sans-serif;color:#eef6ff;background:radial-gradient(ellipse at 85% 0%,#203670,transparent 58%),#0a1329;border:1px solid #385684;width:min(94vw,490px);max-height:92dvh;border-radius:22px;padding:21px;box-shadow:0 24px 90px #0009}dialog::backdrop{background:#030918ad;backdrop-filter:blur(5px)}
header{display:flex;align-items:center;gap:12px}b{font-size:17px}small{display:block;color:#a8bedf;letter-spacing:1px}button,input{font:inherit;color:inherit;border:1px solid #344d76;background:#142448;border-radius:12px;padding:10px 14px}button{cursor:pointer}header button{margin-inline-start:auto}p{color:#c3d2ee;margin:15px 0}input{width:100%;margin:6px 0 12px;direction:ltr;background:#060f22;font-size:16px}form button{background:linear-gradient(110deg,#2167e1,#7042ec);border-color:#7188ff;font-weight:bold;width:100%}output{display:block;margin-top:12px;color:#ffd18e}button:disabled{opacity:.6}
:host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}</style><dialog><header>${logo}<div><b></b><small dir="ltr">FARS PANEL BOT</small></div><button>✕</button></header><form autocomplete="off"><p></p><label><span id="t"></span><input id="token" type="password" placeholder="BotFather" required maxlength="120" autocomplete="new-password"></label><label><span id="i"></span><input id="admin" required inputmode="numeric" placeholder="123456789" maxlength="16"></label><button></button></form><output role="status"></output></dialog>`
const glyph=(name)=>{
 const paths={
 bot:'M12 7V3h-2 M6 7h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3 M1 12v4m22-4v4M8 12v2m8-2v2m-6 3h4',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2c-6 4-6 16 0 20 6-4 6-16 0-20M2 12h20M4 6.5h16M4 17.5h16',
 refresh:'M20 6v5h-5M4 18v-5h5M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4',
 restart:'M12 2v10M7 5a9 9 0 1 0 10 0',
 pause:'M5 5h14v14H5z',resume:'M6 4l13 8-13 8z',delete:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 sales:'M2 3h3l3 13h11l3-10H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 backup:'M3 6a9 4 0 1 1 18 0 9 4 0 1 1-18 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 sub:'M10 13a5 5 0 0 1 0-7l2-2a5 5 0 1 1 7 7l-2 2M14 11a5 5 0 0 1 0 7l-2 2a5 5 0 1 1-7-7l2-2',
 panel:'M2 4h20v14H2zM12 18v3m-5 0h10',health:'M1 12h5l4-9 4 18 4-9h5',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19'}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 svg.innerHTML='<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="'+paths[name]+'"/>'
 return svg
}

const dlg=q('dialog'),out=q('output'),url='/api/sales-bot/setup'
let instance=0;let timer,state='idle',busy=false,lang='',last=0
const msg={
idle:['Ready to set up','آمادهٔ راه‌اندازی'],offline:['Bot service is unavailable on the server.','سرویس ربات روی سرور آماده نیست.'],waiting:['Starting the bot…','در حال راه‌اندازی…'],running:['Bot is active. Send /start in Telegram.','ربات فعال است. در تلگرام /start را بزنید.'],connection:['Check the panel and Telegram connections.','اتصال به پنل و تلگرام را بررسی کنید.'],installing:['Installing the bot…','در حال نصب خودکار ربات…'],failed:['Startup failed. Retrying…','اجرای ربات ناموفق بود. تلاش مجدد…'],package:['Check the mother panel version and connection.','نسخه و اتصال پنل مادر را بررسی کنید.'],premium:['An active Premium license and owner access are required.','دسترسی مالک و پریمیوم فعال لازم است.'],token:['Invalid bot token.','توکن ربات معتبر نیست.'],webhook:['An existing webhook is active.','وب‌هوک دیگری فعال است.'],invalid:['Check the token, admin ID and HTTPS address.','توکن، آیدی و آدرس HTTPS را بررسی کنید.'],id:['Enter a valid numeric admin ID.','آیدی عددی معتبر وارد کنید.'],conflict:['Refresh status and check the owner and domain. Delete the old bot before switching bots.','دامنه، مالک یا درخواست قبلی را بررسی کنید.']}
function display(){out.hidden=false;live();out.textContent=tr(...(msg[state]||msg.connection));out.style.color=state==='running'?'#61efc5':'#ffd18e'}
function translate(){
 lang=fa()?'fa':'en';dlg.dir=fa()?'rtl':'ltr';dlg.lang=lang
 q('b').textContent=tr('Sales bot','ربات فروش')
 dlg.setAttribute('aria-label',q('b').textContent)
 q('header button').ariaLabel=tr('Close','بستن')
 q('p').textContent=tr('Enter the bot token and numeric admin ID. Manage products and permissions in Telegram.','توکن ربات و شناسهٔ عددی مدیر را وارد کنید. محصولات و دسترسی‌ها را در تلگرام تنظیم کنید.')
 q('#t').textContent=tr('Bot token','توکن ربات');q('#i').textContent=tr('Admin ID','آیدی عددی ادمین')
 q('form button').textContent=tr('Activate bot','فعال‌سازی ربات')
 document.querySelectorAll('[data-fsales]').forEach(a=>a.querySelector('span').textContent=tr('Telegram sales bot','ربات فروش تلگرام'));display()
}
const tools=document.createElement('section')
tools.id='tools';tools.hidden=true;dlg.insertBefore(tools,out)
const css=document.createElement('style')
css.textContent=`
#tools .backupBox{margin-top:14px;padding:12px;border-radius:14px;background:linear-gradient(125deg,#378bfa18,#8056ec12);border:1px solid #618deb55}
#tools .backupBox strong{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#tools .backupBox strong span{font-size:11px;padding:2px 9px;border-radius:14px;background:#6751cb;color:white}
#tools .backupBox small{letter-spacing:normal}
#tools .backupBox button{flex:1 1 124px;min-height:44px;overflow-wrap:anywhere}
#tools .backupBox .downloadBot{background:linear-gradient(115deg,#235bc4,#6541cc);color:white}
#tools .backupBox button:disabled{cursor:not-allowed}
#tools .backupBox [role=status]:empty{display:none}

dialog{margin:auto;overflow:auto;overscroll-behavior:contain;color-scheme:dark;max-height:90dvh;padding:clamp(12px,4vw,22px)}
dialog form button{width:100%;margin-bottom:8px}
#tools{margin-top:12px;padding:12px;border:1px solid #678be951;border-radius:16px;background:#5687fe0a}
#tools .row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
#tools button,#tools select{flex:1 1 98px;min-width:0;font:inherit;border:1px solid #678be96b;background:#5687fe1c;color:inherit;padding:8px;border-radius:10px;cursor:pointer}
#tools [data-act=schedule]{background:linear-gradient(115deg,#1756cd,#6537d7);color:white;width:100%}
#tools [data-act=delete]{color:#ff9da8;border-color:#ee576e75}
#tools option{background:#15213c;color:white}
#tools small,output{display:block;overflow-wrap:anywhere;line-height:1.75;margin-block:8px}
#tools strong{display:block}
#tools input{box-sizing:border-box;min-width:0;font-size:16px}
#tools button:disabled{opacity:.5;cursor:wait}
:host-context(html:not(.dark)) dialog{background:#f8fbff;color:#122650;color-scheme:light}
:host-context(html:not(.dark)) :is(p,small){color:#354e76}
:host-context(html:not(.dark)) :is(input,header button,#tools option){background:white;border-color:#b0c6e8;color:#15213c}
:host-context(html:not(.dark)) #tools [data-act=delete]{color:#b51a36}
:host-context(html:not(.dark)) output{color:#184690!important}
`
css.textContent+=`
 dialog{position:fixed;inset:0;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0;border:none;padding:0 max(14px,calc((100vw - 1100px)/2)) max(24px,env(safe-area-inset-bottom));scroll-padding-top:95px}
 dialog header{position:sticky;top:0;z-index:4;padding:calc(10px + env(safe-area-inset-top)) 0 10px;background:#0d1832;border-bottom:1px solid #678be951}
 :host-context(html:not(.dark)) dialog header{background:#f8fbff}
 header b{flex:1;min-width:0}header button{min-width:42px}
 #tools .uploadArea{display:block;margin:12px 0;border:1px dashed #568bfa;border-radius:15px;padding:18px 12px;text-align:center;background:#3884ff10;cursor:pointer;overflow-wrap:anywhere}
 #tools .uploadArea:hover,#tools .uploadArea.over{background:#3884ff29}
 #tools .uploadArea input{display:block;cursor:pointer;max-width:100%;margin:12px auto 0;padding:8px;font-size:13px;border:0;background:transparent;color:inherit}
 input::file-selector-button{background:#2363cb;border:0;border-radius:9px;color:white;padding:10px;cursor:pointer}
 #tools .fileName{font-weight:bold;overflow-wrap:anywhere}#tools .backupBox{scroll-margin-top:94px}
 #tools .restoreBot:enabled{background:#087868;color:white}
 #tools .row{min-width:0}#tools .backupBox [role=status]{font-size:14px}
 @media(min-width:880px){dialog[open]:has(#tools:not([hidden])){display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);column-gap:24px;align-content:start;align-items:start;grid-template-rows:auto auto auto auto 1fr}header{grid-column:1/-1}dialog>p,dialog>form,dialog>output{grid-column:1}#tools{grid-column:2;grid-row:2/6;min-width:0}dialog>form{padding:18px;border:1px solid #678be951;border-radius:15px}}
 @media(max-width:420px){header img{width:30px!important;height:30px!important}header b{font-size:15px}#tools{padding:9px}#tools .backupBox{padding:10px}}
 `
css.textContent+=`:host{--bg:#0b1429;--card:#111e3b;--stroke:#30476c;--fg:#f4f7ff;--muted:#a9bad7;--cyan:#51bdff;--in:#0c1730;--blue:#182b51;--mint:#50e2ba;--light:#93b5ff}
:host-context(html:not(.dark)){--bg:#f4f7ff;--card:#fff;--stroke:#ccdaef;--fg:#132442;--muted:#526580;--cyan:#0068b7;--in:#f7faff;--blue:#edf4ff;--mint:#00755c;--light:#254d99}
[hidden]{display:none!important}
main,dialog[open]{font-family:inherit;font-size:15px;line-height:1.55;letter-spacing:normal;color:var(--fg)!important;background:var(--bg)!important;padding:env(safe-area-inset-top) max(16px,calc((100vw - 1060px)/2)) max(24px,env(safe-area-inset-bottom))!important;scroll-padding-top:90px;overflow-wrap:anywhere}
header,dialog header{position:sticky;top:0;display:flex;flex-flow:row nowrap;align-items:center;gap:10px;padding:14px 0!important;min-height:70px;background:var(--bg)!important;border-bottom:1px solid var(--stroke);z-index:6}
header strong,header b{font-size:clamp(17px,5vw,21px)!important;letter-spacing:-.3px;margin:0;font-weight:700}
header small,dialog header small{display:inline-flex!important;letter-spacing:0;border-radius:20px;font-size:11px;font-weight:600;line-height:1.5;margin:0;background:#613abc;color:white!important;padding:2px 9px}
header button,dialog header button{margin-inline-start:auto;border:1px solid var(--stroke);border-radius:11px;background:var(--card);display:grid;place-items:center;min-height:40px;height:40px;width:40px;padding:0;flex:none;color:var(--fg)}
svg{width:21px;height:21px;display:inline-block;flex:none;color:var(--cyan);vertical-align:middle;pointer-events:none}
header>svg{width:29px;height:29px}header button svg{color:inherit}
button,input,select,textarea,a{font:inherit;min-width:0;max-width:100%;border-radius:10px}
button,select{cursor:pointer}
input,select,dialog input,#tools select{width:100%;font-size:16px;background:var(--in);color:var(--fg);border:1px solid var(--stroke);padding:10px 12px;min-height:45px}
input::placeholder{color:var(--muted);opacity:.75}
button:focus-visible,select:focus-visible,summary:focus-visible,input:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
button:active{filter:brightness(.88)}
.panel,article,article.owner{border:1px solid var(--stroke);background:var(--card);border-radius:17px;padding:15px;min-width:0;margin:0;box-shadow:0 6px 20px #00000007}
h2{font-size:19px;margin:0;font-weight:700}
summary{list-style:none}summary::-webkit-details-marker{display:none}
.navrow{display:flex;align-items:center;gap:13px;font-size:15px;font-weight:600;min-height:58px;cursor:pointer;list-style:none;padding:9px 2px}
.navrow svg:last-child{margin-inline-start:auto;color:var(--fg);width:18px}
:dir(rtl) .navrow svg:last-child{transform:rotate(180deg)}
details[open]>.navrow svg:last-child{transform:rotate(90deg)}
details+details{border-top:1px solid var(--stroke)}
@media(max-width:360px){header,dialog header{gap:7px}main,dialog[open]{padding-inline:11px!important}.panel,article{padding:12px}header small{font-size:10px;padding:2px 6px}}
dialog[open],dialog[open]:has(#tools:not([hidden])){display:block!important}
dialog header>div{display:flex;align-items:center;gap:9px}
#tools:not([hidden]){padding:0;margin:16px 0;display:grid;gap:18px;background:none;border:0;grid-template-columns:100%;align-items:start}
#tools .left{min-width:0}#tools h2{margin:18px 0 10px}
#tools .botTop{display:flex;align-items:center;gap:8px;justify-content:space-between}
#tools .botTop select,dialog>select{flex:none;width:auto;color:var(--fg);border:1px solid var(--stroke);background:var(--blue);font-size:16px;padding:6px 14px;min-height:40px}
dialog>select{margin-top:16px}
#tools .statusCard .botTop{padding-bottom:13px;border-bottom:1px solid var(--stroke)}
.live{font-size:13px;font-weight:600;border-radius:18px;background:#8192bf20;padding:4px 11px;color:var(--muted)}
.live.ok{background:#10b98126;color:var(--mint)}.live:before{content:'●';font-size:11px;margin-inline-end:6px}
#tools .pencil{background:none;color:var(--fg);border:none;display:flex;align-items:center;gap:9px;padding:10px 0;min-height:46px}
.pencil svg{width:16px;height:16px}
.controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(28%,1fr));gap:8px}
#tools .controls button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;font-size:14px;background:var(--blue);min-height:70px;border-color:var(--stroke);padding:6px 2px;color:var(--fg)}
.controls :is([data-act=pause],[data-act=delete]) svg{color:#ff6275}
#tools .linklist{padding-block:0}#tools .linklist details[open]{padding-bottom:14px}
#tools .plan strong{display:flex;gap:8px;align-items:center;font-size:16px}
#tools .switch{flex:none;width:45px;min-height:26px;height:26px;border-radius:20px;padding:3px;background:#65708b;direction:ltr;border:0}
#tools .switch:after{content:'';display:block;width:20px;height:20px;border-radius:50%;background:white}
#tools .switch[aria-checked=true]{background:#267aff}
#tools .switch[aria-checked=true]:after{transform:translateX(19px)}
#tools .plan .row{margin:17px 0 10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
#tools .plan select{font-size:14px;background:var(--blue);border-color:var(--stroke);color:var(--fg);padding-inline:8px}
#tools small,dialog p{font-size:13px;color:var(--muted);letter-spacing:0;margin:8px 0}
#tools [data-act=schedule],#tools form button{background:linear-gradient(115deg,#1874f6,#6538ec);width:100%;min-height:46px;color:white;margin-top:8px}
#tools .backupBox{margin:0;padding:10px}#tools .backupBox select{width:100%}
#tools input[type=checkbox]{min-height:20px;width:auto}#tools textarea{color:var(--fg);background:var(--in)}
dialog>form{max-width:550px;margin:16px auto}output:empty{display:none!important}
@media(min-width:850px){#tools:not([hidden]){grid-template-columns:1.2fr 1fr;gap:24px}.plan{position:sticky;top:90px}}
`
r.append(css)
const form=q('form')
let resumeBackup=false
q('header img').replaceWith(glyph('bot'))
q('header small').textContent='Premium'
q('header button').replaceChildren(glyph('close'))
function detach(){
 dlg.insertBefore(form,tools);dlg.insertBefore(selector,form)
}
function live(){
 const pill=q('.live')
 if(!pill)return
 pill.textContent=state==='running'?tr('Running','فعال'):state==='paused'?tr('Stopped','متوقف'):state==='waiting'||state==='busy'?tr('Updating','در حال تغییر'):tr('Check status','بررسی وضعیت')
 pill.classList.toggle('ok',state==='running')
 out.hidden=['running','paused','idle'].includes(state)
}

const selector=document.createElement('select')
selector.setAttribute('aria-label','Bot')
for(let i=0;i<3;i++)selector.append(new Option('Bot '+(i+1),i))
selector.style.cssText='max-width:85px;color:inherit;background:transparent;border:1px solid #7295db;padding:6px;border-radius:10px'
q('header button').before(selector)
selector.onchange=async()=>{
 if(working||q('form button').disabled){selector.value=instance;return}
 detach();clearTimeout(timer);instance=+selector.value;selected=null;bound=null;current=null;tools.replaceChildren();tools.hidden=true;q('form').reset();selector.disabled=true
 try{const x=await api();show(x);q('#admin').value=x.admin_id||'';report(x.state)}
 catch{report('error')}finally{selector.disabled=false}
}
let selected=null, bound=null,current=null,working=false
msg.paused=['Stopped','متوقف شده']
msg.busy=['Updating…','در حال انجام…']
msg.error=['Operation failed. Refresh and retry.','عملیات انجام نشد. وضعیت را تازه کنید.']
const make=(tag,label)=>{const a=document.createElement(tag);a.textContent=label;return a}
function show(d){
 const next=d.configured?JSON.stringify([d.admin_id,d.username]):null
 if(bound!==next||!next)selected=null
 bound=next
 detach();current=d;tools.replaceChildren();tools.hidden=!d.configured
 if(!d.configured){q('#admin').value='';return}
 const row=()=>{const el=make('div','');el.className='row';tools.append(el);return el}
 tools.append(make('strong',tr('Bot controls','مدیریت ربات')),make('small',tr('To switch bots, stop and delete the previous connection first.','برای تغییر ربات، ابتدا اتصال قبلی را متوقف و حذف کنید.')))
 const bar=row()
 const goto=make('button',tr('↓ Backup & restore','↓ بکاپ و بازیابی'));goto.type='button'
 goto.onclick=()=>q('.backupBox')?.scrollIntoView({block:'start'});bar.append(goto)
 const button=(el,key,label)=>{const a=make('button',label);a.type='button';a.dataset.act=key;el.append(a)}
 button(bar,'refresh',tr('Refresh','تازه‌سازی'))
 button(bar,d.paused?'resume':'pause',d.paused?tr('Start','روشن کردن'):tr('Stop','توقف'))
 if(!d.paused)button(bar,'restart',tr('Restart','راه‌اندازی مجدد'))
 else if(d.state==='paused')button(bar,'delete',tr('Delete bot','حذف ربات'))
 tools.append(make('small',tr('Stop before deleting. Order history is archived.','برای حذف ابتدا ربات را متوقف کنید. سوابق سفارش‌ها بایگانی می‌شوند.')))
 tools.append(make('strong',tr('Scheduled restart · UTC','راه‌اندازی مجدد زمان‌بندی‌شده · UTC')))
 const controls=row()
 const parts=(d.cron||'0 3 * * *').split(' ')
 const mode=make('select','')
 mode.ariaLabel=tr('Frequency','تناوب')
 for(const [k,v] of [['off',tr('Off','خاموش')],['daily',tr('Daily','روزانه')],['weekly',tr('Weekly','هفتگی')],...['1','2','3','4','6','8','12'].map(x=>[x,tr('Every '+x+' h','هر '+x+' ساعت')])])mode.append(new Option(v,k))
 mode.value=!d.cron?'off':parts[1].startsWith('*/')?parts[1].slice(2):parts[4]==='*'?'daily':'weekly'
 const day=make('select','');day.ariaLabel=tr('Weekday','روز هفته')
 tr('Sun Mon Tue Wed Thu Fri Sat','یکشنبه دوشنبه سه‌شنبه چهارشنبه پنجشنبه جمعه شنبه').split(' ').forEach((v,i)=>day.append(new Option(v,i)))
 day.value=parts[4]==='*'?'0':parts[4]
 const hour=make('select',''),min=make('select','')
 for(const [s,n,v,t] of [[hour,24,parts[1],tr('Hour','ساعت')],[min,60,parts[0],tr('Minute','دقیقه')]]){
  s.ariaLabel=t
  for(let i=0;i<n;i++)s.append(new Option(t+' '+String(i).padStart(2,'0'),i))
  s.value=String(Number(v)||0)
 }
 controls.append(mode,day,hour,min)
 const preview=make('small','');preview.dir='ltr';tools.append(preview)
 function update(){
  day.hidden=mode.value!=='weekly';hour.hidden=!['daily','weekly'].includes(mode.value);min.hidden=mode.value==='off'
  preview.textContent=min.hidden?'':min.value+' '+(hour.hidden?'*/'+mode.value:hour.value)+' * * '+(day.hidden?'*':day.value)
 }
 controls.onchange=update;update()
 button(tools,'schedule',tr('Save schedule','ذخیره زمان‌بندی'))
 if(d.last_restart)tools.append(make('small',tr('Last scheduled restart: ','آخرین اجرای زمان‌بندی‌شده: ')+new Date(1000*d.last_restart).toISOString()))
 const panel=make('div','')
 panel.className='backupBox'
 const title=make('strong',tr('Bot database','دیتابیس ربات'))
 title.append(make('span',tr('Premium','پریمیوم')))
 const note=make('small',tr('ZIP · 64 MiB database limit. Stop the bot before restoring. Keep downloads private.','فایل ZIP · حداکثر حجم دیتابیس ۶۴ مگابایت. قبل از بازیابی ربات را متوقف کنید. فایل را خصوصی نگه دارید.'))
 const actions=make('div','');actions.className='row'
 const btn=(text,cls)=>{const b=make('button',text);b.type='button';b.className=cls;actions.append(b);return b}
 const dl=btn(tr('↓ Download backup','↓ دانلود بکاپ'),'downloadBot')
 const restore=btn(tr('↶ Restore','↶ بازیابی'),'restoreBot')
 const picker=document.createElement('input')
 picker.type='file';picker.accept='.zip,.fars,application/zip';picker.className='backupFile'
 const result=make('small','');result.setAttribute('role','status')
 const area=make('label',tr('↑ Choose or drop a backup ZIP','↑ انتخاب یا کشیدن فایل بکاپ ZIP'))
 area.className='uploadArea';area.append(picker)
 const name=make('div','');name.className='fileName'
 const hint=make('small','')
 const clear=btn(tr('Clear file','لغو انتخاب'),'clearFile')
 const ready=d.paused&&d.state==='paused'
 const password=make('input','');password.type='password';password.autocomplete='new-password';password.placeholder=tr('Encrypted file password · 12+ ASCII','رمز فایل رمزدار · حداقل ۱۲ کاراکتر انگلیسی')
 const section=make('select','')
 for(const [k,v] of [['full',tr('Full restore','بازیابی کامل')],['products',tr('Prices & plans · matching IDs','قیمت و طرح شناسه‌های مشابه')],['menu',tr('Menu buttons','دکمه‌های منو')]])section.append(new Option(v,k))
 section.ariaLabel=tr('Restore section','بخش بازیابی')
 const previewZip=btn(tr('Preview','پیش‌نمایش'),'previewBot')
 const vault=btn(tr('Archive now','ذخیره در سرور'),'archiveBot')
 panel.append(title,note,area,name,password,section,hint,actions,result);tools.append(panel)
 const studio=make('details','');studio.style.cssText='margin-top:16px;overflow-wrap:anywhere'
 const summary=make('summary',tr('▤ Sales & management','▤ فروش و مدیریت'));summary.style.cssText='cursor:pointer;padding:12px;border:1px solid #597cbe;border-radius:12px'
 studio.append(summary);tools.prepend(studio)
 const box=make('div','');studio.append(box)
 const jump=make('button',tr('Sales','فروش'));jump.type='button';bar.prepend(jump);jump.onclick=()=>{studio.open=true;studio.scrollIntoView()}
 const slot=instance,auth=localStorage.token
 let page=0,days=7,tab='payments'
 const headers=()=>({'X-Fars-Bot':String(slot),'X-Bot-Revision':d.revision,Authorization:'Bearer '+auth})
 async function ask(action,params={},path='bot',file){
  if(slot!==instance||auth!==localStorage.token||!dlg.open)throw Error('Session')
  const res=await fetch('/api/studio/'+path,{method:'POST',headers:{...headers(),'Content-Type':file?'application/octet-stream':'application/json',...(file?{'X-Backup-Password':password.value}:{})},body:file||JSON.stringify({action,days,page,...params})})
  if(!res.ok)throw Error(String(res.status))
  return path.startsWith('history/')?res.blob():res.json()
 }
 const error=e=>tr('Request failed. Check HTTPS, permissions and values. ','خطا در درخواست. HTTPS، مجوز و مقادیر را بررسی کنید. ')+e.message
 previewZip.onclick=async()=>{if(!selected)return;try{const info=await ask('',{},'preview',selected);result.textContent=Object.entries(info).map(x=>x.join(' ')).join(' · ')}catch(e){result.textContent=error(e)}}
 vault.onclick=async()=>{
  if(password.value&&!/^[ -~]{12,128}$/.test(password.value)){result.textContent=password.placeholder;return}
  if(!password.value&&!confirm(tr('Save unencrypted on server?','نسخه بدون رمز روی سرور ذخیره شود؟')))return
  try{const data=await ask('backup',{password:password.value});result.textContent=data.file;password.value='';if(studio.open)load()}catch(e){result.textContent=error(e)}
 }
 function line(parent,tag,text){const e=make(tag,text);parent.append(e);return e}
 function act(parent,label,fn){const b=line(parent,'button',label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){box.prepend(make('small',error(e)))}finally{b.disabled=false}};return b}
 function field(parent,label,type='text'){const e=line(parent,'input','');e.type=type;e.placeholder=label;e.ariaLabel=label;return e}
 function group(parent){const e=line(parent,'div','');e.className='row';return e}
 async function save(action,params){if(!confirm(tr('Confirm change?','تغییر ثبت شود؟')))return;await ask(action,params);await load()}
 async function load(){
  const data=await ask('summary')
  if(!studio.isConnected)return
  box.replaceChildren()
  const dates=group(box)
  for(const n of [1,7,30])act(dates,(days===n?'✓ ':'')+n+tr(' days',' روز'),()=>{days=n;return load()})
  line(box,'strong',tr('Wallet sales','فروش کیف پول')+' · '+data.sales.toLocaleString())
  line(box,'small',tr('Cost / balance','هزینه / مانده')+' · '+data.cost.toLocaleString()+' / '+data.net.toLocaleString())
  const graph=group(box);graph.style.cssText='height:80px;align-items:end;gap:3px'
  const high=Math.max(1,...data.series.map(x=>x.total))
  for(const x of data.series){const col=line(graph,'i','');col.style.cssText='flex:1;background:linear-gradient(#2bd8c3,#4974ef);border-radius:4px;height:'+Math.max(3,x.total*100/high)+'%';col.title=x.day+' · '+x.total}
  const costs=field(box,tr('Cost for selected period','هزینه بازه انتخابی'),'number')
  act(box,tr('Save cost','ثبت هزینه'),()=>costs.value&&save('cost',{amount:+costs.value}))
  const menu=group(box)
  const names={payments:tr('Receipts','تراکنش‌ها'),products:tr('Products','محصولات'),users:tr('Users','کاربران'),tickets:tr('Tickets','تیکت‌ها'),buttons:tr('Menu','منو'),codes:tr('Coupons','کدها'),options:tr('Settings','تنظیمات'),backups:tr('Backups','بکاپ‌ها'),send:tr('Broadcast','پیام همگانی'),logs:tr('Events','رویدادها')}
  for(const [id,title] of Object.entries(names))act(menu,(tab===id?'✓ ':'')+title,()=>{tab=id;page=0;return load()})
  if(tab==='payments'){
   const invoice=field(box,tr('Receipt ID','شناسه تراکنش'),'number')
   act(box,tr('Print receipt','چاپ رسید'),()=>{
    const x=data.payments.find(y=>y.id===+invoice.value);if(!x)return
    const w=window.open('','_blank');if(!w)return
    w.opener=null;w.document.title='FARS · '+x.id
    const pre=w.document.createElement('pre');pre.textContent=Object.entries(x).map(([k,v])=>k+'  '+v).join('\n');w.document.body.append(pre);w.print()
   })
  }
  if(tab==='send'){
   const txt=line(box,'textarea','');txt.maxLength=2000;txt.style.cssText='width:100%;min-height:110px'
   const when=field(box,'Time','datetime-local')
   act(box,tr('Schedule for all unblocked users','ارسال برای تمام کاربران مسدودنشده'),()=>txt.value&&save('message',{text:txt.value,amount:when.value?Math.floor(Date.parse(when.value)/1000):0}))
  }
  if(tab==='backups'){
   line(box,'small',tr('Last 14 archives · set FARS_BACKUP_PASSWORD for automatic encryption and Telegram delivery','۱۴ نسخه آخر · برای رمزگذاری خودکار و ارسال تلگرام، FARS_BACKUP_PASSWORD را روی سرور تنظیم کنید'))
   const freq=line(box,'select','')
   for(const n of [0,1,6,12,24,168])freq.append(new Option(n?n+' h':tr('Off','خاموش'),n))
   freq.value=data.schedule
   const dest=line(box,'label',tr('Send ZIP to Telegram admin','ارسال ZIP به مدیر تلگرام'));const flag=field(dest,'Telegram','checkbox');flag.checked=!!data.telegram
   act(box,tr('Save schedule','ذخیره زمان‌بندی'),()=>save('schedule',{amount:+freq.value,telegram:flag.checked}))
   if(data.delivery)line(box,'small','Telegram · '+data.delivery)
  }
  if(tab==='codes'){
   const code=field(box,'CODE'),amount=field(box,tr('Amount or percent','مبلغ یا درصد'),'number'),uses=field(box,tr('Uses','دفعات'),'number')
   for(const k of ['gift','discount'])act(box,k==='gift'?tr('Gift','هدیه'):tr('Discount %','تخفیف درصدی'),()=>save(k,{key:+uses.value||1,amount:+amount.value,text:code.value}))
  }
  if(tab==='options'){
   const admins=field(box,tr('Admin IDs · comma separated','شناسه مدیران با ویرگول انگلیسی'))
   admins.value=(data.admins||[]).join(',')
   const editAdmins=act(box,tr('Set full admins · stopped bot only','مدیران با دسترسی کامل · فقط در توقف'),async()=>{
    if(!confirm(tr('Grant full access to the listed Telegram IDs?','به این شناسه‌ها دسترسی کامل ربات داده شود؟')))return
    await ask('admins',{text:admins.value});show(await api())
   })
   editAdmins.disabled=!ready
   for(const key of ['trial_enabled','auto_renew_enabled','trial_max','trial_gap_hours','trial_need_verify','new_user_notify']){
    const e=field(box,key,'number');e.value=data.options.find(x=>x.key===key)?.value||''
    act(box,key,()=>e.value&&save('settings',{text:key,amount:+e.value}))
   }
   line(box,'small',tr('0 off · 1 on. Restart the bot to reload cached settings.','۰ خاموش · ۱ روشن. برای بارگیری تنظیمات کش‌شده ربات را ری‌استارت کنید.'))
  }
  for(const x of (tab==='options'?[]:data[tab]||[])){
   const card=line(box,'div','');card.style.cssText='padding:10px;border-bottom:1px solid #6688bb55'
   if(tab==='backups'){
    act(card,'↓ '+x,async()=>{const blob=await ask('',{},'history/'+x);const l=make('a','');l.href=URL.createObjectURL(blob);l.download=x;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),30000)})
    continue
   }
   if(tab==='logs'){line(card,'small',x);continue}
   line(card,'div',Object.entries(x).map(([k,v])=>k+' '+(v??'—')).join(' · '))
   const change=(title,action,number=false)=>{const e=field(card,title,number?'number':'text');act(card,title,()=>e.value&&save(action,{key:x.id,...(number?{amount:+e.value}:{text:e.value})}))}
   if(tab==='products'){
    change(tr('Price','قیمت'),'price',true);change(tr('Title','عنوان'),'title')
    act(card,x.active?tr('Disable','غیرفعال'):tr('Enable','فعال'),()=>save('toggle',{key:x.id,amount:+!x.active}))
   }
   if(tab==='users'){
    act(card,x.banned?tr('Unblock','رفع مسدودی'):tr('Block','مسدود'),()=>save('ban',{key:x.id,amount:+!x.banned}))
    change(tr('Reseller discount %','تخفیف نماینده ٪'),'reseller',true)
   }
   if(tab==='tickets')change(tr('Save reply','ثبت پاسخ'),'reply')
   if(tab==='buttons')change(tr('Label','متن دکمه'),'label')
  }
  const pager=group(box)
  if(page)act(pager,'‹',()=>{page--;return load()})
  act(pager,tr('Refresh','تازه‌سازی'),load)
  if(data[tab]?.length===25)act(pager,'›',()=>{page++;return load()})
 }
 studio.ontoggle=()=>{if(studio.open)load().catch(e=>box.textContent=error(e))}
 
 function paint(){
  previewZip.disabled=!selected;restore.disabled=!ready||!selected
  clear.hidden=!selected
  name.textContent=selected?selected.name+' · '+(selected.size/1048576).toFixed(2)+' MiB':''
  hint.textContent=ready?tr('Restore replaces the database after confirmation.','بازیابی با تأیید شما دیتابیس را جایگزین می‌کند.'):tr('Choose the ZIP now. Stop the bot to enable restore.','الان فایل را انتخاب کنید. برای فعال شدن بازیابی ربات را متوقف کنید.')
 }
 function choose(f){
  if(!f)return
  result.textContent='';selected=null
  if(!/\.(zip|fars)$/i.test(f.name)||!f.size||f.size>65*1048576)result.textContent=tr('Choose a nonempty ZIP up to 65 MiB.','فایل ZIP غیرخالی تا ۶۵ مگابایت انتخاب کنید.')
  else selected=f
  paint()
 }
 clear.onclick=()=>{selected=null;picker.value='';result.textContent='';paint()}
 area.ondragover=e=>{e.preventDefault();area.classList.add('over')}
 area.ondragleave=()=>area.classList.remove('over')
 area.ondrop=e=>{e.preventDefault();area.classList.remove('over');picker.value='';choose(e.dataTransfer.files[0])}
 paint()
 async function transfer(file,previous=false){
  if(working||!dlg.open)return
  if(file&&file.size>65*1024*1024){result.textContent=tr('File too large','حجم فایل بیش از حد مجاز است');return}
  if(file&&!confirm(tr('Replace this bot’s database? A safety copy will be saved. The bot will stay stopped.','دیتابیس ربات جایگزین شود؟ از اطلاعات فعلی بکاپ گرفته می‌شود و ربات متوقف می‌ماند.')+'\n'+file.name))return
  working=true;tools.inert=true;q('form button').disabled=true;clearTimeout(timer)
  result.textContent=tr('Please wait…','در حال انجام…')
  try{
   const action=file?'restore':previous?'backup?previous=true':'backup'
   const headers={'X-Fars-Bot':String(instance),Authorization:'Bearer '+localStorage.token,'X-Bot-Revision':d.revision}
   if(file){headers['X-Confirm-Restore']='RESTORE';headers['X-Restore-Section']=section.value;headers['X-Backup-Password']=password.value;headers['Content-Type']='application/zip'}
   const res=await fetch('/api/sales-bot/'+action,{method:'POST',cache:'no-store',headers,body:file||undefined})
   if(!res.ok)throw res.status
   if(file){
    const data=await res.json()
    if(!data.restored)throw 422;selected=null;picker.value='';paint()
    const fresh=await api();resumeBackup=true;show(fresh);report(fresh.state)
    q('.backupBox [role=status]').textContent=tr('Restored. Start the bot when ready.','بازیابی انجام شد. پس از بررسی، ربات را روشن کنید.')
   }else{
    if(!res.headers.get('content-type')?.includes('application/zip'))throw 502
    const blob=await res.blob(),link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download='sales-bot-'+(previous?'previous-':'')+Date.now()+'.zip'
    panel.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    result.textContent=tr('Download started','دانلود شروع شد')
   }
  }catch(code){
   const issues={403:['Owner, HTTPS and Premium required','دسترسی مالک، HTTPS و پریمیوم لازم است'],404:['No database or backup found','دیتابیس یا بکاپ پیدا نشد'],409:['Refresh and check that the bot is stopped','وضعیت را تازه کنید و از توقف ربات مطمئن شوید'],413:['File too large for panel or proxy','حجم فایل از محدودیت پنل یا پراکسی بیشتر است'],422:['Invalid ZIP, different bot or incompatible database','فایل نامعتبر، متعلق به ربات دیگر یا ناسازگار است']}
   result.textContent=tr(...(issues[code]||['Check the connection and refresh before retrying','اتصال را بررسی کنید و قبل از تکرار، وضعیت را تازه کنید']))
  }finally{tools.inert=false;q('form button').disabled=false;working=false}
 }
 dl.onclick=()=>transfer(null)
 if(d.previous_backup)btn(tr('↓ Before restore','↓ نسخهٔ قبل از بازیابی'),'previousBot').onclick=()=>transfer(null,true)
 restore.onclick=()=>{if(ready&&selected&&instance===slot&&auth===localStorage.token)transfer(selected)}
 picker.onchange=()=>choose(picker.files[0])
 const actionButtons=[...bar.querySelectorAll('[data-act]')]
 const card=make('div','');card.className='panel statusCard'
 const top=make('div','');top.className='botTop'
 const badge=make('span','');badge.className='live'
 selector.removeAttribute('style');top.append(selector,badge)
 const editor=make('button',tr('Admin ID  •••• ','شناسه مدیر  •••• ')+String(d.admin_id||'').slice(-4));editor.className='pencil';editor.append(glyph('edit'))
 const actionsGrid=make('div','');actionsGrid.className='controls'
 for(const key of ['refresh','restart','resume','pause','delete']){
  const b=actionButtons.find(x=>x.dataset.act===key)
  if(b){b.prepend(glyph(key));actionsGrid.append(b)}
 }
 card.append(top,editor,actionsGrid)
 const left=make('div','');left.className='left'
 const list=make('div','');list.className='panel linklist'
 left.append(card,make('h2',tr('Management','مدیریت')),list)
 function item(key,text,node,details=make('details','')){
  const link=make('summary',text);link.className='navrow';link.prepend(glyph(key));link.append(glyph('next'))
  details.dataset.view=key;details.removeAttribute('style')
  details.replaceChildren(link,node);list.append(details)
  details.addEventListener('toggle',()=>{
   if(!details.open)return
   for(const other of list.children)if(other!==details)other.open=false
  })
  return details
 }
 item('sales',tr('Sales & orders','فروش و سفارش‌ها'),box,studio)
 const backup=item('backup',tr('Backup & restore','پشتیبان‌گیری و بازیابی'),panel)
 const prefs=item('settings',tr('Bot settings','تنظیمات ربات'),q('form'))
 editor.onclick=()=>{prefs.open=true;q('#admin').focus()}
 if(selected||resumeBackup)backup.open=true
 if(resumeBackup)resumeBackup=false
 const plan=make('section','');plan.className='panel plan'
 const line1=make('div','');line1.className='botTop'
 const title1=make('strong',tr('Scheduled restart','راه‌اندازی زمان‌بندی‌شده'))
 title1.prepend(glyph('clock'))
 const toggle=make('button','');toggle.className='switch';toggle.type='button';toggle.role='switch';toggle.ariaLabel=title1.textContent
 const nextTime=make('small','')
 const savePlan=q('[data-act=schedule]')
 let lastMode=mode.value==='off'?'1':mode.value
 mode.options[2+1].text=tr('Every hour','هر ساعت')
 function updatePlan(){
  update()
  const enabled=mode.value!=='off'
  toggle.setAttribute('aria-checked',String(enabled));controls.hidden=!enabled
  nextTime.textContent=tr('Automatic restart is off','راه‌اندازی خودکار خاموش است')
  if(!enabled)return
  lastMode=mode.value
  const now=new Date(),date=new Date(now)
  date.setUTCMinutes(+min.value,0,0)
  for(let i=0;i<170;i++){
   if(date>now&&(hour.hidden?date.getUTCHours()%Number(mode.value)===0:date.getUTCHours()===+hour.value)&&(day.hidden||date.getUTCDay()===+day.value))break
   date.setUTCHours(date.getUTCHours()+1)
  }
  nextTime.textContent=tr('Next restart','اجرای بعدی')+'  ·  '+(date.getUTCDate()!==now.getUTCDate()?date.toISOString().slice(5,10)+'  ':'')+date.toISOString().slice(11,16)+' UTC'
 }
 toggle.onclick=()=>{mode.value=mode.value==='off'?lastMode:'off';updatePlan()}
 controls.onchange=updatePlan;updatePlan()
 line1.append(title1,toggle)
 plan.append(line1,controls,nextTime,savePlan)
 if(d.last_restart)plan.append(make('small',tr('Last restart','آخرین اجرا')+' · '+new Date(1000*d.last_restart).toISOString().slice(0,16).replace('T',' ')+' UTC'))
 tools.replaceChildren(left,plan)

 tools.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.act
  if(!action||working)return
  if(action==='delete'&&!confirm(tr('Disconnect the bot and revoke its panel key? History will be archived. This does not delete the Telegram account.','اتصال ربات حذف و کلید پنل لغو شود؟ سوابق بایگانی می‌شوند. حساب تلگرام حذف نمی‌شود.')))return
  working=true;clearTimeout(timer);tools.inert=true;q('form button').disabled=true;report('busy')
  try{
   if(action!=='refresh')await api({action,revision:d.revision,cron:action==='schedule'?preview.textContent:'',confirm:action==='delete'?'DELETE':''},true)
   const z=await api();show(z);report(z.configured?z.state:'idle');if(action==='delete')q('form').reset()
  }catch(err){report(typeof err==='string'?err:'error')}
  finally{working=false;tools.inert=false;q('form button').disabled=false}
 }
}

async function api(data,control=false){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),20000)
 try{const res=await fetch(control?"/api/sales-bot/control":url,{signal:c.signal,method:data?'POST':'GET',headers:{'X-Fars-Bot':String(instance),Authorization:'Bearer '+localStorage.token,'Content-Type':'application/json'},cache:'no-store',body:data?JSON.stringify(data):undefined})
 if(!res.ok)throw ({403:'premium',503:'offline',409:'conflict'}[res.status]||'invalid')
 return await res.json()}finally{clearTimeout(t)}
}
function report(s){clearTimeout(timer);state=s;display();if(['waiting','installing'].includes(s)&&dlg.open)timer=setTimeout(async()=>{try{const z=await api();if(dlg.open){if(!current||current.revision!==z.revision||current.paused&&z.state==='paused')show(z);report(z.state)}}catch(e){report(e)}},3500)}
q('header button').onclick=()=>dlg.close()
dlg.onclose=()=>{detach();resumeBackup=false;selected=null;bound=null;tools.replaceChildren();clearTimeout(timer);tools.hidden=true;current=null;q('form').reset()}
q('form').onsubmit=async e=>{
 e.preventDefault()
 const digits=q('#admin').value.trim().replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16))
 const admin_id=/^[0-9]+$/.test(digits)?Number(digits):0
 if(!Number.isSafeInteger(admin_id)||admin_id<1)return report('id')
 q('form button').disabled=true;clearTimeout(timer)
 try{const d=await api({token:q('#token').value.trim(),admin_id});q('#token').value='';const fresh=await api();show(fresh);report(fresh.state)}
 catch(e){report(e)}finally{q('form button').disabled=false}
}
async function mount(){
 const refs=()=>[...document.querySelectorAll('a[href*="tool=domain-home"]')].filter(a=>!a.parentNode.querySelector('[data-fsales]'))
 if(lang!==(fa()?'fa':'en'))translate()
 if(busy||Date.now()<last||!refs().length)return
 busy=true
 try{
 if(!(await api()).enabled)return
 for(const ref of refs()){
 const a=document.createElement('a');a.className=ref.className;a.dataset.fsales='1';a.href='#sales-bot'
 a.onclick=async e=>{e.preventDefault();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))
 try{const d=await api();show(d);q('#admin').value=d.admin_id||'';setTimeout(()=>{translate();if(!dlg.open)dlg.showModal();report(d.state)},320)}
 catch(e){if(!dlg.open)dlg.showModal();report(e)}}
 a.dataset.sidebar='menu-sub-button'
 if(ref.dataset.size)a.dataset.size=ref.dataset.size
 a.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H9M2 13v3m20-3v3M9 13v2m6-2v2"/><rect x="4" y="8" width="16" height="12" rx="3"/></svg><span></span>'
 a.firstElementChild.setAttribute('class',ref.querySelector('svg')?.getAttribute('class')||'size-4')
 ref.after(a)
 }
 translate()
 }catch{last=Date.now()+15000}finally{busy=false}
}
new MutationObserver(records=>{if(records.some(x=>x.type==='attributes'||[...x.addedNodes].some(n=>n.nodeType===1&&(n.matches('a[href*="tool=domain-home"]')||n.querySelector('a[href*="tool=domain-home"]')))))mount()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir'],childList:true,subtree:true})
setInterval(()=>{if(!document.hidden&&lang!==(fa()?'fa':'en'))translate()},800)
mount()
})()
