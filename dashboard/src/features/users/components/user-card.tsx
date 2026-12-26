import * as React from 'react'

import { useOnline } from './use-online'
import type { CSSProperties } from 'react'
import { useId } from 'react'
import { ChevronDown, Clock, Rss } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Checkbox } from '@/components/ui/checkbox'
import type { UserListItem } from '@/service/api'
import { formatBytes } from '@/utils/formatByte'
import ActionButtons from './action-buttons'
import { OnlineStatus } from './online-status'
import { StatusBadge } from './status-badge'
import { UserFieldValue } from './user-field-value'
import type { UserFieldId } from './user-view-preferences'

const avatarHues = [233, 201, 168, 266, 327, 211, 145]

interface UserCardProps {
  user: UserListItem
  expanded: boolean
  toggle: () => void
  selected?: boolean
  onSelect: () => void
  showOwner: boolean
  fields: UserFieldId[]
  groupNames: ReadonlyMap<number, string>
}

export function UserCard({ user, expanded, toggle, selected, onSelect, showOwner, fields, groupNames }: UserCardProps) {
  const { t, i18n } = useTranslation()
  const online = useOnline(user.online_at)
  const connection = online ? t('online') : user.online_at ? t('offline', { defaultValue: i18n.dir() === 'rtl' ? 'آفلاین' : 'Offline' }) : t('notConnectedYet')
  const detailsId = useId()
  const used = Math.max(0, user.used_traffic ?? 0)
  const cap = user.data_limit ?? 0
  const percent = cap > 0 ? Math.round(100 * used / cap) : 0
  const limited = user.status === 'limited' || (cap > 0 && used >= cap)
  const filled = percent > 0 ? Math.min(24, Math.max(1, Math.round(percent * 24 / 100))) : 0
  const usageState = limited ? 'danger' : cap === 0 ? 'unlimited' : percent >= 70 ? 'warning' : 'normal'
  const avatarHue = limited ? 350 : avatarHues[user.id % avatarHues.length]
  const number = new Intl.NumberFormat(i18n.resolvedLanguage)

  return (
    <article className="users-card" data-usage={usageState} data-selected={selected}>
      <div className="users-card-top">
        {selected !== undefined && <Checkbox checked={selected} onCheckedChange={onSelect} aria-label={`${t('select', { defaultValue: 'Select' })} ${user.username}`} />}
        <button type="button" className="users-card-toggle" aria-expanded={expanded} aria-controls={detailsId} onClick={toggle}>
          <span className="users-avatar-ring" aria-hidden="true" style={{ '--avatar-hue': avatarHue } as CSSProperties}>
            <span>{Array.from(user.username)[0]?.toLocaleUpperCase() ?? '?'}</span>
          </span>
          <span className="users-card-identity">
            <span className="users-card-name"><bdi>{user.username}</bdi><i data-connected={!!user.online_at} data-online={online} role="img" aria-label={connection} title={connection} /></span>
            {showOwner && user.admin?.username && <span className="users-card-owner">{t('createdBy', { defaultValue: 'By' })} <bdi>{user.admin.username}</bdi></span>}
          </span>
          <span className="users-card-status" data-status={user.status}>{t(`status.${user.status}`)}</span>
          <ChevronDown className="users-card-chevron size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="users-card-usage">
        <div className="users-usage-bar" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => <i key={i} data-filled={i < filled} />)}
        </div>
        <div className="users-usage-caption" dir="ltr">
          <span><strong>{formatBytes(used)}</strong> / {cap > 0 ? formatBytes(cap) : '∞'}</span>
          {cap > 0 && <span>{number.format(percent)}%</span>}
        </div>
      </div>
      <FarsCounts user={user} fa={i18n.dir()==='rtl'} />
      <div id={detailsId} hidden={!expanded}>
        {expanded && (
          <div className="users-card-details">
            <div className="users-card-total"><span>{t('statistics.totalUsage', { defaultValue: 'Total usage' })}</span><strong dir="ltr">{formatBytes(user.lifetime_used_traffic ?? used)}</strong></div>
            <ActionButtons user={user} isModalHost={false} cardStyle />
            <div className="users-card-tiles">
              <div><Clock aria-hidden="true" /><div><small>{t('expiryDate', { defaultValue: 'Expiry' })}</small>{user.expire ? <StatusBadge showOnlyExpiry showExpiry expiryDate={user.expire} status={user.status} /> : <span>—</span>}</div></div>
              <div><Rss aria-hidden="true" /><div><small>{t('usersRedesign.connection')}</small><OnlineStatus lastOnline={user.online_at} /></div></div>
            </div>
            {fields.length > 0 && <dl className="users-card-fields">{fields.map(field => (
              <div key={field}><dt>{t(`usersView.fields.${field}`)}</dt><dd><UserFieldValue user={user} field={field} groupNames={groupNames} /></dd></div>
            ))}</dl>}
            <div className="users-card-id" dir="ltr">#{user.id}</div>
          </div>
        )}
      </div>
    </article>
  )
}

export function FarsCounts({user,fa}:{user:UserListItem,fa:boolean}){
 const root=React.useRef<HTMLDivElement>(null)
 const [visible,setVisible]=React.useState(false)
 React.useEffect(()=>{
  if(!root.current||!window.IntersectionObserver){setVisible(true);return}
  const ob=new IntersectionObserver(([x])=>setVisible(x.isIntersecting))
  ob.observe(root.current)
  return ()=>ob.disconnect()
 },[])
 const [licensed,license]=React.useState(()=>document.documentElement.hasAttribute('data-post137'))
 const [numbers,setNumbers]=React.useState<{ips:number|null,partial?:boolean,ip_state?:string,recent_devices?:number|null,devices:number|null}|null>(null)
 React.useEffect(()=>{
  const watch=()=>license(document.documentElement.hasAttribute('data-post137'))
  const observer=new MutationObserver(watch)
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-post137']})
  watch()
  return ()=>observer.disconnect()
 },[])
 React.useEffect(()=>{
  if(!licensed||!visible||!user.id){setNumbers(null);return}
  let closed=false,timer:number,controller:AbortController
  const load=async()=>{
   if(closed)return
   if(!document.hidden){
    const token=localStorage.getItem('token')
    controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),12000)
    try{
     if(!token)throw Error()
     const r=await fetch('/api/user/'+user.id+'/connection-counts',{cache:'no-store',signal:controller.signal,headers:{Authorization:'Bearer '+token}})
     const data=r.ok?await r.json():{ips:null,devices:user.hwid_count??null,ip_state:"HTTP "+r.status}
     if(!closed&&token===localStorage.getItem('token'))setNumbers(data)
    }catch{if(!closed)setNumbers({ips:null,devices:user.hwid_count??null,ip_state:"error"})}finally{clearTimeout(timeout)}
   }
   if(!closed)timer=window.setTimeout(load,30000)
  }
  load()
  return ()=>{closed=true;controller?.abort();clearTimeout(timer)}
 },[licensed,visible,user.id])
 const state=numbers?.ip_state
  const noSample=state==='missing'
  const ips=numbers?.ips ?? (noSample ? 0 : null)
  const registered=numbers ? numbers.devices : user.hwid_count
  const history=registered===0 ? numbers?.recent_devices : null
  const estimate=registered===0 && history===0 && ips!=null && ips>0
  const devices=estimate ? ips : (history || registered)
  const deviceLabel=estimate ? (fa?'تخمین دستگاه از IP':'Est. devices by IP') : history ? (fa?'شناسه‌های ۳۰ روز اخیر':'HWIDs · 30 days') : (fa?'دستگاه ثبت‌شده':'Registered devices')
  const ipLabel=noSample || state==='observed' ? (fa?'آی‌پی ۲ دقیقهٔ اخیر':'IPs · last 2 min') : (fa?'آی‌پی آنلاین':'Online IPs')
  function item(label:string,value:number|null|undefined,device:boolean){
  return <div><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none">{device?<><path d="M14 17H3V5h16v4M1 20h12"/><rect x="15" y="10" width="7" height="12" rx="1.6"/></>:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>}</svg><span><b>{value == null ? '—' : value.toLocaleString(fa?'fa':'en',{useGrouping:false})}</b>{label}</span></div>
 }
 return <div ref={root} className="fars-counts" dir={fa?'rtl':'ltr'}>{item(ipLabel,ips,false)}{item(deviceLabel,devices,true)}</div>
}
