;(()=>{
function mount(target,personal){
 const id=localStorage.token
 if(!id)return
 const wrap=document.createElement('div')
 wrap.dataset.appBrand=personal?'personal':'main'
 if(personal)target.after(wrap)
 else target.parentElement.after(wrap)
 const root=wrap.attachShadow({mode:'open'})
 const fa=/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)
 const t=(en,faLabel)=>fa?faLabel:en
 const url=personal?'/api/my-subscription/branding':'/api/settings/app-branding'
 root.innerHTML=`<style>
 :host{display:block;min-width:0;width:100%;margin:12px 0;grid-column:1/-1}
 *{box-sizing:border-box;font:inherit}
 section{border:1px solid #518bdf55;border-radius:16px;background:linear-gradient(120deg,#3882eb12,#9354ff0b);padding:16px;display:grid;gap:12px;font-size:14px;line-height:1.55}
 header,nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
 b{font-weight:650;font-size:16px}small,output{font-size:12px;opacity:.85}
 figure{margin:0;width:58px;height:58px;border-radius:15px;overflow:hidden;background:linear-gradient(140deg,#176ddc,#7446df);display:grid;place-items:center;color:white;font-size:23px}
 img{width:100%;height:100%;object-fit:cover}header div{flex:1;min-width:0;overflow-wrap:anywhere}
 input,button{background:#5275c110;border:1px solid #7790c962;color:inherit;padding:9px 12px;border-radius:10px;max-width:100%}
 input{width:100%;margin-top:5px}button{cursor:pointer;min-height:42px}
 button:last-child{color:white;background:linear-gradient(110deg,#1963d3,#7140db);border:0}
 button:disabled,input:disabled{opacity:.55;cursor:default}
 </style><section dir="${fa?'rtl':'ltr'}"><header><figure>F</figure><div><b>${t('App name & icon','نام و آیکون برنامه')}</b><br><small>${personal?t('Leave either field empty to inherit its default.','هر فیلد خالی از اشتراک اصلی گرفته می‌شود.'):t('Default for all accounts. An empty name uses the subscription title.','پیش‌فرض همه حساب‌ها. اگر نام خالی باشد عنوان اشتراک نمایش داده می‌شود.')}</small></div></header>
 <label>${t('App name','نام برنامه')}<input type=text maxlength=64 dir=auto placeholder="FARS VPN"></label>
 <input type=file hidden accept="image/png,image/webp,image/jpeg">
 <small>PNG · JPG · WebP · 5 MB · 192 × 192</small>
 <nav><button type=button>${t('Choose icon','انتخاب عکس')}</button><button type=button>${t('Remove','حذف عکس')}</button><button type=button>${t('Save app settings','ذخیره تنظیمات برنامه')}</button></nav>
 <output role=status></output></section>`
 const [name,file]=root.querySelectorAll('input'),[pick,remove,save]=root.querySelectorAll('button'),status=root.querySelector('output'),figure=root.querySelector('figure')
 let icon='',ready=false
 function busy(v){for(const x of [name,pick,save,file])x.disabled=v;remove.disabled=v||!icon}
 function preview(s){icon=s;figure.textContent=s?'':'F';if(s){const i=new Image();i.alt='';i.src=s;figure.append(i)}remove.disabled=!s}
 async function sync(write){
  busy(true);status.textContent=t('Please wait…','در حال پردازش…')
  try{
   if(id!==localStorage.token)throw Error()
   const r=await fetch(url,{method:write?'PUT':'GET',cache:'no-store',headers:{Authorization:'Bearer '+id,'Content-Type':'application/json'},body:write?JSON.stringify({name:name.value.trim(),icon}):undefined})
   if(!r.ok)throw Error()
   const v=await r.json()
   if(id!==localStorage.token||typeof v.name!=='string'||typeof v.icon!=='string')throw Error()
   name.value=v.name;preview(v.icon);ready=true
   status.textContent=write?t('Saved','ذخیره شد'):t('Save these settings separately.','تنظیمات برنامه را جداگانه ذخیره کنید.')
  }catch{status.textContent=t('Check access and connection. Changes were not saved.','دسترسی و اتصال را بررسی کنید. تغییرات ذخیره نشد.')}
  finally{busy(!ready)}
 }
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}}
 name.oninput=()=>status.textContent=''
 pick.onclick=()=>file.click()
 remove.onclick=()=>{preview('');status.textContent=t('Save to confirm','برای تأیید ذخیره کنید')}
 save.onclick=()=>sync(true)
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return
  busy(true);let bmp
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5000000)throw Error()
   bmp=await createImageBitmap(f)
   const canvas=document.createElement('canvas');canvas.width=canvas.height=192
   const size=Math.min(bmp.width,bmp.height)
   canvas.getContext('2d').drawImage(bmp,(bmp.width-size)/2,(bmp.height-size)/2,size,size,0,0,192,192)
   preview(canvas.toDataURL('image/png'));status.textContent=t('Save to confirm','برای تأیید ذخیره کنید')
  }catch{status.textContent=t('Invalid image or larger than 5 MB','تصویر نامعتبر یا بزرگ‌تر از ۵ مگابایت است')}
  finally{bmp?.close();busy(false)}
 }
 sync(false)
}
window.farsBrandMount=mount
function show(){
 const input=document.querySelector('input[name="profile_title"]')
 if(input&&!input.parentElement.parentElement.querySelector('[data-app-brand]'))mount(input,false)
}
let pending=false
new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;show()})}}).observe(document.documentElement,{childList:true,subtree:true})
show()
})()
;
(()=>{const s=document.createElement("style");s.textContent="html[data-fars-ad-free] body .drawer-ad{display:none!important}";document.head.append(s)})();
(()=>{
const style=document.createElement('style')
style.textContent="html body dialog:is(.master-license-dialog,.fars-personal-full)[open]{position:fixed!important;inset:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;width:100vw!important;height:100%!important;max-width:none!important;max-height:none!important;overflow:auto!important}\nhtml body dialog.master-license-dialog>div{height:100%}\nhtml body [data-sidebar=content]>[data-personal]{display:flex;flex:none;align-items:center;font:inherit;font-size:13px;gap:9px;padding:4px 6px;margin:0 1px;height:34px;border-radius:9px;cursor:pointer;background:transparent;color:inherit}\nhtml body [data-sidebar=content]>[data-personal] svg{padding:4px;box-sizing:border-box;border-radius:8px;color:#72c6ff;background:#183760}\nhtml body [data-sidebar=content]>[data-personal=hosts] svg{color:#61dec8;background:#123d43}\nhtml body [data-sidebar=content]>[data-personal]:hover{background:#6086dd26}\nhtml:not(.dark) body [data-sidebar=content]>:is(.master-entry,[data-farsai],[data-personal]){color:#172b50!important;background:transparent!important}\nhtml:not(.dark) body [data-sidebar=content]>:is(.master-entry,[data-farsai],[data-personal]) span{color:#172b50!important;-webkit-text-fill-color:#172b50!important}\nhtml:not(.dark) body [data-sidebar=content]>:is(.master-entry,[data-farsai],[data-personal]):is(:hover,:focus-visible){background:#e2ebff!important}\nhtml:not(.dark) body [data-sidebar=content]>.master-entry svg{background:#fff0c8!important;color:#915500!important}\nhtml:not(.dark) body [data-sidebar=content]>[data-farsai] svg{background:#eee6ff!important;color:#6432cb!important}\nhtml:not(.dark) body [data-sidebar=content]>[data-personal] svg{background:#dcecff!important;color:#1955a2!important}\nhtml:not(.dark) body [data-sidebar=content]>[data-personal=hosts] svg{background:#cef6ef!important;color:#00665d!important}\nhtml:not(.dark) body [data-sidebar=content]>:is(.master-entry,[data-farsai]) svg [stroke]:not([stroke=none]){stroke:currentColor!important}\nhtml:not(.dark) body [data-sidebar=content]>:is(.master-entry,[data-farsai]) svg [fill]:not([fill=none]){fill:currentColor!important}\n"
document.head.append(style)
const t=(en,fa)=>/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)?fa:en
const token=()=>localStorage.getItem('token')
async function api(id,body){
 if(!id||id!==token())throw Error()
 const r=await fetch('/api/my-subscription',{cache:'no-store',method:body?'PUT':'GET',headers:{Authorization:'Bearer '+id,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(id!==token()||!r.ok)throw Error()
 return r.json()
}
function closeMenu(){
 (document.querySelector('nav button[data-state=open]')||document).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))
}
let checked=0,checking=false,account,sub=false,hosts=false,active
function sync(){
 const id=token()
 if(account!==id){
  active?.close()
  account=id;document.documentElement.removeAttribute("data-post137");document.documentElement.removeAttribute("data-fars-ad-free");sub=false;hosts=false
  document.querySelectorAll('[data-personal]').forEach(x=>x.closest('li')?.remove())
  checked=0
 }
 if(id&&!checking&&!document.hidden&&Date.now()>=checked){
  checking=true
  api(id).then(r=>{
   if(id!==account||id!==token())return
   document.documentElement.toggleAttribute('data-post137',r.premium===true);hosts=r.hosts;sub=r.subscription===true
   document.documentElement.toggleAttribute("data-fars-ad-free",r.premium===true)
   if(!sub){active?.close();document.querySelectorAll('[data-personal]').forEach(x=>x.closest('li')?.remove())}
   checked=Date.now()+60000
  }).catch(()=>{if(id===account){document.documentElement.removeAttribute("data-post137");document.documentElement.removeAttribute("data-fars-ad-free");sub=false;hosts=false;active?.close();document.querySelectorAll('[data-personal]').forEach(x=>x.closest('li')?.remove());checked=Date.now()+15000}}).finally(()=>{checking=false;schedule()})
 }
 if(!id)return
 for(const el of document.querySelectorAll('[data-sidebar=content],.fp-pop.aspect-square')){
  const ref=Array.from(el.querySelectorAll('a[data-sidebar=menu-sub-button][href$="/notifications"]')).find(a=>Array.from(a.closest('ul').querySelectorAll('a')).every(x=>['#/notifications','#/my-hosts'].includes(x.getAttribute('href'))))
  if(!ref||!sub)continue
  const label=t('My Subscription','اشتراک من')
  const exists=el.querySelector('[data-personal=sub]')
  if(exists){if(exists.lastChild.textContent!==label)exists.lastChild.textContent=label;continue}
  const key='sub',b=document.createElement('button')
  b.type='button';b.dataset.personal=key
  b.className=ref.className
  b.dataset.sidebar='menu-sub-button';b.dataset.size='md'
  b.style.cssText='display:flex;align-items:center;width:100%;gap:8px;cursor:pointer;text-align:start'
   b.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(key==='sub'?'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M2 10h20M6 15h4"/>':'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>')+'</svg><span>'+label+'</span>'
   b.querySelector('svg').style.cssText='width:16px;height:16px;color:#5494eb;flex:none'
   b.onclick=()=>{closeMenu();setTimeout(()=>{if(token()===id)openPrefs(id)},210)}
   const li=document.createElement('li')
   li.append(b);ref.closest('li').before(li)
 }
}
let scheduled=false
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}}
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['lang']})
document.addEventListener('visibilitychange',schedule)
window.addEventListener('focus',schedule)
setInterval(()=>{if(!document.hidden)schedule()},60000)
window.addEventListener('storage',schedule);sync()
async function openPrefs(id){
 if(active?.open)return
 const d=document.createElement('dialog');active=d
 d.setAttribute('aria-label',t('My Subscription','اشتراک من'));d.className='fars-personal-full'
 const h=document.createElement('div');d.append(h)
 const root=h.attachShadow({mode:'open'})
 const fields=[
 ['title',t('Profile Title','عنوان اشتراک'),'FARS PANEL',100],
 ['hours',t('Update interval in hours (1–168)','بازهٔ به‌روزرسانی به ساعت (۱ تا ۱۶۸)'),'12',3],
 ['support',t('Telegram channel or support URL','کانال تلگرام یا لینک پشتیبانی'),'@channel',512],
 ['website',t('Profile website','وب‌سایت اشتراک'),'https://example.com',512],
 ['announcement',t('Announcement','پیام اطلاع‌رسانی'),t('News for your subscribers','پیام برای مشترکین شما'),300],
 ['link',t('Announcement URL','لینک اطلاع‌رسانی'),'https://example.com/news',512]]
 root.innerHTML="<style>\n*{box-sizing:border-box}\nmain{--bg:#f4f7ff;--fg:#102547;--line:#c8d6ed;--paper:white;--mu:#506387;background:var(--bg);color:var(--fg);min-height:var(--page-height,100dvh);padding:clamp(16px,5vw,68px);font:15px/1.7 system-ui,Tahoma,sans-serif}\n:host-context(.dark) main{--bg:#080f21;--fg:#eef4ff;--line:#304672;--paper:#101d39;--mu:#b6c8e8;color-scheme:dark}\nform{margin:auto;max-width:1024px}\nheader,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}\nh1{font-size:clamp(21px,4vw,32px);margin:0}\np{color:var(--mu);margin:12px 0 24px}\nfieldset{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px;background:var(--paper);border:1px solid var(--line);border-radius:20px;padding:clamp(14px,3vw,32px);min-width:0;margin:0}\nlabel{min-width:0;font-weight:600}\ninput,button{background:var(--bg);color:var(--fg);font:inherit;border:1px solid var(--line);border-radius:12px;padding:10px 14px}\ninput{display:block;width:100%;margin-top:7px;font-weight:400}\ninput::placeholder{color:var(--mu)}\nbutton{cursor:pointer;background:var(--paper)}\n:focus-visible{outline:3px solid #568aff}\nbutton[type=submit]{background:linear-gradient(115deg,#205cce,#6933cc);color:white;border-color:transparent}\nbutton:disabled{opacity:.6}\nfooter{justify-content:flex-end;flex-wrap:wrap}\noutput{display:block;min-height:32px;margin:10px 0;color:var(--mu)}\nmain{--accent:#245bd1;--glow:#d8e6ff;--edge:#ffffff;--soft:#ecf3ff;background:radial-gradient(ellipse at 85% 0%,var(--glow),transparent 58%),var(--bg);padding:clamp(10px,2vw,24px);font-family:inherit;font-size:14px}\n:host-context(.dark) main{--accent:#94bdff;--glow:#192d5a;--edge:#1a3055;--soft:#182d53;--bg:#080f21;--line:#293e65;--paper:#0e1931;--mu:#adbed9}\nform{max-width:none}\nheader,h1,.row{display:flex;align-items:center;gap:10px}\nh1{font-size:clamp(19px,2.1vw,28px)}\nh1 svg{color:var(--accent);background:var(--soft);border:1px solid var(--line);border-radius:13px;width:40px;height:40px;padding:8px}\np{margin:8px 0 20px}\nfieldset{background:none;border:none;padding:0;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}\narticle,.picker{background:linear-gradient(145deg,var(--edge),var(--paper) 60%);border:1px solid var(--line);border-radius:18px;padding:clamp(14px,1.7vw,22px);box-shadow:0 6px 20px #02123809,inset 0 1px #ffffff12;min-width:0}\narticle:focus-within{border-color:var(--accent)}\n.row{min-height:34px;gap:7px;flex-wrap:wrap}\n.row svg,.help{color:var(--accent)}\n.help{padding:0;width:34px;height:34px;border-radius:50%;font:bold 14px monospace;background:var(--soft)}\n.help+.help{border:0;background:transparent}\nsmall{display:block;color:var(--mu);margin-top:7px;font-size:13px}\ninput{font-size:16px;min-width:0}\nbutton:hover{border-color:var(--accent);filter:brightness(1.05)}\n.picker{position:fixed;inset:auto;margin:0;color:var(--fg);width:min(410px,calc(100vw - 24px));max-width:none;max-height:78dvh;padding:0;box-shadow:0 18px 56px #020e3050}\n.picker[open]{display:flex;flex-direction:column}\n.picker::backdrop{background:#020a2029}\n.picker header{padding:9px 14px;border-bottom:1px solid var(--line)}\n.picker header button{padding:5px 10px}\nsection{overflow:auto;padding:6px;overscroll-behavior:contain}\nsection button{width:100%;display:flex;align-items:center;text-align:start;gap:10px;font-size:13px;border:0;background:transparent;padding:10px;color:var(--mu)}\nsection button:hover,section button:focus-visible{background:var(--soft)}\ncode{color:var(--accent);font-size:12px}\nfooter{padding-bottom:env(safe-area-inset-bottom)}\n@media(max-width:720px){fieldset{grid-template-columns:1fr;gap:12px}footer button{padding:10px}p{font-size:13px}header button{padding:8px 12px}}\n.picker{width:min(282px,calc(100vw - 24px));border-radius:13px;font-size:12px}\n.picker header{padding:5px 10px;border:0;gap:4px}\n.picker header button{font-size:13px;padding:0;width:24px;height:24px;border:0;background:transparent}\n.picker section{padding:0 6px 6px}\n.picker section button{min-height:25px;padding:2px 6px;gap:8px;font-size:11.5px;line-height:1.35;border-radius:6px;white-space:nowrap}\n.picker section span{overflow:hidden;text-overflow:ellipsis}\n.picker code{font-size:11px}\n.picker::backdrop{background:transparent}\n.help{width:24px;height:24px;font-size:12px;border-color:transparent;background:none}\n.help:first-of-type{box-shadow:inset 0 0 0 1px var(--mu);transform:scale(.76)}\n.row{min-height:25px;gap:6px}\narticle{padding:12px 14px;border-radius:14px}\ninput{padding:7px 10px;margin-top:5px;font-size:14px}\nsmall{font-size:12px;margin-top:4px}\nfieldset{gap:10px}\n:host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}</style><main><form autocomplete=\"off\"><header><h1></h1><button type=\"button\">\u2715</button></header><p></p><fieldset></fieldset><output role=\"status\"></output><footer><button type=\"button\"></button><button type=\"submit\"></button></footer></form></main>\n"
 const display=document.createElement('style')
 display.textContent="main dialog.picker[open]{\n position:fixed;inset:0!important;margin:auto!important;height:fit-content;\n max-height:calc(100dvh - 36px);width:min(380px,calc(100vw - 28px));\n color:var(--fg);background:var(--paper,#fff)!important;isolation:isolate;\n box-shadow:0 20px 70px #0005;overflow:hidden;padding:0;border-radius:18px;font-size:14px\n}\nmain dialog.picker::backdrop{background:rgba(3,10,26,.64);backdrop-filter:blur(4px)}\nmain dialog.picker header{flex:none;padding:10px 14px;border-bottom:1px solid var(--line);line-height:1.55}\nmain dialog.picker header button,.row button.help{flex:0 0 36px;width:36px;height:36px;min-height:36px;transform:none;padding:0;display:grid;place-items:center}\n.row label{min-width:0;overflow-wrap:anywhere;line-height:1.6}\n.row svg{flex:none}\nmain dialog.picker section{display:block;min-height:0;overflow:auto;overscroll-behavior:contain;padding:6px 10px 12px}\nmain dialog.picker section button{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;width:100%;padding:8px;min-height:44px;gap:4px 10px;white-space:normal;text-align:start;color:var(--fg);background:transparent;font-size:13px;line-height:1.5}\nmain dialog.picker section button:nth-child(odd){background:var(--soft)}\nmain dialog.picker section button:is(:hover,:focus-visible){box-shadow:inset 0 0 0 2px var(--accent)}\nmain dialog.picker section code{direction:ltr;unicode-bidi:isolate;color:var(--accent);font-size:12px;overflow-wrap:anywhere;white-space:normal}\nmain dialog.picker section span{overflow:visible}\nmain form footer{flex-wrap:wrap;gap:10px;padding-bottom:max(16px,env(safe-area-inset-bottom))}\nmain form footer button{flex:1 1 130px;min-height:44px;white-space:normal}\nmain fieldset{min-inline-size:0}\nmain input{scroll-margin-block:72px}\n@media(max-width:420px){main form fieldset{padding:7px}main form article{padding:12px}main .row{gap:5px}}\n"
 display.textContent+="\n  main .row button.help:first-of-type{box-shadow:none;background:none;position:relative;font-size:0;flex-basis:30px;width:30px}\n  main .row button.help:first-of-type::after{content:'!';display:grid;place-items:center;width:16px;height:16px;font:700 11px/1 system-ui;border-radius:50%;border:1px solid currentColor;background:var(--soft)}\n  main dialog.picker[open]{width:min(354px,calc(100vw - 32px));max-height:min(65dvh,460px)}\n  main dialog.picker section button{min-height:38px;padding:6px 8px}\n  main dialog.picker header{padding:7px 12px}\n  main form footer button:not([type=submit]),main .row button.help+.help{background:var(--soft);border:1px solid var(--line);border-radius:10px;color:var(--accent)}\n  ";display.textContent+="main .row button.help:first-of-type{transform:translateY(-3px);align-items:center}main dialog.picker[open]{margin:0!important;width:min(298px,calc(100vw - 24px));display:flex;flex-direction:column;border:1px solid var(--line);border-radius:13px;box-shadow:0 6px 24px #0004}main dialog.picker section{min-height:0;overflow:auto;overscroll-behavior:contain}main dialog.picker header{font-size:12px}";root.append(display)
 const form=root.querySelector('form'),status=root.querySelector('output'),set=root.querySelector('fieldset')
 form.dir=t('ltr','rtl')
 root.querySelector('h1').textContent=t('My Subscription','اشتراک من')
 root.querySelector('p').textContent=t('For your users only. Blank fields inherit panel defaults. Refresh timing depends on the client.','فقط برای کاربران شما. فیلدهای خالی از پیش‌فرض پنل استفاده می‌کنند. زمان به‌روزرسانی به برنامهٔ کاربر بستگی دارد.')
 const vars=[
 ['USERNAME','Username','نام کاربر'],['DATA_USAGE','Data used','حجم مصرف‌شده'],['DATA_LEFT','Remaining data','حجم باقی‌مانده'],['DATA_LIMIT','Data limit','سقف حجم'],['DAYS_LEFT','Days remaining','روزهای باقی‌مانده'],['EXPIRE_DATE','Expiry date','تاریخ انقضا'],['JALALI_EXPIRE_DATE','Jalali expiry date','تاریخ انقضای شمسی'],['TIME_LEFT','Time remaining','زمان باقی‌مانده'],['STATUS_EMOJI','Status emoji','شکلک وضعیت'],['USAGE_PERCENTAGE','Usage percentage','درصد مصرف'],['ADMIN_USERNAME','Admin username','نام ادمین']]
 const paths=['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2','M3 11 21 3l-4 18-6-6-4 3v-6zm4 1 14-9','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18','M3 8h7l10-4v16l-10-4H3zM10 8v8M5 16l2 5h4l-2-5','M14 3h7v7m0-7L10 14M10 5H4v15h15v-6']
 const notes=[t('Name shown in the client.','نام نمایشی در برنامهٔ کاربر'),t('Suggested refresh interval for supported apps.','بازهٔ پیشنهادی برای برنامه‌های سازگار'),t('Use @channel or an HTTP(S) link.','شناسهٔ کانال یا لینک پشتیبانی'),t('Your public website.','نشانی وب‌سایت شما'),t('Short message shown to subscribers.','پیام کوتاه برای مشترکین'),t('Optional link for more details.','لینک اختیاری برای اطلاعات بیشتر')]
 const icon=path=>'<svg width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
 root.querySelector('h1').insertAdjacentHTML('afterbegin',icon('M3 5h18v14H3zM3 10h18M7 15h4'))
 const panel=document.createElement('dialog')
 panel.className='picker';panel.dir=form.dir;panel.setAttribute('aria-label',t('Insert variable','درج متغیر'))
 panel.innerHTML='<header><strong></strong><button type="button">✕</button></header><section></section>'
 root.querySelector('main').append(panel)
 const dismiss=panel.querySelector('button')
 dismiss.ariaLabel=t('Close','بستن');dismiss.onclick=()=>panel.close()
 panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}}
 function picker(i,b){
  const area=panel.querySelector('section')
  area.replaceChildren()
  panel.querySelector('strong').textContent=t('Choose a variable to insert','برای درج، متغیر را انتخاب کنید')
  for(const [key,en,fa] of vars){
   const el=document.createElement('button'),v='{'+key+'}'
   el.type='button';el.innerHTML='<code dir="ltr">'+v+'</code><span>'+t(en,fa)+'</span>'
   el.disabled=i.value.length-i.selectionEnd+i.selectionStart+v.length>i.maxLength
   el.onclick=()=>{i.setRangeText(v,i.selectionStart,i.selectionEnd,'end');panel.close();i.focus();i.dispatchEvent(new Event('input',{bubbles:true}))}
   area.append(el)
  }
  if(panel.open)panel.close()
  const clear=new AbortController(),opts={signal:clear.signal}
  panel.show()
  b.setAttribute('aria-expanded','true')
  function place(){
   const r=b.getBoundingClientRect(),below=innerHeight-r.bottom-20,above=r.top-20,down=below>=220||below>=above
   panel.style.maxHeight=Math.min(244,down?below:above)+'px'
   const x=Math.max(12,Math.min(innerWidth-panel.offsetWidth-12,r.left+r.width/2-panel.offsetWidth/2))
   panel.style.setProperty('inset',(down?r.bottom+6:r.top-panel.offsetHeight-6)+'px auto auto '+x+'px','important')
  }
  place()
  window.addEventListener('resize',place,opts)
  root.addEventListener('scroll',e=>{if(!panel.contains(e.target))place()},{...opts,capture:true})
  root.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!b.contains(e.target))panel.close()},opts)
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.close();b.focus()}},{...opts,capture:true})
  panel.addEventListener('close',()=>{clear.abort();b.setAttribute('aria-expanded','false')},{once:true})
  area.scrollTop=0

 }
 for(const [n,[key,label,placeholder,max]] of fields.entries()){
  const card=document.createElement('article'),l=document.createElement('label'),i=document.createElement('input')
  card.innerHTML='<div class="row">'+icon(paths[n])+'</div>'
  const row=card.firstChild
  row.append(l);l.htmlFor=i.id='field-'+key
  l.textContent=label;i.name=key;i.placeholder=placeholder;i.maxLength=max
  i.dir=['title','announcement'].includes(key)?'auto':'ltr'
  if(key==='hours')Object.assign(i,{type:'number',step:'1',min:'1',max:'168'})
  else if(['website','link'].includes(key))i.type='url'
  if(['title','announcement'].includes(key)){
   for(const text of ['!']){
    const b=document.createElement('button')
    b.type='button';b.textContent=text;b.className='help';b.dir='ltr'
    b.ariaLabel=label+' · '+(text==='!'?t('Variable guide','راهنمای متغیرها'):t('Insert variable','درج متغیر'))
    b.title=b.ariaLabel;b.onclick=()=>picker(i,b);row.append(b)
   }
  }
  const note=document.createElement('small');note.textContent=notes[n];note.id='hint-'+key;i.setAttribute('aria-describedby',note.id)
  card.append(i,note);set.append(card)
 }
 const close=form.querySelector('header button'),reset=root.querySelector('footer button'),save=root.querySelector('button[type=submit]')
 close.ariaLabel=t('Close','بستن');close.onclick=()=>d.close()
 reset.textContent=t('Use defaults','پیش‌فرض‌ها')
 reset.onclick=()=>{form.reset();status.textContent=t('Save to restore defaults','برای بازگردانی پیش‌فرض‌ها ذخیره کنید')}
 save.textContent=t('Save changes','ذخیره تغییرات')
 form.oninput=()=>status.textContent=''
 d.onclose=()=>{if(panel.open)panel.close();d.remove();if(active===d)active=null}
 document.body.append(d);window.farsOpenPage(d,'[data-personal=sub]');window.farsBrandMount(set,true)
 function fill(p){for(const [k] of fields)form.elements[k].value=p[k]??''}
 function busy(v){set.disabled=reset.disabled=save.disabled=v}
 busy(true);status.textContent=t('Loading…','در حال دریافت…')
 try{fill((await api(id)).settings);busy(false);status.textContent=''}
 catch{status.textContent=t('Unable to load settings','دریافت تنظیمات ناموفق بود');const retry=document.createElement('button');retry.type='button';retry.textContent=t('Retry','تلاش دوباره');retry.onclick=()=>{d.close();openPrefs(id)};status.after(retry);return}
 form.onsubmit=async e=>{
  e.preventDefault();if(set.disabled)return
  const body=Object.fromEntries(new FormData(form));body.hours=body.hours?Number(body.hours):null
  busy(true);status.textContent=t('Saving…','در حال ذخیره…')
  try{fill(await api(id,body));status.textContent=t('Saved','ذخیره شد')}
  catch{status.textContent=t('Save failed. Check the URLs and your connection.','ذخیره نشد. لینک‌ها و اتصال را بررسی کنید.')}
  finally{busy(false)}
 }
}
})()
