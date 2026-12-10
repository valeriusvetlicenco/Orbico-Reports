export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export const COLS=['Year','YearMonth','Sell To Additional Attribute 12 Code','Sell To Additional Attribute 2 Code','Sell To Additional Attribute 7 Code','Local Customer Bill To Name','Local Customer Sell To Code','Local Customer Sell To Address','Product Local NAV Attribute 02 Name','Product Local NAV Attribute 03 Name','Product Local NAV Attribute 10 Name','Group EAN Code','Local Product Name','Gross Sales','Sales DWH COGS Actual','Net Sales','Quantity']
export type Row={year:number;month:number;customerAttr12:string;customerAttr2:string;customerAttr7:string;customer:string;code:string;city:string;brand:string;category:string;productAttr10:string;ean:string;product:string;gross:number;cogs:number;sales:number;qty:number;kg:number;caps:number}
const s=(v:unknown)=>String(v??'').trim()
const n=(v:unknown)=>{const x=typeof v==='number'?v:Number(String(v??0).replace(/\s/g,'').replace(',','.'));return Number.isFinite(x)?x:0}
const weight=(name:string,category:string)=>{if(!/BEANS|GROUND/i.test(category))return 0;const m=name.match(/(\d+(?:[.,]\d+)?)\s*(KG|G)\b/i);if(!m)return 0;return +m[1].replace(',','.')*(m[2].toUpperCase()==='KG'?1:.001)}
const capCount=(name:string,category:string)=>{if(!/NCC|CAPS/i.test(category+' '+name))return 0;const matches=[...name.matchAll(/(\d+)\s*(?:CAPS?|CAPSULE|CP)\b/ig)];return matches.length?+matches[matches.length-1][1]:0}
export function parse(matrix:unknown[][]):Row[]{
 if(!Array.isArray(matrix)||!matrix.length)throw new Error('The Excel file is empty.')
 const headers=matrix[0].map(s), at=(name:string)=>headers.indexOf(name)
 const missing=COLS.filter(c=>at(c)<0);if(missing.length)throw new Error('Missing required columns: '+missing.join(', '))
 const rows=matrix.slice(1).filter(r=>r.some(v=>v!==null&&v!==undefined&&v!=='')).map(r=>{
  const ym=s(r[at('YearMonth')]), year=Number(s(r[at('Year')]))||Number(ym.slice(0,4)), month=Number(ym.slice(5,7))
  const category=s(r[at('Product Local NAV Attribute 03 Name')]), product=s(r[at('Local Product Name')]), qty=n(r[at('Quantity')])
  return {year,month,customerAttr12:s(r[at('Sell To Additional Attribute 12 Code')]),customerAttr2:s(r[at('Sell To Additional Attribute 2 Code')]),customerAttr7:s(r[at('Sell To Additional Attribute 7 Code')]),customer:s(r[at('Local Customer Bill To Name')]),code:s(r[at('Local Customer Sell To Code')]),city:s(r[at('Local Customer Sell To Address')]).split(',')[0].trim(),brand:s(r[at('Product Local NAV Attribute 02 Name')]),category,productAttr10:s(r[at('Product Local NAV Attribute 10 Name')]),ean:s(r[at('Group EAN Code')]),product,gross:n(r[at('Gross Sales')]),cogs:n(r[at('Sales DWH COGS Actual')]),sales:n(r[at('Net Sales')]),qty,kg:weight(product,category)*qty,caps:capCount(product,category)*qty}
 }).filter(r=>r.year&&r.month>=1&&r.month<=12)
 if(!rows.length)throw new Error('No valid data rows were found.')
 return rows
}
export const demo:Row[]=[]
const DB='lavazza-analytics-360',STORE='datasets',KEY='active'
const open=()=>new Promise<IDBDatabase>((ok,no)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(STORE);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
export async function save(v:{rows:Row[];source:string}){const db=await open();await new Promise<void>((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(v,KEY);t.oncomplete=()=>ok();t.onerror=()=>no(t.error)});db.close()}
export async function load(){const db=await open();const v=await new Promise<any>((ok,no)=>{const q=db.transaction(STORE).objectStore(STORE).get(KEY);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});db.close();return v??null}
export async function clear(){const db=await open();await new Promise<void>((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).delete(KEY);t.oncomplete=()=>ok();t.onerror=()=>no(t.error)});db.close()}
