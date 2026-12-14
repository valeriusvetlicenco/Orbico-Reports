import {useEffect,useMemo,useRef,useState} from 'react'
import readXlsx from 'read-excel-file/browser'
import {COLS,MONTHS,Row,demo,parse,load,save,clear} from './data'
import {Donut,Legend,Lines,PALETTE,num} from './charts'
import Slicer from './Slicer'
import Analysis from './Analysis'
import Coverage from './Coverage'
import {Card,eur,growth,pct,points,sum,uniq} from './util'

export default function App(){
 const[rows,setRows]=useState(demo),[source,setSource]=useState('Demo data')
 const[tab,setTab]=useState<'overview'|'coverage'|'analysis'|'docs'|'data'>('overview')
 const[picked,setYear]=useState<number|null>(null),[msg,setMsg]=useState('')
 const[from,setFrom]=useState(0),[to,setTo]=useState(11)
 const[f,setF]=useState<Record<string,string[]>>({})
 const file=useRef<HTMLInputElement>(null)
 useEffect(()=>{load().then(s=>{if(s){setRows(s.rows);setSource(s.source)}}).catch(()=>{})},[])
 const reset=()=>{setYear(null);setFrom(0);setTo(11);setF({})}
 const set=(k:string)=>(v:string[])=>setF(o=>({...o,[k]:v}))

 const FIELDS:[string,keyof Row][]=[['Brand','brand'],['Category','category'],['Channel','channel'],['Customer type','ctype'],['Tier','tier'],['City','city'],['Customer','customer'],['Product','product'],['Sell-to point','code']]
 const options=useMemo(()=>Object.fromEntries(FIELDS.map(([l,k])=>[l,uniq(rows.map(r=>String(r[k])))])),[rows])
 const years=useMemo(()=>[...new Set(rows.map(r=>r.year))].sort((a,b)=>a-b),[rows])
 const year=picked&&years.includes(picked)?picked:years[years.length-1],prev=year-1
 const base=useMemo(()=>rows.filter(r=>FIELDS.every(([l,k])=>!f[l]?.length||f[l].includes(String(r[k])))),[rows,f])
 const inRange=useMemo(()=>base.filter(r=>r.month-1>=from&&r.month-1<=to),[base,from,to])
 const cur=useMemo(()=>inRange.filter(r=>r.year===year),[inRange,year])
 // same months in both years, so the comparison is like for like
 const old=useMemo(()=>{const have=new Set(rows.filter(r=>r.year===year).map(r=>r.month));return inRange.filter(r=>r.year===prev&&have.has(r.month))},[inRange,rows,year,prev])

 const brands=uniq(rows.map(r=>r.brand)),brand=(f['Brand']?.length?f['Brand']:brands).length===1?(f['Brand']?.length?f['Brand']:brands)[0]:'All brands'
 const now=points(cur),before=points(old),universe=points(base).size
 const S=sum(cur,'sales'),PS=sum(old,'sales'),G=sum(cur,'gross'),KG=sum(cur,'kg')
 const monthly=(r:Row[],y:number,fn:(m:Row[])=>number)=>MONTHS.map((_,i)=>{const m=r.filter(x=>x.year===y&&x.month===i+1);return m.length?fn(m):null})
 const share=(key:keyof Row)=>{
  const m=new Map<string,number>();cur.forEach(r=>m.set(String(r[key]),(m.get(String(r[key]))??0)+r.sales))
  const all=[...m].map(([name,value])=>({name,value})).filter(d=>d.value>0).sort((a,b)=>b.value-a.value)
  const rest=all.slice(7).reduce((a,b)=>a+b.value,0)
  return rest>0?[...all.slice(0,7),{name:'Other',value:rest}]:all
 }
 const tiles:[string,string,string][]=[
  ['Net sales',eur(S),old.length?'PY '+eur(PS):''],['Growth vs PY',pct(growth(S,PS)),''],['Margin',S?((1-sum(cur,'cogs')/S)*100).toFixed(2)+'%':'–',''],['Discount',G?((1-S/G)*100).toFixed(2)+'%':'–',''],
  ['Active points',num(now.size),old.length?'PY '+num(before.size):''],['Coverage',universe?(now.size/universe*100).toFixed(1)+'%':'–',`of ${num(universe)} points`],['Volume (KG)',KG?num(KG):'–',old.length&&sum(old,'kg')?'PY '+num(sum(old,'kg')):''],['Sales per point',now.size?eur(S/now.size):'–','']]

 async function upload(file?:File){
  if(!file)return
  setMsg('Reading file…')
  try{
   const result:any=await readXlsx(file)
   const data=parse(result[0]?.data??result)
   setRows(data);setSource(file.name);reset();setMsg('');setTab('overview')
   save({rows:data,source:file.name}).catch(()=>setMsg('The data could not be saved in this browser.'))
  }catch(e){setMsg((e as Error).message)}
 }

 return <div className="app">
  <header>
   <div className="title"><div className="logo">{brand[0]}</div><div><h1>{brand.toLowerCase()} dashboard</h1><small>ANALYTICS 360</small></div></div>
   <nav>{([['overview','Overview'],['coverage','Coverage'],['analysis','Analysis'],['docs','Docs']] as const).map(([id,l])=><button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}>{l}</button>)}
    <button className="cta" onClick={()=>setTab('data')}>Upload data</button></nav>
  </header>

  {tab==='overview'&&<div className="layout">
   <div className="left">
    <div className="tiles">{tiles.map(([l,v,s],i)=><div key={l} className={'tile t'+i%4}><span>{l}</span><b>{v}</b><small>{s}</small></div>)}</div>
    <Card title="Net sales and active points" right={<Legend items={[{name:'Net sales',color:PALETTE[0]},{name:'Active points',color:PALETTE[1]}]}/>}>
     <Lines format={eur} series={[{name:'Net sales',values:monthly(cur,year,m=>sum(m,'sales')),color:PALETTE[0]},{name:'Active points',values:monthly(cur,year,m=>points(m).size),color:PALETTE[1],right:true,format:v=>Math.round(v).toLocaleString('en')}]}/>
    </Card>
    <Card title="Net sales vs previous year" right={<Legend items={[{name:String(year),color:PALETTE[0]},{name:String(prev),color:PALETTE[1]}]}/>}>
     <Lines format={eur} series={[{name:String(year),values:monthly(cur,year,m=>sum(m,'sales')),color:PALETTE[0]},{name:String(prev),values:monthly(inRange,prev,m=>sum(m,'sales')),color:PALETTE[1]}]}/>
    </Card>
   </div>
   <div className="mid">
    <Card title="Sales by category"><Donut data={share('category')}/></Card>
    <Card title="Sales by channel"><Donut data={share('channel')}/></Card>
   </div>
   <div className="right">
    <Card title="Report period">
     <div className="period"><select aria-label="Year" value={year} onChange={e=>setYear(+e.target.value)}>{years.map(y=><option key={y}>{y}</option>)}</select>
      <select aria-label="From month" value={from} onChange={e=>{const v=+e.target.value;setFrom(v);if(v>to)setTo(v)}}>{MONTHS.map((m,i)=><option key={m} value={i}>{m}</option>)}</select>
      <select aria-label="To month" value={to} onChange={e=>{const v=+e.target.value;setTo(v);if(v<from)setFrom(v)}}>{MONTHS.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></div>
     {FIELDS.map(([l])=><Slicer key={l} label={l} options={options[l]} value={f[l]??[]} onChange={set(l)}/>)}
     <button className="link" onClick={reset}>Clear filters</button>
    </Card>
   </div>
  </div>}

  {tab==='coverage'&&<Coverage cur={cur} old={old} base={base} inRange={inRange} year={year}/>}
  {tab==='analysis'&&<Analysis cur={cur} old={old} year={year}/>}

  {tab==='data'&&<main><Card title="Data Center" sub="Upload an .xlsx file for any brand. The first sheet is read and the dashboard rebuilds itself. The data is saved only in this browser.">
   <input ref={file} type="file" accept=".xlsx" hidden onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
   <div className="actions"><button className="primary" onClick={()=>file.current?.click()}>Upload Excel</button><a href="/template.xlsx" download>Download template</a><button onClick={()=>{clear().catch(()=>{});setRows(demo);setSource('Demo data');reset();setMsg('')}}>Remove my data</button></div>
   {msg&&<p role="status">{msg}</p>}<p>{rows.length.toLocaleString('en')} rows loaded from {source}.</p>
  </Card></main>}
  {tab==='docs'&&<main><Card title="Definitions">
   <p>Any brand: upload a file with the same columns and the title, categories, channels and filters follow the data. Required columns: {COLS.join(', ')}.</p>
   <p>Optional customer columns: Sell To Additional Attribute 12 (Channel), 2 (Customer type) and 7 (Tier).</p>
   <p>Volume (KG): weight in the product name times quantity, for example 165G or 4X250G. Capsules: the number before CAPS or CAPSULE in the product name.</p>
   <p>Margin: Net Sales minus Sales DWH COGS Actual. Discount: 1 minus Net Sales divided by Gross Sales.</p>
   <p>Active point: a Sell To Code with net quantity above zero in the selected period. Coverage: active points divided by all points with sales in the file, within the filters.</p>
   <p>Previous year uses the same months as the selected year. City is the first part of the address.</p>
  </Card></main>}
  <footer>Your data stays in this browser. Nothing is sent to a server. Source: {source}</footer>
 </div>
}
