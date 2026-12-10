import {useRef,useState} from 'react'
import readXlsx from 'read-excel-file/browser'
import {COLS,MONTHS,Row,demo,parse} from './data'
import {COLORS,Legend,Lines,YearBars,num} from './charts'

type K='kg'|'eur'|'caps'
const sum=(r:Row[],k:K)=>r.reduce((a,b)=>a+b[k],0)
const growth=(c:number,p:number)=>p?(c/p-1)*100:null
const pct=(g:number|null)=>g==null?'–':`${g>0?'+':''}${g.toFixed(1)}%`
const Badge=({g}:{g:number|null})=>g==null?null:<span className={g<0?'badge down':'badge'}>{pct(g)} {g<0?'↓':'↑'}</span>
const Card=({title,sub,className='',children}:{title:string;sub?:string;className?:string;children:React.ReactNode})=>
 <section className={'card '+className}><h2>{title}</h2>{sub&&<p>{sub}</p>}{children}</section>

export default function App(){
 const[rows,setRows]=useState(demo),[source,setSource]=useState('Demo data')
 const[tab,setTab]=useState<'summary'|'data'|'docs'>('summary')
 const[picked,setYear]=useState<number|null>(null),[error,setError]=useState('')
 const file=useRef<HTMLInputElement>(null)
 const years=[...new Set(rows.map(r=>r.year))].sort((a,b)=>a-b)
 const year=picked??years[years.length-1], prev=year-1
 const all=rows.filter(r=>r.year===year)
 // compare like with like: previous year is limited to months present in the selected year
 const months=new Set(all.map(r=>r.month))
 const cur=all, old=rows.filter(r=>r.year===prev&&months.has(r.month))
 const eur=(v:number)=>'€'+num(v)

 const monthly=(r:Row[])=>MONTHS.map((_,i)=>{const m=r.filter(x=>x.month===i+1);return m.length?sum(m,'eur'):null})
 const group=(key:'customer'|'category')=>[...new Set(cur.map(r=>r[key]))].map(name=>{
  const c=cur.filter(r=>r[key]===name),p=old.filter(r=>r[key]===name)
  return{name,rows:c,eur:sum(c,'eur'),kg:sum(c,'kg'),pkg:sum(p,'kg'),g:growth(sum(c,'eur'),sum(p,'eur'))}
 })
 const customers=group('customer').sort((a,b)=>b.eur-a.eur), top=customers.slice(0,3)
 const bottom=customers.filter(c=>c.g!=null).sort((a,b)=>a.g!-b.g!).slice(0,3)
 const cats=group('category').sort((a,b)=>b.kg-a.kg)
 const maxKg=Math.max(1,...cats.flatMap(c=>[c.kg,c.pkg]))
 const names=cats.map(c=>c.name)
 const total=(k:K)=>({c:sum(cur,k),p:old.length?sum(old,k):null})
 const E=total('eur'),W=total('kg'),C=total('caps')
 const g=(t:{c:number;p:number|null})=>growth(t.c,t.p??0)
 const price=(r:Row[])=>sum(r,'kg')?sum(r,'eur')/sum(r,'kg'):null

 async function upload(f?:File){
  if(!f)return
  try{
   const result:any=await readXlsx(f)
   const sheet=result[0]?.data?result[0].data:result
   setRows(parse(sheet));setSource(f.name);setYear(null);setError('');setTab('summary')
  }catch(e){setError((e as Error).message);setTab('data')}
 }

 return <div className="app">
  <header>
   <div className="brand">LAVAZZA<small>Analytics 360</small></div>
   <nav>{([['summary','Home'],['data','Data Center'],['docs','Docs']] as const).map(([id,l])=><button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}>{l}</button>)}</nav>
   <label className="pick">Year <select value={year} onChange={e=>setYear(+e.target.value)}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
  </header>
  <div className="tabs"><button className={tab==='summary'?'on':''} onClick={()=>setTab('summary')}>Executive Summary</button><button className={tab==='data'?'on':''} onClick={()=>setTab('data')}>Data + Controls</button><span>Source: {source}</span></div>

  {tab==='summary'&&<main>
   <Card title="STT EUR trend" className="third">
    <div className="stats"><div className="box"><b>{eur(E.c)}</b><Badge g={g(E)}/><small>{year}</small></div></div>
    <Lines series={[{name:String(prev),values:monthly(rows.filter(r=>r.year===prev))},{name:String(year),values:monthly(cur)}]}/>
   </Card>
   <Card title="STT KG" sub="Volume by category" className="third">
    <div className="stats"><div className="box"><b>{W.p==null?'–':num(W.p)}</b><small>{prev}</small></div><div className="box"><b>{num(W.c)}</b><Badge g={g(W)}/><small>{year}</small></div></div>
    <h3>Mix changes</h3>
    {[[year,cur],[prev,old]].map(([y,r])=>{const data=r as Row[],t=sum(data,'kg');return <div className="stack" key={y as number}><span>{y as number}</span><div style={{width:`${t/Math.max(1,W.c,W.p??0)*100}%`}}>{names.map((n,i)=>{const v=sum(data.filter(x=>x.category===n),'kg');return <i key={n} title={`${n}: ${num(v)} kg`} style={{flex:v,background:COLORS[i%4]}}/>})}</div></div>})}
    <Legend names={names}/>
   </Card>
   <Card title="Customer insights" sub="Top 3 customers by STT EUR, growth vs PY" className="third">
    <div className="stats">{top.map(c=><div className="chip" key={c.name}><b>{pct(c.g)}</b><small>{c.name}</small></div>)}</div>
    <h3>Monthly STT EUR</h3>
    <Lines series={top.map(c=>({name:c.name,values:monthly(c.rows)}))}/>
   </Card>
   <Card title="Growth vs PY" className="wide">
    <div className="split"><div>
     <div className="stats"><div><b>{pct(g(E))}</b><small>Value</small></div><div><b>{pct(g(W))}</b><small>Volume</small></div></div>
     <h3>Lowest 3 customers</h3>
     {bottom.length?bottom.map(c=><div className="row" key={c.name}>{c.name}<b>{pct(c.g)}</b></div>):<p>No previous year data</p>}
    </div><div>
     <h3>STT KG by category</h3>
     {cats.map(c=><div className="pill" key={c.name}><span>{c.name}</span><div title={`${year}: ${num(c.kg)} kg, ${prev}: ${num(c.pkg)} kg`}><i style={{width:`${c.pkg/maxKg*100}%`}}/><i style={{width:`${c.kg/maxKg*100}%`}}/><em>{pct(growth(c.kg,c.pkg))}</em></div></div>)}
     <div className="legend"><span><i style={{background:'#e4e4e4'}}/>{prev}</span><span><i style={{background:COLORS[2]}}/>{year}</span></div>
    </div></div>
   </Card>
   <Card title="CAPS NCC" className="quarter">
    <div className="stats"><div><b>{num(C.c)}</b><Badge g={g(C)}/><small>{year}</small></div></div>
    <YearBars format={num} colors={['#4059ad','#f4b942']} items={[{year,value:C.c},{year:prev,value:C.p}]}/>
   </Card>
   <Card title="Average price" sub="STT EUR per KG" className="quarter">
    <div className="stats">{top.map(c=><div className="chip" key={c.name}><b>€{price(c.rows)?.toFixed(2)??'–'}</b><small>{c.name}</small></div>)}</div>
    <YearBars format={v=>'€'+v.toFixed(2)} colors={['#ffb272','#7d2953']} items={[{year,value:price(cur)},{year:prev,value:price(old)}]}/>
   </Card>
  </main>}

  {tab==='data'&&<main><Card title="Data Center" sub="Upload an .xlsx file. The first sheet is read, and the data stays in your browser." className="full">
   <input ref={file} type="file" accept=".xlsx" hidden onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
   <div className="actions"><button className="primary" onClick={()=>file.current?.click()}>Upload Excel</button><a href="/template.xlsx" download>Download template</a><button onClick={()=>{setRows(demo);setSource('Demo data');setYear(null);setError('')}}>Restore demo data</button></div>
   {error&&<p className="error" role="alert">{error}</p>}
   <p>{rows.length} rows loaded from {source}.</p>
  </Card></main>}

  {tab==='docs'&&<main><Card title="File format" className="full">
   <p>Required columns: {COLS.join(', ')}.</p><p>Month is a number from 1 to 12. Use 0 in CAPS NCC for products that are not capsules.</p><p>Growth vs PY compares the selected year with the same months of the previous year.</p>
  </Card></main>}
 </div>
}
