export function connections(React){
 const h=React.createElement
 const paths={
  in:'M12 2v13m-5-5 5 5 5-5M4 13v7h16v-7',
  host:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h2m-2 11h2',
  core:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10',
  gear:'M10 2h4l.6 3 2 .9 2.7-1.3 2.1 3.6-2.2 2.1v3.4l2.2 2.1-2.1 3.6-2.7-1.3-2 .9-.6 3h-4l-.6-3-2-.9-2.7 1.3-2.1-3.6 2.2-2.1v-3.4L2.6 8.2l2.1-3.6 2.7 1.3 2-.9zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
  sliders:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
  plus:'M4 12h16M12 4v16',more:'M12 5h.1M12 12h.1M12 19h.1',
  ss:'M2 10 22 2l-5 20-6-7-4 3v-6zM7 12 22 2 11 15',
  wg:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6Z',
  link:'M10 13a5 5 0 0 1 0-7l2-2a5 5 0 1 1 7 7l-2 2M14 11a5 5 0 0 1 0 7l-2 2a5 5 0 1 1-7-7l2-2',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8z',close:'M5 5l14 14M19 5 5 19'}
 const icon=(name,size=20)=>h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:name==='more'?4:1.75,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[name]}))
 const fa=()=>/^fa/i.test(localStorage.i18nextLng||document.documentElement.lang)
 const tr=(en,faLabel)=>fa()?faLabel:en
 const count=n=>typeof n==='number'&&h('span',{className:'cn-n'},n)
 function Head({label,n,onAdd,add}){
  return h('div',{className:'cn-title'},h('h2',null,label,count(n)),onAdd&&h('button',{className:'cn-add',type:'button',onClick:onAdd},icon('plus'),add))
 }
 function Tabs({active,change,t,inCount,hosts}){
  return h('nav',{className:'cn-tabs','aria-label':t('mobileNav.inboundsAndHosts')},...['inbounds','hosts'].map((key,i)=>h('button',{key,type:'button','aria-pressed':active===(i===0),onClick:()=>change({tab:key})},icon(i?'host':'in'),i?t('hosts'):t('mobileNav.inbounds'),active===(i===0)&&count(i?hosts:inCount))))
 }
 function List({query,t,cores,selected,choose,edit,canRead,canCreate,canAdd,coreQuery,add,Link,search,setSearch}){
  const [protocol,setP]=React.useState(''),[network,setN]=React.useState(''),[filters,setFilters]=React.useState(false),[menu,setMenu]=React.useState(null),[notice,setNotice]=React.useState('')
  const root=React.useRef(null)
  React.useEffect(()=>{
   if(menu===null)return
   const close=e=>{if(e.key==='Escape'||(e.type==='pointerdown'&&!e.target.closest('.cn-actions')))setMenu(null)}
   document.addEventListener('keydown',close);document.addEventListener('pointerdown',close)
   return ()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',close)}
  },[menu])
  React.useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),2400);return ()=>clearTimeout(id)},[notice])
  const all=query.data??[]
  const lower=x=>String(x??'').toLowerCase()
  const rows=all.filter(r=>(!protocol||r.protocol===protocol)&&(!network||r.network===network)&&[r.tag,r.protocol,r.network].some(v=>lower(v).includes(lower(search.trim()))))
  const filter=(key,value,on,txt)=>h('select',{'aria-label':txt,value,onChange:e=>on(e.target.value)},h('option',{value:''},txt),...[...new Set(all.map(x=>x[key]).filter(Boolean))].sort().map(v=>h('option',{key:v,value:v},v)))
  const reset=()=>{setSearch('');setP('');setN('');setMenu(null)}
  const settings=()=>h(Link,{className:'cn-xray',to:'/core-settings/xray'},icon('gear'),t('mobileNav.xraySettings'))
  const copy=async value=>{setMenu(null);try{await navigator.clipboard.writeText(value);setNotice(tr('Copied','کپی شد'))}catch{setNotice(tr('Clipboard unavailable','دسترسی به کلیپ‌بورد ممکن نیست'))}}
  const card=r=>{
   const type=lower(r.protocol),sym=({shadowsocks:'ss',wireguard:'wg',trojan:'bolt',vless:'link',vmess:'core',socks:'host'})[type]||'in'
   const name=({shadowsocks:'Shadowsocks',wireguard:'WireGuard',vless:'VLESS',vmess:'VMess',trojan:'Trojan'})[type]||r.protocol
   const open=menu===r.tag
   return h('article',{key:r.tag,className:'cn-card','data-symbol':sym},
    h('span',{className:'cn-symbol'},icon(sym,27)),
    h('div',{className:'cn-main'},h('bdi',{className:'cn-name'},r.tag),h('div',{className:'cn-tags'},h('bdi',null,name),h('bdi',null,(r.network||'—').toUpperCase()))),
    h('div',{className:'cn-actions'},h('button',{type:'button','aria-label':tr('Actions','عملیات')+' '+r.tag,'aria-expanded':open,onClick:()=>setMenu(open?null:r.tag)},icon('more',22)),
     open&&h('div',{className:'cn-pop'},h('button',{type:'button',onClick:()=>copy(r.tag)},tr('Copy name','کپی نام')),h('button',{type:'button',onClick:()=>copy([r.tag,name,r.network].join(' · '))},tr('Copy details','کپی مشخصات')),h('button',{type:'button',onClick:()=>{reset();setP(r.protocol);setFilters(true);root.current?.scrollIntoView({block:'start'})}},tr('Filter by protocol','فیلتر بر اساس پروتکل')),canRead&&settings())))
  }
  return h('section',{className:'cn-body',ref:root},
   h('div',{className:'cn-tools'},
    (canRead||canCreate)&&h('div',{className:'cn-core'},
     edit&&cores.length>0&&h('label',{className:'cn-control'},icon('core'),h('select',{'aria-label':t('mobileNav.inboundCore'),value:selected?.id,onChange:e=>choose(+e.target.value)},...cores.map(c=>h('option',{key:c.id,value:c.id},c.name)))),
     (edit||canCreate)&&coreQuery.isError&&h('button',{type:'button',onClick:()=>coreQuery.refetch()},t('mobileNav.retryInboundCores')),canRead&&settings()),
    h('div',{className:'cn-search'},
     h('label',{className:'cn-control'},icon('search'),h('input',{type:'search','aria-label':t('search'),placeholder:tr('Search inbounds','جستجوی ورودی‌ها'),value:search,onChange:e=>setSearch(e.target.value)})),
     h('button',{type:'button','aria-expanded':filters,'aria-label':tr('Filters','فیلترها'),className:protocol||network?'cn-selected':'',onClick:()=>setFilters(!filters)},icon('sliders',21)))),
   (filters||protocol||network)&&h('div',{className:'cn-filter'},filter('protocol',protocol,setP,tr('All protocols','همه پروتکل‌ها')),filter('network',network,setN,tr('All networks','همه شبکه‌ها')),h('button',{type:'button',onClick:()=>{reset();setFilters(false)}},tr('Reset','پاک کردن'))),
   h(Head,{label:t('mobileNav.inbounds'),n:query.data?rows.length:undefined,onAdd:canAdd?add:null,add:t('mobileNav.addInbound')}),
   notice&&h('div',{className:'cn-toast',role:'status'},notice),
   query.isPending?h('p',{role:'status'},t('loading')):query.isError?h('div',{role:'alert'},t('mobileNav.inboundsError'),h('button',{type:'button',onClick:()=>query.refetch()},tr('Retry','تلاش دوباره'))):rows.length?h('div',{className:'cn-grid'},...rows.map(card)):h('div',{className:'cn-empty',role:'status'},tr('No inbounds found','ورودی پیدا نشد'),(search||protocol||network)&&h('button',{type:'button',onClick:reset},tr('Reset','پاک کردن'))))
 }
 return {Tabs,List,Head}
}
