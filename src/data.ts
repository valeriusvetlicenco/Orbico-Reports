export type Row={year:number;month:number;brand:string;customer:string;code:string;city:string;qty:number;sales:number;gross:number;cogs:number;category:string;product:string;kg:number;caps:number}
export const COLS=['Year','YearMonth','Product Local NAV Attribute 02 Name','Local Customer Bill To Name','Local Customer Sell To Code','Local Customer Sell To Address','Quantity','Net Sales','Gross Sales','Sales DWH COGS Actual','Product Local NAV Attribute 03 Name','Local Product Name']
export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const CITIES=['CHISINAU','BALTI','ORHEI','CAHUL','UNGHENI']

const ITEMS=[['BEANS','Demo beans 1KG',19],['GROUND','Demo ground 250G',5],['NCC','Demo 10 CAPSULE',3.7]] as const
export const demo:Row[]=[2025,2026].flatMap((year,y)=>MONTHS.flatMap((_,m)=>Array.from({length:60},(_,p)=>p).filter(p=>(p+m*3+y*5)%(7+y)!==0).map(p=>{
 const[category,product,price]=ITEMS[(p+m)%3],qty=40+(p*37+m*11)%300,sales=qty*price*(1+y*.04)
 return{year,month:m+1,brand:'LAVAZZA',customer:'Demo client '+(p%18+1),code:'DEMO-'+p,city:CITIES[p%7%5],qty,sales,gross:sales*1.03,cogs:sales*.52,category,product,...volume(category,product,qty)}
})))

// KG (beans, ground) and capsules (NCC) come from the product name
export function volume(category:string,product:string,qty:number){
 const cat=category.trim().toUpperCase(),name=product.toUpperCase()
 const w=name.match(/(?:(\d+)\s*X\s*)?(\d+)\s*(KG|G)\b/)
 const kg=w&&(cat==='BEANS'||cat==='GROUND')?qty*Number(w[1]??1)*Number(w[2])/(w[3]==='G'?1000:1):0
 const c=cat==='NCC'?name.match(/(\d+)\s*CAPS/):null
 return{kg,caps:c?qty*Number(c[1]):0}
}

export function cityOf(address:string){
 const c=address.toUpperCase().trim().replace(/^((MUN|OR|COM|SAT|SATUL|S)[.\s]+)+/,'').split(/[,.]/)[0].trim()
 return !c||/^(STR|BD|DEPOZIT)\b/.test(c)?'OTHER':c
}

export function parse(sheet:unknown[][]):Row[]{
 const head=(sheet[0]??[]).map(h=>String(h).trim().toLowerCase())
 const idx=COLS.map(c=>head.indexOf(c.toLowerCase()))
 const missing=COLS.filter((_,i)=>idx[i]<0)
 if(missing.length) throw new Error('Missing columns: '+missing.join(', '))
 const rows:Row[]=[]
 sheet.slice(1).forEach((r,n)=>{
  if(r.every(v=>v==null||v===''))return
  const [year,ym,brand,customer,code,address,qty,sales,gross,cogs,category,product]=idx.map(i=>r[i])
  const month=ym instanceof Date?ym.getUTCMonth()+1:Number(String(ym).split('-')[1])
  const row={year:Number(year),month,brand:String(brand??'').trim(),customer:String(customer??'').trim(),code:String(code??'').trim(),
   city:cityOf(String(address??'')),qty:Number(qty),sales:Number(sales),gross:Number(gross),cogs:Number(cogs),
   category:String(category??'').trim().toUpperCase(),product:String(product??'').trim(),...volume(String(category??''),String(product??''),Number(qty))}
  if(![row.year,row.qty,row.sales,row.gross,row.cogs].every(Number.isFinite)||!(month>=1&&month<=12)||!row.code)throw new Error(`Invalid value in row ${n+2}`)
  rows.push(row)
 })
 if(!rows.length)throw new Error('The file has no data rows')
 return rows
}

// keeps the uploaded data in this browser only (IndexedDB)
function db<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest){
 return new Promise<T>((ok,fail)=>{
  const open=indexedDB.open('lavazza',1)
  open.onupgradeneeded=()=>{open.result.createObjectStore('data')}
  open.onerror=()=>fail(open.error)
  open.onsuccess=()=>{const q=run(open.result.transaction('data',mode).objectStore('data'));q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error)}
 })
}
export type Saved={rows:Row[];source:string}
export const load=()=>db<Saved|undefined>('readonly',s=>s.get('v2'))
export const save=(v:Saved)=>db('readwrite',s=>s.put(v,'v2'))
export const clear=()=>db('readwrite',s=>s.delete('v2'))
