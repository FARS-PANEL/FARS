(() => {
  const fa = () => document.documentElement.lang.startsWith('fa') || document.documentElement.dir === 'rtl'
  const t = (en, ir) => fa() ? ir : en
  const headers = () => ({Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'})
  const style = document.createElement('style')
  style.textContent = `
  .fn-box{--line:#d3dff1;--ink:#172846;--muted:#466081;--paper:#fff;--in:#f3f7ff;color:var(--ink);background:radial-gradient(ellipse at 100% 0%,#6666ff15,transparent 58%),var(--paper);border:1px solid var(--line);border-radius:18px;padding:16px;box-shadow:0 6px 24px #1625400c;font:inherit;font-size:14px}
  .dark .fn-box, [data-theme=dark] .fn-box{--line:#263c65;--ink:#edf4ff;--muted:#a9bfdf;--paper:#0e1930;--in:#091124}
  .fn-box button,.fn-box input,.fn-box select{font:inherit;border:1px solid var(--line);color:inherit;background:var(--in);padding:10px 12px;border-radius:11px;min-width:0}
  .fn-box button{cursor:pointer;font-weight:600;display:flex;align-items:center;justify-content:center;gap:7px}
  .fn-box button.fn-primary{background:linear-gradient(115deg,#2563eb,#743ae7);border:0;color:white;box-shadow:0 5px 16px #454fde38}
  .fn-box button:disabled{opacity:.6;cursor:wait}
  .fn-box .fn-row{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap}
  .fn-box .fn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
  .fn-box label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
  .fn-box input,.fn-box select{color:var(--ink);width:100%;height:44px}
  .fn-box h2{font-size:17px;font-weight:650;margin:0}
  .fn-box p{color:var(--muted);line-height:1.75;font-size:13px;margin:6px 0;overflow-wrap:anywhere}
  dialog.fn-box{margin:auto;width:min(460px,94vw);max-height:90dvh;overflow:auto;padding:20px}
  dialog.fn-box::backdrop{background:#020817ac;backdrop-filter:blur(4px)}
  .fn-box output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;color:var(--muted);margin:12px 0}
  .fn-box [type=submit]{width:100%;min-height:46px}

  #fn-actions{display:block;box-sizing:border-box;flex:none;margin:12px 16px 0;width:calc(100% - 32px)}
  #fn-actions>div{min-width:0}
  #fn-actions summary{color:#265ebe;line-height:1.85;cursor:pointer;width:fit-content}
  .dark #fn-actions summary{color:#93bbff}
  #fn-actions code{display:block;background:var(--in);padding:10px;border-radius:10px;overflow-wrap:anywhere;user-select:all}
  .fn-box :is(button,input,summary,select):focus-visible{outline:2px solid #599aff;outline-offset:2px}
  .fn-box button{min-height:44px;line-height:1.4;overflow-wrap:anywhere}
  .fn-box button:not(:disabled):hover{filter:brightness(1.09)}
  .fn-box label{min-width:0;grid-template-columns:minmax(0,1fr)}
  .fn-box input::placeholder{color:var(--muted);opacity:.85}
  .fn-box select{direction:ltr}
  .fn-box output:empty{display:none}
  .fn-box output:not(:empty){border-radius:11px;background:var(--in);padding:10px;line-height:1.6}
  .fn-box output[dir=ltr]{font:12px/1.65 monospace;user-select:all}
  dialog.fn-box{box-sizing:border-box;overscroll-behavior:contain;scroll-padding-block:18px}
  dialog.fn-box [type=submit]{margin-top:14px}
  dialog.fn-box .fn-row button{width:44px;height:44px}
  dialog.fn-box h2{direction:ltr}
  @media(min-width:850px){
    #fn-actions{display:grid;grid-template-columns:minmax(0,1fr) minmax(265px,32%);gap:20px;align-items:center}
    #fn-actions .fn-grid{margin:0}
  }
  @media(max-width:600px){
    .fn-box input,.fn-box select{font-size:16px;padding-inline:8px}
    dialog.fn-box{padding:14px;max-height:calc(100dvh - 24px)}
    .fn-box .fn-grid{gap:8px}
    #fn-actions{padding:14px}
  }
  @media(max-width:359px){
    dialog.fn-box .fn-grid{grid-template-columns:minmax(0,1fr)}
    #fn-actions button{font-size:13px;padding:8px 4px}
  }
  `
  document.head.append(style)
  const dialog = document.createElement('dialog')
  dialog.className='fn-box'
  document.body.append(dialog)
  let busy=false
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  dialog.onclose=()=>dialog.replaceChildren()
  function openInstaller(){
    if(dialog.open)return
    dialog.dir=fa()?'rtl':'ltr'
    dialog.innerHTML=`<form autocomplete="off">
      <div class="fn-row"><h2>FARS Node · SSH</h2><button type="button" aria-label="Close">✕</button></div>
      <p>${t('Ubuntu 22.04 / 24.04 / 26.04 · root or passwordless sudo. Use only a server you control.','اوبونتو ۲۲٫۰۴، ۲۴٫۰۴ یا ۲۶٫۰۴ با دسترسی root یا sudo بدون رمز. فقط سرور خودتان را وارد کنید.')}</p>
      <div class="fn-grid">
      <label>${t('Node name','نام نود')}<input name="node" maxlength="64" required placeholder="Frankfurt"></label>
      <label>${t('Core','هسته')}<select name="core_type"><option value="xray">Xray</option><option value="wg">WireGuard</option></select></label>
      <label>${t('Public IPv4','آی‌پی عمومی')}<input name="address" dir="ltr" required placeholder="203.0.113.10"></label>
      <label>${t('SSH port','پورت SSH')}<input name="ssh_port" dir="ltr" type="number" value="22" min="1" max="65535" required></label>
      <label>${t('SSH username','نام کاربری SSH')}<input name="username" dir="ltr" value="root" required></label>
      <label>${t('gRPC port','پورت gRPC')}<input name="port" dir="ltr" type="number" value="62050" min="1" max="65535" required></label>
      </div>
      <output role="status"></output>
      <div hidden><p>${t('Compare the SSH fingerprint with your provider before continuing. This installs Docker and starts FARS Node.','اثر انگشت SSH را با اطلاعات میزبان مقایسه کنید. با تأیید شما Docker و نود فارس نصب و اجرا می‌شوند.')}</p>
      <label>${t('SSH password','رمز سرور')}<input disabled type="password" dir="ltr" required autocomplete="new-password"></label><br></div>
      <button class="fn-primary" type="submit"></button></form>`
    const form=dialog.querySelector('form'), out=form.querySelector('output'), submit=form.querySelector('[type=submit]'), secret=form.querySelector('[type=password]'), close=form.querySelector('button')
    close.onclick=()=>dialog.close()
    let fingerprint='', registration
    const reset=()=>{
      fingerprint=''
      secret.value=''
      secret.disabled=true
      secret.closest('div').hidden=true
      out.dir='auto'
      submit.textContent=t('Check SSH fingerprint','بررسی اثر انگشت SSH')
      out.textContent=''
    }
    reset()
    form.oninput=e=>{if(e.target!==secret&&!registration) reset()}
    form.onsubmit=async e=>{
      e.preventDefault()
      if(busy)return
      if(!form.elements.namedItem('node').value.trim()){out.textContent=t('Enter a node name','نام نود را وارد کنید');return}
      if(location.protocol!=='https:'){out.textContent=t('HTTPS required','اتصال HTTPS لازم است');return}
      const data=Object.fromEntries(new FormData(form))
      if(!registration && data.ssh_port===data.port){out.textContent=t('Use different ports','پورت‌ها باید متفاوت باشند');return}
      busy=true
      const lock=v=>form.querySelectorAll('button,input,select').forEach(el=>el.disabled=v)
      lock(true)
      try{
        if(registration)registration.name=data.node.trim()
        if(!registration){
          const body=JSON.stringify({address:data.address,username:data.username,ssh_port:data.ssh_port,port:data.port,password:secret.value,fingerprint})
          secret.value=''
          const r=await fetch('/api/node/install/ssh',{method:'POST',headers:headers(),body})
          if(!r.ok)throw Error('http'+r.status)
          const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
          let buf='', result
          for(;;){
            const {done,value}=await reader.read()
            if(done)break
            buf+=value
            const lines=buf.split('\n');buf=lines.pop()
            for(const line of lines){
              result=JSON.parse(line)
              if(result.stage)out.dir='auto'
              if(result.stage)out.textContent=result.stage==='install'?t('Installing FARS Node… Keep this window open.','در حال نصب نود فارس… پنجره را باز نگه دارید.'):t('Connecting securely…','در حال اتصال امن…')
            }
          }
          if(result?.error)throw Error(result.error)
          if(result?.fingerprint){
            fingerprint=result.fingerprint
            out.textContent=fingerprint
            out.dir='ltr'
            secret.closest('div').hidden=false
            requestAnimationFrame(()=>secret.scrollIntoView({block:'nearest'}))
            submit.textContent=t('Trust host and install','تأیید سرور و نصب نود')
            return
          }
          if(!result?.api_key)throw Error('install')
          registration={...result,name:data.node.trim(),address:data.address,core_type:data.core_type,connection_type:'grpc',keep_alive:60}
        }
        const response=await fetch('/api/node',{method:'POST',headers:headers(),body:JSON.stringify(registration)})
        if(!response.ok)throw Error('register')
        registration=null
        location.reload()
      }catch(err){
        const errors={existing:t('Existing node uses a different port. Settings preserved.','پورت نود موجود متفاوت است. تنظیمات قبلی حفظ شد.'),auth:t('SSH authentication failed','ورود به SSH ناموفق بود'),ssh:t('SSH unreachable','اتصال SSH برقرار نشد'),sudo:t('Check root or sudo access','دسترسی root یا sudo را بررسی کنید'),ubuntu:t('Unsupported Ubuntu version','نسخه اوبونتو پشتیبانی نمی‌شود'),http400:t('Check public IPv4 and ports','آی‌پی عمومی و پورت‌ها را بررسی کنید'),http403:t('Panel owner and HTTPS required','دسترسی مالک و HTTPS لازم است'),fingerprint:t('Host key changed. Verify again.','کلید میزبان تغییر کرد. دوباره بررسی کنید.')}
        reset()
        out.textContent=registration?t('Installed. Registration failed. Check node name and retry.','نصب شد. ثبت ناموفق بود. نام نود را بررسی و دوباره تلاش کنید.'):errors[err.message]||t('Installation not verified. Check /var/log/fars-node.* on the server.','نصب تأیید نشد. لاگ /var/log/fars-node.* سرور را بررسی کنید.')
        if(registration)submit.textContent=t('Retry registration','تلاش مجدد برای ثبت')
      }finally{
        busy=false; lock(false); secret.disabled=!fingerprint
        if(registration)form.querySelectorAll('input,select').forEach(el=>el.disabled=el.name!=='node')
      }
    }
    dialog.showModal()
  }
  class FarsNodeActions extends HTMLElement {
    connectedCallback(){
      if(this.childElementCount)return
      this.id='fn-actions'
      this.className='fn-box'
      this.innerHTML=`<div><h2>${t('Install FARS Node','نصب نود فارس')}</h2>
      <p>${t('Use the panel bundle for manual setup or install over SSH.','برای نصب دستی از همان بستهٔ پنل استفاده کنید یا نصب خودکار با SSH را انتخاب کنید.')}</p>
      <details><summary style="cursor:pointer">${t('Manual setup','راهنمای نصب دستی')}</summary>
      <p>${t('Extract the same ZIP on the node server. Run in fars-panel, then register with gRPC.','همان فایل ZIP را روی سرور نود استخراج کنید. در پوشهٔ fars-panel دستور زیر را اجرا کنید و سپس نود را با gRPC ثبت کنید.')}</p>
      <code dir="ltr">sudo bash install.sh node</code></details></div>
      <div class="fn-grid"><button type="button">＋ ${t('Manual','ثبت دستی')}</button>
      <button type="button" class="fn-primary">⚡︎ ${t('Automatic','نصب خودکار')}</button></div>`
      this.querySelector('button').onclick=()=>window.dispatchEvent(new CustomEvent('openNodeDialog'))
      this.querySelector('.fn-primary').onclick=openInstaller
      const routing=document.createElement('button')
      routing.type='button'; routing.className='premium-option'
      routing.style.gridColumn='1/-1'
      routing.textContent=t('WireGuard routing','مسیریابی WireGuard')
      this.querySelector('.fn-grid').append(routing)
      routing.onclick=()=>{
        if(dialog.open)return
        dialog.dir=fa()?'rtl':'ltr'
        dialog.innerHTML=`<form><div class="fn-row"><h2>WireGuard</h2><button type="button">×</button></div>
        <label>${t('Node','نود')}<select required></select></label>
        <label>${t('Default outbound','خروجی پیش‌فرض')}<select required></select></label>
        <p>${t('First matching IPv4 rule wins. Empty addresses match all.','اولین قانون منطبق اجرا می‌شود. آدرس خالی یعنی همهٔ آدرس‌های IPv4.')}</p>
        <section></section><button type="button">＋ ${t('Rule','قانون')}</button>
        <output></output><div class="fn-grid"><button type="button">${t('Refresh','بازخوانی')}</button>
        <button class="fn-primary" style="margin:0" type="submit">${t('Apply','اعمال')}</button></div></form>`
        const f=dialog.querySelector('form'),[src,dst]=f.querySelectorAll('select'),[close,add,reload,save]=f.querySelectorAll('button'),msg=f.querySelector('output'),list=f.querySelector('section')
        function row(r={}){
          if(list.children.length>=16)return
          const el=document.createElement('div')
          el.style.cssText='border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:10px'
          el.innerHTML=`<div class="fn-row"><button type="button">↑</button><button type="button">↓</button><button type="button">×</button></div>
          <div class="fn-grid"><label>${t('Source IP / CIDR','مبدأ')}<input data-k="src" dir="ltr"></label>
          <label>${t('Destination IP / CIDR','مقصد')}<input data-k="dst" dir="ltr"></label>
          <label>${t('Protocol','پروتکل')}<select data-k="proto"><option value="any">Any</option><option value="tcp">TCP</option><option value="udp">UDP</option></select></label>
          <label>${t('Destination port','پورت مقصد')}<input type="number" min="1" max="65535" data-k="port"></label></div>`
          const out=dst.cloneNode(true)
          out.dataset.k='target'
          if(r.target&&![...out.options].some(o=>o.value===r.target))out.add(new Option(r.target+' ↓',r.target))
          out.value=r.target||'block'
          out.style.width='100%'
          el.append(out)
          for(const input of el.querySelectorAll('[data-k]'))if(r[input.dataset.k])input.value=r[input.dataset.k]
          const [up,down,del]=el.querySelectorAll('button')
          up.onclick=()=>{if(el.previousElementSibling)list.insertBefore(el,el.previousElementSibling)}
          down.onclick=()=>{if(el.nextElementSibling)list.insertBefore(el.nextElementSibling,el)}
          del.onclick=()=>el.remove()
          const proto=el.querySelector('[data-k=proto]'),port=el.querySelector('[data-k=port]')
          proto.onchange=()=>{port.disabled=proto.value==='any';if(port.disabled)port.value=''}
          proto.onchange()
          list.append(el)
        }
        async function call(data){
          const res=await fetch('/api/node/wireguard/egress',{method:data?'POST':'GET',headers:headers(),body:data&&JSON.stringify(data)})
          const json=await res.json()
          if(!res.ok)throw Error(json.detail)
          return json
        }
        async function load(apply=false){
          f.inert=true
          msg.textContent='…'
          try{
            if(!src.length)for(const n of await call())src.add(new Option(n.name,n.id))
            if(!src.length)throw Error(t('No wg0 node','نود wg0 پیدا نشد'))
            const data={node_id:Number(src.value)}
            if(apply){
              data.target=dst.value
              data.rules=Array.from(list.children,el=>Object.fromEntries(Array.from(el.querySelectorAll('[data-k]'),i=>[i.dataset.k,i.value.trim()])))
            }
            const c=await call(data)
            dst.replaceChildren(new Option(t('Direct','مستقیم'),'direct'),new Option(t('Block','مسدود'),'block'))
            for(const [name,v] of Object.entries(c.tunnels))dst.add(new Option(name+(v.up?'':' ↓'),name))
            dst.value=c.selected
            list.replaceChildren();c.rules.forEach(row)
            msg.textContent='wg0 → '+c.selected
            add.disabled=save.disabled=false
          }catch(e){msg.textContent=e.message;add.disabled=save.disabled=!apply}
          finally{f.inert=false}
        }
        src.onchange=reload.onclick=()=>load()
        add.onclick=()=>row()
        close.onclick=()=>dialog.close()
        f.onsubmit=e=>{e.preventDefault();if(confirm(t('Apply to all clients?','برای همهٔ کاربران اعمال شود؟')))load(true)}
        dialog.showModal();load()
      }
      this.watcher=new MutationObserver(()=>{
        this.disconnectedCallback()
        this.replaceChildren()
        this.connectedCallback()
      })
      this.watcher.observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']})
    }
    disconnectedCallback(){
      this.watcher?.disconnect()
    }
  }
  customElements.define('fars-node-actions',FarsNodeActions)
})()
