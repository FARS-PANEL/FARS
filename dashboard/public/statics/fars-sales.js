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
const dlg=q('dialog'),out=q('output'),url='/api/sales-bot/setup'
let timer,state='idle',busy=false,lang='',last=0
const msg={
idle:['Ready to set up','آمادهٔ راه‌اندازی'],offline:['Bot service is unavailable on the server.','سرویس ربات روی سرور آماده نیست.'],waiting:['Starting the bot…','در حال راه‌اندازی…'],running:['Bot is active. Send /start in Telegram.','ربات فعال است. در تلگرام /start را بزنید.'],connection:['Check the panel and Telegram connections.','اتصال به پنل و تلگرام را بررسی کنید.'],installing:['Installing the bot…','در حال نصب خودکار ربات…'],failed:['Startup failed. Retrying…','اجرای ربات ناموفق بود. تلاش مجدد…'],package:['Check the mother panel version and connection.','نسخه و اتصال پنل مادر را بررسی کنید.'],premium:['An active Premium license and owner access are required.','دسترسی مالک و پریمیوم فعال لازم است.'],token:['Invalid bot token.','توکن ربات معتبر نیست.'],webhook:['An existing webhook is active.','وب‌هوک دیگری فعال است.'],invalid:['Check the token, admin ID and HTTPS address.','توکن، آیدی و آدرس HTTPS را بررسی کنید.'],id:['Enter a valid numeric admin ID.','آیدی عددی معتبر وارد کنید.'],conflict:['Refresh status and check the owner and domain. Delete the old bot before switching bots.','دامنه، مالک یا درخواست قبلی را بررسی کنید.']}
function display(){out.textContent=tr(...(msg[state]||msg.connection));out.style.color=state==='running'?'#61efc5':'#ffd18e'}
function translate(){
 lang=fa()?'fa':'en';dlg.dir=fa()?'rtl':'ltr';dlg.lang=lang
 q('b').textContent=tr('FARS subscription bot','مدیریت ربات فارس پنل')
 dlg.setAttribute('aria-label',q('b').textContent)
 q('header button').ariaLabel=tr('Close','بستن')
 q('p').textContent=tr('Enter the bot token and numeric admin ID. Manage products and permissions in Telegram.','توکن ربات و شناسهٔ عددی مدیر را وارد کنید. محصولات و دسترسی‌ها را در تلگرام تنظیم کنید.')
 q('#t').textContent=tr('Bot token','توکن ربات');q('#i').textContent=tr('Admin ID','آیدی عددی ادمین')
 q('form button').textContent=tr('Activate bot','فعال‌سازی ربات')
 document.querySelectorAll('[data-fsales]').forEach(a=>a.querySelector('span').textContent=tr('Subscription bot · Premium','مدیریت ربات · پریمیوم'));display()
}
const tools=document.createElement('section')
tools.id='tools';tools.hidden=true;dlg.insertBefore(tools,out)
const css=document.createElement('style')
css.textContent=`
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
r.append(css)
let current=null,working=false
msg.paused=['Stopped','متوقف شده']
msg.busy=['Updating…','در حال انجام…']
msg.error=['Operation failed. Refresh and retry.','عملیات انجام نشد. وضعیت را تازه کنید.']
const make=(tag,label)=>{const a=document.createElement(tag);a.textContent=label;return a}
function show(d){
 current=d;tools.replaceChildren();tools.hidden=!d.configured
 if(!d.configured){q('#admin').value='';return}
 const row=()=>{const el=make('div','');el.className='row';tools.append(el);return el}
 tools.append(make('strong',tr('Bot controls','مدیریت ربات')),make('small',tr('To switch bots, stop and delete the previous connection first.','برای تغییر ربات، ابتدا اتصال قبلی را متوقف و حذف کنید.')))
 const bar=row()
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
 tools.onclick=async e=>{
  const action=e.target.dataset.act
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
 try{const res=await fetch(control?"/api/sales-bot/control":url,{signal:c.signal,method:data?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.token,'Content-Type':'application/json'},cache:'no-store',body:data?JSON.stringify(data):undefined})
 if(!res.ok)throw ({403:'premium',503:'offline',409:'conflict'}[res.status]||'invalid')
 return await res.json()}finally{clearTimeout(t)}
}
function report(s){clearTimeout(timer);state=s;display();if(['waiting','installing'].includes(s)&&dlg.open)timer=setTimeout(async()=>{try{const z=await api();if(dlg.open){if(!current||current.revision!==z.revision||current.paused&&z.state==='paused')show(z);report(z.state)}}catch(e){report(e)}},3500)}
q('header button').onclick=()=>dlg.close()
dlg.onclose=()=>{clearTimeout(timer);tools.hidden=true;current=null;q('form').reset()}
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
