import {t as runtime} from "./jsx-runtime-NZYk81nU.js"
const {jsx:h}=runtime()
export default function Breakdown({rows,ring=false}){
 const items=rows.filter(x=>Number.isFinite(x.bytes)&&x.bytes>0)
 const total=items.reduce((a,x)=>a+x.bytes,0)
 if(!total)return null
 const size=v=>{let i=Math.min(5,Math.max(0,Math.floor(Math.log(v)/Math.log(1024))));return +(v/1024**i).toFixed(2)+' '+['B','KB','MB','GB','TB','PB'][i]}
 let end=0
 const stops=items.map(x=>{const start=end;end+=100*x.bytes/total;return (x.fill||'#3086ff')+' '+start+'% '+end+'%'}).join(',')
 return h('section',{className:'fd-page stat-share',children:[
 ring&&h('div',{className:'stat-ring',style:{background:'conic-gradient('+stops+')'},children:h('strong',{dir:'ltr',children:size(total)})},'ring'),
 ...items.map((x,i)=>{const pct=x.bytes*100/total
 return h('div',{children:[h('bdi',{children:x.name},'n'),h('span',{dir:'ltr',children:size(x.bytes)+' · '+pct.toFixed(1)+'%'},'v'),h('div',{children:h('i',{style:{background:x.fill||'#3086ff',width:pct+'%'}})},'bar')]},i)})]})
}
