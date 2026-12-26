(()=>{
if(window.__farsAssistant)return
window.__farsAssistant=true
const host=document.createElement('div'),root=host.attachShadow({mode:'closed'})
document.body.append(host)
const fa=()=>/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang||'en')
const tr=(a,b)=>fa()?b:a
const el=(tag,parent,text,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;x.textContent=text||'';parent.append(x);return x}
el('style',root,"*{box-sizing:border-box}dialog{pointer-events:auto;font:15px/1.7 system-ui,Tahoma;background:radial-gradient(ellipse at 75% -35%,#183875,transparent 58%),#050d20;color:#edf4ff;border:0;margin:0;padding:0;width:100vw;height:100%;max-height:none;max-width:none;overflow:hidden;color-scheme:dark}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#050d20}\nbutton,input,textarea,a{font:inherit;color:inherit;background:#101e39;border:1px solid #304971;padding:9px 14px;border-radius:13px;min-width:0}button,a,summary{cursor:pointer}button:hover,a:hover{border-color:#729ff9;background-color:#1d3362}button:disabled{opacity:.55;cursor:wait}input,textarea{width:100%;font-size:16px;background:#060f24}button,header,.line,.tools,a,.notice,.composer,.file{display:flex;gap:10px;align-items:center}button{justify-content:center}svg{width:21px;height:21px;flex:none}button:focus-visible,input:focus,textarea:focus,a:focus-visible{outline:2px solid #77b1fc;outline-offset:1px}.main{background:linear-gradient(115deg,#1568ee,#7041e9);font-weight:650;border-color:#637bff;color:white}.push{margin-inline-start:auto}small{color:#a1b6d6;font-size:12px}.brand{border-radius:24%;object-fit:contain;flex:none}.close{padding:9px}\nheader{background:#07132aea;border-bottom:1px solid #233a60;padding:14px max(16px,calc((100vw - 1200px)/2));flex:none}header strong{font-size:18px}header small{color:#3adba7;display:block}.login{margin:auto;width:min(92%,410px);padding:30px;text-align:center;border-radius:26px;border:1px solid #2e4876;background:linear-gradient(155deg,#102143,#07122a);box-shadow:0 24px 80px #0005}.login h2{margin:0;font:800 24px system-ui}.login .brand{width:72px;height:72px}.login label{display:block;text-align:start;margin:25px 0 6px}.login .main{width:100%;margin:16px 0}.login small{display:block}.login input{direction:ltr}.login-close{position:absolute;inset-block-start:13px;inset-inline-end:14px}\n.log{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-color:#233f72 transparent}.column,footer{width:min(94%,880px);margin:0 auto}.column{padding:16px 0 14px}.notice{justify-content:center;color:#c4d6f1;background:#0d1b35;border:1px solid #263e63;border-radius:14px;font-size:13px;padding:10px}.notice svg{width:17px}\n.intro{text-align:center;padding:clamp(14px,5vh,68px) 0}.intro h2{margin:6px 0 0}.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:22px auto 0;max-width:720px}.tiles button{padding:15px;justify-content:flex-start;background:linear-gradient(125deg,#15284b,#0d1932);text-align:start;font-weight:600}.tiles button:hover{border-color:#619cf5;transform:translateY(-1px)}.tiles svg{color:#86c9ff}.tiles button:nth-child(3n+2) svg{color:#baabff}.tiles button:nth-child(3n) svg{color:#62e1c0}\narticle,section{border:1px solid #293f63;background:linear-gradient(135deg,#162643,#0c1932);padding:15px 18px;border-radius:21px;overflow-wrap:anywhere;white-space:pre-wrap;max-width:min(86%,680px);width:fit-content;margin:19px 0;margin-inline-start:auto}article.me{margin-inline:0 auto;background:linear-gradient(120deg,#1d4187,#303c8d);border-color:#4767b1;border-end-start-radius:4px}article:not(.me),section{border-end-end-radius:4px}article .brand{vertical-align:middle;margin-inline-end:8px}.photo{display:block;max-height:240px;max-width:100%;border-radius:12px;margin-top:8px}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:38vh;overflow:auto;direction:ltr;background:#050d1e;padding:12px;border-radius:10px;font-size:13px}.note,output{color:#ffcd83}output{display:block;text-align:center;font-size:13px}section .line{margin-top:14px}section .main{flex:1}section input{margin:6px 0}a{text-decoration:none;direction:ltr;background:#07132a;margin-top:12px;min-width:min(280px,58vw)}a span{flex:1}a b{padding:7px;background:#2460b8;border-radius:8px;color:white;font-size:11px}a small{display:block}footer{flex:none;padding:6px 0 max(8px,env(safe-area-inset-bottom))}footer small{display:block;text-align:center;margin-top:6px}.composer{background:#0e1c36;padding:10px;border:1px solid #395384;border-radius:20px;gap:6px}.composer textarea{resize:none;flex:1;min-height:46px;max-height:130px;border:0;padding:9px;background:transparent;outline:0}.composer:focus-within{border-color:#77afff}.composer button:not(.main){border:0;background:transparent;padding:7px;color:#c2d6f8}.composer .main{width:47px;height:47px;padding:0}.file{overflow-wrap:anywhere;font-size:13px}.file img{width:52px;height:52px;object-fit:cover;border-radius:10px}.file:not(:empty){padding:6px}.tools{flex-wrap:wrap}\n@media(max-width:600px){header{gap:7px;padding:11px 9px}header strong{font-size:14px}header small{font-size:11px}header button{padding:7px;font-size:12px;gap:4px}header svg{width:17px}header .brand{width:34px;height:34px}.tiles{grid-template-columns:repeat(2,1fr);gap:8px;margin-top:14px}.tiles button{font-size:13px;padding:11px}.intro{padding:17px 0}.intro h2{font-size:19px}.notice{font-size:12px}.composer{padding:6px;gap:1px}.composer .main{width:39px;height:39px}article,section{padding:12px 13px;font-size:14px;max-width:92%}footer small{font-size:11px}.column{padding-top:10px}.login{padding:24px}}\n@media(max-height:500px){dialog[open]{overflow:auto}.login{margin:40px auto}.log{min-height:160px}}\n@media(max-width:365px){header{gap:5px;padding:10px 6px}header strong{font-size:12px;line-height:1.55}header .brand{width:26px;height:26px}header button{padding:6px;gap:3px;font-size:11px;white-space:nowrap}header .push svg{display:none}header svg{width:15px;height:18px}.tiles button{padding:9px;gap:7px}.login{padding:16px}}\n")
el('style',root,':host{--fp-accent:#488bf6;--fp-ring:color-mix(in srgb,var(--fp-accent) 32%,transparent)}:is(main,dialog,.wrap){background-image:radial-gradient(ellipse at 95% 0%,#6366f11c,transparent 50%),radial-gradient(ellipse at 0% 40%,#06b6d413,transparent 48%);overflow-wrap:anywhere}:is(.wrap,main,dialog) :is(.card,fieldset,.tools,.graph,.blocks>section,.routes>article,.stats>div){min-width:0;border-radius:16px;border:1px solid var(--fp-ring);background-image:linear-gradient(145deg,#5689ff0e,transparent);box-shadow:inset 0 1px #ffffff12,0 6px 20px #0716330c}:is(main,dialog,.wrap) :is(input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select){max-width:100%;min-width:0;border-radius:11px}:is(button,a,input,textarea,select):focus-visible{outline:2px solid var(--fp-accent);outline-offset:2px}button:disabled{opacity:.6;cursor:not-allowed}button:is(.primary,[type=submit],[aria-pressed=true]):enabled{color:white;background:linear-gradient(120deg,#1d58ce,#6541cc);box-shadow:0 4px 14px #305ed42a}:is(.bar,.tools,header){gap:8px;min-width:0}:is(main,dialog,.wrap) :is(h1,h2,legend){font-weight:700;line-height:1.55;border-inline-start:3px solid var(--fp-accent);padding-inline-start:10px}:is(.scroll,pre){max-width:100%;overflow-x:auto;scrollbar-width:thin}tbody tr:hover{background:#5287fa14}:is(.stats,.graph) strong{font-variant-numeric:tabular-nums}@media(hover:hover) and (prefers-reduced-motion:no-preference){button:enabled{transition:filter .15s,box-shadow .15s}button:enabled:hover{filter:brightness(1.09);box-shadow:0 0 0 2px var(--fp-ring)}}@media(max-width:600px){main .grid{grid-template-columns:minmax(0,1fr)}.tools,.bar{flex-wrap:wrap}main fieldset{margin-inline:0;padding:12px}button:not([hidden]){min-height:36px}dialog input,main input,textarea,select{font-size:16px}.stats>div{overflow-wrap:anywhere}}#routes>article,#blocks>article{background:linear-gradient(145deg,#4488ff12,#8862ff08);border:1px solid var(--fp-ring);border-radius:16px;box-shadow:0 6px 18px #0114360c;min-width:0}#scroll{scrollbar-color:#6484b0 transparent;scrollbar-width:thin}#scroll #cores{border-color:var(--fp-ring);border-radius:12px}#scroll+#footer,main>footer:has(#save){box-shadow:0 -8px 18px #02152e08}')
const dlg=el('dialog',root)
async function api(path='',data){
 const res=await fetch('/api/assistant'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.token,'Content-Type':'application/json'},cache:'no-store',body:data?JSON.stringify(data):undefined})
 const j=await res.json().catch(()=>({}))
 if(!res.ok)throw Error(typeof j.detail==='string'?j.detail:String(res.status))
 return j
}
const pretty=v=>JSON.stringify(v,null,2)
async function native(req,fields){
 if(!/^\/api\/[a-zA-Z0-9_-]/.test(req.path)||req.path.includes('..'))throw Error('path')
 let data=req.body||{}
 const endpoint=req.path.split('?')[0]
 if(req.method==='PUT'&&(/^\/api\/core\/\d+$/.test(endpoint)||endpoint==='/api/settings')){
  const current=await fetch(endpoint,{headers:{Authorization:'Bearer '+localStorage.token},cache:'no-store',redirect:'error'})
  if(!current.ok)throw Error('HTTP '+current.status)
  const original=await current.json()
  const merge=(a,b)=>{
   const out={...a}
   for(const [k,v] of Object.entries(b)){
    if(['__proto__','constructor','prototype'].includes(k))throw Error('field')
    out[k]=v&&typeof v==='object'&&!Array.isArray(v)?merge(out[k]||{},v):v
   }
   return out
  }
  if(endpoint==='/api/settings'){
   for(const k of Object.keys(data))if(!(k in original))throw Error('settings')
  }else{
   if(!original.config||!original.name)throw Error('core')
   data={name:original.name,type:original.type,exclude_inbound_tags:original.exclude_inbound_tags,fallbacks_inbound_tags:original.fallbacks_inbound_tags,config:merge(original.config,data.config)}
  }
 }
 for(const [k,input] of fields){data[k]=input.value;input.value=''}
 const res=await fetch(req.path,{method:req.method,cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+localStorage.token,'Content-Type':'application/json'},body:req.method==='GET'||(!req.body&&!fields.length)?undefined:JSON.stringify(data)})
 const j=await res.json().catch(()=>null)
 if(!res.ok){
  const detail=Array.isArray(j?.detail)?j.detail.map(x=>(x.loc||[]).join('.')+' '+x.type).join(', '):''
  throw Error('HTTP '+res.status+' '+detail)
 }
 if(!j)return ''
 if(req.method!=='GET'&&!['/api/master/plans','/api/api_key'].includes(req.path)&&!/^\/api\/master\/plans\/\d+\/link$/.test(req.path))return ''
 return pretty(j).slice(0,48000)
}
function terminal(command,view){
 return new Promise((resolve,reject)=>{
  const ws=new WebSocket('wss://'+location.host+'/api/system/terminal/connect')
  ws.binaryType='arraybuffer'
  let done=false,sent=false,buf=''
  const marker='FARS_'+crypto.randomUUID().replaceAll('-',''),decoder=new TextDecoder()
  const stop=(err)=>{
   if(done)return
   done=true;clearTimeout(timer);ws.close()
   if(err)reject(Error(err));else resolve('')
  }
  const timer=setTimeout(()=>stop('Timeout · '+tr('Verify server state before retrying','پیش از تلاش مجدد وضعیت سرور را بررسی کنید')),600000)
  ws.onopen=()=>ws.send(localStorage.token)
  ws.onclose=()=>stop(tr('Terminal unavailable or disconnected. Verify server state.','ترمینال قطع است یا در دسترس نیست. وضعیت سرور را بررسی کنید.'))
  ws.onmessage=e=>{
   if(typeof e.data==='string'){
    if(e.data==='ready'&&!sent){
     sent=true
     ws.send(new TextEncoder().encode('('+command+'); printf "\\n'+marker+'=%s\\n" "$?"\r'))
    }
    return
   }
   buf=(buf+decoder.decode(e.data,{stream:true})).slice(-48000)
   const clean=buf.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'').replace(/\r/g,'')
   const m=clean.match(new RegExp('(?:^|\\n)'+marker+'=(\\d+)\\n'))
   view.textContent=clean.split('\n').filter(line=>!line.includes(marker)).join('\n')
   view.scrollTop=view.scrollHeight
   if(m)stop(m[1]==='0'?null:'Exit '+m[1])
  }
 })
}
function preview(box,j){
 const fields=[]
 if(j.request){
  const r=j.request
  el('b',box,j.proposal.operation.replaceAll('_',' '))
  if(r.method==='PUT'&&r.path.startsWith('/api/core/'))el('p',box,tr('Merged into current configuration. Arrays replace whole lists.','تغییرات روی تنظیمات فعلی اعمال می‌شود. هر آرایه جای کل فهرست را می‌گیرد.'),'note')
  el('pre',box,r.method+' '+r.path+(r.body?'\n'+pretty(r.body):''))
  for(const k of r.local){
   const label=el('label',box,k+' · '+tr('Sent only to this panel','فقط برای همین پنل'))
   const input=el(k==='server_ca'?'textarea':'input',label)
   input.type='password';input.autocomplete='new-password';input.dir='ltr';fields.push([k,input])
  }
 }
 if(j.command)el('pre',box,j.command)
 const sensitive=(j.request&&j.request.method!=='GET')||j.command
 let phrase
 if(sensitive){
  el('p',box,tr('Review the exact target and values. Changes can interrupt service or permanently remove data. Type FARS to authorize.','مقصد و مقادیر را بررسی کنید. تغییر ممکن است سرویس را قطع یا داده را حذف کند. برای تأیید FARS را بنویسید.'),'note')
  phrase=el('input',box);phrase.placeholder='FARS';phrase.autocomplete='off'
 }
 return {fields,ready:()=>fields.every(([,x])=>x.value.trim())&&(!phrase||phrase.value==='FARS')}
}

async function ziplib(){
 if(!window.JSZip)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/statics/fars-zip-3101.js';s.onload=ok;s.onerror=no;document.head.append(s)})
 return new window.JSZip()
}
const csv=rows=>'\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
const xml=x=>String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
async function sheet(r){
 const z=await ziplib(),ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',main=ns+'spreadsheetml/2006/main'
 z.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
 function link(name,type,target){z.file(name,'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>')}
 link('_rels/.rels','officeDocument','xl/workbook.xml');link('xl/_rels/workbook.xml.rels','worksheet','worksheets/sheet1.xml')
 z.file('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>')
 const rows=r.rows.length?r.rows:[[r.title],...r.text.split('\n').map(l=>[l])]
 z.file('xl/worksheets/sheet1.xml','<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="'+Number(fa())+'"/></sheetViews><cols><col min="1" max="60" width="27" customWidth="1"/></cols><sheetData>'+rows.map(row=>'<row>'+row.map(x=>typeof x==='number'?'<c><v>'+x+'</v></c>':'<c t="inlineStr"><is><t xml:space="preserve">'+xml(x)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>')
 return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function pdf(r){
 const c=document.createElement('canvas');c.width=1240;c.height=1754
 const g=c.getContext('2d'),pages=[]
 let y
 function page(){
  g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='#153675';g.font='bold 33px sans-serif';g.textAlign='left';g.direction='ltr';g.fillText('FARS AI   /   '+(pages.length+1),82,88)
  g.fillStyle='#151f34';g.font='30px sans-serif';g.direction=fa()?'rtl':'ltr';g.textAlign=fa()?'right':'left';y=175
 }
 function finish(){pages.push(atob(c.toDataURL('image/jpeg',.9).split(',')[1]))}
 function line(t){if(y>1650){finish();page()}g.fillText(t,fa()?1158:82,y,1076);y+=49}
 page()
 for(const s of [r.title,'',...r.text.split('\n'),...r.rows.map(row=>row.join('    |    '))]){
  let tmp=''
  for(const w of s.split(' ')){if(tmp&&g.measureText(tmp+' '+w).width>1076){line(tmp);tmp=''}tmp+=(tmp?' ':'')+w}
  line(tmp)
 }
 finish()
 let data='%PDF-1.4\n',offsets=[0]
 function obj(t){offsets.push(data.length);data+=(offsets.length-1)+' 0 obj\n'+t+'\nendobj\n'}
 obj('<< /Type /Catalog /Pages 2 0 R >>')
 obj('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 pages.forEach((s,i)=>{
  const n=3+i*3,cmd='q 595 0 0 842 0 0 cm /Im Do Q\n'
  obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>')
  obj('<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /Width 1240 /Height 1754 /BitsPerComponent 8 /Filter /DCTDecode /Length '+s.length+' >>\nstream\n'+s+'\nendstream')
  obj('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream')
 })
 const start=data.length
 data+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF'
 return new Blob([Uint8Array.from(data,x=>x.charCodeAt(0))],{type:'application/pdf'})
}
async function report(r){
 if(r.format==='pdf')return pdf(r)
 if(r.format==='xlsx')return sheet(r)
 const text=[r.title,r.text,...r.rows.map(row=>row.join('\t'))].join('\n')
 if(r.format==='zip'){const z=await ziplib();z.file('Report.txt',text);if(r.rows.length)z.file('Table.xlsx',await (await sheet(r)).arrayBuffer());return z.generateAsync({type:'blob'})}
 return new Blob([r.format==='json'?pretty(r):r.format==='csv'?csv(r.rows.length?r.rows:[[r.title],[r.text]]):text],{type:'text/plain;charset=utf-8'})
}
async function resizeImage(f){
 if(f.size>10000000)throw Error('10 MB')
 const img=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,1500/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s))
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);img.close()
 for(const q of [.86,.7,.5,.32]){const data=c.toDataURL('image/jpeg',q).split(',')[1];if(data.length<840000)return data}
 throw Error('Image size')
}
const paths={
 send:'M22 2 2 9l8 4 4 8 8-19ZM10 13 22 2',image:'M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1',clip:'M21 11 11 21a6 6 0 0 1-8-8L14 2a4 4 0 0 1 6 6L9 19a2 2 0 0 1-3-3L16 6',clock:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20 M12 6v6l4 2',close:'M6 6l12 12M6 18 18 6',exit:'M10 3H3v18h7M8 12h13m-5-5 5 5-5 5',download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',eye:'M2 12Q12 -3 22 12Q12 27 2 12 M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',user:'M9 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M2 21a7 7 0 0 1 14 0M19 9v6m-3-3h6',group:'M3 4h7v7H3zM14 13h7v7h-7zM10 7h7v6M6 11v6h8',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',core:'M5 5h14v14H5zM9 9h6v6H9zM8 2v3m8-3v3M8 19v3m8-3v3M2 8h3m-3 8h3M19 8h3m-3 8h3',pulse:'M2 12h5l3-9 4 18 3-9h5',server:'M3 3h18v7H3zM3 14h18v7H3zM6 6h2m-2 11h2',shield:'M12 2l9 4v6q0 6-9 10Q3 18 3 12V6zM8 12l3 3 5-6',bot:'M4 7h16v13H4zM12 7V3h-2M8 12h1m6 0h1m-7 4h6M2 11v4m20-4v4',inbound:'M4 4h5v5H4zM15 15h5v5h-5zM9 6h9v5m-3-3 3 3 3-3M15 18H6v-5m-3 3 3-3 3 3'}
function icon(x,k){
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg')
 s.setAttribute('viewBox','0 0 24 24');s.innerHTML='<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="'+paths[k]+'"/>'
 x.prepend(s)
}
function button(p,k,t,cls,label){const b=el('button',p,t,cls);b.type='button';b.title=label||t;b.setAttribute('aria-label',b.title);if(k)icon(b,k);return b}
function logo(p,w){const im=el('img',p,'','brand');im.src='/statics/favicon/fars.svg?v=gated7';im.width=w;im.height=w;im.alt='FARS';return im}
let timer,expires=0,current='',urls=[],epoch=0
function reset(){
 ++epoch;clearTimeout(timer);expires=0;current=''
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[]
 dlg.replaceChildren()
}
function error(e){
 const s=e.message
 if(s==='secret')return tr('Remove credentials from the message.','اطلاعات محرمانه را از پیام حذف کنید.')
 if(s==='openai-401'||s==='key')return tr('Invalid API key','کلید API معتبر نیست')
 if(s==='openai-429')return tr('Check API quota or try later','اعتبار یا محدودیت درخواست API را بررسی کنید')
 if(s==='attachment')return tr('Request operations separately without a file.','عملیات مدیریتی را جدا و بدون پیوست درخواست کنید.')
 return tr('Request failed · ','درخواست ناموفق · ')+s
}
function show(configured){
 if(!dlg.open)window.farsOpenPage(dlg,'[data-farsai]')
 if(configured&&current===localStorage.token&&expires>Date.now()&&dlg.dir===(fa()?'rtl':'ltr'))return
 reset();dlg.dir=fa()?'rtl':'ltr'
 if(!configured){
  button(dlg,'close','','login-close',tr('Close','بستن')).onclick=()=>dlg.close()
  const card=el('form',dlg,'','login');logo(card,72);el('h2',card,'FARS AI')
  el('b',card,tr('Connect to OpenAI','اتصال به هوش مصنوعی'))
  const lab=el('label',card,tr('OpenAI API key','کلید API اوپن‌ای‌آی'));lab.htmlFor='ai-key'
  const row=el('div',card,'','line'),key=el('input',row);key.id='ai-key';key.type='password';key.placeholder='sk-…';key.required=true;key.autocomplete='off'
  button(row,'eye','','',tr('Show / hide','نمایش یا پنهان کردن')).onclick=()=>key.type=key.type==='password'?'text':'password'
  const save=button(card,'exit',tr('Enter chat','ورود به چت'),'main');save.type='submit'
  el('small',card,tr('The key is saved on this server until you disconnect. OpenAI bills API usage separately.','کلید تا زمان خروج از API روی سرور ذخیره می‌شود. هزینهٔ API جداست.'))
  const msg=el('output',card)
  card.onsubmit=async e=>{e.preventDefault();if(!key.value.trim()||save.disabled)return;save.disabled=true
   try{const j=await api('/key',{key:key.value.trim()});if(!j.configured)throw Error('key');key.value='';show(true)}
   catch(e){msg.textContent=error(e)}finally{save.disabled=false}}
  return
 }
 current=localStorage.token;const id=epoch
 expires=Date.now()+86400000
 timer=setTimeout(()=>{if(id===epoch){const open=dlg.open;reset();if(open)show(true)}},86400000)
 const header=el('header',dlg);logo(header,46)
 const h=el('strong',header,tr('AI assistant','دستیار هوش مصنوعی'));el('small',h,tr('● Connected','● متصل'))
 const logout=button(header,'exit',tr('Disconnect API','خروج از API'),'push')
 button(header,'close','','close',tr('Close','بستن')).onclick=()=>dlg.close()
 const scroll=el('div',dlg,'','log'),log=el('div',scroll,'','column')
 icon(el('div',log,tr('This chat clears after 24 hours or on refresh.','گفتگو پس از ۲۴ ساعت یا رفرش صفحه پاک می‌شود.'),'notice'),'clock')
 const intro=el('div',log,'','intro');logo(intro,54);el('h2',intro,tr('How can I help?','چطور می‌تونم کمکت کنم؟'))
 el('small',intro,tr('Choose a shortcut or write a message.','یک میان‌بر انتخاب کنید یا پیام بنویسید.'))
 const tiles=el('div',intro,'','tiles')
 const footer=el('footer',dlg),status=el('output',footer),tray=el('div',footer,'','file'),form=el('form',footer,'','composer')
 const photo=button(form,'image','','',tr('Photo','ارسال عکس')),attach=button(form,'clip','','',tr('Text file','فایل متنی'))
 const area=el('textarea',form);area.dir='auto';area.rows=1;area.maxLength=4000;area.placeholder=tr('Write a message…','پیام بنویسید…')
 const send=button(form,'send','','main',tr('Send','ارسال'));send.type='submit'
 el('small',footer,tr('Messages and files go to OpenAI. Photos are not saved by the panel. Never send secrets.','پیام و پیوست به OpenAI ارسال می‌شود. پنل عکس‌ها را ذخیره نمی‌کند. رمز نفرستید.'))
 let pending,file,locked=false,history=[]
 const shortcuts=[
 ['user','New user','ساخت کاربر','Create user ali01 in group 1 with 50 GiB for 30 days','کاربر ali01 را در گروه ۱ با ۵۰ گیگ حجم و ۳۰ روز اعتبار بساز'],
 ['inbound','Inbounds','اینباندها','List cores and inbounds','هسته‌ها و اینباندها را نشان بده'],
 ['group','Groups','گروه‌ها','List groups','گروه‌ها را نشان بده'],
 ['shield','Admins','نماینده‌ها','List admins','فهرست نمایندگان را بده'],
 ['server','Nodes','نودها','List nodes','وضعیت نودها را نشان بده'],
 ['bot','Sales bot','ربات فروش','Check sales bot status','وضعیت ربات فروش را بررسی کن'],
 ['core','SSL','گواهی SSL','Check SSL status','وضعیت گواهی را بررسی کن'],
 ['download','Backups','بکاپ‌ها','List backups','فهرست بکاپ‌ها را نشان بده'],
 ['pulse','Diagnostics','عیب‌یابی','Server diagnostics','منابع و سلامت سرور را بررسی کن']]
 if(master)shortcuts.push(['shield','Licenses','لایسنس‌ها','List master licenses','فهرست لایسنس‌های مادر را بده'])
 for(const [k,en,faName,txt,ft] of shortcuts)button(tiles,k,tr(en,faName)).onclick=()=>{area.value=tr(txt,ft);area.focus();area.oninput()}
 button(header,'grid','','close',tr('Shortcuts','میان‌برها')).onclick=()=>{intro.hidden=!intro.hidden;if(!intro.hidden)scroll.scrollTop=0;else bottom()}
 function bottom(){
  while(log.children.length>82){
   const old=log.children[2]
   for(const link of old.querySelectorAll('a[download]')){URL.revokeObjectURL(link.href);urls=urls.filter(x=>x!==link.href)}
   old.remove()
  }
  scroll.scrollTop=scroll.scrollHeight
 }
 function valid(){return id===epoch&&current===localStorage.token&&Date.now()<expires}
 async function run(btn,fn){
  if(locked||!valid())return
  locked=send.disabled=logout.disabled=attach.disabled=photo.disabled=area.disabled=true
  status.textContent=tr('Working…','در حال بررسی…')
  try{await fn()}catch(e){status.textContent=error(e)}
  finally{locked=send.disabled=logout.disabled=attach.disabled=photo.disabled=area.disabled=false;bottom()}
 }
 logout.onclick=()=>{if(confirm(tr('Remove the saved API key and clear this chat?','کلید ذخیره‌شده حذف و گفتگو پاک شود؟')))run(send,async()=>{await api('/key',{key:''});if(id===epoch){reset();show(false)}})}
 function pick(image){
  const input=document.createElement('input');input.type='file';input.accept=image?'image/jpeg,image/png,image/webp':'.txt,.csv,.json,.md,.log'
  input.onchange=async()=>{
   const f=input.files[0];if(!f||!valid())return
   run(send,async()=>{
    file=null;tray.replaceChildren()
    const result={name:f.name}
    if(image){
     if(!/^image\/(jpeg|png|webp)$/.test(f.type))throw Error('JPG / PNG / WebP')
     result.image=await resizeImage(f)
    }else{
     if(!/\.(txt|csv|json|md|log)$/i.test(f.name)||f.size>24000)throw Error('TXT / CSV / JSON / MD / LOG · 24 KB')
     result.document=await f.text();if(!result.document.trim())throw Error('Empty')
    }
    file=result;status.textContent=''
    if(file.image)el('img',tray).src='data:image/jpeg;base64,'+file.image
    el('span',tray,file.name);button(tray,'close','','',tr('Remove','حذف')).onclick=()=>{file=null;tray.replaceChildren()}
   })
  }
  input.click()
 }
 photo.onclick=()=>pick(true);attach.onclick=()=>pick(false)
 area.oninput=()=>{area.style.height='auto';area.style.height=Math.min(130,area.scrollHeight)+'px'}
 area.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();form.requestSubmit()}}
 function remember(t){history.push(t.slice(0,8000));while(history.length>12||history.join('').length>17500)history.shift()}
 form.onsubmit=e=>{
  e.preventDefault();const text=area.value.trim()||(file?tr('Describe this attachment','این پیوست را توضیح بده'):'');if(!text)return
  run(send,async()=>{
   if(pending&&!pending.querySelector('output'))pending.remove()
   intro.hidden=true
   const msg=el('article',log,text,'me')
   if(file?.image)el('img',msg,'','photo').src='data:image/jpeg;base64,'+file.image
   if(file?.document)el('small',msg,file.name)
   bottom()
   let j
   try{j=await api('/plan',{text,image:file?.image,document:file?.document,history})}catch(err){msg.remove();throw err}
   if(!valid())return
   area.value='';area.oninput();tray.replaceChildren();file=null;status.textContent=''
   remember('User: '+text)
   if(j.answer||j.rows||j.file){
    const bubble=el('article',log);logo(bubble,30)
    if(j.answer){el('span',bubble,j.answer);remember('Assistant: '+j.answer)}
    if(j.rows)el('pre',bubble,pretty(j.rows))
    if(j.file){
     const r=j.file,blob=await report(r)
     if(!valid())return
     remember('Report: '+pretty(r))
     el('span',bubble,tr('Your file is ready.','فایل آماده است.'))
     const a=el('a',bubble);a.href=URL.createObjectURL(blob);urls.push(a.href)
     a.download=(r.title.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,48)||'Report')+'.'+r.format
     const badge=el('b',a,r.format.toUpperCase());badge.style.background=r.format==='pdf'?'#d33553':'#10805f'
     const caption=el('span',a,a.download);el('small',caption,Math.ceil(blob.size/1024)+' KB')
     icon(el('div',a),'download')
    }
    return
   }
   if(!j.token)throw Error('session')
   const box=pending=el('section',log)
 el('b',box,tr('Review changes · 3 minutes','بررسی تغییرات · اعتبار ۳ دقیقه'))
 const labels={action:'عملیات',core_id:'شناسه هسته',tag:'تگ',port:'پورت',protocol:'پروتکل',copy_tag:'کپی از تگ',username:'کاربر',gib:'حجم کل (GiB)',days:'روز',group_ids:'گروه‌ها',usage_coefficient:'ضریب مصرف',split_inbounds:'تقسیم مساوی',inbound_tags:'تگ‌ها',name:'نام',disabled:'غیرفعال',node_id:'شناسه نود',address:'آدرس',inbound_tag:'تگ',remark:'عنوان'}
 const verbs={inbound:'ایجاد اینباند',user:'ایجاد کاربر',group:'ایجاد گروه',status:'تغییر وضعیت کاربر',host:'ایجاد هاست',set_limit:'جایگزینی سقف حجم',reconnect:'اتصال مجدد نود'}
 const review=preview(box,j);if(!j.request&&!j.command)for(const [k,v] of Object.entries(j.proposal))if(v!==null)el('div',box,tr(k,labels[k]||k)+' · '+(fa()&&k==='action'?verbs[v]:typeof v==='boolean'?(v?tr('Yes','بله'):tr('No','خیر')):String(v)))
 if(j.proposal.action==='inbound')el('p',box,(j.proposal.copy_tag?tr('Copies source settings. ','تنظیمات مبدأ کپی می‌شود. '):tr('VMess TCP · 0.0.0.0 · no TLS. ','VMess TCP روی 0.0.0.0 بدون TLS. '))+tr('Saves configuration without restarting nodes.','تنظیمات بدون راه‌اندازی مجدد نودها ذخیره می‌شود.'),'note')
 const line=el('div',box,'','line'),ok=el('button',line,tr('Confirm and apply','تأیید و اجرا'),'main')
 el('button',line,tr('Cancel','انصراف')).onclick=()=>box.remove()
 ok.onclick=()=>{
 if(!review.ready()){status.textContent=tr('Complete the local fields and type FARS.','فیلدهای محلی و عبارت FARS را کامل کنید.');return}
 run(send,async()=>{
 line.remove()
 const result=await api('/confirm',{token:j.token})
 if(!valid())return; if(pretty(result.request)!==pretty(j.request)||result.command!==j.command)throw Error('Preview changed')
 let out=''
 if(result.request)out=await native(result.request,review.fields)
 if(result.command)await terminal(result.command,el('pre',box))
 if(out)el('pre',box,out)
 el('output',box,tr('Completed','انجام شد'));status.textContent=''
 })
 }
 })}

}
dlg.onclose=()=>{if(!current)reset()}
function watch(){
 if(current&&(current!==localStorage.token||Date.now()>=expires)){
 const opened=dlg.open,expired=current===localStorage.token;reset()
 if(opened&&expired)show(true);else if(opened)dlg.close()
 }
}
document.addEventListener('visibilitychange',watch)
window.addEventListener('storage',watch)
setInterval(watch,15000)
let master=false,queued=false,checked='',allowed=false,checking=false,next=0
const selector='[data-sidebar="content"] > .master-entry'
function entry(ref){
 const b=document.createElement('button')
 b.type='button';b.dataset.farsai='1';b.dir='ltr'
 b.removeAttribute('dir');b.innerHTML='<svg aria-hidden="true" style="box-sizing:border-box;padding:4px;flex:none;border-radius:8px;background:#282453" width="24" height="24" viewBox="0 0 24 24"><path fill="#9c7aff" stroke="none" d="M10 2Q11 12 20 13Q11 14 10 24Q9 14 0 13Q9 12 10 2Z"/><path fill="#ffd04d" stroke="none" d="M19 0Q20 5 24 6Q20 7 19 12Q18 7 14 6Q18 5 19 0Z"/><path fill="#54caff" stroke="none" d="M20 15L21 18L24 19L21 20L20 23L19 20L16 19L19 18Z"/></svg><span dir="ltr">FARS AI Premium</span>'
 b.onclick=async()=>{
  const token=localStorage.token
  b.disabled=true
  try{
   const d=await api()
   if(typeof d.configured!=='boolean'||token!==localStorage.token)return
   master=!!d.master
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))
   setTimeout(()=>{if(token===localStorage.token)show(d.configured)},300)
  }catch{allowed=false;next=0;b.remove();alert(tr('Premium owner access required','دسترسی مالک پریمیوم لازم است'))}
  finally{b.disabled=false}
 }
 ref.after(b)
}
async function mount(){
 const token=localStorage.token
 if(token!==checked){allowed=false;checked=token;next=0}
 const refs=[...document.querySelectorAll(selector)]
 document.querySelectorAll('[data-farsai]').forEach(x=>{if(!allowed||!refs.includes(x.previousElementSibling))x.remove()})
 if(!token||!refs.length||checking)return
 if(Date.now()>=next){
  checking=true
  try{const state=await api();allowed=typeof state.configured==='boolean'&&token===localStorage.token;master=!!state.master}
  catch{allowed=false}
  finally{checking=false;next=Date.now()+(allowed?60000:15000);schedule()}
  return
 }
 if(allowed)for(const ref of refs)if(!ref.nextElementSibling?.hasAttribute('data-farsai'))entry(ref)
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;mount()})}}
new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('.master-entry,[data-farsai],[data-sidebar="content"]')||n.querySelector('.master-entry')))))schedule()}).observe(document.body,{childList:true,subtree:true})
setInterval(()=>{if(!document.hidden)schedule()},15000)
window.addEventListener('storage',schedule)
schedule()
})()
