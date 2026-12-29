'use client';
import type { EmploymentEntry } from './workspace-api';

const field='mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100';
const empty=():EmploymentEntry=>({company:'',designation:'',startMonth:'',endMonth:null,current:false,responsibilities:''});
const validMonth=(value:string|null)=>Boolean(value&&/^\d{4}-(0[1-9]|1[0-2])$/.test(value)&&value>='1900-01'&&value<=new Date().toISOString().slice(0,7));
export function historyComplete(experience:number|null,entries:EmploymentEntry[]|undefined){
  const history=entries??[];
  return (!(experience!==null&&experience>0)||history.length>0)&&history.every(e=>e.company.trim()&&e.designation.trim()&&e.responsibilities.trim()&&validMonth(e.startMonth)&&(e.current?e.endMonth===null:validMonth(e.endMonth)&&e.endMonth!>=e.startMonth));
}
export function displayNotice(days:number|null|undefined){return days==null?'Not provided':days===0?'Immediate joiner':days+' days';}
export function displaySalary(salary:number|null|undefined){return salary==null?'Not provided':'₹'+salary.toLocaleString('en-IN')+' per year';}
export function EmploymentHistoryEditor({entries,onChange,required}:{entries:EmploymentEntry[];onChange:(entries:EmploymentEntry[])=>void;required:boolean}){
  const change=(i:number,patch:Partial<EmploymentEntry>)=>onChange(entries.map((e,n)=>i===n?{...e,...patch}:e));
  return <section className="space-y-4 border-t border-slate-200 pt-5" aria-label="Employment history">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Employment history {required?<span className="text-red-700">*</span>:<span className="text-xs font-normal text-slate-500">(optional)</span>}</h2><p className="mt-1 text-xs text-slate-600">Experienced applicants must provide at least one role. Freshers can leave this empty.</p></div>
    <button type="button" disabled={entries.length>=20} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50" onClick={()=>onChange([...entries,empty()])}>+ Add employment</button></div>
    {entries.map((e,i)=><fieldset key={i} className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <legend className="px-1 text-sm font-semibold">Employment {i+1}</legend>
      <div className="flex justify-end"><button type="button" className="text-sm font-semibold text-red-700" onClick={()=>onChange(entries.filter((_,n)=>n!==i))}>Remove employment {i+1}</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Company <input className={field} required maxLength={250} value={e.company} onChange={ev=>change(i,{company:ev.target.value})}/></label>
      <label className="text-sm font-semibold">Designation <input className={field} required maxLength={150} value={e.designation} onChange={ev=>change(i,{designation:ev.target.value})}/></label>
      <label className="text-sm font-semibold">Start month <input className={field} type="month" required min="1900-01" max={new Date().toISOString().slice(0,7)} value={e.startMonth} onChange={ev=>change(i,{startMonth:ev.target.value})}/></label>
      <label className="text-sm font-semibold">End month <input className={field} type="month" required={!e.current} disabled={e.current} min={e.startMonth||'1900-01'} max={new Date().toISOString().slice(0,7)} value={e.endMonth??''} onChange={ev=>change(i,{endMonth:ev.target.value||null})}/></label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={e.current} onChange={ev=>change(i,{current:ev.target.checked,endMonth:null})}/> I currently work here</label>
      <label className="text-sm font-semibold sm:col-span-2">Responsibilities <textarea className={field} required maxLength={2000} rows={3} value={e.responsibilities} onChange={ev=>change(i,{responsibilities:ev.target.value})}/></label>
      </div>
    </fieldset>)}
    {entries.length===0&&<p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{required?'Add your employment history before saving.':'No employment history added.'}</p>}
  </section>
}
export function EmploymentHistorySummary({entries}:{entries?:EmploymentEntry[]}){
 return <section className="space-y-3 pt-2" aria-label="Employment history"><h3 className="text-sm font-bold">Employment history</h3>{entries?.length?entries.map((e,i)=><article key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"><p className="break-words font-semibold">{e.designation} · {e.company}</p><p className="mt-1 text-xs text-slate-600">{e.startMonth} to {e.current?'Present':e.endMonth??'Not provided'}</p><p className="mt-2 whitespace-pre-wrap break-words text-slate-700">{e.responsibilities}</p></article>):<p className="text-sm text-slate-600">No employment history provided.</p>}</section>
}
