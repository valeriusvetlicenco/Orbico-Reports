export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export type Row={year:number;month:number;brand:string;customer:string;code:string;city:string;category:string;product:string;channel:string;ctype:string;tier:string;gross:number;cogs:number;sales:number;qty:number;kg:number;caps:number}
// required columns; the customer attributes are optional
export const COLS=['Year','YearMonth','Product Local NAV Attribute 02 Name','Product Local NAV Attribute 03 Name','Local Product Name','Local Customer Bill To Name','Local Customer Sell To Code','Local Customer Sell To Address','Gross Sales','Sales DWH COGS Actual','Net Sales','Quantity']
export const OPTIONAL=['Sell To Additional Attribute 12 Code','Sell To Additional Attribute 2 Code','Sell To Additional Attribute 7 Code']
const t=(v:unknown)=>String(v??'').trim()
const n=(v:unknown)=>{const x=typeof v==='number'?v:Number(String(v??0).replace(/\s/g,'').replace(',','.'));return Number.isFinite(x)?x:0}

export function cityOf(address:string){
 const c=address.toUpperCase().trim().replace(/^((MUN|OR|COM|SAT|SATUL|S)[.\s]+)+/,'').split(/[,.]/)[0].trim()
 return !c||/^(STR|BD|DEPOZIT)\b/.test(c)?'OTHER':c
}
// capsules per pack and kg per pack are read from the product name, for any brand
const capsIn=(name:string)=>{const m=name.match(/(\d+)\s*CAPS/i);return m?+m[1]:0}
const kgIn=(name:string)=>{const m=name.match(/(?:(\d+)\s*X\s*)?(\d+(?:[.,]\d+)?)\s*(KG|G)\b/i);return m?(+(m[1]??1))*(+m[2].replace(',','.'))*(m[3].toUpperCase()==='KG'?1:.001):0}

export function parse(matrix:unknown[][]):Row[]{
 if(!Array.isArray(matrix)||!matrix.length)throw new Error('The Excel file is empty.')
 const headers=matrix[0].map(t),at=(name:string)=>headers.findIndex(h=>h.toLowerCase()===name.toLowerCase())
 const missing=COLS.filter(c=>at(c)<0);if(missing.length)throw new Error('Missing required columns: '+missing.join(', '))
 const[iy,im,ib,ic,ip,iu,ic2,ia,ig,ico,is,iq]=COLS.map(at),[i12,i2,i7]=OPTIONAL.map(at)
 const attr=(r:unknown[],i:number)=>i<0?'Not assigned':t(r[i])||'Not assigned'
 const rows:Row[]=[]
 matrix.slice(1).forEach(r=>{
  if(r.every(v=>v==null||v===''))return
  const ym=r[im]instanceof Date?(r[im] as Date).toISOString().slice(0,7):t(r[im])
  const year=Number(t(r[iy]))||Number(ym.slice(0,4)),month=Number(ym.slice(5,7)),product=t(r[ip]),qty=n(r[iq])
  if(!year||month<1||month>12)return
  const caps=capsIn(product)
  rows.push({year,month,brand:t(r[ib]),customer:t(r[iu]),code:t(r[ic2]),city:cityOf(t(r[ia])),category:t(r[ic]).toUpperCase(),product,
   channel:attr(r,i12),ctype:attr(r,i2),tier:attr(r,i7),gross:n(r[ig]),cogs:n(r[ico]),sales:n(r[is]),qty,kg:caps?0:kgIn(product)*qty,caps:caps*qty})
 })
 if(!rows.length)throw new Error('No valid data rows were found.')
 return rows
}

const ITEMS=[['SNACKS','Demo chips 165G',2.4,'IP'],['SNACKS','Demo chips 40G',.7,'MT'],['DRINKS','Demo drink 250ML',1.1,'OP']] as const
export const demo:Row[]=[2025,2026].flatMap((year,y)=>MONTHS.flatMap((_,m)=>Array.from({length:60},(_,p)=>p).filter(p=>(p+m*3+y*5)%(7+y)!==0).map(p=>{
 const[category,product,price,channel]=ITEMS[(p+m)%3],qty=40+(p*37+m*11)%300,sales=qty*price*(1+y*.05)
 return{year,month:m+1,brand:'DEMO BRAND',customer:'Demo client '+(p%18+1),code:'DEMO-'+p,city:['CHISINAU','BALTI','ORHEI','CAHUL','UNGHENI'][p%7%5],category,product,channel,ctype:'TYPE '+(p%3+1),tier:'T'+(p%2+1),gross:sales*1.03,cogs:sales*.6,sales,qty,kg:kgIn(product)*qty,caps:0}
})))

const DB='lavazza-analytics-360',STORE='datasets',KEY='active'
const open=()=>new Promise<IDBDatabase>((ok,no)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(STORE);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
export async function save(v:{rows:Row[];source:string}){const db=await open();await new Promise<void>((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(v,KEY);t.oncomplete=()=>ok();t.onerror=()=>no(t.error)});db.close()}
export async function load(){const db=await open();const v=await new Promise<any>((ok,no)=>{const q=db.transaction(STORE).objectStore(STORE).get(KEY);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});db.close();return v??null}
export async function clear(){const db=await open();await new Promise<void>((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).delete(KEY);t.oncomplete=()=>ok();t.onerror=()=>no(t.error)});db.close()}
