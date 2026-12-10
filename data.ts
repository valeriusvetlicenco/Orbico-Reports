export type Row={year:number;month:number;customer:string;category:string;kg:number;eur:number;caps:number}
export const COLS=['Year','Month','Customer','Category','STT KG','STT EUR','CAPS NCC']
export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export const demo:Row[]=[2025,2026].flatMap((year,y)=>MONTHS.flatMap((_,m)=>
 ['Customer A','Customer B','Customer C','Customer D'].flatMap((customer,c)=>
 ['Beans','Ground','Capsules','Pods'].map((category,k)=>{
  const kg=Math.round((420-c*60-k*45)*(1+.25*Math.sin(m/1.7+c*2+y))*(1+y*(.14-c*.07)))
  return{year,month:m+1,customer,category,kg,eur:kg*(14+k*5+y),caps:category==='Capsules'?kg*150:0}
 }))))

export function parse(sheet:unknown[][]):Row[]{
 const head=(sheet[0]??[]).map(h=>String(h).trim().toLowerCase())
 const idx=COLS.map(c=>head.indexOf(c.toLowerCase()))
 const missing=COLS.filter((_,i)=>idx[i]<0)
 if(missing.length) throw new Error('Missing columns: '+missing.join(', '))
 const rows=sheet.slice(1).filter(r=>r.some(v=>v!=null&&v!=='')).map((r,n)=>{
  const [year,month,customer,category,kg,eur,caps]=idx.map(i=>r[i])
  const row={year:Number(year),month:Number(month),customer:String(customer??'').trim(),category:String(category??'').trim(),kg:Number(kg),eur:Number(eur),caps:Number(caps??0)}
  if(![row.year,row.kg,row.eur,row.caps].every(Number.isFinite)||!(Number.isInteger(row.month)&&row.month>=1&&row.month<=12)||!row.customer||!row.category)
   throw new Error(`Invalid value in row ${n+2}`)
  return row
 })
 if(!rows.length) throw new Error('The file has no data rows')
 return rows
}
