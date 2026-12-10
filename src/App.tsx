import {useEffect,useMemo,useRef,useState} from 'react'
import readXlsx from 'read-excel-file/browser'
import {COLS,MONTHS,Row,demo,parse,load,save,clear} from './data'
import {COLORS,Legend,Lines,YearBars,num} from './charts'
import Slicer from './Slicer'
import Analysis from './Analysis'

const sum=(r:Row[],k:'qty'|'sales'|'gross'|'cogs'|'kg'|'caps')=>r.reduce((a,b)=>a+b[k],0)
// a point is covered when its net quantity in the period is above zero
const points=(r:Row[])=>{const m=new Map<string,number>();r.forEach(x=>m.set(x.code,(m.get(x.code)??0)+x.qty));return new Set([...m].filter(e=>e[1]>0).map(e=>e[0]))}
const eur=(v:number)=>(v<0?'-€':'€')+num(Math.abs(v))
const growth=(c:number,p:number)=>p>0?(c/p-1)*100:null
const pct=(g:number|null)=>g==null?'–':`${g>0?'+':''}${g.toFixed(1)}%`
const Badge=({g}:{g:number|null})=>g==null?null:<span className={g<0?'badge down':'badge'}>{pct(g)} {g<0?'↓':'↑'}</span>
const Card=({title,sub,className='',children}:{title:string;sub?:string;className?:string;children:React.ReactNode})=>
 <section className={'card '+className}><h2>{title}</h2>{sub&&<p>{sub}</p>}{children}</section>
const uniq=(a:string[])=>[...new Set(a)].sort()

export default function App(){
 const[rows,setRows]=useState(demo),[source,setSource]=useState('Demo data')
 const[tab,setTab]=useState<'summary'|'analysis'|'data'|'docs'>('summary')
 const[picked,setYear]=useState<number|null>(null),[msg,setMsg]=useState('')
 const[months,setMonths]=useState<string[]>([]),[cities,setCities]=useState<string[]>([]),[clients,setClients]=useState<string[]>([]),[codes,setCodes]=useState<string[]>([]),[brands,setBrands]=useState<string[]>([]),[cats,setCats]=useState<string[]>([]),[products,setProducts]=useState<string[]>([]),[attr12,setAttr12]=useState<string[]>([]),[attr2,setAttr2]=useState<string[]>([]),[attr7,setAttr7]=useState<string[]>([])
 const file=useRef<HTMLInputElement>(null)
 useEffect(()=>{load().then(s=>{if(s){setRows(s.rows);setSource(s.source)}}).catch(()=>{})},[])
 const reset=()=>{setYear(null);setMonths([]);setCities([]);setClients([]);setCodes([]);setBrands([]);setCats([]);setProducts([]);setAttr12([]);setAttr2([]);setAttr7([])}

 const options=useMemo(()=>({city:uniq(rows.map(r=>r.city)),client:uniq(rows.map(r=>r.customer)),code:uniq(rows.map(r=>r.code)),brand:uniq(rows.map(r=>r.brand)),cat:uniq(rows.map(r=>r.category)),product:uniq(rows.map(r=>r.product)),attr12:uniq(rows.map(r=>r.customerAttr12)),attr2:uniq(rows.map(r=>r.customerAttr2)),attr7:uniq(rows.map(r=>r.customerAttr7))}),[rows])
 const years=[...new Set(rows.map(r=>r.year))].sort((a,b)=>a-b)
 const year=picked??years[years.length-1],prev=year-1
 const has=(list:string[],v:string)=>!list.length||list.includes(v)
 const base=rows.filter(r=>has(cities,r.city)&&has(clients,r.customer)&&has(codes,r.code)&&has(brands,r.brand)&&has(cats,r.category)&&has(products,r.product)&&has(attr12,r.customerAttr12)&&has(attr2,r.customerAttr2)&&has(attr7,r.customerAttr7))
 const inMonths=base.filter(r=>has(months,MONTHS[r.month-1]))
 const cur=inMonths.filter(r=>r.year===year)
 // same months in both years, so the comparison is like for like
 const available=new Set(rows.filter(r=>r.year===year).map(r=>r.month))
 const old=inMonths.filter(r=>r.year===prev&&available.has(r.month))

 const now=points(cur),before=points(old),universe=points(base).size
 const kept=[...now].filter(c=>before.has(c)).length,added=now.size-kept,lost=before.size-kept
 const S=sum(cur,'sales'),PS=sum(old,'sales'),Q=sum(cur,'qty'),PQ=sum(old,'qty')
 const monthly=(r:Row[],y:number,f:(m:Row[])=>number)=>MONTHS.map((name,i)=>{if(!has(months,name))return null;const m=r.filter(x=>x.year===y&&x.month===i+1);return m.length?f(m):null})
 const compare=(f:(m:Row[])=>number)=>[prev,year].map(y=>({name:String(y),values:monthly(base,y,f)}))

 const group=(key:'customer'|'city')=>{
  const m=new Map<string,[Row[],Row[]]>()
  cur.forEach(r=>{if(!m.has(r[key]))m.set(r[key],[[],[]]);m.get(r[key])![0].push(r)})
  old.forEach(r=>{if(!m.has(r[key]))m.set(r[key],[[],[]]);m.get(r[key])![1].push(r)})
  return[...m].map(([name,[c,p]])=>({name,rows:c,sales:sum(c,'sales'),psales:sum(p,'sales'),pts:points(c).size,ppts:points(p).size}))
 }
 const customers=group('customer').sort((a,b)=>b.sales-a.sales),top=customers.slice(0,3)
 const drops=customers.filter(c=>c.psales>0).sort((a,b)=>(a.sales-a.psales)-(b.sales-b.psales)).slice(0,5)
 const towns=group('city').sort((a,b)=>b.pts-a.pts).slice(0,10)
 const maxPts=Math.max(1,...towns.flatMap(t=>[t.pts,t.ppts]))
 const ratio=(a:number,b:number)=>b>0?a/b:null

 async function upload(f?:File){
  if(!f)return
  setMsg('Reading file…')
  try{
   const result:any=await readXlsx(f)
   const data=parse(result[0]?.data??result)
   setRows(data);setSource(f.name);reset();setMsg('');setTab('summary')
   save({rows:data,source:f.name}).catch(()=>setMsg('The data could not be saved in this browser.'))
  }catch(e){setMsg((e as Error).message)}
 }

 return <div className="app">
  <header>
   <div className="brand">LAVAZZA<small>Analytics 360</small></div>
   <nav>{([['summary','Home'],['analysis','Analysis'],['data','Data Center'],['docs','Docs']] as const).map(([id,l])=><button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}>{l}</button>)}</nav>
   <label>Year <select value={year} onChange={e=>setYear(+e.target.value)}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
  </header>
  <div className="slicers">
   <Slicer label="Category" options={options.cat} value={cats} onChange={setCats}/>
   <Slicer label="Product" options={options.product} value={products} onChange={setProducts}/>
   <Slicer label="Month" options={MONTHS} value={months} onChange={setMonths}/>
   <Slicer label="City" options={options.city} value={cities} onChange={setCities}/>
   <Slicer label="Customer" options={options.client} value={clients} onChange={setClients}/>
   <Slicer label="Sell-to point" options={options.code} value={codes} onChange={setCodes}/>
   <Slicer label="Brand" options={options.brand} value={brands} onChange={setBrands}/>
   <button onClick={reset}>Clear filters</button><span>Source: {source}</span>
  </div>

  {tab==='summary'&&<main>
   <Card title="Net sales trend" className="third">
    <div className="stats"><div className="box"><b>{eur(S)}</b><Badge g={growth(S,PS)}/><small>{year}</small></div><div className="box"><b>{old.length?eur(PS):'–'}</b><small>{prev}</small></div></div>
    <Lines format={eur} series={compare(m=>sum(m,'sales'))}/>
   </Card>
   <Card title="Coverage" sub="Active sell-to points" className="third">
    <div className="stats"><div className="box"><b>{num(now.size)}</b><Badge g={growth(now.size,before.size)}/><small>{year}</small></div><div className="box"><b>{universe?(now.size/universe*100).toFixed(1)+'%':'–'}</b><small>of {universe} points in file</small></div></div>
    <h3>Point changes vs {prev}</h3>
    {([['Retained',kept],['New',added],['Lost',lost]] as const).map(([n,v],i)=><div className="stack" key={n}><span>{n}</span><div style={{width:`${v/Math.max(1,kept,added,lost)*70}%`,background:COLORS[i]}}/><b>{v}</b></div>)}
   </Card>
   <Card title="Customer insights" sub="Top 3 by net sales, growth vs PY" className="third">
    <div className="stats">{top.map(c=><div className="chip" key={c.name}><b>{pct(growth(c.sales,c.psales))}</b><small>{c.name}</small></div>)}</div>
    <Lines format={eur} series={top.map(c=>({name:c.name,values:monthly(c.rows,year,m=>sum(m,'sales'))}))}/>
   </Card>
   <Card title="Coverage by city" sub="Top 10, active points and change vs PY" className="wide">
    {towns.map(t=><div className="pill" key={t.name}><span>{t.name}</span><div title={`${year}: ${t.pts}, ${prev}: ${t.ppts}`}><i style={{width:`${t.ppts/maxPts*100}%`}}/><i style={{width:`${t.pts/maxPts*100}%`}}/><em>{t.pts} ({pct(growth(t.pts,t.ppts))})</em></div></div>)}
    <div className="legend"><span><i style={{background:'#e4e4e4'}}/>{prev}</span><span><i style={{background:COLORS[2]}}/>{year}</span></div>
   </Card>
   <Card title="Monthly coverage" sub="Active points per month" className="wide">
    <Lines series={compare(m=>points(m).size)}/>
    <h3>Biggest sales drops vs PY</h3>
    {drops.filter(c=>c.sales<c.psales).map(c=><div className="row" key={c.name}>{c.name}<b>{eur(c.sales-c.psales)}</b></div>)}
   </Card>
   <Card title="STT KG" sub="Beans and ground coffee" className="third">
    <YearBars format={num} colors={['#4059ad','#7d2953']} items={[{year,value:sum(cur,'kg')},{year:prev,value:old.length?sum(old,'kg'):null}]}/>
   </Card>
   <Card title="CAPS NCC" sub="Capsules sold" className="third">
    <YearBars format={num} colors={['#f4b942','#7d2953']} items={[{year,value:sum(cur,'caps')},{year:prev,value:old.length?sum(old,'caps'):null}]}/>
   </Card>
   <Card title="Gross margin" sub="Net sales minus COGS" className="third">
    <YearBars format={eur} colors={['#4be495','#7d2953']} items={[{year,value:S-sum(cur,'cogs')},{year:prev,value:old.length?PS-sum(old,'cogs'):null}]}/>
   </Card>
   <Card title="Margin %" sub="Share of net sales" className="third">
    <YearBars format={v=>v.toFixed(1)+'%'} colors={['#6b9ac4','#7d2953']} items={[{year,value:S?(1-sum(cur,'cogs')/S)*100:null},{year:prev,value:old.length?PS?(1-sum(old,'cogs')/PS)*100:0:null}]}/>
   </Card>
   <Card title="Discount %" sub="Gross to net sales difference" className="third">
    <YearBars format={v=>v.toFixed(1)+'%'} colors={['#ffb272','#7d2953']} items={[{year,value:sum(cur,'gross')?(1-S/sum(cur,'gross'))*100:null},{year:prev,value:old.length?sum(old,'gross')?(1-PS/sum(old,'gross'))*100:0:null}]}/>
   </Card>
   <Card title="Sales per point" sub="Net sales per active point" className="third">
    <YearBars format={eur} colors={['#6b9ac4','#7d2953']} items={[{year,value:ratio(S,now.size)},{year:prev,value:ratio(PS,before.size)}]}/>
   </Card>
  </main>}

  {tab==='analysis'&&<Analysis cur={cur} old={old} year={year}/>}

  {tab==='data'&&<main><Card title="Data Center" sub="Upload an .xlsx file. The first sheet is read. The data is saved only in this browser." className="full">
   <input ref={file} type="file" accept=".xlsx" hidden onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
   <div className="actions"><button className="primary" onClick={()=>file.current?.click()}>Upload Excel</button><a href="/template.xlsx" download>Download template</a><button onClick={()=>{clear().catch(()=>{});setRows(demo);setSource('Demo data');reset();setMsg('')}}>Remove my data</button></div>
   {msg&&<p role="status">{msg}</p>}<p>{rows.length} rows loaded from {source}.</p>
  </Card></main>}
  {tab==='docs'&&<main><Card title="Definitions" className="full">
   <p>KG: weight in the product name, for beans and ground. CAPS NCC: packs times capsules per pack. Margin: Net Sales minus Sales DWH COGS Actual. Discount: 1 minus Net Sales divided by Gross Sales.</p><p>Required columns: {COLS.join(', ')}.</p><p>Active point: a Sell To Code with net quantity above zero in the selected period.</p><p>Coverage %: active points divided by all points with sales anywhere in the file, within the City, Customer, Point and Brand filters.</p><p>New and Lost compare the selected months with the same months of the previous year. City is the part of the address before the first comma.</p>
  </Card></main>}
 </div>
}
