(()=>{
const style=document.createElement('style')
style.textContent=`
html body [data-sidebar=content] :is([data-fars-parent],[data-fars-current],[data-suite][data-selected]>summary,[data-suite][open]>summary){
 background:linear-gradient(105deg,#d2e6ff,#e6eaff)!important;color:#173c86!important;
 box-shadow:inset 0 0 0 1px #5887d6,0 2px 10px #4976cd25!important;font-weight:600!important}
html.dark body [data-sidebar=content] :is([data-fars-parent],[data-fars-current],[data-suite][data-selected]>summary,[data-suite][open]>summary){
 background:linear-gradient(105deg,#245296,#1a2348)!important;color:#fff!important}
[data-suite][data-selected] summary{box-shadow:inset 0 0 0 1px #608ce777}
[data-suite][open] summary span:last-child{transform:rotate(180deg)}
`
document.head.append(style)
function highlight(dialog,selector){
 const section=selector==='[data-personal=sub]'?'mobileNav.personalTools':selector==='[data-traffic139]'?'mobileNav.coreSettings':null
 const expanded=new WeakSet()
 const hidden=new Map(),groups=new Set()
 function apply(){
  if(!dialog.open)return
  for(const a of hidden.keys())if(!a.isConnected)hidden.delete(a)
  for(const g of groups)if(!g.isConnected)groups.delete(g)
  for(const scope of document.querySelectorAll('[data-sidebar=content],.fp-pop.aspect-square')){
   for(const a of scope.querySelectorAll('[data-active=true],.active,[aria-current=page]')){
    if(a.hasAttribute('data-fars-current')||a.matches('[data-suite]>summary'))continue
    if(!hidden.has(a))hidden.set(a,[a.dataset.active,a.classList.contains('active'),a.getAttribute('aria-current')])
    if(a.dataset.active==='true')a.dataset.active='false'
    a.classList.remove('active');a.removeAttribute('aria-current')
   }
   if(section){
    const parent=scope.querySelector('[data-section="'+section+'"] [data-sidebar=menu-button]')
    if(parent&&!expanded.has(parent)){
     expanded.add(parent)
     parent.dataset.farsParent=''
     if(parent.getAttribute('aria-expanded')==='false')queueMicrotask(()=>{
      if(parent.isConnected&&dialog.open&&parent.getAttribute('aria-expanded')==='false')parent.click()
     })
    }
   }
   const b=scope.querySelector(selector)
   if(!b||b.hasAttribute('data-fars-current'))continue
   b.dataset.farsCurrent='';b.setAttribute('aria-current','page')
   const group=b.closest('[data-suite]')
   if(group){group.open=true;group.dataset.selected='';group.querySelector('summary').setAttribute('data-active','true');groups.add(group)}
  }
 }
 const observer=new MutationObserver(apply)
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-active','aria-current']})
 apply()
 return ()=>{
  observer.disconnect()
  for(const el of document.querySelectorAll('[data-fars-parent]'))delete el.dataset.farsParent
  for(const group of groups){delete group.dataset.selected;group.querySelector('summary').removeAttribute('data-active')}
  for(const el of document.querySelectorAll('[data-fars-current]')){
   delete el.dataset.farsCurrent;el.removeAttribute('aria-current')
  }
  for(const [a,[active,cls,aria]] of hidden){
   if(!a.isConnected)continue
   if(active==='true')a.dataset.active='true'
   if(cls)a.classList.add('active')
   if(aria)a.setAttribute('aria-current',aria)
  }
 }
}

let current,cleanup
window.farsOpenPage=function(dialog,selector){
 const scope=document.querySelector('main.dashboard-scroll>div.flex.flex-col.justify-between')
 if(current&&current!==dialog)current.close()
 cleanup?.();current=dialog
 const ac=new AbortController(),opt={signal:ac.signal}
 const body=scope?.firstElementChild
 const frame=()=>{
  const vv=window.visualViewport
  const screen={left:vv?.offsetLeft||0,top:vv?.offsetTop||0,width:vv?.width||innerWidth,height:vv?.height||innerHeight}
  const area=scope?.getBoundingClientRect()
  const bounds=area?.width && area?.height ? area : screen
  const left=Math.max(bounds.left,screen.left),top=Math.max(bounds.top,screen.top)
  const width=Math.max(0,Math.min(bounds.left+bounds.width,screen.left+screen.width)-left)
  const height=Math.max(0,Math.min(bounds.top+bounds.height,screen.top+screen.height)-top)
  const rect=height<110||width<120 ? screen : {left,top,width,height}
  dialog.style.setProperty('--page-height',rect.height+'px')
  for(const [k,v] of Object.entries({position:'fixed',inset:'auto',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px','max-height':'none','max-width':'none','box-sizing':'border-box','z-index':29,margin:0}))dialog.style.setProperty(k,v,'important')
 }
 window.visualViewport?.addEventListener('resize',frame,opt)
 window.visualViewport?.addEventListener('scroll',frame,opt)
  const close=()=>{dialog.close();if(current===dialog)cleanup?.()}
 const obs=new ResizeObserver(frame)
 if(scope)obs.observe(scope);if(body)obs.observe(body)
 window.addEventListener('resize',frame,opt)
 window.addEventListener('hashchange',close,opt)
 document.addEventListener('click',e=>{
  if(e.composedPath().includes(dialog))return
  if(e.target.closest('a[href^="#/"],[data-sidebar=content] a[href],[data-personal],.master-entry,[data-farsai],[data-traffic139]'))close()
 },{...opt,capture:true})
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('[data-radix-popper-content-wrapper],[role=dialog][data-state=open],dialog:modal')&&!dialog.querySelector('div')?.shadowRoot?.querySelector(':modal')&&e.isTrusted)close()
 },opt)
 const prev=scope?.inert
 if(scope)scope.inert=true
 let reset
 cleanup=()=>{obs.disconnect();ac.abort();if(scope)scope.inert=prev;reset?.();current=null;cleanup=null}
 dialog.addEventListener('close',()=>{if(current===dialog&&!dialog.open)cleanup()},{once:true})
 frame();if(scope)dialog.show();else dialog.showModal();if(selector)reset=highlight(dialog,selector)
}
})()

;(()=>{
const hints={
 users:['Select a user to edit the plan or copy a subscription link.','برای ویرایش سرویس یا کپی لینک اشتراک، کاربر را انتخاب کنید.'],
 nodes:['Check the node status before changing its core or connection settings.','پیش از ویرایش هسته یا تنظیمات اتصال، وضعیت گره را بررسی کنید.'],
 groups:['Select inbound tags to control which connections group members can use.','با انتخاب ورودی‌ها، دسترسی اعضای گروه را تعیین کنید.'],
 hosts:['Choose an inbound, then set the address and port shown to clients.','ورودی را انتخاب کنید و آدرس و پورت کلاینت را وارد کنید.'],
 settings:['Review the current settings and save your changes before leaving.','تنظیمات فعلی را بررسی کنید و پیش از خروج تغییرات را ذخیره کنید.'],
 '':['Review server usage and online users. Quick Actions opens common tasks.','مصرف منابع و کاربران آنلاین را ببینید. از عملیات سریع به کارهای پرکاربرد دسترسی دارید.']
}
document.addEventListener('click',event=>{
 const link=event.target.closest?.('.fp-head a[target="_blank"]:has(svg)')
 if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
 const head=link.closest('.fp-head'),title=head.querySelector('h1')
 if(!title||!title.parentElement.contains(link))return
 event.preventDefault();event.stopPropagation()
 const fa=/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)
 const d=document.createElement('dialog')
 d.className='fars-guide';d.dir=fa?'rtl':'ltr';d.setAttribute('aria-labelledby','fars-guide-title')
 d.innerHTML='<strong id="fars-guide-title"></strong><button type="button">×</button><p></p><a target="_blank" rel="noopener noreferrer"></a>'
 const close=d.querySelector('button'),more=d.querySelector('a')
 close.ariaLabel=fa?'بستن':'Close';close.onclick=()=>d.close()
 d.querySelector('strong').textContent=title.textContent
 const slug=location.hash.slice(2).split(/[/?]/)[0]
 d.querySelector('p').textContent=head.querySelector('span.text-muted-foreground')?.textContent||hints[slug]?.[+fa]||(fa?'برای جزئیات این بخش، راهنمای کامل را باز کنید.':'Open the full guide for details about this section.')
 more.textContent=fa?'راهنمای کامل ↗':'Full guide ↗';more.href=link.href
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
 d.onclose=()=>{d.remove();link.focus({preventScroll:true})}
 document.body.append(d);d.showModal()
},true)
})()
