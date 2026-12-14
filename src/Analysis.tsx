import {useState} from 'react'
import {MONTHS,Row} from './data'
import {num} from './charts'
import {Card,points,sum,uniq} from './util'

type Cell=string|number|null
const money=(v:number)=>'€'+Math.round(v).toLocaleString('en')
const pc=(v:number)=>v.toFixed(1)+'%'
const by=(rows:Row[],key:(r:Row)=>string)=>{const m=new Map<string,Row[]>();rows.forEach(r=>{const k=key(r),l=m.get(k);l?l.push(r):m.set(k,[r])});return m}

function Table({title,sub,head,data,formats}:{title:string;sub:string;head:string[];data:Cell[][];formats:(((v:number)=>string)|null)[]}){
 function download(){
  const csv=[head,...data].map(r=>r.map(v=>`"${String(v??'').replace(/^(?=[=+@-])/,"'").replace(/"/g,'""')}"`).join(',')).join('\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download=title+'.csv';a.click();URL.revokeObjectURL(a.href)
 }
 return <Card title={title} sub={sub} className="full">
  <button onClick={download}>Download CSV ({data.length} rows)</button>
  <div className="scroll"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead>
   <tbody>{data.slice(0,50).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v==null?'–':typeof v==='number'&&formats[j]?formats[j]!(v):v}</td>)}</tr>)}</tbody></table></div>
 </Card>
}

export default function Analysis({cur,old,year}:{cur:Row[];old:Row[];year:number}){
 const pts=points(cur),S=sum(cur,'sales')
 const performance=(key:(r:Row)=>string)=>{
  const prev=by(old,key)
  return[...by(cur,key)].map(([name,l])=>{
   const s=sum(l,'sales'),p=sum(prev.get(name)??[],'sales'),n=points(l).size
   return[name,s,p>0?(s/p-1)*100:null,S?s/S*100:null,s?(1-sum(l,'cogs')/s)*100:null,n,pts.size?n/pts.size*100:null] as Cell[]
  }).sort((a,b)=>(b[1] as number)-(a[1] as number))
 }
 const head=(first:string)=>[first,'Net sales','vs PY','Share','Margin','Points','Numeric coverage']
 const formats=[null,money,pc,pc,pc,null,pc]
 const cats=uniq(cur.map(r=>r.category))
 const[pick,setPick]=useState('')
 const cat=cats.includes(pick)?pick:cats[cats.length-1]??''
 const now=by(cur,r=>r.code)
 const lost=[...by(old,r=>r.code)].filter(([c,l])=>!pts.has(c)&&sum(l,'qty')>0).map(([c,l])=>[c,l[0].customer,l[0].city,sum(l,'sales'),MONTHS[Math.max(...l.map(r=>r.month))-1]] as Cell[]).sort((a,b)=>(b[3] as number)-(a[3] as number))
 const gaps=[...now].filter(([c,l])=>pts.has(c)&&!l.some(r=>r.category===cat.toUpperCase())).map(([c,l])=>[c,l[0].customer,l[0].city,sum(l,'sales'),new Set(l.map(r=>r.product)).size] as Cell[]).sort((a,b)=>(b[3] as number)-(a[3] as number))
 const ranked=[...by(cur,r=>r.customer).values()].map(l=>sum(l,'sales')).sort((a,b)=>b-a)
 let acc=0,n=0;while(n<ranked.length&&acc<S*.8)acc+=ranked[n++]
 const range=pts.size?[...now].filter(([c])=>pts.has(c)).reduce((a,[,l])=>a+new Set(l.map(r=>r.product)).size,0)/pts.size:0
 const stats:[string,string][]=[[String(n),`customers make 80% of net sales (of ${ranked.length})`],[S?pc(ranked.slice(0,10).reduce((a,b)=>a+b,0)/S*100):'–','of net sales from the top 10 customers'],[range.toFixed(1),'different products per active point'],[sum(cur,'caps')?num(sum(cur,'caps')):'–','capsules sold']]
 return <div className="grid">
  {stats.map(([v,t])=><Card key={t} title={v}><p>{t}</p></Card>)}
  <Table title="Categories" sub="Numeric coverage: share of active points that bought it" head={head('Category')} data={performance(r=>r.category)} formats={formats}/>
  <Table title="Channels" sub="By Sell To Additional Attribute 12" head={head('Channel')} data={performance(r=>r.channel)} formats={formats}/>
  <Table title="Customer types" sub="By Sell To Additional Attribute 2" head={head('Customer type')} data={performance(r=>r.ctype)} formats={formats}/>
  <Table title="Tiers" sub="By Sell To Additional Attribute 7" head={head('Tier')} data={performance(r=>r.tier)} formats={formats}/>
  <Table title="Products" sub="Top 50 on screen, all in the CSV" head={head('Product')} data={performance(r=>r.product)} formats={formats}/>
  <Table title="Lost points" sub={`Bought in ${year-1}, nothing in the selected ${year} months`} head={['Code','Customer','City',`Net sales ${year-1}`,'Last month']} data={lost} formats={[null,null,null,money,null]}/>
  <div className="full"><label className="pick">Cross-sell category <select value={cat} onChange={e=>setPick(e.target.value)}>{cats.map(c=><option key={c}>{c}</option>)}</select></label></div>
  <Table title={`Points without ${cat}`} sub="Active points that could be offered this category" head={['Code','Customer','City','Net sales','Products bought']} data={gaps} formats={[null,null,null,money,null]}/>
 </div>
}
