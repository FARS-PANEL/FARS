(()=>{
if(document.querySelector('#fars150'))return
const el=document.createElement('div')
el.id='fars150'
document.body.append(el)
const root=el.attachShadow({mode:'open'})
const fa=/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang||'fa')
const t=(a,b)=>fa?a:b
const keys=['subscription_url','username','password']
const labels=[t('آدرس ساب','Subscription address'),t('نام کاربری','Username'),t('رمز برنامه','App password')]
const copy=t('کپی','Copy')
const icon=path=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const cp=icon('M9 8h11v13H9z M15 5V3H4v13h2')
const eye=icon('M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0')
root.innerHTML=`<style>
*{box-sizing:border-box;font:inherit}button,input,textarea{font:inherit;color:inherit}
:host{font:14px/1.7 system-ui,sans-serif}
button{border:1px solid var(--border,#3d6385);cursor:pointer;border-radius:12px;padding:8px 13px;background:transparent;min-height:44px;font-weight:600}
button:focus-visible,input:focus{outline:2px solid #23b6f3;outline-offset:2px}
button:disabled{opacity:.55;cursor:wait}
#open:disabled{cursor:not-allowed}#open:disabled span{opacity:.42}#open:disabled::before{content:'🔒';position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);background:#121c3e;border-radius:20px;padding:2px 6px;z-index:2}#open{position:fixed;inset-inline-end:18px;bottom:calc(94px + env(safe-area-inset-bottom));background:#0d3456;color:#bef5ff;box-shadow:0 6px 24px #0003;z-index:39;border-radius:23px}
main{--border:#2c4667;--field:#08162b;--sub:#afc4db;--accent:#65dcff;color:#f2f7ff;background:linear-gradient(150deg,#102440,#0b152a 55%);width:100%;height:100vh;height:100dvh;overflow-y:auto;overscroll-behavior:contain;padding-bottom:calc(32px + env(safe-area-inset-bottom))}
main.light{--border:#c4d6e8;--field:#f2f7fd;--sub:#445c77;--accent:#05628b;background:white;color:#102546}

header,.line,.actions{display:flex;align-items:center;gap:10px}
header{padding:14px 18px;position:sticky;top:0;background:var(--field);border-bottom:1px solid var(--border);z-index:1}
header strong{font-size:17px;font-weight:750}
header span{font-size:11px;background:#7243d9;color:white;padding:2px 9px;border-radius:18px}
#close{margin-inline-start:auto;width:44px;font-size:23px;padding:0}
header{padding-inline:max(16px,calc((100vw - 1060px)/2));padding-top:calc(14px + env(safe-area-inset-top))}
#close{width:auto;font-size:14px;padding-inline:12px}
h1{font-size:clamp(23px,4vw,32px);font-weight:bold;line-height:1.35;margin:0}
form{width:min(1100px,100%);margin:auto;padding:clamp(12px,3vw,24px);display:grid;grid-template-columns:minmax(0,1fr);gap:18px;align-items:start}
.intro{grid-column:1/-1;margin-top:12px}
.intro p{margin-bottom:0}
.panel{padding:clamp(14px,3vw,24px);background:var(--field);border:1px solid var(--border);border-radius:20px;min-width:0}
.panel h2{font-size:18px;color:var(--accent);font-weight:700;margin:0 0 16px}
.panel :is(input,textarea){background:#829ede0c;font-size:16px}
#msg{grid-column:1/-1}
#ask{padding-top:12px}
#all{border-color:var(--accent)}
@media(min-width:820px){form{grid-template-columns:minmax(0,4fr) minmax(0,5fr);gap:24px;padding-top:48px}.panel{min-height:310px}}
@media(max-width:370px){header{gap:6px;padding-inline:10px}header strong{font-size:15px}header span{font-size:10px}#close{padding-inline:7px}}

p{margin:8px 0 16px;color:var(--sub);font-size:13px}
label{display:block;margin-bottom:6px;font-weight:600}
input,textarea{direction:ltr;display:block;width:100%;min-width:0;background:var(--field);padding:11px;border:1px solid var(--border);border-radius:11px;user-select:text;resize:none;overflow-wrap:anywhere}
.actions{flex-wrap:wrap}
.actions button{flex:1 1 105px}
.primary{color:white;background:linear-gradient(100deg,#145ed9,#683adc);border:none}
#revoke{color:#ef536a;border-color:#db445566}

.line{gap:7px;margin-bottom:12px}
.line button{color:var(--accent);flex:none}
#all{width:100%;color:var(--accent)}
#msg{color:var(--accent);overflow-wrap:anywhere;margin-top:8px}
[hidden]{display:none!important}
main{background:radial-gradient(ellipse at 10% 12%,#12386d,transparent 52%),#060f23}
header{background:#07162ef5;color:#f6fbff}
.light header{background:#f1f7ff;color:#13254a}
header span{background:#491ba4;border:1px solid #ac84ff;border-radius:10px;font-weight:bold}
.intro{display:flex;align-items:center;justify-content:space-between;overflow:hidden;position:relative;min-height:145px;margin:0;padding-inline:8px;background:radial-gradient(ellipse at 25% 60%,#0087ff28,transparent 60%);border-radius:20px}
.intro svg{width:48%;max-width:270px;flex-shrink:0}
#state{display:inline-flex;align-items:center;gap:7px;color:var(--sub);font-weight:bold;font-size:14px}
#state:before{content:"";height:9px;width:9px;border-radius:100%;background:currentColor}
#state.on{color:#14c999}
.panel{border-color:#38649b;background:linear-gradient(145deg,#2c64d626,transparent),var(--field);box-shadow:0 12px 40px #04102115}
.panel h2{color:inherit;display:flex;align-items:center;gap:9px;font-size:20px}
svg.ico{width:21px;height:21px;vertical-align:middle;flex:none}
.panel h2 svg{color:var(--accent)}
#all,.primary{background:linear-gradient(105deg,#1267e8,#5738ed);color:white;border-color:#6e91ff;font-weight:700;min-height:49px}
#revoke{background:#ff617111;color:#ff7487}
.light #revoke{color:#b82444}
.chooser{position:relative}
#user{padding-inline:48px;direction:ltr;text-align:right}
#avatar{position:absolute;right:9px;top:7px;background:#1563d7;color:#fff;border-radius:50%;width:32px;height:32px;display:grid;place-items:center}
#pick{position:absolute;left:1px;top:1px;border:none;padding:6px 12px}
#matches{max-height:215px;overflow:auto;background:var(--field);border-radius:12px}
#matches button{display:block;width:100%;border:0;border-bottom:1px solid var(--border);text-align:start;overflow-wrap:anywhere}
#matches button:hover{background:#438fff33}
.credential{display:flex;align-items:center;gap:9px;padding:12px;margin:12px 0;border:1px solid var(--border);border-radius:14px;background:#2475ff0b}
.credential>div{flex:1;min-width:0}
.credential button{padding:7px;min-width:42px;color:var(--accent)}
.credential label{color:var(--sub);font-size:13px;margin:0}
.credential textarea,.credential input{font-size:15px;line-height:1.55;border:none;background:none;padding:2px 0;direction:ltr;text-align:start;font-weight:600;user-select:text}
.credential textarea{overflow:hidden}
.credential #eye{border:0}
#msg{font-size:14px}
@media(max-width:440px){header{padding-block:10px}.panel{padding:14px}.intro{min-height:128px}.intro h1{font-size:20px}.credential{gap:4px;padding:9px}.intro svg{width:46%}}
</style>
<button id="open" hidden><span>◈ FARS VPN · Premium</span></button>
<main hidden dir="${fa?'rtl':'ltr'}" aria-labelledby="heading"><header><strong id="heading" dir="ltr">FARS VPN</strong><span>Premium</span><button id="close" >${t("بازگشت","Back")}</button></header>
<form><div class="intro"><div><h1>${t('مدیریت دسترسی','Access manager')}</h1><p id="state"></p></div>
<svg viewBox="0 0 220 166" aria-hidden="true"><defs><linearGradient id="a"><stop stop-color="#037ba6"/><stop offset="1" stop-color="#70ffff"/></linearGradient><pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#39dafa"/></pattern></defs>
<circle cx="123" cy="99" r="89" fill="url(#dots)" opacity=".42"/><g stroke="#0dcff9" opacity=".4" fill="none"><circle cx="123" cy="99" r="90"/><ellipse cx="123" cy="99" rx="56" ry="90"/><ellipse cx="123" cy="99" rx="90" ry="42"/></g>
<path fill="#073868" d="M0 166L27 83 63 42 98 28 144 36 157 47 187 56 197 68 194 83 177 72 146 86 120 115 148 166Z"/>
<path fill="url(#a)" d="M0 122L26 70 66 35 102 23 146 35 161 49 116 49 79 42 44 61Z M31 166L53 94 93 66 110 67 83 87Z M109 54L154 49 183 55 197 67 194 83 179 69 162 65 136 77 149 58Z"/>
<path fill="#02afcc" d="M0 166L18 100 59 58 41 98Z M28 166L77 102 72 135Z M87 166L103 96 133 74 119 111Z"/>
<path fill="#001935" d="M61 79L94 48 137 55 127 66 103 64 67 99Z M76 166L89 97 111 79Z M133 87L162 65 182 70 155 79 134 107Z"/>
<path fill="#abffff" d="M38 61L102 23 146 35 90 34Z M89 42L153 47 111 55Z M155 50L185 57 194 67Z M107 55L130 57 117 62Z"/>
<circle cx="118" cy="57" r="3" fill="#03142f"/><path fill="#17679f" d="M0 166L42 106 23 166Z M97 166L118 115 147 166Z"/></svg></div>
<section class="panel"><h2>${icon('M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M4 21v-2q0-5 8-5t8 5v2')}${t("حساب کاربر","User account")}</h2>
<div class="chooser"><span id="avatar">?</span><input id="user" required maxlength="128" aria-label="Username" placeholder="${t('جستجوی کاربر','Search users')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" id="pick" aria-label="Users">${icon("M5 9l7 7 7-7")}</button></div><div id="matches" hidden></div>
<p>${t('برای سقف یک دستگاه، اولین ورود موفق رمز را به همان گوشی متصل می‌کند. صدور مجدد، رمز قبلی را باطل می‌کند.','With a one-device limit, the first successful login binds this password to that phone. Reissuing invalidates the previous password.')}</p>
<div class="actions"><button id="issue" class="primary">${t('صدور رمز','Issue password')}</button><button type="button" id="revoke">${t('لغو دسترسی','Revoke access')}</button></div>
<div id="ask" hidden><p id="question"></p><div class="actions"><button type="button" class="primary" id="yes">${t("تأیید","Confirm")}</button><button type="button" id="no">${t("انصراف","Cancel")}</button></div></div></section>
<section class="panel"><h2>${icon('M12 2l9 4v6q0 6-9 10Q3 18 3 12V6Z M8 12l3 3 5-6')}${t("اطلاعات اتصال","Connection details")}</h2>
<p id="empty">${t("بعد از صدور رمز، آدرس ساب، نام کاربری و رمز برنامه اینجا نمایش داده می‌شوند.","Issue a password to see connection details.")}</p>
<div id="result" hidden>${labels.map((l,i)=>`<div class="credential">${i===2?'<button type="button" id="eye" aria-label="Show password">'+eye+'</button>':''}<div><label for="v${i}">${l}</label>${i===2?'<input id="v2" type="password" readonly autocomplete="off">':'<textarea dir="ltr" id="v'+i+'" readonly rows="1" spellcheck="false"></textarea>'}</div><button type="button" data-i="${i}" aria-label="${copy} ${l}">${cp}</button></div>`).join('')}
<button type="button" id="all">${cp}　${t('کپی همه اطلاعات','Copy all details')}</button></div><div id="msg" role="status"></div></section></form></main>`
const $=q=>root.querySelector(q),d=$('main'),input=$('#user'),msg=$('#msg'),result=$('#result'),token=()=>localStorage.getItem('token')||''
let entitled=false,last='',owner=false,busy=false,epoch=0
const fields=keys.map((_,i)=>$('#v'+i))
const url=new URL(location.href),page=url.searchParams.get('fars-vpn')==='1'
function clear(){epoch++;fields[2].type="password";fields.forEach(f=>f.value='');result.hidden=true;$('#empty').hidden=false;$('#ask').hidden=true;msg.textContent=''}
function back(){clear();input.value='';url.searchParams.delete('fars-vpn');location.replace(url.href)}
$('#close').onclick=back
$('#open').onclick=()=>{const next=new URL(location.href);next.searchParams.set('fars-vpn','1');location.assign(next.href)}
const matches=$('#matches'),state=$('#state')
function badge(txt,on=false){state.textContent=txt;state.classList.toggle('on',on)}
badge(t('انتخاب کاربر','Select user'))
let delay,request=0
function hideList(){request++;clearTimeout(delay);matches.hidden=true;matches.replaceChildren()}
function userChanged(){
 clear();hideList()
 const name=input.value.trim(),index=request
 $('#avatar').textContent=name.slice(0,1).toUpperCase()||'?'
 badge(t('انتخاب کاربر','Select user'))
 if(!name)return
 delay=setTimeout(async()=>{
 try{
 const r=await fetch('/api/user/mobile/access/'+encodeURIComponent(name),{headers:{Authorization:'Bearer '+last},cache:'no-store'})
 if(!r.ok)return
 const j=await r.json()
 if(request===index)badge(j.active?t('فعال','Active'):j.linked?t('حساب غیرفعال','Inactive account'):t('بدون دسترسی','No access'),!!j.active)
 }catch{}
 },280)
}
let searchTimer
async function search(){
 const index=++request
 try{
 const r=await fetch('/api/users/simple?limit=15&search='+encodeURIComponent(input.value.trim()),{headers:{Authorization:'Bearer '+last},cache:'no-store'})
 if(!r.ok)return
 const j=await r.json()
 if(index!==request||!owner)return
 matches.replaceChildren()
 for(const u of j.users||[]){
 const b=document.createElement('button');b.type='button';b.dir='ltr';b.textContent=u.username;b.onclick=()=>{input.value=u.username;userChanged()};matches.append(b)
 }
 matches.hidden=!matches.childElementCount
 }catch{}
}
input.oninput=()=>{userChanged();clearTimeout(searchTimer);searchTimer=setTimeout(search,330)}
$('#pick').onclick=()=>matches.hidden?search():hideList()
$('#eye').onclick=()=>{const v=fields[2];v.type=v.type==='password'?'text':'password';$('#eye').setAttribute('aria-pressed',String(v.type==='text'));v.scrollLeft=0}
root.addEventListener('keydown',e=>{if(e.key==='Escape')hideList()})
window.addEventListener('pagehide',()=>{clear();input.value=''})
async function sync(){
 const auth=token()
 if(last!==auth){last=auth;owner=false;entitled=false;clear()
 if(auth)try{const r=await fetch('/api/premium',{headers:{Authorization:'Bearer '+auth},cache:'no-store'});const j=await r.json();if(auth!==last)return;owner=r.ok&&j.owner===true;entitled=r.ok&&j.state==="active"}catch{last='';return}}
 const allowed=entitled&&document.documentElement.dataset.premium!=='no'
 $('#open').disabled=!allowed
 $('#open').hidden=page||!owner||!/\/users(?:[/?]|$)/.test(location.hash||location.pathname)
 if(page){
  if(!auth||!owner||!allowed){back();return}
  if(d.hidden){
   const style=document.createElement('style')
   style.textContent='html,body{margin:0!important;padding:0!important;height:100%!important;overflow:hidden!important}body>*:not(#fars150){display:none!important}#fars150{display:block!important;position:static!important;width:100%!important}'
   document.head.append(style);document.title='FARS VPN';d.hidden=false
  }
  d.classList.toggle('light',!document.documentElement.classList.contains('dark'))
 }
}
window.addEventListener('fars-entitlement',e=>{entitled=e.detail===true;sync()})
sync();setInterval(sync,1500);window.addEventListener('hashchange',sync)
let action=false
function prepare(revoke){
 clearTimeout(searchTimer);hideList();if(!input.value.trim()||busy)return input.focus()
 action=revoke
 $('#question').textContent=(revoke?$('#revoke'):$('#issue')).textContent+' — '+input.value.trim()+'؟'
 $('#ask').hidden=false;$('#yes').focus()
}
$('#no').onclick=()=>$('#ask').hidden=true
$('#yes').onclick=()=>issue(action)
async function issue(revoke){
 const username=input.value.trim()
 if(busy||!username||!owner||last!==token())return

 clear();const stamp=epoch;busy=true;input.disabled=$('#issue').disabled=$('#revoke').disabled=true
 msg.textContent=t('در حال بررسی…','Checking…')
 try{
 const r=await fetch('/api/user/mobile/credentials',{method:'POST',headers:{Authorization:'Bearer '+last,'Content-Type':'application/json'},body:JSON.stringify({username,revoke}),cache:'no-store'})
 const j=await r.json()
 if(stamp!==epoch||d.hidden||last!==token())return
 if(!r.ok){msg.textContent=({403:t('دسترسی مالک و اعتبار پریمیوم را بررسی کنید.','Check owner permissions and Premium.'),404:t('کاربر پیدا نشد.','User not found.'),409:t('دامنهٔ کامل اشتراک را در تنظیمات ساب ثبت کنید. رمز قبلی تغییر نکرد.','Set a full subscription origin. Password unchanged.')})[r.status]||t('خطای سرور ','Server error ')+r.status;return}
 if(revoke){badge(t('لغو شد','Revoked'));msg.textContent=t('دسترسی برنامه لغو شد.','Access revoked.');return}
 if(!j.subscription_url||!j.password||j.username!==username)throw Error()
 const sub=new URL(j.subscription_url)
 if(sub.protocol!=='https:')throw Error()
 j.subscription_url=sub.origin
 fields.forEach((f,i)=>f.value=j[keys[i]])
 badge(j.active===false?t('حساب غیرفعال','Inactive account'):t('فعال','Active'),j.active!==false)
 result.hidden=false;$("#empty").hidden=true;fields.slice(0,2).forEach(f=>{f.style.height="auto";f.style.height=Math.min(240,f.scrollHeight+3)+"px"});msg.textContent=t('اطلاعات را فقط برای همین کاربر ارسال کنید.','Share only with this user.')
 $('#all').scrollIntoView({block:'nearest'})
 }catch{if(stamp===epoch)msg.textContent=t('پاسخ معتبر دریافت نشد. نسخهٔ پنل و اتصال را بررسی کنید.','Check connection and panel version.')}
 finally{busy=false;input.disabled=$('#issue').disabled=$('#revoke').disabled=false}
}
$('form').onsubmit=e=>{e.preventDefault();prepare(false)}
$('#revoke').onclick=()=>prepare(true)
async function clip(i){
 const text=i<0?fields.map(f=>f.value).join('\n'):fields[i].value
 if(!text||result.hidden)return
 try{await navigator.clipboard.writeText(text)}catch{
 const tmp=document.createElement('textarea');tmp.value=text;tmp.readOnly=true;tmp.style.position='fixed';tmp.style.top='0';d.append(tmp);tmp.select();tmp.setSelectionRange(0,text.length)
 let ok=false;try{ok=document.execCommand('copy')}catch{}tmp.remove()
 if(!ok){const f=fields[Math.max(i,0)];if(i===2)f.type='text';f.focus();f.select();msg.textContent=t('متن را لمس و کپی کنید.','Select the text and copy manually.');return}
 }
 msg.textContent=t('کپی شد ✓','Copied ✓')
}
root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>clip(+b.dataset.i))
$('#all').onclick=()=>clip(-1)
})()

;(()=>{
const host=document.createElement('div'),r=host.attachShadow({mode:'open'})
host.id='fars-devices';document.body.append(host)
let fa=false,auth='',busy=false,timer,seq=0
const t=(a,b)=>fa?a:b,esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const svg=(p,c='#37ccff')=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="'+c+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
const art=svg('M2 5h14v11H2zM1 19h11M16 9h6v12h-6zM19 18v.1')
const css=`<style>:host{font:15px/1.55 system-ui,sans-serif}*{box-sizing:border-box}main{pointer-events:auto;--bg:#060f24;--card:#101e3c;--line:#29456e;--muted:#a9bddc;--blue:#43daff;--red:#ff868e;background:radial-gradient(ellipse at top,#0a2246,transparent 58%),var(--bg);color:#f3f7ff;position:fixed;inset:0;z-index:2147483646;overflow:auto;overscroll-behavior:contain;padding:16px 14px calc(36px + env(safe-area-inset-bottom))}main.light{--bg:#f4f8ff;--line:#b3cae4;--card:white;--muted:#425674;--blue:#036da4;--red:#af2038;background:#eff5ff;color:#0b2143}section{max-width:920px;margin:auto}header,.row,article,button,.hero,summary{display:flex;align-items:center;gap:12px}header,.row,.hero,summary{justify-content:space-between}button,select{cursor:pointer;color:inherit;font:inherit;border:1px solid var(--line);border-radius:12px;min-height:44px;background:var(--card);padding:6px 12px;justify-content:center}button:hover,select:hover{border-color:var(--blue)}h1,h2{font-size:clamp(17px,4vw,23px);margin:0}h2{margin:18px 0 10px}.hero{margin:18px 0;padding:17px 20px;justify-content:flex-start;background:linear-gradient(115deg,#1878db30,transparent),var(--card);border:1px solid var(--line);border-radius:16px;gap:18px}.hero svg{width:53px;height:53px;stroke:var(--blue);stroke-width:1.35}.hero b{color:var(--blue);font-size:26px;margin-inline-end:7px}.hero strong{font-size:19px}article,.box{border:1px solid var(--line);background:var(--card);border-radius:19px;padding:14px;margin:10px 0}article.current{border-color:#2683dc;background:linear-gradient(105deg,#087aff13,transparent),var(--card)}.info{flex:1;min-width:0;overflow-wrap:anywhere}small{display:block;color:var(--muted);font-size:13px}.green{color:#23e9a1;background:#00885c35;border-radius:20px;padding:4px 9px;font-size:12px}.light .green{color:#00643f}.danger{color:var(--red);background:#ff4d6310;border-color:var(--red);font-size:14px}.wide{width:100%;margin-top:5px}.screen{display:grid;place-items:center;width:42px;height:46px;background:#1a91ff1c;border-radius:12px;flex-shrink:0}.screen svg{stroke:var(--blue)}.screen.pc svg{stroke:#9876ff}.screen.ios svg{stroke:#17b99d}summary{font-size:13px;color:var(--blue)}.info summary{padding:1px 0;justify-content:start}.row,summary{padding:13px 0;cursor:pointer}.row+details,.row:last-child{border-top:1px solid var(--line)}.row span,summary span{flex:1}input[type=checkbox]{appearance:none;cursor:pointer;width:46px;height:26px;border-radius:30px;background:#566984;padding:3px}input:checked{background:#008bdb}input[type=checkbox]:before{content:'';display:block;width:20px;height:20px;border-radius:50%;background:white}input:checked:before{margin-inline-start:20px}p{color:var(--muted)}@media(min-width:760px){.grid{display:grid;grid-template-columns:1.3fr 1fr;gap:28px}}@media(max-width:410px){article{gap:8px;padding:11px}.danger{padding:6px 9px}.green{font-size:11px}.hero{font-size:14px}small{font-size:12px}}#keyname{box-sizing:border-box;display:block;width:100%;padding:12px;border:1px solid var(--line);border-radius:11px;background:var(--bg);color:inherit;font:inherit}#keyadd{background:#1766c1;color:white}.grid>div{min-width:0}</style>`
function card(x,old=false){
 const ua=x.ua,phone=/Android|iPhone|iPad/.test(ua),os=/iPhone|iPad|Android|Windows|Macintosh|Linux/.exec(ua)?.[0]||t('ناشناخته','Unknown'),browser=/Edg|Firefox|FxiOS|Chrome|CriOS|Safari/.test(ua)?(/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':'Safari'):''
 const date=n=>new Date(n*1000).toLocaleString(fa?'fa-IR':'en-GB',{dateStyle:'short',timeStyle:'short'})
 return `<article class="${x.current?'current':''}"><div class="screen ${phone?(/^i/.test(os)?'ios':''):'pc'}">${svg(phone?'M6 2h12v20H6zM11 19h2':'M3 4h18v13H3zM1 20h22')}</div><div class="info"><strong>${os}</strong><small>${browser} · ${date(x.seen)}</small><small dir="ltr">${esc(x.ip)}</small><details><summary>${t('جزئیات','Details')} ⌄</summary><small>${t('ورود','Login')} ${date(x.start)}</small><small dir="ltr">${esc(ua)}</small></details></div>${old?'':x.current?'<span class="green">● '+t('فعال','Active now')+'</span>':'<button class="danger" data-one="'+esc(x.id)+'">'+t('خروج','Sign out')+'</button>'}</article>`
}
const style=document.createElement('style')
style.textContent='.fars-fingerprint{border:1px solid #228bd9!important;background:linear-gradient(110deg,#147ef71c,#6965ff1c)!important;min-height:46px;white-space:normal!important}.fars-fingerprint svg{color:#249de5}'
document.head.append(style)
const printIcon='<path d="M3 9a9.5 9.5 0 0 1 18 0M3 14v-2m18 0v5M6 17c1-3-1-11 6-11s5 8 7 14M8 21c3-4-1-12 4-12s1 6 4 13M12 12c0 3 .6 7-1 10"/>'
const decode=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-v.length%4)%4)),c=>c.charCodeAt(0))
const encode=v=>btoa(Array.from(new Uint8Array(v),b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
async function keys(box,op='list',value){
 if(!box||box.dataset.running)return
 box.dataset.running='1'
 const user=auth
 async function api(path,method='GET',body){
  if(!box.isConnected||user!==localStorage.token)throw Error('session')
  const response=await fetch('/api/admin/passkey'+path,{method,headers:{Authorization:'Bearer '+user,'Content-Type':'application/json'},cache:'no-store',body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout?.(20000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  return response.status===204?null:response.json()
 }
 let message=''
 box.querySelectorAll('button,input').forEach(e=>e.disabled=true)
 try{
  if(op==='add'){
   const name=box.querySelector('#keyname').value.trim()||navigator.platform||'Device'
   const publicKey=await api('/register/options','POST',{})
   publicKey.user.id=decode(publicKey.user.id)
   publicKey.challenge=decode(publicKey.challenge)
   for(const k of publicKey.excludeCredentials||[])k.id=decode(k.id)
   const c=await navigator.credentials.create({publicKey})
   if(!c)throw Error('Cancelled')
   const response={clientDataJSON:encode(c.response.clientDataJSON),attestationObject:encode(c.response.attestationObject)}
   await api('/register/verify','POST',{name,credential:{type:c.type,id:c.id,rawId:encode(c.rawId),response}})
   message=t('کلید ثبت شد','Passkey saved')
  }
  if(op==='remove')await api('/'+Number(value),'DELETE')
  const prefs=await api('/preferences','POST',op==='toggle'?{enabled:value}:{})
  const list=await api('')
  if(!Array.isArray(list))throw Error('API')
  const supported=window.isSecureContext&&window.PublicKeyCredential&&navigator.credentials
  box.innerHTML=`<label class="row">${svg('M3 9a9.5 9.5 0 0 1 18 0M3 14v-2m18 0v5M6 17c1-3-1-11 6-11s5 8 7 14M8 21c3-4-1-12 4-12s1 6 4 13M12 12c0 3 .6 7-1 10')}<span>${t('ورود با کلید عبور','Passkey login')}</span><input id="keyon" type="checkbox" ${prefs.enabled?'checked':''}></label>
  <small>${t('اثر انگشت، تشخیص چهره یا پین دستگاه. ورود با رمز همیشه در دسترس است.','Use fingerprint, face recognition or device PIN. Password login stays available.')}</small>
  <p>${esc(message)} ${!prefs.enabled?t('ورود با همهٔ کلیدها خاموش است.','All passkeys are disabled.'):''}</p>
  ${list.map(k=>'<div class="row"><span style="overflow-wrap:anywhere">'+esc(k.name)+'</span><button class="danger" data-key="'+Number(k.id)+'">'+t('حذف','Remove')+'</button></div>').join('')}
  ${supported?'<input id="keyname" type="text" maxlength="64" placeholder="'+t('نام دستگاه (اختیاری)','Device name (optional)')+'"><button id="keyadd" class="wide">＋ '+t('ثبت کلید عبور','Add passkey')+'</button>':t('از مرورگر سازگار و HTTPS استفاده کنید.','Use a supported browser over HTTPS.')}
  <small style="margin-top:10px">${t('حذف کلید نشست‌های قبلی را نمی‌بندد. برای قطع دسترسی از خروج استفاده کنید.','Removing a key does not end existing sessions. Sign them out separately.')}</small>`
 }catch(e){
  box.textContent=t('عملیات انجام نشد. دامنه، HTTPS و قفل دستگاه را بررسی کنید. ','Check the domain, HTTPS and device lock. ')+(e.name==='Error'?e.message:e.name)
  const retry=document.createElement('button');retry.id='keyretry';retry.textContent=t('بازخوانی','Reload');box.append(retry)
 }finally{delete box.dataset.running;if(showKeys&&box.isConnected){showKeys=false;box.scrollIntoView({block:'center'})}}
}

function draw(d){
 const me=d.active.find(x=>x.current),other=d.active.filter(x=>!x.current)
 const key='fars-login-'+me.id,prev=Number(localStorage.getItem(key)||me.start)
 const latest=Math.max(...d.active.concat(d.history).map(x=>x.start))
 const alert=d.alerts&&latest>prev
 localStorage.setItem(key,latest)
 r.querySelector('#body').innerHTML=`<div class="hero">${art}<div><b>${d.active.length}</b><strong>${t('نشست فعال','Active sessions')}</strong><small>${t('حساب پنل شما','Your panel account')}</small></div></div>
 ${alert?'<p role="alert">'+t('ورود جدید به حساب ثبت شده. دستگاه‌ها را بررسی کنید.','New login detected. Review your devices.')+'</p>':''}
 <div class="grid"><div><h2>${t('این دستگاه','This device')}</h2>${card(me)}
 <h2>${t('سایر دستگاه‌ها','Other devices')} · ${other.length}</h2>${other.map(x=>card(x)).join('')}
 ${other.length?'<button id="all" class="danger wide">'+t('خروج از تمام دستگاه‌های دیگر','Sign out all other devices')+'</button>':'<p>'+t('نشست دیگری ندارید.','No other sessions.')+'</p>'}</div>
 <div><h2>${t('امنیت','Security')}</h2><div class="box"><label class="row">${svg('M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20h4')}<span>${t('هشدار ورود جدید','New login alerts')}<small>${t('هنگام باز کردن این صفحه','When you open this page')}</small></span><input id="notify" type="checkbox" ${d.alerts?'checked':''}></label>
 <details><summary>${svg('M12 3a9 9 0 1 0 .1 0M12 7v5l4 2','#a482ff')}<span>${t('نشست‌های پایان‌یافته','Ended sessions')} · ${d.history.length}</span>⌄</summary>${d.history.map(x=>card(x,true)).join('')}</details>
 <label class="row">${svg('M12 2L3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6','#a482ff')}<span>${t('مهلت بی‌فعالیتی','Idle timeout')}</span><select id="days">${[1,3,7,14,30].map(n=>'<option value="'+n+'" '+(n===d.days?'selected':'')+'>'+n+' '+t('روز',n===1?'day':'days')+'</option>').join('')}</select></label></div><div class="box" id="keys" aria-live="polite">…</div></div></div>`
 keys(r.querySelector("#keys"))
}
async function load(action='list',target=''){
 if(busy)return
 busy=true
 r.querySelectorAll("button:not(#back),input,select").forEach(el=>el.disabled=true)
 const run=++seq,token=auth,body=r.querySelector('#body')
 try{
 const res=await fetch('/api/admin/devices/manage',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action,target}),signal:AbortSignal.timeout?.(15000)})
 if(!res.ok)throw Error(res.status)
 const data=await res.json()
 if(token===localStorage.token&&body.isConnected)draw(data)
 }catch(e){body.textContent=t('دریافت اطلاعات ناموفق بود. دوباره وارد شوید یا صفحه را تازه کنید.','Request failed. Sign in again or refresh.')+' '+e.message}
 finally{if(run===seq){busy=false;r.querySelector("#refresh").disabled=false}}
}
let premium=false,checking=false
function gates(){
 const labels=['Passkeys','کلیدهای عبور','Manage my passkeys','Add passkey','مدیریت کلیدهای عبور من','افزودن کلید عبور']
 const targets=document.querySelectorAll('button.fars-fingerprint,a[href$="/devices-fars"],a[href$="/passkeys-fars"],button,[role=menuitem],[role=tab]')
 for(const e of targets){
  if(!e.matches('.fars-fingerprint,a[href$="/devices-fars"],a[href$="/passkeys-fars"],[data-fars-gate]')&&!labels.includes(e.textContent.trim()))continue
  e.dataset.farsGate=premium?'open':'locked'
  e.dataset.farsBadge='1'
 }
}
style.textContent+=' a[data-fars-badge]{gap:5px!important}a[data-fars-badge]>span{font-size:13px!important;white-space:normal!important;line-height:1.2!important} [data-fars-badge]::after{content:"Premium";font:600 10px system-ui;color:#b29afa;padding:2px 5px;border:1px solid #9163ec80;border-radius:8px} [data-fars-gate=locked]{opacity:.54!important;position:relative;cursor:not-allowed!important} [data-fars-gate=locked]::before{content:"🔒";position:absolute;inset-inline-start:50%;top:50%;transform:translate(-50%,-50%);background:#10182eee;border-radius:9px;padding:3px;z-index:5}'
async function refreshGate(){
 if(checking)return
 checking=true
 try{
 const res=await fetch('/api/admin/device-features',{cache:'no-store',signal:AbortSignal.timeout?.(12000)})
 premium=res.ok&&(await res.json()).active===true
 }catch{premium=false}
 finally{window.dispatchEvent(new CustomEvent('fars-entitlement',{detail:premium}));checking=false;gates();if(!premium&&r.childElementCount)close()}
}
refreshGate()
setInterval(()=>{if(!document.hidden)refreshGate()},60000)
window.addEventListener('focus',refreshGate)
document.addEventListener('click',e=>{
 if(!premium&&e.target.closest?.('[data-fars-gate],button.fars-fingerprint,a[href$="/devices-fars"],a[href$="/passkeys-fars"]')){
 e.preventDefault();e.stopImmediatePropagation();refreshGate()
 }
},true)

let showKeys=false
function ensureMenu(){
 const persian=/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)
 for(const container of document.querySelectorAll('[data-sidebar=content]')){
  const workspace=container.querySelector('[data-section="mobileNav.personalTools"]')||container.querySelector('[data-section="groups"]')
  if(!workspace)continue
  const row=workspace.closest('[data-slot=collapsible]')||workspace.closest('[data-state]')||workspace
  const menu=workspace.closest('[data-sidebar=content]')
  const template=menu.querySelector('a[data-sidebar=menu-button][href$="/users"]')||menu.querySelector('a[data-sidebar=menu-button]')
  if(!template||!row.parentNode)continue
  let anchor=menu.querySelector('a[href$="/devices-fars"]:not([data-extra])')
  let base=menu.querySelector('[data-section="mobileNav.personalTools"]')||workspace
  base=base.parentElement.matches('div[data-state]')?base.parentElement:base
  for(const key of ['sessions','passkeys']){
   const current=key==='sessions'?anchor:menu.querySelector('a[data-extra=passkeys]')
   const fallback=menu.querySelector('a[data-extra='+key+']')
   if(current&&fallback&&current!==fallback)fallback.closest('li')?.remove()
   const title=key==='sessions'?(persian?'مدیریت دستگاه‌ها':'Device management'):(persian?'کلید عبور':'Passkeys')
   let item=current||fallback
   if(!item){
    const li=document.createElement('li')
    li.className=workspace.className;li.dataset.sidebar='menu-item'
    item=document.createElement('a');item.dataset.extra=key;item.dataset.sidebar='menu-button'
    item.className=template.className;item.dataset.active='false';item.dataset.size='default'
    item.href=key==='sessions'?'#/devices-fars':'#/passkeys-fars'
    item.innerHTML=svg(key==='sessions'?'M2 5h14v11H2zM1 19h11M16 9h6v12h-6zM19 18v.1':'M14 9a5 5 0 1 1 5 5l-3-1-8 8H3v-5l9-8')+'<span></span>'
    li.append(item)
    if(base.contains(workspace)&&workspace.dataset.section==='groups'&&!menu.querySelector('[data-section="mobileNav.personalTools"]')&&key==='sessions')base.before(li)
    else base.after(li)
   }
   const label=item.querySelector('span')
   if(label&&label.textContent!==title)label.textContent=title
   item.title=title
   const li=item.closest('li')
   base=li?.parentElement?.matches('div[data-state]')?li.parentElement:(li||item)
  }
 }
}

function decorate(){
 ensureMenu()
 gates()
 for(const i of document.querySelectorAll('button.fars-fingerprint svg:not([data-fp])')){i.dataset.fp='1';i.innerHTML=printIcon}
 for(const link of document.querySelectorAll('a[href$="/devices-fars"],a[href$="/passkeys-fars"]')){
  const icon=link.querySelector('svg')
  if(!icon||icon.dataset.navIcon)continue
  const devices=link.hash.endsWith('/devices-fars')
  icon.dataset.navIcon='1'
  const row=link.closest('li');if(row&&!row.dataset.section)row.dataset.section=devices?'deviceManager':'passkeys'
  icon.setAttribute('width','24');icon.setAttribute('height','24')
  icon.setAttribute('class','lucide '+(devices?'lucide-monitor-smartphone':'lucide-key-round'))
  icon.setAttribute('stroke','currentColor')
  icon.setAttribute('stroke-width','2')
  icon.setAttribute('aria-hidden','true')
  icon.innerHTML=devices?'<path d="M11 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1M8 16v4M5 20h6"/><rect x="14" y="9" width="8" height="13" rx="2"/><path d="M18 18h.01"/>':'<path d="M21 7.5a5.5 5.5 0 0 1-7.3 5.2L10 16.4V19H7v3H2v-5l8.3-8.3A5.5 5.5 0 1 1 21 7.5Z"/><circle cx="16.5" cy="6.5" r=".7"/>'
 }
}
let frame
new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;decorate()})}).observe(document.body,{subtree:true,childList:true})
decorate()
function open(){
 if(!localStorage.token||r.childElementCount)return
 auth=localStorage.token;fa=/^fa/.test(localStorage.i18nextLng||document.documentElement.lang)
 const light=document.documentElement.classList.contains('light')||localStorage.theme==='light'
 r.innerHTML=css+`<main dir="${fa?'rtl':'ltr'}" class="${light?'light':''}"><section><header><button id="back" aria-label="Back">${fa?'→':'←'}</button><h1>${t('مدیریت دستگاه‌ها','Device management')}</h1><button id="refresh" aria-label="Refresh">${svg('M21 10A9 9 0 1 0 20 17M21 3v7h-7')}</button></header><div id="body">…</div></section></main>`
 history.pushState({...history.state,devices:true},'',location.href);load()
 timer=setInterval(()=>{if(auth!==localStorage.token)close()},500)
}
function close(){++seq;busy=false;r.replaceChildren();clearInterval(timer)}
window.addEventListener('popstate',close)
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href$="/devices-fars"],a[href$="/passkeys-fars"]')
 if(a){showKeys=a.dataset.extra==='passkeys';e.preventDefault();e.stopImmediatePropagation();if(a.closest('[role=dialog]'))document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));open()}
},true)
r.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const box=b.closest('#keys')
 if(box){
  if(b.id==='keyadd')keys(box,'add')
  else if(b.id==='keyretry')keys(box)
  else if(b.dataset.key&&confirm(t('این کلید از حساب حذف شود؟','Remove this passkey from the account?')))keys(box,'remove',b.dataset.key)
  return
 }
 if(b.id==='back'){close();history.back()}
 else if(b.id==='refresh')load()
 else if(confirm(t('نشست انتخاب‌شده پایان یابد؟','End selected session(s)?')))load(b.id==='all'?'others':'one',b.dataset.one)
})
r.addEventListener('change',e=>{if(e.target.id==='keyon')keys(e.target.closest('#keys'),'toggle',e.target.checked);if(e.target.id==='days')load('days',e.target.value);if(e.target.id==='notify')load('alerts',+e.target.checked)})
})()
