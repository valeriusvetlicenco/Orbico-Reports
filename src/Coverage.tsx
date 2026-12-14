import {MONTHS,Row} from './data'
import {Legend,Lines,PALETTE} from './charts'
import {Card,eur,growth,pct,points,sum} from './util'

export default function Coverage({cur,old,base,inRange,year}:{cur:Row[];old:Row[];base:Row[];inRange:Row[];year:number}){
 const prev=year-1,now=points(cur),before=points(old)
 const kept=[...now].filter(c=>before.has(c)).length,added=now.size-kept,lost=before.size-kept
 const monthly=(r:Row[],y:number)=>MONTHS.map((_,i)=>{const m=r.filter(x=>x.year===y&&x.month===i+1);return m.length?points(m).size:null})
 const cities=new Map<string,[Row[],Row[]]>()
 cur.forEach(r=>{if(!cities.has(r.city))cities.set(r.city,[[],[]]);cities.get(r.city)![0].push(r)})
 old.forEach(r=>{if(!cities.has(r.city))cities.set(r.city,[[],[]]);cities.get(r.city)![1].push(r)})
 const towns=[...cities].map(([name,[c,p]])=>({name,pts:points(c).size,ppts:points(p).size})).sort((a,b)=>b.pts-a.pts).slice(0,10)
 const max=Math.max(1,...towns.flatMap(t=>[t.pts,t.ppts]))
 const byCustomer=new Map<string,[number,number]>()
 cur.forEach(r=>byCustomer.set(r.customer,[(byCustomer.get(r.customer)?.[0]??0)+r.sales,byCustomer.get(r.customer)?.[1]??0]))
 old.forEach(r=>byCustomer.set(r.customer,[byCustomer.get(r.customer)?.[0]??0,(byCustomer.get(r.customer)?.[1]??0)+r.sales]))
 const drops=[...byCustomer].filter(([,v])=>v[1]>0&&v[0]<v[1]).sort((a,b)=>(a[1][0]-a[1][1])-(b[1][0]-b[1][1])).slice(0,6)
 return <div className="grid">
  <Card title="Point changes" sub={`Active sell-to points vs ${prev}`}>
   <div className="stats"><div><b>{now.size.toLocaleString('en')}</b><small>{year} {pct(growth(now.size,before.size))}</small></div><div><b>{before.size.toLocaleString('en')}</b><small>{prev}</small></div></div>
   {([['Retained',kept],['New',added],['Lost',lost]] as const).map(([n,v],i)=><div className="stack" key={n}><span>{n}</span><div style={{width:`${v/Math.max(1,kept,added,lost)*70}%`,background:PALETTE[i*2]}}/><b>{v}</b></div>)}
  </Card>
  <Card title="Monthly coverage" sub="Active points per month" right={<Legend items={[{name:String(year),color:PALETTE[0]},{name:String(prev),color:PALETTE[1]}]}/>}>
   <Lines height={220} series={[{name:String(year),values:monthly(inRange,year),color:PALETTE[0]},{name:String(prev),values:monthly(inRange,prev),color:PALETTE[1]}]}/>
  </Card>
  <Card title="Coverage by city" sub="Top 10, active points and change vs PY">
   {towns.map(t=><div className="pill" key={t.name}><span>{t.name}</span><div title={`${year}: ${t.pts}, ${prev}: ${t.ppts}`}><i style={{width:`${t.ppts/max*100}%`}}/><i style={{width:`${t.pts/max*100}%`}}/><em>{t.pts} ({pct(growth(t.pts,t.ppts))})</em></div></div>)}
  </Card>
  <Card title="Biggest sales drops vs PY">
   {drops.length?drops.map(([n,v])=><div className="row" key={n}>{n}<b>{eur(v[0]-v[1])}</b></div>):<p>No drops in this selection.</p>}
  </Card>
 </div>
}
