if((()=>/^fa/i.test(localStorage.getItem('i18nextLng')||document.documentElement.lang||(document.documentElement.dir==='rtl'?'fa':'en')))()){
(()=>{
const farsFa=()=>/^fa/i.test(localStorage.getItem('i18nextLng')||document.documentElement.lang||(document.documentElement.dir==='rtl'?'fa':'en'));

 const root=document.createElement('div')
 document.body.appendChild(root)
 const dom=root.attachShadow({mode:'open'})
 dom.innerHTML=`<style>
 *{box-sizing:border-box;font:inherit}dialog{pointer-events:auto;background:var(--bg,#0b1429);color:var(--fg,#edf4ff);border:1px solid #6792db66;border-radius:22px;width:min(94vw,610px);max-height:92dvh;overflow:auto;padding:20px;font:14px/1.7 system-ui}
 dialog::backdrop{background:#010719bf;backdrop-filter:blur(4px)}header,footer,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 header{justify-content:space-between;font-size:19px;font-weight:bold}label{display:block;margin:10px 0 4px}
 input,textarea,select,button{background:#7a96cb13;color:inherit;padding:9px 12px;border:1px solid #759be05c;border-radius:11px;min-width:0}
 input,textarea,select{width:100%}textarea{resize:vertical}option{color:#102448;background:white}
 button{cursor:pointer}button:disabled{opacity:.45}p{font-size:13px;opacity:.85}
 button.main{flex:1;background:linear-gradient(115deg,#235cde,#7342dc);color:white;font-weight:bold}
 footer{margin-top:12px}.row input{flex:1}iframe{width:100%;height:280px;border:0;border-radius:14px;margin-top:12px}
 output{display:block;margin-top:10px;font-weight:bold}#remove{color:var(--danger,#ff9eae)}
 :host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}</style><dialog dir="${farsFa()?'rtl':'ltr'}" aria-label="صفحهٔ اصلی دامنه"><header>صفحهٔ اصلی دامنه<button id="close" aria-label="بستن">×</button></header>
 <p>رایگان برای مالک پنل، بدون نیاز به لایسنس. با انتشار، مسیر / این صفحه را نشان می‌دهد. آدرس ورود داشبورد را نگه دارید.</p>
 <select id="list" aria-label="صفحه‌ها"></select>
 <form><label for="host">دامنه بدون پورت و مسیر</label><input id="host" required dir=ltr placeholder="example.com" maxlength=253>
 <label for="title">عنوان صفحه</label><input required id="title" maxlength=90>
 <label for="body">متن معرفی</label><textarea required id="body" rows=3 maxlength=1200></textarea>
 <label for="design">انتخاب خودکار از ۱۰۰۰ طرح</label><div class="row"><input type=number min=1 max=1000 required id="design"><button type=button id="next">طرح دیگر</button><button type=button id="preview">پیش‌نمایش</button></div>
 <iframe sandbox hidden title="پیش‌نمایش"></iframe><output role=status></output>
 <footer><button class="main">انتشار صفحه</button><button type=button id="remove">حذف صفحه</button></footer></form></dialog>`
 const $=s=>dom.querySelector(s),dlg=$('dialog'),msg=$('output'),list=$('select'),fields=['host','title','body','design']
 let data={}
 async function api(method='GET',path='',body){
  const res=await fetch('/api/domain-home'+path,{method,headers:{Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'})
  if(!res.ok)throw Error(res.status===409?(farsFa()?'این طرح قبلاً استفاده شده است.':'This design is already in use.'):res.status===403?(farsFa()?'فقط مالک پنل دسترسی دارد.':'Owner access required.'):res.status===422?(farsFa()?'دامنه، متن و شمارهٔ طرح را بررسی کنید.':'Check the domain, text and design number.'):(farsFa()?'ارتباط با پنل برقرار نشد.':'Cannot connect to the panel.'))
  return method==='POST'?res.text():res.json()
 }
 function free(previous){
  const used=new Set(Object.values(data).map(p=>p.design))
  const pool=Array.from({length:1000},(_,i)=>i+1).filter(id=>!used.has(id)&&id!==previous)
  return pool.length?pool[Math.floor(Math.random()*pool.length)]:previous||''
 }
 function select(){
  const item=data[list.value]||{host:'',title:'',body:'',design:free(0)}
  for(const key of fields)$('#'+key).value=item[key]
  $('#host').readOnly=!!list.value;$('#remove').hidden=!list.value;$('iframe').hidden=true;msg.textContent=item.design?'':(farsFa()?'همهٔ طرح‌ها استفاده شده‌اند. ابتدا یک طرح آزاد کنید.':'All designs are in use. Release one first.')
  $('.main').disabled=!item.design
  $('#next').disabled=!item.design
  $('#preview').disabled=!item.design
 } 
 function draw(value=''){
  list.replaceChildren(new Option((farsFa()?'افزودن دامنه':'Add domain'), ''),...Object.keys(data).sort().map(h=>new Option(h,h)))
  list.value=value;select()
 }
 async function run(fn){
  msg.textContent='در حال بررسی…'
  try{await fn()}catch(e){msg.textContent=e.message}
 }
 function payload(){return {automatic:!list.value,...Object.fromEntries(fields.map(k=>[k,k==='design'?+$('#design').value:$('#'+k).value.trim()]))}}
 list.onchange=select
 $('#host').onchange=()=>{const name=$('#host').value.trim().toLowerCase().replace(/\.$/,"");if(data[name]){list.value=name;select()}}
 $('#close').onclick=()=>dlg.close()
 $('form').oninput=()=>{$('iframe').hidden=true;msg.textContent=''}
 $('#next').onclick=()=>{$('#design').value=free(Number($('#design').value)||0);$('#preview').click()}
 $('#preview').onclick=()=>{if($('form').reportValidity())run(async()=>{const f=$('iframe');f.srcdoc=await api('POST','/preview',payload());f.hidden=false;msg.textContent=''})}
 $('form').onsubmit=e=>{e.preventDefault();run(async()=>{const body=payload();data=await api('PUT','',body);draw(body.host.toLowerCase().replace(/\.$/,''));msg.textContent='صفحه با طرح شمارهٔ '+$('#design').value+' منتشر شد.'})}
 $('#remove').onclick=()=>{if(list.value&&confirm((farsFa()?'صفحه حذف و رفتار قبلی دامنه برگردانده شود؟':'Delete the page and restore the previous domain behavior?')))run(async()=>{data=await api('DELETE','?host='+encodeURIComponent(list.value));draw();msg.textContent=(farsFa()?'صفحه حذف شد.':'Page deleted.')})}
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href*="tool=domain-home"]')
  if(!link)return
  e.preventDefault();e.stopPropagation()
  if(link.closest('[role="dialog"]')){
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))
  }
  dlg.style.cssText=document.documentElement.classList.contains('dark')?'':'--bg:white;--fg:#102448;--danger:#a41a3b'
  data={};draw();run(async()=>{data=await api();draw()});setTimeout(()=>{if(!dlg.open)dlg.showModal()},280)
 },true)
})()

}else{
(()=>{
const farsFa=()=>/^fa/i.test(localStorage.getItem('i18nextLng')||document.documentElement.lang||(document.documentElement.dir==='rtl'?'fa':'en'));

 const root=document.createElement('div')
 document.body.appendChild(root)
 const dom=root.attachShadow({mode:'open'})
 dom.innerHTML=`<style>
 *{box-sizing:border-box;font:inherit}dialog{pointer-events:auto;background:var(--bg,#0b1429);color:var(--fg,#edf4ff);border:1px solid #6792db66;border-radius:22px;width:min(94vw,610px);max-height:92dvh;overflow:auto;padding:20px;font:14px/1.7 system-ui}
 dialog::backdrop{background:#010719bf;backdrop-filter:blur(4px)}header,footer,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 header{justify-content:space-between;font-size:19px;font-weight:bold}label{display:block;margin:10px 0 4px}
 input,textarea,select,button{background:#7a96cb13;color:inherit;padding:9px 12px;border:1px solid #759be05c;border-radius:11px;min-width:0}
 input,textarea,select{width:100%}textarea{resize:vertical}option{color:#102448;background:white}
 button{cursor:pointer}button:disabled{opacity:.45}p{font-size:13px;opacity:.85}
 button.main{flex:1;background:linear-gradient(115deg,#235cde,#7342dc);color:white;font-weight:bold}
 footer{margin-top:12px}.row input{flex:1}iframe{width:100%;height:280px;border:0;border-radius:14px;margin-top:12px}
 output{display:block;margin-top:10px;font-weight:bold}#remove{color:var(--danger,#ff9eae)}
 :host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}</style><dialog dir="${farsFa()?'rtl':'ltr'}" aria-label="Domain homepage"><header>Domain homepage<button id="close" aria-label="Close">×</button></header>
 <p>Free for the panel owner. Publishing displays this page at /. Keep your dashboard sign-in URL.</p>
 <select id="list" aria-label="Pages"></select>
 <form><label for="host">Domain without port or path</label><input id="host" required dir=ltr placeholder="example.com" maxlength=253>
 <label for="title">Page title</label><input required id="title" maxlength=90>
 <label for="body">Introduction</label><textarea required id="body" rows=3 maxlength=1200></textarea>
 <label for="design">Select automatically from 1,000 designs</label><div class="row"><input type=number min=1 max=1000 required id="design"><button type=button id="next">Another design</button><button type=button id="preview">Preview</button></div>
 <iframe sandbox hidden title="Preview"></iframe><output role=status></output>
 <footer><button class="main">Publish page</button><button type=button id="remove">Delete page</button></footer></form></dialog>`
 const $=s=>dom.querySelector(s),dlg=$('dialog'),msg=$('output'),list=$('select'),fields=['host','title','body','design']
 let data={}
 async function api(method='GET',path='',body){
  const res=await fetch('/api/domain-home'+path,{method,headers:{Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'})
  if(!res.ok)throw Error(res.status===409?(farsFa()?'This design is already in use.':'This design is already in use.'):res.status===403?(farsFa()?'Owner access required.':'Owner access required.'):res.status===422?(farsFa()?'Check the domain, text and design number.':'Check the domain, text and design number.'):(farsFa()?'Cannot connect to the panel.':'Cannot connect to the panel.'))
  return method==='POST'?res.text():res.json()
 }
 function free(previous){
  const used=new Set(Object.values(data).map(p=>p.design))
  const pool=Array.from({length:1000},(_,i)=>i+1).filter(id=>!used.has(id)&&id!==previous)
  return pool.length?pool[Math.floor(Math.random()*pool.length)]:previous||''
 }
 function select(){
  const item=data[list.value]||{host:'',title:'',body:'',design:free(0)}
  for(const key of fields)$('#'+key).value=item[key]
  $('#host').readOnly=!!list.value;$('#remove').hidden=!list.value;$('iframe').hidden=true;msg.textContent=item.design?'':(farsFa()?'All designs are in use. Release one first.':'All designs are in use. Release one first.')
  $('.main').disabled=!item.design
  $('#next').disabled=!item.design
  $('#preview').disabled=!item.design
 } 
 function draw(value=''){
  list.replaceChildren(new Option((farsFa()?'Add domain':'Add domain'), ''),...Object.keys(data).sort().map(h=>new Option(h,h)))
  list.value=value;select()
 }
 async function run(fn){
  msg.textContent='Checking…'
  try{await fn()}catch(e){msg.textContent=e.message}
 }
 function payload(){return {automatic:!list.value,...Object.fromEntries(fields.map(k=>[k,k==='design'?+$('#design').value:$('#'+k).value.trim()]))}}
 list.onchange=select
 $('#host').onchange=()=>{const name=$('#host').value.trim().toLowerCase().replace(/\.$/,"");if(data[name]){list.value=name;select()}}
 $('#close').onclick=()=>dlg.close()
 $('form').oninput=()=>{$('iframe').hidden=true;msg.textContent=''}
 $('#next').onclick=()=>{$('#design').value=free(Number($('#design').value)||0);$('#preview').click()}
 $('#preview').onclick=()=>{if($('form').reportValidity())run(async()=>{const f=$('iframe');f.srcdoc=await api('POST','/preview',payload());f.hidden=false;msg.textContent=''})}
 $('form').onsubmit=e=>{e.preventDefault();run(async()=>{const body=payload();data=await api('PUT','',body);draw(body.host.toLowerCase().replace(/\.$/,''));msg.textContent='Page with design '+$('#design').value+' published.'})}
 $('#remove').onclick=()=>{if(list.value&&confirm((farsFa()?'Delete the page and restore the previous domain behavior?':'Delete the page and restore the previous domain behavior?')))run(async()=>{data=await api('DELETE','?host='+encodeURIComponent(list.value));draw();msg.textContent=(farsFa()?'Page deleted.':'Page deleted.')})}
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href*="tool=domain-home"]')
  if(!link)return
  e.preventDefault();e.stopPropagation()
  if(link.closest('[role="dialog"]')){
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))
  }
  dlg.style.cssText=document.documentElement.classList.contains('dark')?'':'--bg:white;--fg:#102448;--danger:#a41a3b'
  data={};draw();run(async()=>{data=await api();draw()});setTimeout(()=>{if(!dlg.open)dlg.showModal()},280)
 },true)
})()

}