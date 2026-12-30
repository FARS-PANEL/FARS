(()=>{
const t=(en,fa)=>/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)?fa:en
fetch('/api/studio/brand',{cache:'no-store'}).then(r=>r.json()).then(b=>{
 if(!b.brand)return
 const apply=()=>{
 if(!location.hash.includes('login')&&!document.querySelector('input[type=password]'))return
 document.title=b.brand
 const img=document.querySelector('img[src*="fars.svg"]')
 if(img&&b.logo){img.referrerPolicy='no-referrer';img.src=b.logo;img.alt=b.brand}
 }
 apply();window.addEventListener('hashchange',()=>setTimeout(apply,400))
 }).catch(()=>{})
const token=()=>localStorage.getItem('token')
let id,dialog,state,check=0,busy=false
async function api(auth,body){
 const res=await fetch('/api/my-domains',{cache:'no-store',method:body?.origins?'PUT':body?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify(body?.origins||body)})
 if(auth!==token())throw Error()
 if(!res.ok){
  const detail=(await res.json().catch(()=>({}))).detail
  throw Error(res.status===403?t('Access denied','دسترسی ندارید'):detail==='in_use'?t('Disable active domains before changing this target.','قبل از تغییر مقصد، دامنه‌های فعال مربوط به آن را غیرفعال کنید.'):detail==='dns'?t('Check CNAME and TXT. Use DNS only and wait for propagation.','رکوردهای CNAME و TXT را بررسی کنید. پروکسی DNS را خاموش کنید و تا انتشار رکوردها صبر کنید.'):detail==='occupied'?t('Domain already registered.','دامنه قبلاً ثبت شده است.'):res.status===409?t('Refresh and retry.','صفحه را تازه کنید و دوباره تلاش کنید.'):t('Check the name and domain settings.','نام و تنظیمات دامنه را بررسی کنید.'))
 }
 return res.json()
}
function sync(){
 const auth=token()
 if(id!==auth){id=auth;state=null;check=0;dialog?.close()}
 if(id&&!busy&&!dialog?.open&&Date.now()>check&&!document.hidden){
  check=Date.now()+30000
  api(auth).then(d=>{if(auth===id&&!busy)state=d}).catch(()=>{if(auth===id)state=null}).finally(sync)
 }
 if(!state?.allowed||!state.premium){
  document.querySelectorAll('[data-md-entry]').forEach(x=>x.remove())
  dialog?.close()
  return
 }
 for(const ref of document.querySelectorAll('[data-sidebar=content] a[data-sidebar=menu-sub-button][href$="/notifications"],.fp-pop a[data-sidebar=menu-sub-button][href$="/notifications"]')){
  const list=ref.closest('ul')
  if(!list||[...list.querySelectorAll('a')].some(a=>!['#/notifications','#/my-hosts'].includes(a.getAttribute('href'))))continue
  let li=list.querySelector('[data-md-entry]')
  if(!li){
   li=document.createElement('li');li.dataset.mdEntry=''
   const b=document.createElement('button')
   b.type='button';b.className=ref.className;b.dataset.sidebar='menu-sub-button';b.dataset.size='md'
   b.style.cssText='display:flex;align-items:center;width:100%;gap:8px;cursor:pointer;text-align:start'
   b.innerHTML='<svg aria-hidden="true" class="lucide lucide-globe" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg><span></span><small style="font-size:11px;color:#a78bfa;border:1px solid #9272dc66;padding:1px 5px;border-radius:7px">Premium</small>'
   b.onclick=()=>{(document.querySelector('nav button[data-state=open]')||document).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));setTimeout(()=>{if(auth===token()&&state?.allowed&&state.premium)open(auth)},200)}
   li.append(b);ref.closest('li').before(li)
  }
  const label=t('My Domain','دامنه من'),span=li.querySelector('button > span')
  if(span.textContent!==label)span.textContent=label
 }
}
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

function open(auth){
 let activeTab=0;const expanded=new Set()
 if(dialog?.open)return
 const d=dialog=document.createElement('dialog')
 d.dir=t('ltr','rtl');d.setAttribute('aria-label',t('My Domain','دامنه من'))
 d.style.cssText='position:fixed;inset:0;padding:0;border:0;border-radius:20px;margin:auto;width:min(94vw,700px);max-width:94vw;background:transparent;overflow:hidden;max-height:90dvh;color:inherit'
 d.style.cssText+=';width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0!important'
 const box=document.createElement('div');d.append(box)
 const root=box.attachShadow({mode:'open'})
 const dark=document.documentElement.classList.contains('dark')||document.documentElement.dataset.theme==='dark'||getComputedStyle(document.body).color.match(/rgba?\((\d+)/)?.[1]>150
 root.innerHTML=`<style>
 *{box-sizing:border-box}main{--line:${dark?'#344567':'#cbd8ef'};background:${dark?'#0c152c':'#f3f7ff'};color:${dark?'#eef4ff':'#172849'};font-size:14px;font-family:inherit;line-height:1.75;max-height:88dvh;overflow:auto;overscroll-behavior:contain;padding:0 16px max(16px,env(safe-area-inset-bottom))}
 header,section,footer,aside{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
 header{position:sticky;top:0;background:inherit;padding:12px 0;z-index:1;border-bottom:1px solid var(--line)}
 header strong{font-size:18px}strong{margin-inline-end:auto}article{padding:15px;margin-top:14px;border:1px solid var(--line);border-inline-start:3px solid #4986f9;border-radius:16px;background:${dark?'#132041':'white'}}
 article:last-of-type{border-inline-start-color:#0bbfa7}p,small{font-size:13px;opacity:.86;margin:7px 0}button,input,a{font:inherit;font-size:14px;border:1px solid var(--line);border-radius:11px;color:inherit;background:transparent;padding:8px 13px;min-height:44px;cursor:pointer;text-decoration:none}
 input{flex:1;min-width:0;width:100%;cursor:text}button:hover,a:hover{border-color:#4986f9}button:disabled{opacity:.5;cursor:wait}.primary{background:linear-gradient(120deg,#1464de,#6341d7);color:white}.danger{color:${dark?'#ff9da8':'#ac1f39'}}output{display:block;position:sticky;top:72px;background:inherit;overflow-wrap:anywhere;color:${dark?'#ffc280':'#904320'}}code{display:block;overflow-wrap:anywhere;text-align:left;direction:ltr;margin:12px 0;font-size:14px}em{font-size:12px;font-style:normal;border-radius:20px;padding:3px 9px;background:#8396bd22}.on{background:#10b98126;color:${dark?'#58e2b2':'#05664b'}}footer{margin-top:10px}
 main{height:100dvh;max-height:none;padding-inline:max(14px,calc((100vw - 1200px)/2));padding-top:env(safe-area-inset-top);scroll-padding-top:115px}header{z-index:3}output{z-index:2}article{min-width:0}article input{font-size:16px}article.owner{border-inline-start-color:#9567ff}article.owner input{display:block;margin:5px 0 12px}article.owner label{display:block}button:focus-visible,input:focus-visible{outline:2px solid #4986f9}
 @media(min-width:850px){main>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}main>div>p,.owner,main>div>a{grid-column:1/-1}.owner section{flex-wrap:nowrap}.owner label{flex:1;min-width:0}article{margin:0}main>div>a{justify-self:start}}
 @media(max-width:420px){header small{display:none}header strong{font-size:16px}article{padding:12px}aside input{flex-basis:100%}}
:host{--bg:#0b1429;--card:#111e3b;--stroke:#30476c;--fg:#f4f7ff;--muted:#a9bad7;--cyan:#51bdff;--in:#0c1730;--blue:#182b51;--mint:#50e2ba;--light:#93b5ff}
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
main>div{display:block!important}
main .tabs{display:flex;gap:12px;border-bottom:1px solid var(--stroke);margin-bottom:18px}
.tabs button{background:none;border:none;border-bottom:3px solid transparent;flex:1;padding:13px 0;border-radius:0;color:var(--muted);font-size:15px}
.tabs button[aria-selected=true]{border-color:#19b5ff;color:var(--fg);font-weight:600}
main article.owner{border:1px solid var(--stroke);padding:16px;margin:0}
main .owner>strong{display:flex;gap:9px;align-items:center;font-size:18px;margin:0 0 15px}
.owner>strong small{margin:0;margin-inline-start:auto;border-radius:9px;padding:3px 8px;background:var(--blue);font-size:12px}
main .owner section{display:block}
main .owner label{display:block;margin:10px 0;font-size:14px;font-weight:500}
main .owner input{display:block;margin:5px 0 13px;width:100%;font-size:16px}
main .owner footer{display:block;margin:0}
main .owner footer button{display:block;width:100%;min-height:44px}
main .owner footer .primary{margin-top:16px;background:linear-gradient(115deg,#1874f6,#6538ec)}
main .owner footer button:last-child,main .textLink{border:none;background:none;color:var(--cyan);font-size:14px;padding:6px 0}
main .owner footer button:last-child{margin:6px 0 -7px}
main .owner .textLink{float:right;min-height:0;padding:0}
main:dir(rtl) .owner .textLink{float:left}
.domHeading{display:flex;align-items:center;justify-content:space-between;margin:15px 0 8px}
.domHeading button{display:flex;align-items:center;gap:6px}
.domHeading svg{width:18px}
.groupList{padding-block:0}
.groupList>.folder:nth-child(2)>.navrow>svg:first-child{color:var(--mint)}
.navrow em{margin-inline-start:auto;font-size:12px;color:var(--muted);font-weight:400;padding:4px 9px}
.folder .navrow svg:last-child{margin-inline-start:0}
main .folder article{padding:10px 0 16px;border:0;background:transparent;box-shadow:none}
main .folder article+article{border-top:1px solid var(--stroke);border-radius:0}
main .folder article>section>strong{font-size:14px;color:var(--cyan)}
main .folder article p,main .help{color:var(--muted);opacity:1;font-size:13px}
main .folder details{padding-block:10px}
main .folder details summary{color:var(--cyan);cursor:pointer}
main mainbutton,main .folder button{min-height:42px}
main .help{margin-top:12px;line-height:1.75}main .help summary{cursor:pointer}
main output:not(:empty){display:block;position:sticky;top:68px;padding:8px 0;color:var(--cyan);background:var(--bg)}
main .history p{border-bottom:1px solid var(--stroke);padding:10px 0;direction:ltr}
main .extra label{display:block;margin:12px 0}
main .extra input{margin-block:5px 10px}
main .extra aside{margin-top:12px;padding-top:10px;border-top:1px solid var(--stroke)}
@media(min-width:850px){.domainsPage{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}.domainsPage:not(:has(.owner)){display:block}.domHeading{margin-top:0}.tabs{max-width:560px}}
 </style><main><header><strong>${t('My Domain','دامنه من')}</strong><small>Premium</small><button aria-label="${t('Close','بستن')}"></button></header><output role="status"></output><div></div></main>`
 const content=root.querySelector('main>div'),msg=root.querySelector('output')
 root.querySelector('header').prepend(glyph('globe'));root.querySelector('button').append(glyph('close'))
 root.querySelector('button').onclick=()=>d.close()
 d.onclose=()=>{d.remove();if(dialog===d)dialog=null}
 document.body.append(d);d.showModal()
 function render(s){
  if(!s?.allowed||!s.premium)return d.close()
  content.replaceChildren()
  const health=document.createElement('button')
  health.textContent=t('Check panel and subscription health','بررسی سلامت پنل و اشتراک')
  health.onclick=async()=>{try{if(auth!==token())return;const res=await fetch('/api/studio/health',{headers:{Authorization:'Bearer '+auth}});if(!res.ok)throw Error();msg.textContent=Object.entries(await res.json()).map(([k,v])=>k+' · '+(typeof v==='number'?new Date(v*1000).toLocaleDateString():v)).join(' | ')}catch{msg.textContent=t('Unavailable','در دسترس نیست')}}
  content.append(health)
  function el(parent,tag,text='',cls=''){
   const x=document.createElement(tag);x.textContent=text;x.className=cls;parent.append(x);return x
  }
  function button(parent,text,fn,cls){
   const b=el(parent,'button',text,cls);b.onclick=fn;return b
  }
  function input(parent,ph,value=''){
   const x=el(parent,'input');x.dir='ltr';x.placeholder=ph;x.value=value;x.setAttribute('aria-label',ph);return x
  }
  let ownerHelp;const intro=el(content,'p',t('Enter your own subdomain. Set CNAME and TXT in your DNS. Your server must accept this host over HTTPS on port 443 and forward the original Host.','زیردامنه خودتان را وارد کنید. رکوردهای CNAME و TXT را در DNS بسازید. سرور باید این دامنه را با گواهی معتبر روی پورت ۴۴۳ بپذیرد و Host اصلی را به پنل بفرستد.'))
  if(s.owner){
   const a=el(content,'article','','owner')
   const heading=el(a,'strong',t('CNAME targets','مقصدهای CNAME'));heading.prepend(glyph('layers'));el(heading,'small',t('Owner','مالک'))
   ownerHelp=el(a,'p',t('Enter your existing public hostnames without a path. Empty fields use the server settings. This does not change your login URL or existing subscriptions.','دامنه‌های اصلی خودتان را بدون مسیر وارد کنید. کادر خالی از تنظیمات سرور استفاده می‌کند. آدرس ورود و لینک‌های فعلی تغییر نمی‌کنند.'))
   const row=el(a,'section')
   const sub=input(el(row,'label',t('Subscription host','دامنه اصلی ساب')),'sub.example.com',s.targets.sub)
   const panel=input(el(row,'label',t('Panel host','دامنه اصلی پنل')),'panel.example.com',s.targets.panel)
   const actions=el(a,'footer')
   const use=button(panel.parentElement,t('Use current','دامنه فعلی'),()=>{panel.value=location.hostname},'textLink');panel.parentElement.prepend(use)
   button(actions,t('Save targets','ذخیره مقصدها'),()=>run({origins:{panel:panel.value,sub:sub.value}}),'primary')
   button(actions,t('Restore defaults','بازگشت به پیش‌فرض'),()=>{if(confirm(t('Reset both targets?','هر دو مقصد به پیش‌فرض سرور برگردند؟')))run({origins:{panel:'',sub:''}})})
  }
  function dns(a,title,value){
   el(a,'small',title)
   const row=el(a,'aside')
   const text=el(row,'code',value);text.style.flex='1 1 155px';text.style.minWidth='0'
   button(row,t('Copy','کپی'),async()=>{try{await navigator.clipboard.writeText(value);msg.textContent=t('Copied','کپی شد')}catch{msg.textContent=value}})
  }
  async function tools(cmd){
   if(auth!==token())return
   const response=await fetch('/api/studio/domains',{method:cmd?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(cmd)})
   if(!response.ok)throw Error(String(response.status))
   return response.json()
  }
  async function operate(cmd){
   try{
    msg.textContent=t('Checking…','در حال بررسی…')
    const data=await tools(cmd)
    await run()
    msg.textContent=cmd.action==='check'?'DNS '+(data.dns?'✓':'×')+' · HTTPS '+(data.tls?'✓':'×'):t('Saved','ذخیره شد')
   }catch(e){msg.textContent=t('Check access and settings','دسترسی و تنظیمات را بررسی کنید')+' '+e.message}
  }
  const tabs=el(content,'nav','','tabs')
  tabs.setAttribute('role','tablist')
  const home=el(content,'div','','domainsPage'),extra=el(content,'article','','extra'),history=el(content,'article','','history')
  const bodies=[home,extra,history]
  const names=[t('Domains','دامنه‌ها'),t('Branding','برند'),t('History','تاریخچه')]
  let loaded=false
  async function switchTab(index){
   activeTab=index
   for(const [i,page] of bodies.entries()){
    page.hidden=i!==index
    tabs.children[i].setAttribute('aria-selected',String(index===i))
   }
   if(!index||loaded)return
   loaded=true
   extra.textContent=history.textContent=t('Loading…','در حال دریافت…')
   try{
    const info=await tools(),group=extra
    extra.replaceChildren();history.replaceChildren()
    el(group,'strong',t('Login branding','برند صفحه ورود'))
    const name=input(el(group,'label',t('Login title','عنوان ورود')),t('Brand name','نام برند'),info.brand?.brand||'')
    const logo=input(el(group,'label',t('Logo URL','آدرس لوگو')),'https://example.com/logo.png',info.brand?.logo||'')
    button(group,t('Save branding','ذخیره برند'),()=>operate({action:'branding',brand:name.value,logo:logo.value}),'primary')
    if(info.admins?.length)el(group,'h2',t('Domain limits','سقف دامنه‌ها'))
    for(const a of info.admins||[]){
     const row=el(group,'aside');el(row,'strong','#'+a.id+' · '+a.hosts.join(', '))
     const limit=input(row,'1–20',a.limit);limit.type='number';limit.min=1;limit.max=20
     button(row,t('Set limit','ثبت سقف'),()=>operate({action:'limit',admin:a.id,limit:+limit.value}))
    }
    el(history,'strong',t('Recent activity','فعالیت‌های اخیر'))
    if(!info.events?.length)el(history,'p',t('No changes yet','هنوز تغییری ثبت نشده'))
    for(const [at,op,domain] of (info.events||[]).reverse())el(history,'p',new Date(at*1000).toLocaleString()+' · '+op+' · '+domain)
   }catch{loaded=false;extra.textContent=history.textContent=t('Unavailable','در دسترس نیست')}
  }
  names.forEach((text,i)=>button(tabs,text,()=>switchTab(i)).setAttribute('role','tab'))
  switchTab(activeTab)
  const owner=content.querySelector('.owner')
  if(owner)home.append(owner)
  const side=el(home,'div'),head=el(side,'div','','domHeading')
  el(head,'h2',names[0])
  health.className='textLink';health.textContent=t('Check health','تست سلامت');health.prepend(glyph('health'));head.append(health)
  const list=el(side,'div','','panel groupList'),folders={}
  for(const kind of ['sub','panel']){
   const folder=folders[kind]=el(list,'details','','folder')
   const title=el(folder,'summary',kind==='sub'?t('Subscription','اشتراک'):t('Panel','پنل'),'navrow')
   title.prepend(glyph(kind))
   const rows=Object.entries(s.records).filter(([key])=>key.startsWith(kind))
   const num=rows.filter(([,v])=>v.active).length
   el(title,'em',num?num+' '+t('active','فعال'):rows.length?t('Inactive','غیرفعال'):t('Not set','تنظیم نشده'),num?'on':'')
   title.append(glyph('next'))
   folder.open=expanded.has(kind)
   folder.ontoggle=()=>{if(folder.isConnected)folder.open?expanded.add(kind):expanded.delete(kind)}
   if(!rows.length&&Object.keys(s.records).length>=s.limit)el(folder,'p',t('Domain limit reached','به سقف تعداد دامنه رسیده‌اید'))
  }
  if(!s.targets.panel||!s.targets.sub)el(side,'p',s.owner?t('Save targets to enable installation.','برای نصب، مقصدها را ذخیره کنید.'):t('Ask the owner to set the targets.','از مالک بخواهید مقصدها را تنظیم کند.'),'help')
  const help=el(side,'details','','help')
  el(help,'summary',t('Setup guide','راهنمای تنظیمات'))
  help.append(intro)
  if(ownerHelp)help.append(ownerHelp)
  for(const kind of ['sub','panel'])for(const r of [...Object.entries(s.records).filter(([k])=>k.startsWith(kind)).map(x=>x[1]),null]){
   if(!r&&Object.keys(s.records).length>=s.limit)continue
   const panel=kind==='panel',a=el(folders[kind],'article'),h=el(a,'section')
   el(h,'strong',r?r.host:t('Add domain','افزودن دامنه'))
   el(h,'em',r?.active?t('Active','فعال'):r?t('Inactive','غیرفعال'):t('Not installed','نصب نشده'),r?.active?'on':'')
   if(r?.default)el(h,'em',t('Default','پیش‌فرض'),'on')
   el(a,'p',panel?t('Default sets your workspace panel shortcut. Sign in again on the new address.','پیش‌فرض، میانبر ورود به پنل را تغییر می‌دهد. در آدرس جدید دوباره وارد شوید.'):t('Default applies to newly generated subscription links.','پیش‌فرض روی لینک‌های اشتراک جدید اعمال می‌شود.'))
   const target=s.targets[kind]
   if(target)dns(a,t('CNAME target','مقصد CNAME'),target)
   else if(s.owner)el(a,'p',t('Set this target above to enable installation.','برای نصب، مقصد این بخش را در فرم مالک وارد کنید.'),'danger');else el(a,'p',panel?t('Owner must configure PANEL_URL_PREFIX.','مالک باید PANEL_URL_PREFIX را تنظیم کند.'):t('Owner must set a fixed subscription URL prefix.','مالک باید آدرس ثابت ساب را تنظیم کند.'),'danger')
   if(!r){
    if(!target)continue
    const row=el(a,'aside'),x=input(row,panel?'panel.example.com':'sub.example.com')
    x.maxLength=253
    button(row,t('Install','نصب'),()=>run({action:'install',kind,value:x.value}),'primary')
    continue
   }
   const url='https://'+r.host+(panel?s.path:'')
   if(!r.active){
    dns(a,t('CNAME name','نام CNAME'),r.host)
    dns(a,t('TXT name','نام TXT'),'_fars.'+r.host)
    dns(a,t('TXT value','مقدار TXT'),'fars='+r.proof)
    el(a,'p',t('Use DNS only. Verification uses Cloudflare public DNS.','پروکسی DNS را خاموش کنید. رکوردها با DNS عمومی کلادفلر بررسی می‌شوند.'))
   }else el(a,'code',url)
   const stats=el(a,'details')
   const up=(r.checks||[]).filter(x=>x[1]).length
   el(stats,'summary',t('Health & DNS','سلامت و DNS')+' · '+(r.at?(r.healthy?'🟢':'🔴'):'○')).style.cursor='pointer'
   el(stats,'p',t('Requests','درخواست‌ها')+' '+(r.hits||0)+' · '+((r.bytes||0)/1048576).toFixed(2)+' MiB')
   if(r.tls)el(stats,'p','SSL · '+new Date(r.tls*1000).toLocaleDateString())
   if(r.checks?.length){
    el(stats,'p',t('Successful checks','بررسی موفق')+' '+Math.round(up*100/r.checks.length)+'%')
    const bars=el(stats,'aside');bars.style.gap='2px'
    for(const [at,ok] of r.checks.slice(-36)){
     const bar=el(bars,'i');bar.title=new Date(at*1000).toLocaleString();bar.style.cssText='height:22px;flex:1;background:'+(ok?'#10bc91':'#f25e76')
    }
   }
   for(const [place,status] of Object.entries(r.regions||{}))el(stats,'p',place+' · '+(status===null?'?':status?'✓':'×'))
   const exp=input(el(stats,'label',t('Domain expiry · manual','تاریخ انقضای دامنه · دستی')),'YYYY-MM-DD')
   exp.type='date';if(r.expiry)exp.value=new Date(r.expiry*1000).toISOString().slice(0,10)
   button(stats,t('Save expiry','ذخیره انقضا'),()=>operate({action:'expiry',expiry:exp.value?Math.floor(Date.parse(exp.value)/1000):0,host:r.host}))
   const toolsRow=el(stats,'footer')
   button(toolsRow,t('Check DNS & TLS','تست DNS و TLS'),()=>operate({action:'check',host:r.host}))
   if(r.active){
    button(toolsRow,(r.failover?'✓ ':'')+t('Auto failover','جایگزینی خودکار'),()=>operate({action:'failover',enabled:!r.failover,host:r.host}))
    if(s.owner)button(toolsRow,(r.alerts?'✓ ':'')+t('Telegram alerts','هشدار تلگرام'),()=>operate({action:'alerts',enabled:!r.alerts,host:r.host}))
    button(toolsRow,t('Domain QR','QR دامنه'),async()=>{
     const res=await fetch('/api/studio/qr?host='+encodeURIComponent(r.host),{headers:{Authorization:'Bearer '+auth}})
     if(!res.ok)return
     const img=el(stats,'img');img.width=180;img.style.background='white';img.src=URL.createObjectURL(await res.blob());img.onload=()=>URL.revokeObjectURL(img.src)
    })
   }
   const cf=el(stats,'details');el(cf,'summary','Cloudflare DNS')
   const zone=input(cf,'Zone ID'),secret=input(cf,'DNS API token');secret.type='password';secret.autocomplete='off'
   button(cf,t('Create CNAME and TXT','ساخت CNAME و TXT'),()=>{if(confirm(t('Create DNS records?','رکوردهای DNS ساخته شوند؟'))){operate({action:'cloudflare',host:r.host,zone:zone.value.trim(),token:secret.value});secret.value=''}})
   const f=el(a,'footer'),action=name=>run({kind,host:r.host,action:name})
   button(f,r.active?t('Disable','غیرفعال کردن'):t('Test & enable','تست و فعال‌سازی'),()=>action(r.active?'disable':'enable'),'primary')
   if(r.active){
    button(f,r.default?t('Unset default','لغو پیش‌فرض'):t('Set default','انتخاب پیش‌فرض'),()=>action('default'))
    button(f,t('Copy','کپی'),async()=>{try{await navigator.clipboard.writeText(url);msg.textContent=t('Copied','کپی شد')}catch{msg.textContent=url}})
    if(panel){const l=el(f,'a',t('Open','ورود'));l.href=url;l.target='_blank';l.rel='noopener noreferrer'}
   }
   button(f,t('Uninstall','حذف نصب'),()=>action('remove'),'danger')
  }
  const shortcut=el(folders.panel,'a',t('Open default panel ↗','ورود به پنل پیش‌فرض ↗'))
  shortcut.style.display='inline-block';shortcut.style.marginTop='14px'
  const panels=Object.entries(s.records).filter(([k,v])=>k.startsWith('panel')&&v.active).map(x=>x[1])
  let selected=panels.find(x=>x.default)
  if(selected?.failover&&selected.failures>=3)selected=panels.find(x=>x.healthy)||selected
  shortcut.href=(selected?'https://'+selected.host:'')+s.path
  shortcut.target='_blank';shortcut.rel='noopener noreferrer'
 }
 async function run(cmd){
  if(busy||auth!==token())return
  for(const f of content.querySelectorAll('.folder')){const k=f.querySelector('summary').querySelector('svg')===null?null:f===content.querySelector('.folder')?'sub':'panel';if(k)f.open?expanded.add(k):expanded.delete(k)}
  if(['disable','remove'].includes(cmd?.action)&&!confirm(t('Links on this domain will stop working. Continue?','لینک‌های این دامنه از کار می‌افتند. ادامه می‌دهید؟')))return
  busy=true;msg.textContent=t('Checking…','در حال بررسی…')
  content.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   if(cmd?.action==='enable'){
    try{
     const r=await fetch('https://'+cmd.host+'/.well-known/fars-domain/'+Object.values(state.records).find(v=>v.host===cmd.host).proof,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(10000)})
     cmd.value=await r.text()
     if(!r.ok||!/^[a-f0-9]{48}$/.test(cmd.value))throw Error()
    }catch{throw Error(t('Check DNS, HTTPS and proxy routing.','تنظیمات DNS، گواهی HTTPS و مسیر پروکسی را بررسی کنید.'))}
   }
   if(auth!==token()||!d.open)return
   const latest=await api(auth,cmd);if(auth!==token())return;state=latest;render(state);msg.textContent=cmd?t('Saved','ذخیره شد'):''
  }catch(e){msg.textContent=e.message||t('Could not connect','ارتباط برقرار نشد')}
  finally{busy=false;content.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 run()
}
let queued=false
new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync()})}}).observe(document.body,{subtree:true,childList:true})
setInterval(sync,5000);sync()
})()
