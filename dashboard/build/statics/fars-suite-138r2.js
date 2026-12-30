(()=>{
const t=(a,b)=>/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)?b:a
const names=['FARS Smart Doctor','FARS Time Machine','FARS Live Monitor','Undo Center']
const descriptions=[t('Health checks and suggested fixes','بررسی سلامت و پیشنهاد رفع مشکل'),t('Recent changes and deleted accounts • last 500 events','تغییرات و حساب‌های حذف‌شده • ۵۰۰ رویداد آخر'),t('Server network and node counters','شبکهٔ سرور و شمارندهٔ نودها'),t('Review and reverse individual changes','بررسی و بازگردانی تغییرات تکی')]
const paths=['M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z','M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2','M2 12h5l3-8 4 16 3-8h5','M9 4 3 10l6 6M3 10h11q7 0 7 9']
const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;border-radius:7px;padding:3px;box-sizing:border-box;color:'+['#13ac91','#a274f6','#429cf4','#dc9428'][k]+';background:'+['#10b99120','#9768ff20','#3b92ff20','#efa32b20'][k]+'"><path d="'+paths[k]+'"/></svg>'
let account,allowed=false,dialog,pending=false,checking=false,nextCheck=0
async function api(path,method='GET',signal){
 const token=localStorage.token
 if(!token||account!==token)throw Error()
 const r=await fetch('/api/suite/'+path,{method,signal,cache:'no-store',headers:{Authorization:'Bearer '+token}})
 if(!r.ok||token!==localStorage.token)throw Error(String(r.status))
 return r.json()
}
function sync(){
 pending=false
 const id=localStorage.token
 if(id!==account){
  dialog?.close();account=id;allowed=false
  document.querySelectorAll('[data-suite]').forEach(x=>x.remove())
  nextCheck=0
 }
 if(id&&!checking&&!document.hidden&&Date.now()>=nextCheck){
  checking=true
  api('access').then(d=>{if(id===account)allowed=d.enabled===true})
   .catch(()=>{if(id===account)allowed=false})
   .finally(()=>{
    checking=false
    if(id===account){
     nextCheck=Date.now()+60000
     if(!allowed){dialog?.close();document.querySelectorAll('[data-suite]').forEach(x=>x.remove())}
    }
    sync()
   })
 }
 if(!allowed)return
 for(const el of document.querySelectorAll('[data-sidebar=content]')){
  if(el.querySelector('[data-suite]'))continue
  const ref=el.querySelector('[data-farsai]')||el.querySelector('.master-entry')
  if(!ref)continue
  const group=document.createElement('details')
  group.dataset.suite='1'
  group.style.cssText='flex:none;margin:1px;font-size:13px'
  group.innerHTML='<summary style="cursor:pointer;list-style:none;display:flex;align-items:center;gap:9px;padding:6px;border-radius:10px">'+icon(2)+'<span dir="ltr">FARS Tools</span><small style="color:#9974ed">'+t('Premium','پریمیوم')+'</small><span style="margin-inline-start:auto">⌄</span></summary>'
  names.forEach((name,k)=>{
   const b=document.createElement('button')
   b.dataset.tool=k;b.type='button';b.style.cssText='display:flex;align-items:center;width:100%;gap:8px;cursor:pointer;padding:7px 12px;border-radius:9px'
   b.innerHTML=icon(k)+'<span dir="ltr">'+name+'</span>'
   b.onmouseenter=()=>b.style.background='#538aff22';b.onmouseleave=()=>b.style.background=''
   b.onclick=()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));setTimeout(()=>{if(id===account&&allowed&&id===localStorage.token)open(k)},270)}
   group.append(b)
  })
  ref.after(group)
 }
}
new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(sync)}}).observe(document.body,{subtree:true,childList:true})
window.addEventListener('storage',sync)
document.addEventListener('visibilitychange',sync)
window.addEventListener('focus',sync)
setInterval(()=>{if(!document.hidden)sync()},60000)
sync()
const esc=x=>String(x??'—').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const bytes=n=>n==null?'—':n>=1073741824?(n/1073741824).toFixed(2)+' GB':n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB'
const card=(a,b,c='')=>'<article><small>'+esc(a)+'</small><strong dir="auto">'+esc(b)+'</strong>'+c+'</article>'
const pct=n=>'<progress max="100" value="'+Number(n)+'"></progress>'
function open(k){
 if(dialog?.open)dialog.close()
 const d=dialog=document.createElement('dialog'),host=document.createElement('div')
 d.style.cssText='padding:0;border:none;background:transparent;overflow:auto'
 d.ariaLabel=names[k];d.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+"*{box-sizing:border-box}main{--bg:#f4f7ff;--fg:#102849;--line:#cbd9ef;--surface:#fff;--mu:#48607d;--green:#05785e;--warn:#a64200;background:radial-gradient(ellipse at 92% 0%,#698dff23,transparent 58%),var(--bg);color:var(--fg);font:14px/1.7 system-ui,Tahoma,sans-serif;min-height:var(--page-height,100dvh);padding:clamp(14px,3vw,40px) max(16px,calc((100% - 1150px)/2));overflow-wrap:anywhere}\n:host-context(.dark) main{--bg:#080f21;--fg:#eef4ff;--line:#283e66;--surface:#101e3a;--mu:#b3c5df;--green:#5ce5bd;--warn:#ffc673;color-scheme:dark}\nheader,.row,.tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}\nheader svg{width:36px;height:36px;padding:7px!important}\nh2{font-size:clamp(16px,3vw,25px);margin:0}header button{margin-inline-start:auto}\nsmall,p,output{color:var(--mu)}small{font-size:13px}\nbutton,input{font:inherit;color:inherit;background:var(--surface);border:1px solid var(--line);border-radius:11px;padding:8px 14px;cursor:pointer}\ninput{width:100%;cursor:text}button:hover{border-color:#518bff}\n#yes,.tools button{background:linear-gradient(110deg,#265fd6,#6436cd);color:white}\n.tools{margin:14px 0}\n.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px}\narticle,dialog{background:linear-gradient(135deg,#588dff0b,transparent),var(--surface);border:1px solid var(--line);padding:16px;border-radius:18px;margin-block:10px;box-shadow:0 6px 20px #02123809,inset 0 1px #ffffff12}\n.grid article{margin:0}strong{display:block;font-size:21px;direction:ltr}\nprogress{width:100%;height:8px;accent-color:#4784fd}.row{justify-content:space-between;border-bottom:1px solid var(--line);padding-block:10px}.ok{color:var(--green)}.warn{color:var(--warn)}\nsummary{cursor:pointer;padding-block:10px}\n.graph{display:block;width:100%;height:140px;background:repeating-linear-gradient(0deg,transparent 0 33px,var(--line) 33px 34px)}\ndialog{margin:auto;color:var(--fg);width:min(440px,93vw);max-height:80dvh;overflow:auto}dialog p{white-space:pre-line}dialog::backdrop{background:#020a20a1;backdrop-filter:blur(4px)}\n.tools select{color:inherit;background:transparent;border:1px solid currentColor;border-radius:12px;padding:8px;font:inherit;max-width:100%}\n.tools option{color:CanvasText;background:Canvas}\n#prompt p{white-space:pre-wrap;overflow-wrap:anywhere;max-height:48dvh;overflow:auto}\n"+':host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}</style><main dir="'+t('ltr','rtl')+'"><header>'+icon(k)+'<h2 dir="ltr">'+names[k]+'</h2><button id="close" aria-label="'+t('Close','بستن')+'">✕</button></header><p>'+descriptions[k]+'</p><div class="tools"><button id="refresh">'+t('Refresh','بازخوانی')+'</button><output role="status"></output></div><div id="body"></div><dialog id="prompt"><h3></h3><p></p><button id="cancel">'+t('Cancel','انصراف')+'</button> <button id="yes">'+t('Confirm restore','تأیید بازگردانی')+'</button></dialog></main>'
 const compact=document.createElement('style')
 compact.textContent='main{padding:clamp(10px,2vw,24px);width:100%;min-width:0}#rows,.tools,.bar,.row{min-width:0;overflow-wrap:anywhere}.tools:empty{display:none}.tools input,.tools select,main input[type=search]{max-width:100%;min-width:0}#rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:10px;align-items:start;margin-block:12px}#rows>article{margin:0;min-width:0}#rows>button{grid-column:1/-1;min-height:44px}@media(max-width:600px){main .grid{grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr))}main .grid article{overflow-wrap:anywhere;padding:10px}main .row{flex-wrap:wrap}}'
 root.append(compact)
 const $=s=>root.querySelector(s),box=$('#body'),msg=$('output'),ac=new AbortController(),ask=$('#prompt')
 let prev,graph=[],timer,busy=false,items=[],selected,search='',limit=30
 document.body.append(d);window.farsOpenPage(d,'[data-suite] [data-tool="'+k+'"]')
 $('#close').onclick=()=>d.close()
 d.onclose=()=>{clearTimeout(timer);ac.abort();d.remove();if(dialog===d)dialog=null}
 let interval=5000,filter='',recent=0,last,peak=[0,0]
 function choices(label,options,change){
  const el=document.createElement('select')
  el.setAttribute('aria-label',label)
  for(const [key,text] of options)el.add(new Option(text,key))
  el.onchange=()=>change(el.value)
  $('.tools').append(el)
 }
 if(k===2)choices(t('Refresh interval','دورهٔ پایش'),[[5000,'5s'],[15000,'15s'],[30000,'30s'],[0,t('Pause','توقف')]],v=>{
  interval=Number(v);clearTimeout(timer);if(interval)load()
 })
 if(k===0)choices(t('Results','نتایج'),[['',t('All checks','همهٔ بررسی‌ها')],['warn',t('Issues only','فقط مشکلات')]],v=>{
  filter=v;if(last)stats(last)
 })
 if(k===1||k===3){
  choices(t('Change type','نوع تغییر'),[['',t('All changes','همه تغییرات')],['edit',t('Edits','ویرایش‌ها')],['delete',t('Deletions','حذف‌ها')],['settings',t('Settings','تنظیمات')]],v=>{filter=v;limit=30;if($('#rows'))rows()})
  choices(t('Period','بازه زمانی'),[[0,t('All dates','همه تاریخ‌ها')],[1,t('24 hours','۲۴ ساعت')],[7,t('7 days','۷ روز')],[30,t('30 days','۳۰ روز')]],v=>{recent=Number(v);limit=30;if($('#rows'))rows()})
 }
 function stats(r,users){
  last=r
  const elapsed=prev?r.at-prev.at:0
  const rate=key=>elapsed>0?Math.max(0,(r[key]-prev[key])/elapsed):null
  const rx=rate('rx'),tx=rate('tx')
  if(rx!==null){peak=[Math.max(rx,peak[0]),Math.max(tx,peak[1])];graph.push([rx,tx]);if(graph.length>60)graph.shift()}
  prev=r
  const chart=()=>{let max=Math.max(1,...graph.flat())
   return '<svg class="graph" viewBox="0 0 600 130" preserveAspectRatio="none">'+[0,1].map(j=>'<polyline stroke="'+['#499fff','#1ab99a'][j]+'" stroke-width="3" fill="none" points="'+graph.map((v,i)=>[600*i/Math.max(1,graph.length-1),125-120*v[j]/max].join(',')).join(' ')+'"/>').join('')+'</svg>'}
  let html='<div class="grid">'
  if(k===0)html+=card(t('Health score','امتیاز سلامت'),r.score+'/100',pct(r.score))
  for(const key of ['cpu','ram','disk'])html+=card(key.toUpperCase(),r[key]+'%',pct(r[key]))
  if(k===2){
   html+=card(t('Download','دریافت'),bytes(rx)+'/s')+card(t('Upload','ارسال'),bytes(tx)+'/s')+card(t('Online / Total','آنلاین / کل'),users.online_users+' / '+users.total_user)
   html+=card(t('Session peak ↓ / ↑','اوج نشست ↓ / ↑'),peak.map(v=>bytes(v)+'/s').join(' · '))
   html+='</div><article>'+t('Network • Blue ↓  Green ↑','شبکه • آبی دریافت، سبز ارسال')+chart()+'</article>'
  }else{
   const hints={cpu:t('Review busy processes','پردازش‌های پرمصرف را بررسی کنید'),disk:t('Review disk usage and old backups','مصرف دیسک و بکاپ‌های قدیمی را بررسی کنید'),ram:t('Review memory use','مصرف حافظه را بررسی کنید'),mysql:t('Check MySQL and schema version','نسخهٔ ساختار MySQL را بررسی کنید'),tls:t('Check or renew the certificate','گواهی را بررسی یا تمدید کنید'),nodes:t('Check node connections','اتصال نودها را بررسی کنید'),xray:t('Check Xray version reports','گزارش نسخهٔ هسته‌ها را بررسی کنید')}
   html+='</div><article>MySQL · '+esc(r.revision)+' · '+esc(r.db_ms)+' ms<br>SSL · '+(r.tls==null?t('Not configured in panel','در پنل تنظیم نشده'):esc(r.tls)+(typeof r.tls==='number'?t(' days',' روز'):''))+'</article>'
   html+=(filter&&Object.values(r.checks).every(Boolean)?'<article>'+t('No issues found','مشکلی پیدا نشد')+'</article>':'')+Object.entries(r.checks).filter(([,ok])=>!filter||!ok).map(([a,b])=>'<div class="row"><b>'+a.toUpperCase()+'</b><span class="'+(b?'ok':'warn')+'">'+(b?t('Healthy','سالم'):hints[a])+'</span></div>').join('')
  }
  html+='<h3>'+t('Nodes','نودها')+'</h3>'+r.nodes.filter(n=>!filter||n.state!=='connected'||!n.xray).map(n=>'<article class="row"><b>'+esc(n.name)+'</b><span>'+esc(n.state)+' · Xray '+esc(n.xray)+'</span><span dir="ltr">↓ '+bytes(n.down)+' ↑ '+bytes(n.up)+'</span></article>').join('')
  box.innerHTML=html
 }
 function rows(){
  const target=$('#rows');if(!target)return
  const matches=items.filter(x=>(!recent||Date.now()/1000-x.at<=recent*86400)&&(!filter||x.kind===filter)&&(k!==3||!x.done)&&[x.actor,x.name,x.kind,...Object.keys(x.changes)].join(' ').toLowerCase().includes(search.toLowerCase()))
  target.innerHTML=matches.slice(0,limit).map(x=>'<article><div class="row"><b>'+esc(x.name||t('Subscription settings','تنظیمات اشتراک'))+'</b><small>'+esc(x.actor)+' · '+new Date(x.at*1000).toLocaleString()+'</small></div><details><summary>'+esc(({delete:t('Deleted user','کاربر حذف‌شده'),edit:t('User change','تغییر کاربر'),settings:t('Settings change','تغییر تنظیمات')})[x.kind])+'</summary>'+Object.entries(x.changes).map(([key,[a,b]])=>'<div class="row" dir="ltr"><small>'+esc(key)+'</small><span>'+esc(a)+' → '+esc(b)+'</span></div>').join('')+'</details>'+(x.done?t('Restored','بازگردانی شد'):'<button data-event="'+esc(x.id)+'">'+t('Review restore','بررسی بازگردانی')+'</button>')+'</article>').join('')||'<article>'+t('No matching changes recorded yet.','هنوز تغییر مرتبطی ثبت نشده است.')+'</article>'
  if(matches.length>limit){
   const b=document.createElement('button')
   b.textContent=t('Show more','نمایش بیشتر');b.onclick=()=>{limit+=30;rows()};target.append(b)
  }
 }
 async function load(){
  if(!d.open||busy||document.hidden||account!==localStorage.token)return
  busy=true;clearTimeout(timer);msg.textContent=t('Checking…','در حال بررسی…')
  try{
   if(k===0||k===2){
    const r=await api(k===0?'live?scan=true':'live','GET',ac.signal)
    const users=k===2?await fetch('/api/system/users',{signal:ac.signal,headers:{Authorization:'Bearer '+account}}).then(r=>{if(!r.ok)throw Error();return r.json()}):null
    if(!d.open||account!==localStorage.token||ac.signal.aborted)return
    stats(r,users)
   }else{
    items=await api('history','GET',ac.signal)
    if(!d.open||account!==localStorage.token||ac.signal.aborted)return
    box.innerHTML='<input type="search" placeholder="'+t('Search user or admin','جستجوی کاربر یا ادمین')+'"><div id="rows"></div>'
    $('input').value=search;$('input').oninput=e=>{search=e.target.value;limit=30;rows()};rows()
   }
   msg.textContent=new Date().toLocaleTimeString();return true
  }catch(e){last=null;box.replaceChildren();msg.textContent=e.message==='403'?t('Premium access required','پریمیوم لازم است'):t('Check failed. Verify service and database connectivity.','ارتباط سرویس و دیتابیس را بررسی کنید.')}
  finally{busy=false;if(k===2&&interval&&d.open&&!document.hidden&&!ac.signal.aborted)timer=setTimeout(load,interval)}
 }
 box.onclick=e=>{
  const id=e.target.dataset.event
  if(!id||busy||!d.open)return
  selected=items.find(a=>a.id===id)
  ask.querySelector('h3').textContent=selected.name||t('Subscription settings','تنظیمات اشتراک')
  ask.querySelector('p').textContent=(selected.kind==='delete'?t('Recreate an eligible active account with a new link and remaining quota. Old credentials, usage history and next plan are not restored.','بازسازی حساب فعال با لینک تازه و حجم باقی‌مانده. اطلاعات اتصال قبلی، سوابق مصرف و پلن بعدی برنمی‌گردد.'):t('Restore the previous values?','مقادیر قبلی بازگردانده شوند؟'))+'\n'+Object.entries(selected.changes).map(([key,[a,b]])=>key+': '+(b??'—')+' → '+(a??'—')).join('\n')
  ask.showModal()
 }
 $('#cancel').onclick=()=>ask.close()
 $('#yes').onclick=async()=>{
  if(busy)return
  busy=true;$('#yes').disabled=true
  try{await api('restore/'+selected.id,'POST',ac.signal);ask.close();busy=false;if(await load())msg.textContent=t('Restored','بازگردانی شد')}
  catch{ask.querySelector('p').textContent=t('Restore unavailable. Refresh and check current data, account limits and permissions.','بازگردانی انجام نشد. وضعیت فعلی، محدودیت‌ها و مجوزها را بررسی کنید.')}
  finally{busy=false;$('#yes').disabled=false}
 }
 $('#refresh').onclick=load
 document.addEventListener('visibilitychange',()=>{if(k===2){clearTimeout(timer);if(interval&&!document.hidden)load()}else if(!document.hidden&&!box.childElementCount)load()},{signal:ac.signal})
 load()
}
})()
