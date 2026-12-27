(()=>{
const fa=()=>/^fa/i.test(document.documentElement.lang||localStorage.i18nextLng)
const t=(a,b)=>fa()?b:a
const phrases=[["ltr", "rtl"], ["Traffic routes", "مسیرهای ترافیک"], ["Close", "بستن"], ["Automatic mode requires all nodes on this panel host. Remote nodes require configured outbounds.", "حالت خودکار فقط برای نودهای روی سرور پنل است. نودهای راه دور به خروجی آماده نیاز دارند."], ["Global blocking", "مسدودسازی سراسری"], ["All Xray inbounds, including direct routes. Domains match country suffixes. IP blocking requires geoip.dat on each node.", "تمام این‌باندهای Xray حتی مسیر مستقیم. دامنه‌ها با پسوند کشور تشخیص داده می‌شوند. برای IP فایل geoip.dat روی هر نود لازم است."], ["Save", "ذخیره"], ["Session changed", "نشست تغییر کرده است"], ["Owner access required", "فقط مالک پنل"], ["Check settings and reload", "تنظیمات را بررسی و صفحه را بازخوانی کنید"], ["Session changed", "نشست تغییر کرده است"], ["Remove", "حذف"], ["Unsaved", "ذخیره نشده"], ["Add route", "افزودن مسیر"], ["Select inbound", "انتخاب این‌باند"], ["Select outbound", "انتخاب خروجی"], ["Choose an unused inbound and an outbound", "یک این‌باند آزاد و خروجی انتخاب کنید"], ["Unsaved", "ذخیره نشده"], ["🌐 Domain suffixes", "🌐 پسوند دامنه‌ها"], ["🛡 Destination IPs", "🛡 آی‌پی‌های مقصد"], ["🇮🇷 Iran", "🇮🇷 ایران"], ["🇷🇺 Russia", "🇷🇺 روسیه"], ["🇨🇳 China", "🇨🇳 چین"], ["🇻🇳 Vietnam", "🇻🇳 ویتنام"], ["Unsaved", "ذخیره نشده"], ["Applies on Xray restart", "اعمال با راه‌اندازی مجدد Xray"], ["Saved. Restart affected Xray cores.", "ذخیره شد. هسته‌های مربوط را مجدد راه‌اندازی کنید."], ["Traffic routes", "مسیرهای ترافیک"], ["Traffic routes", "مسیرهای ترافیک"]]
const paidNames={'windscribe':'Windscribe','hotspotshield':'Hotspot Shield','surfshark':'Surfshark','expressvpn':'ExpressVPN'}
const hint=['Use a connected VPN interface visible to Xray on every assigned node, or a configured provider outbound. A separate provider account is required.','رابط متصل VPN باید در همهٔ نودهای این هسته برای Xray قابل مشاهده باشد. یا خروجی آمادهٔ سرویس را انتخاب کنید. حساب سرویس‌دهنده جداگانه لازم است.']
const locked=['FARS PANEL Premium required','اشتراک پریمیوم فارس لازم است']
const iface=['VPN interface','رابط VPN']
const invalid=['Check the VPN interface name','نام رابط VPN را بررسی کنید']
const expiry=['On core restart, inactive Premium blocks these VPN routes until renewed or removed.','با راه‌اندازی دوبارهٔ هسته، اگر پریمیوم فعال نباشد، این مسیرها تا تمدید و راه‌اندازی مجدد یا حذف مسدود می‌شوند.']
const noCore=['Create an Xray core to add routes. Global blocking is still available.','برای افزودن مسیر یک هستهٔ Xray بسازید. مسدودسازی سراسری همچنان در دسترس است.']
const noIn=['No tagged inbound. Add one in Xray settings.','در تنظیمات Xray یک ورودی دارای تگ بسازید.']
const noOut=['No compatible outbound. Check Xray settings.','خروجی سازگار در تنظیمات Xray پیدا نشد.']
phrases.push(hint,locked,iface,invalid,expiry,noCore,noIn,noOut)
const url='/api/traffic-routes'
async function openPage(){
 const token=localStorage.token
 if(!token)return
 const d=document.createElement('dialog')
 d.style.cssText='padding:0;border:0;overflow:hidden;background:var(--background);color:inherit'
 const host=document.createElement('div');host.style.cssText='height:100%;min-height:0;overflow:hidden';d.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>*{box-sizing:border-box}main{max-width:1060px;margin:auto;padding:18px;font:14px/1.8 system-ui;color:var(--foreground)}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}article{padding:16px;border:1px solid #7691c555;border-radius:18px;background:linear-gradient(130deg,#5286ec14,#a875fd08)}header,label,footer{display:flex;align-items:center;justify-content:space-between;gap:8px}header,footer{background:var(--background);position:static;z-index:3;padding:10px 0}header{top:0}footer{bottom:0}button,select{font:inherit;background:var(--background);color:inherit;max-width:100%;border-radius:10px;border:1px solid #7790c677;padding:8px;cursor:pointer}select{width:100%;margin-bottom:10px}label{border-top:1px solid #8597b633;padding:8px}input{appearance:none;direction:ltr;width:42px;border-radius:22px;background:#737f94;padding:3px;cursor:pointer}input:before{content:'';display:block;background:white;width:17px;height:17px;border-radius:100%}input:checked{background:#356aff}input:checked:before{margin-left:auto}button.primary{background:linear-gradient(105deg,#245fe6,#7141d2);color:white;padding:8px 18px}h2,h3{margin:6px 0}p{opacity:.86}output{overflow-wrap:anywhere}#list div{display:flex;align-items:center;justify-content:space-between;overflow-wrap:anywhere;margin:8px 0}@media(max-width:680px){section{grid-template-columns:1fr}main{padding:12px}}
:host{display:block;block-size:100%;min-block-size:0;background:inherit}
main{display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);height:100%;overflow:hidden;padding:0 16px;background:inherit}
main>header,main>footer{position:static;background:inherit;padding:10px 0;gap:12px}
header{border-bottom:1px solid #8098bd4d}
footer{border-top:1px solid #8098bd4d}
#scroll{min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 3px 16px;scroll-padding-block:12px;overflow-wrap:anywhere}
header h2{line-height:1.35;margin:0;font-size:19px}
#x,#save{min-width:44px;min-height:44px;flex-shrink:0}
output{min-width:0;line-height:1.45;max-height:18dvh;overflow:auto}
section>article,select{min-width:0}
main[lang=fa]{font-family:Tahoma,system-ui,sans-serif;line-height:1.9}
select,button:not(.primary){background:inherit;color:inherit;border-color:#7892bc88}
option{background:Canvas;color:CanvasText}
#list>div{direction:ltr;unicode-bidi:isolate}
input[type=checkbox]{flex-shrink:0}
button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #4986ff;outline-offset:2px}
@media(max-width:680px){main{padding:0 10px}main>header,main>footer{padding:6px 2px}#scroll select{font-size:16px}}
:host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}:host{display:block;width:100%;height:100%;max-height:100%;min-height:0;overflow:hidden}
main[dir]{display:flex;flex-direction:column;box-sizing:border-box;height:100%;max-height:100%;min-height:0;width:100%;padding:0;margin:0 auto;overflow:hidden;background-color:#f6f9ff;--panel-bg:#f6f9ff;--pad:clamp(10px,3vw,20px)}
:host-context(.dark) main[dir]{background-color:#0c152c;--panel-bg:#0c152c}
main[dir]>header,main[dir]>footer{position:relative;inset:auto;flex:0 0 auto;min-width:0;z-index:1;isolation:isolate;box-sizing:border-box;background:var(--panel-bg);padding:8px var(--pad);gap:10px}
main[dir]>header h2{flex:1;min-width:0;line-height:1.35;margin:0;font-size:clamp(16px,4.7vw,20px)}
main[dir]>#scroll{flex:1 1 0%;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;contain:paint;isolation:isolate;padding:12px var(--pad) 20px;scroll-padding-block:16px}
#scroll>p:first-child{margin-top:0}
main[dir] #routes>article,main[dir] #blocks>article{min-width:0;overflow-wrap:anywhere;padding:clamp(12px,3vw,18px)}
#scroll :is(select,button){min-height:44px;max-width:100%;min-width:0}
#scroll label{min-height:44px;cursor:pointer}
#scroll label input{flex:none}
main[dir] output{flex:1;min-width:0;max-height:14dvh;overflow:auto}
main[dir] footer #save{flex-shrink:0;white-space:nowrap}
@media(max-height:500px){main[dir]>header,main[dir]>footer{padding-block:3px}main[dir] #save,main[dir] #x{padding-block:2px;min-height:38px}}
#routes article.localvpn,#routes article.vpn{border-inline-start:3px solid var(--tone);background:linear-gradient(125deg,color-mix(in srgb,var(--tone) 9%,transparent),transparent)}
.vpn h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vpn h3:before{content:'';background:var(--tone);width:10px;height:10px;border-radius:50%}
.vpn small{font-size:11px;color:inherit;padding:1px 8px;border:1px solid var(--tone);border-radius:16px}
.vpn input{width:100%;margin-block:8px;min-height:44px;background:inherit;border:1px solid #7892bc88;color:inherit;border-radius:10px;padding:8px;font-size:16px}
.vpn [hidden]{display:none!important}.vpn :disabled{opacity:.55;cursor:not-allowed}
main[dir]{max-width:none}
#routes article{display:flex;flex-direction:column;gap:8px}
#routes article select{margin:0}
#routes article>button{margin-top:auto;align-self:stretch}
#routes article>p{margin:0}
#routes .vpn input{margin:0;padding:9px;direction:ltr}
#routes .vpn input:before{display:none}
#routes[hidden],#cores[hidden]{display:none}
#scroll>p{margin:6px 0 12px}
#scroll #list:empty{display:none}
#list>div{gap:10px}#list button{flex-shrink:0}
#routes article[aria-disabled=true]{padding-block:10px}
#routes article[aria-disabled=true] h3{margin:0}
#routes article h3{line-height:1.45}
@media(min-width:1200px){#routes{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:680px){#routes,#blocks{gap:9px}}
@media(max-width:390px){#routes .vpn h3{font-size:15px}main[dir]>footer{gap:6px}}
#routes .localvpn h3:before{content:"";display:inline-block;width:10px;height:10px;background:var(--tone);border-radius:50%;margin-inline-end:9px}
#routes .localvpn .connect{margin-top:0;border-color:var(--tone)}
#routes .localvpn [hidden]{display:none!important}
#routes .localvpn p{font-size:12px}
#routes .localvpn button:disabled{opacity:.6;cursor:default}
#routes article .setup,#routes article .connect,#routes article .removeService,#routes article .addRoute{min-height:40px;line-height:1.35;white-space:normal;overflow-wrap:anywhere}
#routes article .vpnFields input{min-height:42px}
#routes article .removeService{border:1px solid #ef657766}
#routes article.localvpn h3,#routes article.vpn h3{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#routes article.localvpn .setup,#routes article.vpn .setup{margin-inline-start:auto;border:1px solid var(--tone);font-size:12px;padding:4px 10px;min-height:34px;background:color-mix(in srgb,var(--tone) 14%,transparent)}
#routes .vpnFields[hidden],#routes .vpnFields [hidden]{display:none!important}
#routes .vpnFields select,#routes .vpnFields textarea{width:100%;min-width:0;max-width:100%;border-radius:10px;padding:9px;color:inherit;background:transparent;border:1px solid #879bc65c}
#routes .vpnFields output{overflow-wrap:anywhere;line-height:1.55;font-size:13px}
#routes .vpnFields{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:8px}
#routes .vpnFields input{min-width:0;max-width:100%;width:100%;padding:9px;color:inherit;background:transparent;border:1px solid #879bc65c;border-radius:10px}
#routes .localvpn .removeService,#routes .vpn .removeService{margin:0;color:inherit;font-size:12px}
#routes article [hidden]{display:none!important}
#routes .vpn p{font-size:12px}
#routes .vpn button:disabled{opacity:.68}
/* compact142r4 */
#routes article{container-type:inline-size}
#routes article h3{margin-block:0;min-height:40px}
#routes article.localvpn .setup,#routes article.vpn .setup{min-height:40px}
@container(max-width:305px){
 #routes article.localvpn h3,#routes article.vpn h3{gap:5px;font-size:14px}
 #routes article.localvpn .setup,#routes article.vpn .setup{font-size:11px;padding-inline:7px}
 #routes .vpn h3 small{font-size:10px;padding-inline:4px}
}
@container(max-width:275px){
 #routes .vpn h3 small{font-size:0;padding:0;border:none}
 #routes .vpn h3 small:before{content:'✦';font-size:15px;color:#dc9a25}
}
#routes .vpnFields input[type=file]{font-size:12px}
#routes .vpnFields input[type=file]::file-selector-button{border:0;border-radius:6px;color:inherit;background:color-mix(in srgb,var(--tone) 17%,transparent);padding:5px}
#routes article.vpn[aria-disabled=true]{position:relative;min-height:96px}
#routes article.vpn[aria-disabled=true]>:not(.removeService){opacity:.55}
#routes article.vpn[aria-disabled=true]::before{content:'';position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);z-index:3;display:block;width:24px;height:24px;border-radius:50%;pointer-events:none;background:var(--p7lock,#6244a8) center/15px 15px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' stroke='white' fill='none' stroke-width='2' stroke-linecap='round'%3E%3Crect x='5' y='10' width='14' height='11' rx='2'/%3E%3Cpath d='M8 10V7a4 4 0 0 1 8 0v3M12 14v3'/%3E%3C/svg%3E");box-shadow:0 2px 6px #0003}
#routes article.vpn[aria-disabled=true] .removeService{margin-top:22px}
#routes article.vpn h3 small{font-size:10px;padding:1px 5px;border:1px solid var(--tone)}
#routes article.vpn h3 small:before{content:none}
</style>
 <main dir="${t('ltr','rtl')}"><header><h2><svg aria-hidden="true" width="17" height="17" style="vertical-align:middle;margin-inline-end:6px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 19 19 5M6 5h13v13"/></svg>${t('Traffic routes','مسیرهای ترافیک')}</h2><button id="x" aria-label="${t('Close','بستن')}">✕</button></header><div id="scroll" tabindex="0">
 <p>${t('Automatic mode requires all nodes on this panel host. Remote nodes require configured outbounds.','حالت خودکار فقط برای نودهای روی سرور پنل است. نودهای راه دور به خروجی آماده نیاز دارند.')}</p>
 <select id="cores" aria-label="Xray"></select><section id="routes"></section><div id="list"></div>
 <h2>◈ ${t('Global blocking','مسدودسازی سراسری')}</h2><p>${t('All Xray inbounds, including direct routes. Domains match country suffixes. IP blocking requires geoip.dat on each node.','تمام این‌باندهای Xray حتی مسیر مستقیم. دامنه‌ها با پسوند کشور تشخیص داده می‌شوند. برای IP فایل geoip.dat روی هر نود لازم است.')}</p><section id="blocks"></section>
 </div><footer><output role="status">…</output><button class="primary" id="save" disabled>${t('Save','ذخیره')}</button></footer></main>`
 const $=s=>root.querySelector(s), msg=$('output')
 $('main').style.color=getComputedStyle(document.body).color
 d.style.background=document.documentElement.classList.contains('dark')?'#0c152c':'#f6f9ff'
 $('#x').onclick=()=>d.close()
 document.body.append(d);d.style.setProperty('overflow','hidden','important');window.farsOpenPage(d,'[data-traffic139]')
 const ac=new AbortController();window.addEventListener('storage',()=>{if(token!==localStorage.token)d.close()},{signal:ac.signal});d.onclose=()=>{ac.abort();d.remove()}
 const rootEl=document.documentElement
 function refresh(){
  const rtl=fa(), dark=rootEl.classList.contains('dark')
  const main=$('main')
  main.dir=rtl?'rtl':'ltr';main.lang=rtl?'fa':'en'
  d.style.background=dark?'#0c152c':'#f6f9ff'
  d.style.color=dark?'#eff4ff':'#142546'
  d.style.colorScheme=dark?'dark':'light'
  main.style.color='inherit'
  const translateText=value=>{
   for(const [en,ir] of phrases){
    for(const prefix of ['','↗ ','◈ ','＋ ']){
     if(value===prefix+en||value===prefix+ir)return prefix+(rtl?ir:en)
    }
   }
   return value
  }
  for(const del of root.querySelectorAll('.removeService'))del.textContent=t('Uninstall','حذف نصب')
  for(const el of root.querySelectorAll('h2,h3,p,label,button,output,#routes option[value=""]')){
   for(const node of el.childNodes)if(node.nodeType===3){
    const value=translateText(node.data)
    if(node.data!==value)node.data=value
   }
  }
  for(const badge of root.querySelectorAll('.vpn h3 small'))badge.textContent=t('Premium','پریمیوم')
  $('#x').ariaLabel=t('Close','بستن')
  for(const a of root.querySelectorAll('#routes article')){
   const [input,out]=a.querySelectorAll('select')
   if(!input||!out)continue
   a.renderStatus?.()
   const nicOption=out.querySelector('[data-nic]');if(nicOption)nicOption.textContent=t(...iface)
   input.ariaLabel=t('Inbound','این‌باند')
   out.ariaLabel=t('Outbound','خروجی')
  }
 }
 const prefs=new MutationObserver(refresh)
 prefs.observe(rootEl,{attributes:true,attributeFilter:['lang','dir','class']})
 ac.signal.addEventListener('abort',()=>prefs.disconnect(),{once:true})
 refresh()

 async function api(data){
  if(token!==localStorage.token)throw Error(t('Session changed','نشست تغییر کرده است'))
  const r=await fetch(url,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:ac.signal,method:data?'PUT':'GET',body:data?JSON.stringify(data):undefined})
  if(r.status===409)throw Error(t('Test the connection again or reload changed settings','اتصال را دوباره تست کنید یا تنظیمات تغییرکرده را بازخوانی کنید'))
  if(!r.ok)throw Error(r.status===403?(data?t(...locked):t('Owner access required','فقط مالک پنل')):t('Check settings and reload','تنظیمات را بررسی و صفحه را بازخوانی کنید'))
  if(token!==localStorage.token)throw Error(t('Session changed','نشست تغییر کرده است'))
  return r.json()
 }
 try{
 const {policy:previous,cores,premium,local:initial={},installed={}}=await api()
 const help=document.createElement('p');help.textContent=t(...hint)
 const notice=document.createElement('p');notice.textContent=t(...expiry)
 $('#routes').before(help,notice)
 const policy=structuredClone(previous)
 function list(){
  $('#list').replaceChildren()
  policy.routes.forEach((r,i)=>{
   const row=document.createElement('div'),b=document.createElement('button')
   row.textContent=(cores.find(x=>x.id===r.core)?.name||r.core)+' · '+(paidNames[r.service]||r.service)+' · '+r.inbound+' → '+r.outbound
   b.textContent=t('Remove','حذف');b.onclick=()=>{policy.routes.splice(i,1);list();msg.textContent=t('Unsaved','ذخیره نشده')}
   row.append(b);$('#list').append(row)
  })
 }
 function show(){
  const c=cores.find(x=>x.id===Number($('#cores').value))
  $('#routes').replaceChildren()
  if(!c){$('#routes').hidden=$('#cores').hidden=notice.hidden=true;help.textContent=t(...noCore);return}
  for(const name of ['Psiphon','WARP',...Object.values(paidNames)]){
   const service=name.toLowerCase().replaceAll(' ','')
   const paid=!!paidNames[service]
   const a=document.createElement('article')
   a.innerHTML='<h3>'+(name==='WARP'?'☁️ ':'🟠 ')+name+'</h3><select aria-label="Inbound"></select><select aria-label="Outbound"></select><button>＋ '+t('Add route','افزودن مسیر')+'</button>'
   const [input,out]=a.querySelectorAll('select')
   const addRoute=a.querySelector('button');addRoute.className='addRoute'
   let nic
   if(paid){
    a.className='vpn'
    a.style.setProperty('--tone',({windscribe:'#438bfa',hotspotshield:'#9565f8',surfshark:'#13b7ad',expressvpn:'#eb5363'})[service])
    a.querySelector('h3').innerHTML=name+' <small title="Premium" aria-label="Premium">Premium</small>'
    if(premium!==true){
     a.setAttribute('aria-disabled','true')
     if(installed[service]?.installed){
      const del=document.createElement('button')
      del.className='removeService'
      del.textContent=t('Uninstall','حذف نصب')
      del.onclick=async()=>{
       if(!confirm(name+' · '+t('Delete this profile and credentials?','پروفایل و اطلاعات اتصال حذف شوند؟')))return
       del.disabled=true
       try{
        if(localStorage.token!==token)throw Error()
        const res=await fetch(url+'/providers/'+service,{method:'DELETE',signal:ac.signal,headers:{Authorization:'Bearer '+token}})
        if(!res.ok)throw Error()
        installed[service].installed=false;del.remove()
       }catch{del.disabled=false;msg.textContent=t('Check access and saved routes','دسترسی و مسیرهای ذخیره‌شده را بررسی کنید')}
      }
      a.append(del)
     }
     const note=document.createElement('p');note.textContent=t(...locked)
     a.querySelector('button').remove();input.remove();out.remove();a.append(note);$('#routes').append(a);continue
    }
    nic=document.createElement('input');nic.dir='ltr';nic.placeholder='tun0 / wg0';nic.hidden=true;nic.maxLength=15;nic.setAttribute('aria-label',name+' VPN')
    out.after(nic)
    out.onchange=()=>{nic.hidden=out.selectedOptions[0]?.dataset.nic!=='1'}
   }
   input.add(new Option(t('Select inbound','انتخاب این‌باند'),''))
   out.add(new Option(t('Select outbound','انتخاب خروجی'),''))
   c?.inputs.forEach(v=>input.add(new Option(v,v)))
   c?.outputs.filter(v=>paid||name==='WARP'||v.protocol==='socks').forEach(v=>out.add(new Option(v.tag,v.tag)))
   if(paid){const o=new Option(t(...iface),'__nic__');o.dataset.nic='1';out.add(o)}
   if(paid){
    const add=a.querySelector('button')
    const entry=installed[service]||{installed:false,configured:false}
    const auto=new Option('','managed:'+service)
    auto.dataset.managed='1'
    const install=document.createElement('button'),remove=document.createElement('button')
    const fields=document.createElement('div')
    const note=document.createElement('p')
    install.className='setup'
    remove.className='removeService'
    a.querySelector('h3').append(install)
    fields.className='vpnFields'
    fields.innerHTML='<input type="file" multiple accept=".ovpn,.conf" dir="ltr"><input dir="ltr" autocomplete="off"><input type="password" dir="ltr" autocomplete="new-password"><button type="button"></button>'
    const [file,user,pw]=fields.querySelectorAll('input'),connect=fields.querySelector('button')
    const pick=document.createElement('select'),paste=document.createElement('textarea'),help=document.createElement('small')
    const stop=document.createElement('button'),test=document.createElement('button'),status=document.createElement('output')
    stop.type=test.type='button';paste.dir=pick.dir='ltr';paste.rows=2;paste.spellcheck=false;paste.maxLength=196608
    paste.autocomplete='off';status.setAttribute('aria-live','polite')
    file.before(help);file.after(pick,paste);fields.append(test,stop,status)
    pick.hidden=true
    let ip='',selected=''
    const reset=()=>{file.value=user.value=pw.value=paste.value='';pick.replaceChildren();pick.hidden=true;user.hidden=pw.hidden=false}
    function mode(){
     const wg=/^\s*\[Interface\]/m.test(paste.value)||/\.conf$/i.test(file.files[Number(pick.value)]?.name||'')
     user.hidden=pw.hidden=wg
     if(wg)user.value=pw.value=''
    }
    file.onchange=()=>{
      paste.value='';pick.replaceChildren()
      Array.from(file.files).forEach((f,i)=>pick.add(new Option(f.name,String(i))))
      pick.hidden=!file.files.length;mode()
    }
    pick.onchange=mode
    paste.oninput=()=>{file.value='';pick.hidden=true;pick.replaceChildren();mode()}
    add.before(fields,note)
    a.append(remove)
    let busy=false,phase=initial[service],err=''
    const labels={
     https:['Open the panel over HTTPS first.','ابتدا پنل را با HTTPS باز کنید.'],setup:['Install','نصب · Install'],working:['Please wait…','در حال انجام…'],installed:['Installed','نصب شد'],
     info:['Local node · Encrypted storage. Use manual VPN credentials. Without a saved route the preview expires after 5 minutes.','نود محلی · ذخیره رمزنگاری‌شده. مشخصات اتصال دستی را وارد کنید. بدون مسیر ذخیره‌شده اتصال آزمایشی بعد از ۵ دقیقه قطع می‌شود.'],
     invalid:['Check the .ovpn / .conf file and service credentials.','فایل ‎.ovpn / .conf‎ و مشخصات اتصال دستی را بررسی کنید.'],
     retry:['Connection not verified. Retry.','اتصال تأیید نشد. دوباره تلاش کنید.'],
     conflict:['Remove the saved route first.','ابتدا مسیر ذخیره‌شده را حذف کنید.'],
     fail:['Request failed. Check access and network.','عملیات انجام نشد. دسترسی و شبکه را بررسی کنید.'],
     ready:['Connection verified · TCP','اتصال تأیید شد · TCP']
    }
    function render(){
     if(entry.installed&&!auto.parentNode)out.add(auto,1)
     if(!entry.installed)auto.remove()
     auto.textContent=t('Managed VPN','اتصال مدیریت‌شده')
     const local=out.selectedOptions[0]===auto
     nic.hidden=out.selectedOptions[0]?.dataset.nic!=='1'
     fields.hidden=!local;remove.hidden=!entry.installed
     install.disabled=entry.installed||busy;remove.disabled=connect.disabled=busy
     install.textContent=t(...labels[entry.installed?'installed':busy?'working':'setup'])
     connect.textContent=busy?t(...labels.working):t('Connect & test','اتصال و تست')
     remove.textContent=t('Uninstall','حذف نصب')
     note.hidden=!local&&!err
     note.textContent=t(...labels[err||(phase==='ready'?'ready':'info')])
     file.ariaLabel=name+' .ovpn / .conf'
     help.textContent=t('Choose one or more country/server profiles or paste one below.','فایل‌های کشور و سرور را انتخاب کنید یا متن یک پیکربندی را وارد کنید.')
     pick.ariaLabel=t('Country / server','کشور / سرور')
     paste.placeholder=t('Paste OpenVPN or WireGuard profile','متن پروفایل OpenVPN یا WireGuard')
     paste.ariaLabel=paste.placeholder
     test.textContent=t('Test & show exit IP','تست و نمایش IP خروجی')
     stop.textContent=t('Disconnect','قطع اتصال')
     test.disabled=busy||phase!=='ready';stop.disabled=busy||!entry.configured||phase==='off'
     paste.disabled=pick.disabled=busy
     status.textContent=[phase==='ready'?t('Connected','متصل'):phase==='starting'?t('Connecting…','در حال اتصال…'):phase==='off'?t('Disconnected','قطع'):t('Unverified','تأیید نشده'),phase==='ready'?selected:'',phase==='ready'?ip:''].filter(Boolean).join(' · ')
     user.placeholder=t('VPN username','نام کاربری VPN');pw.placeholder=t('VPN password','رمز VPN')
     user.ariaLabel=user.placeholder;pw.ariaLabel=pw.placeholder
     add.disabled=busy||!out.value||(local&&phase!=='ready')
     out.disabled=busy;user.disabled=pw.disabled=file.disabled=busy
    }
    const call=async(path,method,body)=>{
      if(token!==localStorage.token)throw 'fail'
      const r=await fetch(url+path,{method,signal:ac.signal,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
      if(!r.ok)throw r.status===422?'invalid':r.status===409?'conflict':'fail'
      return r.json()
    }
    async function run(fn){
     busy=true;err='';render()
     try{await fn()}catch(e){if(phase==='starting')phase='unavailable';err=typeof e==='string'&&Object.hasOwn(labels,e)?e:'fail'}finally{busy=false;render()}
    }
    const path='/providers/'+service
    install.onclick=()=>{
      if(!confirm(name+' · '+t('Install the shared sing-box VPN client on this server? Only this provider will be enabled.','کلاینت مشترک sing-box روی سرور نصب و فقط این سرویس فعال شود؟')))return
      run(async()=>{
       await call(path+'/install','POST')
       entry.installed=true;installed[service]=entry;render();out.selectedIndex=1
      })
    }
    remove.onclick=()=>{
      if(policy.routes.some(r=>r.managed&&r.service===service)){err='conflict';render();return}
      if(confirm(name+' · '+t('Delete this profile and credentials?','پروفایل و اطلاعات اتصال حذف شوند؟')))run(async()=>{
       await call(path,'DELETE')
       entry.installed=entry.configured=false
       initial[service]=phase='off';out.selectedIndex=0;ip=selected='';reset()
      })
    }
    test.onclick=()=>run(async()=>{
      ip=''
      try{ip=(await call(path+'/test','POST')).ip}catch{phase='unavailable';throw 'retry'}
    })
    stop.onclick=()=>run(async()=>{
      if(policy.routes.some(r=>r.managed&&r.service===service))throw 'conflict'
      await call(path+'/disconnect','POST');ip='';initial[service]=phase='off'
    })
    connect.onclick=()=>run(async()=>{
      if(location.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(location.hostname))throw 'https'
      const f=file.files[Number(pick.value)]
      if((!f&&!paste.value.trim()&&(!entry.configured||user.value||pw.value))||f?.size>196608)throw 'invalid'
      phase='starting'
      ip=''
      const profile=f?await f.text():paste.value.trim()
      if(f&&!profile.trim())throw 'invalid'
      const payload=profile?{profile,username:user.value,password:pw.value}:{}
      pw.value=''
      await call(path+'/connect','POST',payload)
      entry.configured=true;selected=f?.name||'';reset()
      for(let i=0;i<36&&a.isConnected&&!ac.signal.aborted;i++){
        await new Promise(resolve=>setTimeout(resolve,3000))
        const info=await call('/local/'+service,'GET')
        if(info.state==='unavailable')throw 'retry'
        if(info.state==='ready'){initial[service]=phase='ready';return}
      }
      throw 'retry'
    })
    if(entry.installed){out.add(auto,1);out.selectedIndex=1}
    out.onchange=()=>{err='';render()}
    a.renderStatus=render;render()
    const poll=async()=>{
      if(ac.signal.aborted||!a.isConnected)return
      if(!busy&&!fields.hidden&&!document.hidden&&entry.configured){
        try{const info=await call('/local/'+service,'GET');if(!busy){phase=info.state;if(phase!=='ready')ip='';render()}}
        catch{if(!busy){phase='unavailable';render()}}
      }
      if(!ac.signal.aborted&&a.isConnected)setTimeout(poll,15000)
    }
    setTimeout(poll,15000)
   }
   if(!paid){
    a.className='localvpn'
    a.style.setProperty('--tone',service==='warp'?'#38bdf8':'#fb923c')
    a.querySelector('h3').textContent=name
    const auto=new Option('','managed:'+service)
    auto.dataset.managed='1'
    if(installed[service]?.installed){out.add(auto,1);out.selectedIndex=1}
    const add=a.querySelector('button')
    const note=document.createElement('p'),start=document.createElement('button')
    start.className='connect'
    add.before(note,start)
    let busy=false,phase=initial[service]||'off'
    const entry=installed[service]||{installed:false}
    const setup=document.createElement('button'),remove=document.createElement('button')
    setup.className='setup'
    remove.className='removeService'
    a.querySelector('h3').append(setup)
    a.append(remove)
    let change='',error='',ip=''
    const box=document.createElement('div')
    box.className='vpnFields'
    box.innerHTML='<select></select><input dir="ltr" autocomplete="off"><input type="password" dir="ltr" autocomplete="new-password"><input type="file" accept=".conf"><textarea dir="ltr" rows="2" maxlength="24576" autocomplete="off" spellcheck="false"></textarea><label><input type="checkbox" style="width:auto;min-height:0"> <span></span></label><output aria-live="polite"></output><button type="button"></button><button type="button"></button>'
    const [country,endpoint,key,file,paste,clear,status,test,stop]=box.querySelectorAll('select,input,textarea,output,button')
    const psy=service==='psiphon'
    for(const code of 'AT AU BE BG CA CH CZ DE DK EE ES FI FR GB HR HU IE IN IT JP LV NL NO PL PT RO RS SE SG SK US'.split(' '))country.add(new Option(code,code))
    country.value=entry.country||'US';country.hidden=!psy;file.hidden=paste.hidden=psy
    endpoint.value=entry.endpoint||''
    file.onchange=()=>{paste.value=''}
    paste.oninput=()=>{file.value=''}
    start.before(box);test.before(start)
    async function action(disconnect){
      if(busy||change||localStorage.token!==token)return
      busy=true;ip=error='';a.renderStatus()
      try{
        const res=await fetch(url+'/providers/'+service+(disconnect?'/disconnect':'/test'),{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store',signal:ac.signal})
        if(res.status===409){error='linked';return}
        if(!res.ok)throw Error()
        if(disconnect)initial[service]=phase='off'
        else ip=(await res.json()).ip
      }catch{error='failed'}finally{busy=false;a.renderStatus()}
    }
    test.onclick=()=>action(false);stop.onclick=()=>action(true)
    const poll=async()=>{
      if(ac.signal.aborted||!a.isConnected)return
      if(!busy&&!change&&!box.hidden&&!document.hidden&&token===localStorage.token){
        try{
         const r=await fetch(url+'/local/'+service,{headers:{Authorization:'Bearer '+token},signal:ac.signal,cache:'no-store'})
         if(!r.ok)throw Error()
         const info=await r.json()
         if(!busy&&!change){phase=info.state;if(phase!=='ready')ip='';a.renderStatus()}
        }catch{if(!busy){phase='unavailable';ip='';a.renderStatus()}}
      }
      if(a.isConnected&&!ac.signal.aborted)setTimeout(poll,15000)
    }
    setTimeout(poll,15000)
    async function manage(deleting){
      if(deleting&&policy.routes.some(r=>r.managed&&r.service===service)){
        error='linked';a.renderStatus();return
      }
      if(!confirm(name+' · '+(deleting?t('Remove this profile and stop its local proxy?','این پروفایل پاک و پراکسی محلی آن متوقف شود؟'):t('Install this service on the panel host?','این سرویس روی سرور پنل نصب شود؟'))))return
      change=deleting?'delete':'install';error='';a.renderStatus()
      try{
        if(localStorage.token!==token)throw Error()
        const res=await fetch(url+'/local/'+service+'/install',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:ac.signal,method:deleting?'DELETE':'POST'})
        if(res.status===409&&deleting){error='linked';return}
        if(!res.ok)throw Error()
        const data=await res.json()
        entry.installed=data.installed;installed[service]=entry
        phase=initial[service]='off'
        if(entry.installed){out.add(auto,1);out.selectedIndex=1}
        else {auto.remove();out.selectedIndex=0;entry.has_key=entry.has_profile=false;key.value=ip=endpoint.value=paste.value=file.value='';clear.checked=false;country.value='US'}
      }catch{error='failed'}finally{change='';a.renderStatus()}
    }
    setup.onclick=()=>manage(false)
    remove.onclick=()=>manage(true)
    a.renderStatus=()=>{
      setup.textContent=change?t('Please wait…','در حال انجام…'):entry.installed?t('Installed','نصب شد'):t('Install','نصب · Install')
      setup.disabled=busy||!!change||entry.installed
      remove.textContent=t('Uninstall','حذف نصب')
      remove.hidden=!entry.installed
      remove.disabled=busy||!!change;out.disabled=busy||!!change
      auto.textContent=t('Automatic · local node','خودکار · نود محلی')
      const local=out.selectedOptions[0]===auto
      note.hidden=start.hidden=box.hidden=!local
      note.textContent=psy?t('Psiphon via WARP · Country · TCP','سایفون از مسیر وارپ · کشور خروجی · TCP'):t('WARP · Optional key or WireGuard profile · TCP','وارپ · کلید اختیاری یا پروفایل WireGuard · TCP')
      country.ariaLabel=t('Exit country','کشور خروجی')
      try{const region=new Intl.DisplayNames([t('en','fa')],{type:'region'});for(const opt of country.options)opt.textContent=region.of(opt.value)+' · '+opt.value}catch{}
      endpoint.placeholder=t('Optional WARP endpoint · IP:port','سرور اختیاری وارپ · IP:port')
      key.placeholder=entry.has_key?t('WARP key saved','کلید وارپ ذخیره شد'):t('WARP key (optional)','کلید اختیاری وارپ')
      paste.placeholder=entry.has_profile?t('WireGuard saved','وایرگارد ذخیره شد'):t('Paste WireGuard profile','متن پروفایل WireGuard')
      for(const field of [endpoint,key,paste])field.ariaLabel=field.placeholder
      file.ariaLabel='WireGuard .conf'
      box.querySelector('span').textContent=t('Forget saved key/profile on connect','هنگام اتصال کلید یا پروفایل قبلی پاک شود')
      for(const el of [country,endpoint,key,file,paste,clear])el.disabled=busy||!!change
      stop.disabled=busy||!!change||phase==='off';test.disabled=busy||!!change||phase!=='ready'
      test.textContent=t('Test & show exit IP','تست و نمایش IP خروجی')
      stop.textContent=t('Disconnect','قطع اتصال')
      status.textContent=(phase==='ready'?t('Connected','متصل'):phase==='off'?t('Disconnected','قطع'):phase==='starting'?t('Connecting…','در حال اتصال…'):t('Unverified','تأیید نشده'))+(phase==='ready'&&ip?' · '+ip:'')
      const labels={off:['Connect & test','اتصال و تست'],starting:['Connecting…','در حال اتصال…'],retry:['Retry connection','تلاش دوباره'],unavailable:['Service unavailable · retry','سرویس در دسترس نیست · تلاش دوباره'],ready:['Connected · test again','متصل · تست دوباره']}
      start.textContent=t(...(labels[phase]||labels.off))
      if(error){
       note.hidden=false
       note.textContent=error==='invalid'?t('Check IP:port, key or WireGuard file. Use HTTPS.','آدرس، کلید یا فایل را بررسی کنید و از HTTPS استفاده کنید.'):error==='linked'?t('Remove and save linked routes first.','اول مسیرهای وابسته را حذف و ذخیره کنید.'):t('Operation failed. Retry.','عملیات انجام نشد. دوباره تلاش کنید.')
      }
      start.disabled=busy||!!change
      add.disabled=!!change||!out.value||(local&&phase!=='ready')
    }
    out.onchange=a.renderStatus
    start.onclick=async()=>{
      if(!confirm(t('Only for cores whose nodes all run on this panel host. Start Warp-Plus for this provider?','فقط برای هسته‌ای که همهٔ نودهایش روی همین سرور پنل هستند. Warp-Plus برای این سرویس اجرا شود؟')))return
      error='';busy=true;phase='starting';a.renderStatus()
      try{
       ip=''
       const f=file.files[0]
       if(f?.size>24576||(!window.isSecureContext&&(key.value||f||paste.value))){error='invalid';phase='retry';return}
       const payload={country:psy?country.value:'',key:key.value.trim(),profile:f?await f.text():paste.value.trim(),endpoint:endpoint.value.trim(),clear:clear.checked}
       for(let n=0;n<40&&!ac.signal.aborted&&a.isConnected;n++){
        if(localStorage.token!==token)throw Error()
        const res=await fetch(url+'/local/'+service,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:ac.signal,method:n?'GET':'POST',body:n?undefined:JSON.stringify(payload)})
        if(res.status===422){error='invalid';phase='retry';return}
        if(!n&&res.ok){
          if(payload.clear||payload.profile||payload.key){entry.has_key=!!payload.key;entry.has_profile=!!payload.profile}
          key.value=file.value=paste.value=payload.key=payload.profile='';clear.checked=false
        }
        if(!res.ok)throw Error()
        const info=await res.json()
        if(info.state==='ready'){phase='ready';break}
        if(info.state==='unavailable')throw Error()
        await new Promise(resolve=>setTimeout(resolve,3000))
       }
       if(phase!=='ready')phase='retry'
      }catch{phase='unavailable'}finally{initial[service]=phase;busy=false;a.renderStatus()}
    }
    a.renderStatus()
   }
   if(input.options.length===1){
    const why=document.createElement('p');why.textContent=t(...(input.options.length===1?noIn:noOut))
    input.disabled=true;addRoute.disabled=true;addRoute.hidden=true;a.append(why);$('#routes').append(a);continue
   }
   addRoute.onclick=()=>{
    const useNic=nic&&!nic.hidden
    if(useNic&&(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,14}$/.test(nic.value)||nic.value==='lo')){msg.textContent=t(...invalid);return}
    if(!input.value||!out.value||policy.routes.some(r=>r.core===c.id&&r.inbound===input.value)){msg.textContent=t('Choose an unused inbound and an outbound','یک این‌باند آزاد و خروجی انتخاب کنید');return}
    policy.routes.push({core:c.id,inbound:input.value,outbound:useNic?'interface:'+nic.value:out.value,service,...(out.selectedOptions[0]?.dataset.managed?{managed:true}:{}),...(useNic?{interface:nic.value}:{})});list();msg.textContent=t('Unsaved','ذخیره نشده')
   }
   $('#routes').append(a)
  }
  refresh()
 }
 cores.forEach(c=>$('#cores').add(new Option(c.name,c.id)))
 $('#cores').onchange=show;show();list()
 for(const k of ['domains','ips']){
  const a=document.createElement('article')
  a.innerHTML='<h3>'+(k==='domains'?t('🌐 Domain suffixes','🌐 پسوند دامنه‌ها'):t('🛡 Destination IPs','🛡 آی‌پی‌های مقصد'))+'</h3>'
  for(const [code,label] of Object.entries({ir:t('🇮🇷 Iran','🇮🇷 ایران'),ru:t('🇷🇺 Russia','🇷🇺 روسیه'),cn:t('🇨🇳 China','🇨🇳 چین'),vn:t('🇻🇳 Vietnam','🇻🇳 ویتنام')})){
   const l=document.createElement('label'),b=document.createElement('input')
   b.type='checkbox';b.setAttribute('role','switch');b.checked=policy[k].includes(code)
   b.onchange=()=>{policy[k]=policy[k].filter(v=>v!==code);if(b.checked)policy[k].push(code);msg.textContent=t('Unsaved','ذخیره نشده')}
   l.append(label,b);a.append(l)
  }
  $('#blocks').append(a)
 }
 refresh()
 msg.textContent=t('Applies on Xray restart','اعمال با راه‌اندازی مجدد Xray')
 $('#save').disabled=false
 $('#save').onclick=async()=>{
  $('#save').disabled=true;$('#routes').inert=$('#blocks').inert=$('#list').inert=$('#cores').disabled=true
  try{const snapshot=structuredClone(policy);await api({policy:snapshot,previous});Object.assign(previous,snapshot);msg.textContent=t('Saved. Restart affected Xray cores.','ذخیره شد. هسته‌های مربوط را مجدد راه‌اندازی کنید.')}
  catch(e){msg.textContent=e.message}finally{$('#routes').inert=$('#blocks').inert=$('#list').inert=$('#cores').disabled=$('#save').disabled=false}
 }
 }catch(e){
 if(!d.open||ac.signal.aborted)return
 msg.textContent=e.message
 const again=document.createElement('button')
 again.textContent=t('Retry','تلاش دوباره')
 again.onclick=()=>{d.close();openPage()}
 $('#scroll').replaceChildren(again)
 }
}
function sync(){
 for(const link of document.querySelectorAll(':is([data-sidebar=content],.fp-pop.aspect-square) a[href$="/core-settings/xray"]')){
  const li=link.closest('li')
  if(!li)continue
  const existing=li.parentElement.querySelector('[data-traffic139]')
  if(existing){const label='↗ '+t('Traffic routes','مسیرهای ترافیک');if(existing.lastElementChild.textContent!==label.slice(2))existing.lastElementChild.textContent=label.slice(2);continue}
  const row=document.createElement('li'),b=document.createElement('button')
  b.dataset.traffic139='1';b.type='button';b.className=link.className.replace(/\bactive\s*$/,'')
  b.style.cssText='width:100%;display:flex;gap:9px;align-items:center;border-radius:10px;padding:8px;cursor:pointer'
  b.textContent='↗ '+t('Traffic routes','مسیرهای ترافیک')
  b.onclick=()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));setTimeout(openPage,270)}
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
  icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true')
  icon.innerHTML='<path fill="none" stroke="currentColor" stroke-width="2" d="M5 19 19 5M6 5h13v13"/>'
  const label=document.createElement('span');label.textContent=b.textContent.slice(2)
  b.setAttribute('data-sidebar','menu-sub-button');b.replaceChildren(icon,label)
  row.append(b);li.after(row)
 }
}
let scheduled=false
new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['lang','dir']});sync()
})()
