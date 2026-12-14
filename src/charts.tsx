import {useState} from 'react'
import {MONTHS} from './data'
export const PALETTE=['#0a66b7','#30b4f2','#5a2ea6','#8aa4bd','#fb7d7d','#6fc58a','#0aa6c8','#c9d6e3']
export const num=(v:number)=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:Math.abs(v)<1000?0:1}).format(v)
const nice=(v:number)=>{const e=10**Math.floor(Math.log10(v)),f=v/e;return e*(f<=1?1:f<=2?2:f<=4?4:f<=8?8:10)}

export const Legend=({items}:{items:{name:string;color:string}[]})=><div className="legend">{items.map(i=><span key={i.name}><i style={{background:i.color}}/>{i.name}</span>)}</div>

type Serie={name:string;values:(number|null)[];color?:string;right?:boolean;format?:(v:number)=>string}
export function Lines({series,format=num,height=250}:{series:Serie[];format?:(v:number)=>string;height?:number}){
 const[h,setH]=useState<number|null>(null)
 const W=640,L=52,R=series.some(s=>s.right)?44:12,T=14,B=28,ph=height-T-B
 const top=(right:boolean)=>nice(Math.max(1,...series.filter(s=>!!s.right===right).flatMap(s=>s.values.map(v=>v??0))))
 const x=(i:number)=>L+(W-L-R)*i/11,y=(v:number,right:boolean)=>T+ph-v/top(right)*ph
 const color=(s:Serie,i:number)=>s.color??PALETTE[i%2]
 const path=(s:Serie)=>s.values.reduce((d,v,i)=>v==null?d:d+(s.values[i-1]==null||i===0?'M':'L')+`${x(i)} ${y(v,!!s.right)} `,'')
 const hasR=series.some(s=>s.right)
 return <div className="chart" onMouseLeave={()=>setH(null)}>
  <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={'Monthly: '+series.map(s=>s.name).join(', ')}>
   {[0,.25,.5,.75,1].map(k=><g key={k}><line x1={L} x2={W-R} y1={T+ph*(1-k)} y2={T+ph*(1-k)} className="grid"/>
    <text x={L-8} y={T+ph*(1-k)+4} textAnchor="end">{format(top(false)*k)}</text>
    {hasR&&<text x={W-R+8} y={T+ph*(1-k)+4}>{num(top(true)*k)}</text>}</g>)}
   {MONTHS.map((m,i)=><g key={m} onMouseEnter={()=>setH(i)} onClick={()=>setH(i)}>
    <line x1={x(i)} x2={x(i)} y1={T} y2={T+ph} className="grid"/>
    <text x={x(i)} y={height-8} textAnchor="middle">{m}</text>
    <rect x={x(i)-(W-L-R)/22} y={T} width={(W-L-R)/11} height={ph} fill="transparent"/></g>)}
   {series.map((s,i)=><path key={s.name} d={path(s)} fill="none" stroke={color(s,i)} strokeWidth="3" strokeLinejoin="round"/>)}
   {h!=null&&series.map((s,i)=>s.values[h]!=null&&<circle key={s.name} cx={x(h)} cy={y(s.values[h]!,!!s.right)} r="5" fill="#fff" stroke={color(s,i)} strokeWidth="3"/>)}
  </svg>
  {h!=null&&<div className="tip" style={h<6?{right:12}:{left:60}}><b>{MONTHS[h]}</b>{series.map((s,i)=><div key={s.name}><span style={{borderColor:color(s,i)}}>{s.name}</span>{s.values[h]==null?'–':(s.format??format)(s.values[h]!)}</div>)}</div>}
 </div>
}

export function Donut({data}:{data:{name:string;value:number}[]}){
 const total=data.reduce((a,b)=>a+Math.max(0,b.value),0)
 if(!total)return <p>No data for this selection.</p>
 const R=70,C=2*Math.PI*R,cx=200,cy=150
 let at=0
 return <svg viewBox="0 0 400 300" role="img" aria-label="Share of net sales">
  {data.map((d,i)=>{
   const f=Math.max(0,d.value)/total,a=(at+f/2)*2*Math.PI-Math.PI/2,start=at;at+=f
   const cos=Math.cos(a),sin=Math.sin(a),right=cos>=0,name=d.name.length>12?d.name.slice(0,11)+'…':d.name
   return <g key={d.name}>
    <circle cx={cx} cy={cy} r={R} fill="none" stroke={PALETTE[i%8]} strokeWidth="36" strokeDasharray={`${f*C} ${C}`} strokeDashoffset={-start*C} transform={`rotate(-90 ${cx} ${cy})`}><title>{d.name}: {(f*100).toFixed(1)}%</title></circle>
    {f>.05&&<><polyline fill="none" stroke="#9aa7b5" points={`${cx+cos*(R+20)},${cy+sin*(R+20)} ${cx+cos*(R+32)},${cy+sin*(R+32)} ${cx+cos*(R+40)+(right?6:-6)},${cy+sin*(R+32)}`}/>
    <text x={cx+cos*(R+40)+(right?10:-10)} y={cy+sin*(R+32)-2} textAnchor={right?'start':'end'}>{name}<tspan x={cx+cos*(R+40)+(right?10:-10)} dy="15">{(f*100).toFixed(2)}%</tspan></text></>}
   </g>})}
 </svg>
}

export function YearBars({items,colors,format}:{items:{year:number;value:number|null}[];colors:string[];format:(v:number)=>string}){
 const max=Math.max(1,...items.map(i=>i.value??0))
 return <div className="yearbars">{items.map((it,i)=><div key={it.year}><span>{it.year}</span>
  {it.value==null?<em>No data</em>:<div style={{width:`${it.value/max*82}%`,background:colors[i]}}>{format(it.value)}</div>}</div>)}</div>
}
