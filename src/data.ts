export type Row={year:number;month:number;brand:string;customer:string;code:string;city:string;qty:number;sales:number}
export const COLS=['Year','YearMonth','Product Local NAV Attribute 02 Name','Local Customer Bill To Name','Local Customer Sell To Code','Local Customer Sell To Address','Quantity','Net Sales']
export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const CITIES=['CHISINAU','BALTI','ORHEI','CAHUL','UNGHENI']

export const demo:Row[]=[2025,2026].flatMap((year,y)=>MONTHS.flatMap((_,m)=>
 Array.from({length:60},(_,p)=>({year,month:m+1,brand:'LAVAZZA',customer:'Demo client '+(p%18+1),code:'DEMO-'+p,city:CITIES[p%7%5],qty:40+(p*37+m*11)%300,sales:0}))
  .filter((_,p)=>(p+m*3+y*5)%(7+y)!==0)
  .map(r=>({...r,sales:r.qty*(6+y*.4)}))))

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
  const [year,ym,brand,customer,code,address,qty,sales]=idx.map(i=>r[i])
  const month=ym instanceof Date?ym.getUTCMonth()+1:Number(String(ym).split('-')[1])
  const row={year:Number(year),month,brand:String(brand??'').trim(),customer:String(customer??'').trim(),code:String(code??'').trim(),
   city:cityOf(String(address??'')),qty:Number(qty),sales:Number(sales)}
  if(![row.year,row.qty,row.sales].every(Number.isFinite)||!(month>=1&&month<=12)||!row.code)throw new Error(`Invalid value in row ${n+2}`)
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
export const load=()=>db<Saved|undefined>('readonly',s=>s.get('current'))
export const save=(v:Saved)=>db('readwrite',s=>s.put(v,'current'))
export const clear=()=>db('readwrite',s=>s.delete('current'))
