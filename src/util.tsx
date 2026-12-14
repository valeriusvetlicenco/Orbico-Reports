import {Row} from './data'
import {num} from './charts'
export const sum=(r:Row[],k:'qty'|'sales'|'gross'|'cogs'|'kg'|'caps')=>r.reduce((a,b)=>a+b[k],0)
// a point is covered when its net quantity in the period is above zero
export const points=(r:Row[])=>{const m=new Map<string,number>();r.forEach(x=>m.set(x.code,(m.get(x.code)??0)+x.qty));return new Set([...m].filter(e=>e[1]>0).map(e=>e[0]))}
export const eur=(v:number)=>(v<0?'-€':'€')+num(Math.abs(v))
export const growth=(c:number,p:number)=>p>0?(c/p-1)*100:null
export const pct=(g:number|null)=>g==null?'–':`${g>0?'+':''}${g.toFixed(2)}%`
export const uniq=(a:string[])=>[...new Set(a)].sort()
export const Card=({title,sub,right,className='',children}:{title:string;sub?:string;right?:React.ReactNode;className?:string;children:React.ReactNode})=>
 <section className={'card '+className}><div className="head"><h2>{title}</h2>{right}</div>{sub&&<p>{sub}</p>}{children}</section>
