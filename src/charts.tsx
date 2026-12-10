import {useState} from 'react'
import {MONTHS} from './data'
export const COLORS=['#6b9ac4','#97d8c4','#f4b942','#c8cacb']
export const num=(v:number)=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(v)

export const Legend=({names}:{names:string[]})=><div className="legend">{names.map((n,i)=><span key={n}><i style={{background:COLORS[i%4]}}/>{n}</span>)}</div>

export function Lines({series,format=num}:{series:{name:string;values:(number|null)[]}[];format?:(v:number)=>string}){
 const[h,setH]=useState<number|null>(null)
 const max=Math.max(1,...series.flatMap(s=>s.values.map(v=>v??0)))*1.1
 const x=(i:number)=>44+i*32, y=(v:number)=>130-v/max*120
 const path=(v:(number|null)[])=>v.reduce<string>((d,p,i)=>{
  if(p==null)return d
  const q=v[i-1]
  return d+(q==null?`M${x(i)} ${y(p)}`:`C${x(i)-16} ${y(q)} ${x(i)-16} ${y(p)} ${x(i)} ${y(p)}`)
 },'')
 return <div className="chart" onMouseLeave={()=>setH(null)}>
  <svg viewBox="0 0 420 155" role="img" aria-label={'Monthly trend: '+series.map(s=>s.name).join(', ')}>
   {[0,.5,1].map(t=><text key={t} x="0" y={y(max*t/1.1)+4}>{format(max*t/1.1)}</text>)}
   {series.map((s,i)=><path key={s.name} d={path(s.values)} fill="none" stroke={COLORS[i]} strokeWidth="1.8"/>)}
   {MONTHS.map((m,i)=><g key={m} onMouseEnter={()=>setH(i)} onClick={()=>setH(i)}>
    <rect x={x(i)-16} y="0" width="32" height="155" fill="transparent"/>
    {h===i&&series.map((s,k)=>s.values[i]!=null&&<circle key={k} cx={x(i)} cy={y(s.values[i]!)} r="3.5" fill={COLORS[k]}/>)}
    <text x={x(i)} y="150" textAnchor="middle">{m}</text></g>)}
  </svg>
  {h!=null&&<div className="tip" style={h<6?{right:0}:{left:40}}><b>{MONTHS[h]}</b>{series.map((s,i)=><div key={s.name}><span style={{borderColor:COLORS[i]}}>{s.name}</span>{s.values[h]==null?'–':format(s.values[h]!)}</div>)}</div>}
  <Legend names={series.map(s=>s.name)}/>
 </div>
}

export function YearBars({items,colors,format}:{items:{year:number;value:number|null}[];colors:string[];format:(v:number)=>string}){
 const max=Math.max(1,...items.map(i=>i.value??0))
 return <div className="yearbars">{items.map((it,i)=><div key={it.year}><span>{it.year}</span>
  {it.value==null?<em>No data</em>:<div style={{width:`${it.value/max*82}%`,background:colors[i]}}>{format(it.value)}</div>}</div>)}</div>
}
