import { Activity, Bell, Boxes, ChartPie, Cpu, Database, Globe, KeyRound, LayoutDashboard, LayoutTemplate, Layers, Network, Server, Settings2, ShieldCheck, Terminal, Users, UserCog, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import './visuals.css'
import './detail.css'
import './surfaces.css'
import './unified.css'
import { Webhook, Send, ScanLine, Palette, Trash2, Link2, ScrollText, Clock, FolderPlus, Code2, Cable, HardDrive, UserRoundPlus, SlidersHorizontal } from 'lucide-react'

const pages: Record<string, [LucideIcon, string]> = {
  users:[Users,'blue'], admins:[UserCog,'violet'], groups:[Boxes,'violet'], 'admin-roles':[ShieldCheck,'violet'], 'api-keys':[KeyRound,'violet'],
  hosts:[Globe,'blue'], 'my-hosts':[Globe,'blue'], notifications:[Bell,'blue'], nodes:[Network,'cyan'], 'core-settings':[Cpu,'cyan'],
  templates:[LayoutTemplate,'amber'], settings:[Settings2,'mint'], bulk:[Layers,'amber'], terminal:[Terminal,'cyan'], phpmyadmin:[Database,'cyan'], statistics:[ChartPie,'blue']
}
export function sectionName(path:string){return path.split('/').filter(Boolean)[0] || 'dashboard'}
const sectionIcons: Record<string,LucideIcon> = {
 'settings/general':SlidersHorizontal,'settings/theme':Palette,'settings/notifications':Bell,
 'settings/telegram':Send,'settings/webhook':Webhook,'settings/cleanup':Trash2,
 'settings/subscriptions':Link2,'settings/hwid':ScanLine,'nodes/logs':ScrollText,
 'nodes/wireguard':Cable,'nodes/cores':Cpu,'bulk/create':UserRoundPlus,'bulk/expire':Clock,
 'bulk/data':HardDrive,'bulk/groups':FolderPlus,'bulk/proxy':Network,
 'templates/client':Code2,'templates/user':UserCog,
}
export function SectionMark(){
  const {pathname}=useLocation()
  const [DefaultIcon,hue]=pages[sectionName(pathname)] || [LayoutDashboard,'blue']
  const Icon=sectionIcons[pathname.split('/').filter(Boolean).slice(0,2).join('/')] ?? DefaultIcon
 return <span aria-hidden className="fp-mark"  data-hue={hue}><Icon size={22} strokeWidth={1.8}/></span>
}
const labels={
 hosts:['Hosts','میزبان‌ها','Enabled','فعال','Disabled','غیرفعال'],
 templates:['Templates','قالب‌ها','Enabled','فعال','Disabled','غیرفعال'],
 clients:['Templates','قالب‌ها','Default','پیش‌فرض','Other','سایر'],
 groups:['Groups','گروه‌ها','Enabled','فعال','Disabled','غیرفعال'],
 nodes:['Nodes','گره‌ها','Connected','متصل','Other','سایر'],
 roles:['Roles','نقش‌ها','Owner','مالک','Other','سایر'],
 keys:['API keys','کلیدهای API','Active','فعال','Inactive','غیرفعال'],
}
export function VisualTotals({kind,total,count}:{kind:keyof typeof labels;total:number;count:number}){
 const {i18n}=useTranslation()
 if (!total) return null
 const lang=i18n.language
 const fa=lang.startsWith('fa'), index=fa?1:0
 const names=labels[kind]
 const fmt=(n:number)=>n.toLocaleString(lang)
 const ratio=count/total
 const Mark={hosts:Globe,templates:LayoutTemplate,clients:LayoutTemplate,groups:Boxes,nodes:Server,keys:KeyRound,roles:ShieldCheck}[kind]
 return <section className="fp-totals" dir={fa?'rtl':'ltr'} aria-label={fa?'خلاصه فهرست فعلی':'Current list summary'}>
  <div className="fp-gauge" aria-hidden>
    <svg viewBox="0 0 100 100">
      {Array.from({length:40},(_,i)=><path key={i} d="M50 6V14" transform={`rotate(${-135+i*270/39} 50 50)`} stroke={i<Math.round(ratio*40)?`hsl(${183+i*2} 94% 62%)`:'var(--fp-track)'} strokeWidth="4" />)}
    </svg>
    <b dir="ltr">{Math.round(ratio*100)}%</b>
    <Mark size={14}/>
  </div>
  <div className="fp-metrics">
   {[total,count,total-count].map((n,i)=><div key={i}><span><i/>{names[i*2+index]}</span><b>{fmt(n)}</b></div>)}
  </div>
  <div className="fp-scope"><Activity size={14}/>{fa?'فهرست فعلی':'Current list'}</div>
 </section>
}
