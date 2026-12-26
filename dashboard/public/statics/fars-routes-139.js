(()=>{
const fa=()=>/^fa/i.test(document.documentElement.lang||localStorage.i18nextLng)
const t=(a,b)=>fa()?b:a
const phrases=[["ltr", "rtl"], ["Traffic routes", "مسیرهای ترافیک"], ["Close", "بستن"], ["Use configured Psiphon SOCKS or WARP WireGuard/SOCKS outbounds. Country and license are managed by the provider client.", "خروجی سایفون SOCKS یا وارپ WireGuard و SOCKS را انتخاب کنید. کشور و لایسنس در کلاینت سرویس تنظیم می‌شوند."], ["Global blocking", "مسدودسازی سراسری"], ["All Xray inbounds, including direct routes. Domains match country suffixes. IP blocking requires geoip.dat on each node.", "تمام این‌باندهای Xray حتی مسیر مستقیم. دامنه‌ها با پسوند کشور تشخیص داده می‌شوند. برای IP فایل geoip.dat روی هر نود لازم است."], ["Save", "ذخیره"], ["Session changed", "نشست تغییر کرده است"], ["Owner access required", "فقط مالک پنل"], ["Check settings and reload", "تنظیمات را بررسی و صفحه را بازخوانی کنید"], ["Session changed", "نشست تغییر کرده است"], ["Remove", "حذف"], ["Unsaved", "ذخیره نشده"], ["Add route", "افزودن مسیر"], ["Select inbound", "انتخاب این‌باند"], ["Select outbound", "انتخاب خروجی"], ["Choose an unused inbound and an outbound", "یک این‌باند آزاد و خروجی انتخاب کنید"], ["Unsaved", "ذخیره نشده"], ["🌐 Domain suffixes", "🌐 پسوند دامنه‌ها"], ["🛡 Destination IPs", "🛡 آی‌پی‌های مقصد"], ["🇮🇷 Iran", "🇮🇷 ایران"], ["🇷🇺 Russia", "🇷🇺 روسیه"], ["🇨🇳 China", "🇨🇳 چین"], ["🇻🇳 Vietnam", "🇻🇳 ویتنام"], ["Unsaved", "ذخیره نشده"], ["Applies on Xray restart", "اعمال با راه‌اندازی مجدد Xray"], ["Saved. Restart affected Xray cores.", "ذخیره شد. هسته‌های مربوط را مجدد راه‌اندازی کنید."], ["Traffic routes", "مسیرهای ترافیک"], ["Traffic routes", "مسیرهای ترافیک"]]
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
</style>
 <main dir="${t('ltr','rtl')}"><header><h2><svg aria-hidden="true" width="17" height="17" style="vertical-align:middle;margin-inline-end:6px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 19 19 5M6 5h13v13"/></svg>${t('Traffic routes','مسیرهای ترافیک')}</h2><button id="x" aria-label="${t('Close','بستن')}">✕</button></header><div id="scroll" tabindex="0">
 <p>${t('Use configured Psiphon SOCKS or WARP WireGuard/SOCKS outbounds. Country and license are managed by the provider client.','خروجی سایفون SOCKS یا وارپ WireGuard و SOCKS را انتخاب کنید. کشور و لایسنس در کلاینت سرویس تنظیم می‌شوند.')}</p>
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
  for(const el of root.querySelectorAll('h2,h3,p,label,button,output,#routes option[value=""]')){
   for(const node of el.childNodes)if(node.nodeType===3){
    const value=translateText(node.data)
    if(node.data!==value)node.data=value
   }
  }
  $('#x').ariaLabel=t('Close','بستن')
  for(const a of root.querySelectorAll('#routes article')){
   const [input,out]=a.querySelectorAll('select')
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
  if(!r.ok)throw Error(r.status===403?t('Owner access required','فقط مالک پنل'):t('Check settings and reload','تنظیمات را بررسی و صفحه را بازخوانی کنید'))
  if(token!==localStorage.token)throw Error(t('Session changed','نشست تغییر کرده است'))
  return r.json()
 }
 try{
 const {policy:previous,cores}=await api()
 const policy=structuredClone(previous)
 function list(){
  $('#list').replaceChildren()
  policy.routes.forEach((r,i)=>{
   const row=document.createElement('div'),b=document.createElement('button')
   row.textContent=(cores.find(x=>x.id===r.core)?.name||r.core)+' · '+r.service+' · '+r.inbound+' → '+r.outbound
   b.textContent=t('Remove','حذف');b.onclick=()=>{policy.routes.splice(i,1);list();msg.textContent=t('Unsaved','ذخیره نشده')}
   row.append(b);$('#list').append(row)
  })
 }
 function show(){
  const c=cores.find(x=>x.id===Number($('#cores').value))
  $('#routes').replaceChildren()
  for(const name of ['Psiphon','WARP']){
   const a=document.createElement('article')
   a.innerHTML='<h3>'+(name==='WARP'?'☁️ ':'🟠 ')+name+'</h3><select aria-label="Inbound"></select><select aria-label="Outbound"></select><button>＋ '+t('Add route','افزودن مسیر')+'</button>'
   const [input,out]=a.querySelectorAll('select')
   input.add(new Option(t('Select inbound','انتخاب این‌باند'),''))
   out.add(new Option(t('Select outbound','انتخاب خروجی'),''))
   c?.inputs.forEach(v=>input.add(new Option(v,v)))
   c?.outputs.filter(v=>name==='WARP'||v.protocol==='socks').forEach(v=>out.add(new Option(v.tag,v.tag)))
   a.querySelector('button').onclick=()=>{
    if(!input.value||!out.value||policy.routes.some(r=>r.core===c.id&&r.inbound===input.value)){msg.textContent=t('Choose an unused inbound and an outbound','یک این‌باند آزاد و خروجی انتخاب کنید');return}
    policy.routes.push({core:c.id,inbound:input.value,outbound:out.value,service:name.toLowerCase()});list();msg.textContent=t('Unsaved','ذخیره نشده')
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
 }catch(e){msg.textContent=e.message}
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
