function FarsSeparateDownload({react:R,transport,extra,save,invalid}){
 const h=R.createElement,fa=/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang),t=(a,b)=>fa?a:b
 const old=extra?.downloadSettings??transport?.downloadSettings,ds=old||{},x=ds.xhttpSettings||{}
 const on=!!old,locked=on&&((ds.network&&!['xhttp','splithttp'].includes(ds.network))||!['none','tls',undefined].includes(ds.security))
 const addr=ds.address||'',port=ds.port??443,path=x.path||transport?.path||'/',tls=ds.security==='tls',sni=ds.tlsSettings?.serverName||''
 function valid(a){
  if(typeof a!=='string'||a.length>253||!a)return false
  if(a.includes(':')){try{return !/[^0-9a-f: .]/i.test(a)&&new URL('https://['+a+']/').hostname.startsWith('[')}catch{return false}}
  if(/^[0-9.]+$/.test(a))return a.split('.').length===4&&a.split('.').every(p=>/^(0|[1-9][0-9]{0,2})$/.test(p)&&Number(p)<256)
  return a.split('.').every(p=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(p))
 }
 const error=!on||locked?'':transport?.mode==='stream-one'?t('حالت stream-up یا packet-up را انتخاب کنید.','Select stream-up or packet-up instead of stream-one.'):!valid(addr)?t('آی‌پی یا دامنه را بدون پورت و https وارد کنید.','Enter an IP or hostname without a port or scheme.'):!Number.isInteger(port)||port<1||port>65535?t('پورت باید بین ۱ تا ۶۵۵۳۵ باشد.','Port must be 1–65535.'):!path.startsWith('/')||/\s/.test(path)?t('مسیر باید با / شروع شود و فاصله نداشته باشد.','Path must start with / and contain no spaces.'):tls&&sni&&!valid(sni)?t('نام سرور معتبر نیست.','Invalid server name.'):''
 R.useEffect(()=>{const key='fars-download';invalid(prev=>error?(prev.includes(key)?prev:[...prev,key]):prev.filter(k=>k!==key));return ()=>invalid(prev=>prev.filter(k=>k!==key))},[error,invalid])
 const update=patch=>save('downloadsettings',{...ds,...patch})
 const updateX=patch=>update({xhttpSettings:{...x,...patch}})
 const field=(title,value,set,props={})=>h('label',{style:{display:'grid',minWidth:0,gap:5}},title,h('input',{dir:'ltr',value,onChange:e=>set(e.target.value),className:'bg-background border rounded-md px-3 h-10 w-full min-w-0',...props}))
 const toggle=(label,checked,change)=>h('label',{style:{display:'flex',gap:9,alignItems:'center',cursor:'pointer',fontWeight:600}},h('input',{type:'checkbox',role:'switch',checked,onChange:e=>change(e.target.checked),style:{width:20,height:20,accentColor:'#337bff'}}),label)
 return h('section',{'data-fars-download':'',className:'sm:col-span-2 rounded-xl border p-4 text-sm grid gap-3',style:{minWidth:0,background:'linear-gradient(115deg,#2187f213,transparent)'}},
 toggle(t('دانلود جداگانه','Use separate download'),on,v=>save('downloadsettings',v?{address:'',port:443,network:'xhttp',security:'tls',xhttpSettings:{path:transport?.path||'/'}}:undefined)),
 on&&h('small',null,t('آدرس اصلی برای آپلود است. دانلود باید مستقیم به همان سرویس XHTTP برسد. تنظیم دانلود هاست اولویت دارد.','Keep the upload address on the main host. Downloads must reach the same XHTTP service directly. Host download settings take priority.')),
 locked?h('small',null,t('تنظیمات پیشرفته را در JSON ویرایش کنید.','Edit this advanced configuration in JSON.')):on&&h(R.Fragment,null,
 field(t('آدرس دانلود','Download address'),addr,v=>update({address:v.trim().replace(/^\[(.+)\]$/,'$1')}),{placeholder:'download.example.com',autoComplete:'off'}),
 field(t('پورت دانلود','Download port'),port,v=>update({port:v===''?'':Number(v)}),{type:'number',min:1,max:65535}),
 field(t('مسیر دانلود','Download path'),x.path??'',v=>updateX({path:v}),{placeholder:transport?.path||'/'}),
 field(t('هدر Host (اختیاری)','Host header (optional)'),x.host||'',v=>updateX({host:v.trim()})),
 toggle('TLS',tls,v=>{const next={...ds,security:v?'tls':'none'};if(!v)delete next.tlsSettings;save('downloadsettings',next)}),
 tls&&field(t('نام سرور TLS','TLS server name (SNI)'),sni,v=>update({tlsSettings:{...ds.tlsSettings,serverName:v.trim()}}),{placeholder:'download.example.com'}),
 error&&h('small',{role:'alert',style:{color:'#ef6068'}},error)))
}

export default FarsSeparateDownload
