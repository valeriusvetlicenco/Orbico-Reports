import {useState} from 'react'
export default function Slicer({label,options,value,onChange}:{label:string;options:string[];value:string[];onChange:(v:string[])=>void}){
 const[q,setQ]=useState('')
 const found=options.filter(o=>o.toLowerCase().includes(q.toLowerCase()))
 return <div className="field"><h4>{label}</h4><details className="slicer" name="slicer">
  <summary>{value.length===0?'All':value.length===1?value[0]:value.length+' selected'}</summary>
  <div>
   <input placeholder={'Search '+label.toLowerCase()} value={q} onChange={e=>setQ(e.target.value)}/>
   <button onClick={()=>onChange([])}>Select all</button>
   <ul>{found.slice(0,150).map(o=><li key={o}><label><input type="checkbox" checked={value.includes(o)} onChange={()=>onChange(value.includes(o)?value.filter(v=>v!==o):[...value,o])}/>{o}</label></li>)}</ul>
   {found.length>150&&<small>Showing 150 of {found.length}. Type to search.</small>}
  </div>
 </details></div>
}
