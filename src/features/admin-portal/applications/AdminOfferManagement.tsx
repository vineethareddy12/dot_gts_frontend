'use client';
import {PrivateDocumentPreview} from '@/components/documents/PrivateDocumentPreview';
import {useLiveRefresh} from '@/lib/liveData';
import {useRef,useState,type FormEvent} from 'react';
import {adminApplications as api,type ApplicationDetail} from './adminApplications.service';
import {OfferSummary} from '@/features/applicant-portal/applications/OfferSummary';

const primary='rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const secondary='rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50';
const input='mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm';

export default function AdminOfferManagement({detail,onChange}:{detail:ApplicationDetail;onChange:(d:ApplicationDetail)=>void}){
 const offer=detail.offer;
 const [designation,setDesignation]=useState(offer?.designation??detail.jobTitle),[date,setDate]=useState(''),[deadline,setDeadline]=useState(''),[salary,setSalary]=useState(''),[revisionReason,setRevisionReason]=useState(''),[file,setFile]=useState<File|null>(null),[ack,setAck]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[confirm,setConfirm]=useState<'release'|'withdraw'|null>(null),[history,setHistory]=useState(false),[page,setPage]=useState(1),[rows,setRows]=useState<Awaited<ReturnType<typeof api.offers>>|null>(null);
 const requestId=useRef<string|null>(null),heading=useRef<HTMLHeadingElement>(null);
 const canPrepare=!offer||['DECLINED','WITHDRAWN'].includes(offer.state);
 useLiveRefresh(async signal=>{const r=await api.offers(detail.id,page,signal);if(!signal.aborted)setRows(r);},{enabled:history&&!busy,key:detail.id+':'+page,pauseOnInput:true});
 if(detail.pipeline?.outcome!=='SELECTED')return null;
 function invalidate(){requestId.current=null;setAck(false);}
 async function run(fn:()=>Promise<{data:ApplicationDetail}>){
  if(busy)return;setBusy(true);setError('');setNotice('');
  try{const r=await fn();onChange(r.data);setRows(null);setHistory(false);setConfirm(null);setFile(null);setAck(false);setRevisionReason('');setDate('');setDeadline('');setSalary('');requestId.current=null;
   setNotice(r.data.offer?.state==='RELEASED'?'Offer issued successfully. The applicant can preview and download it in My Offers, and an email is queued automatically.':'Offer updated.');
   requestAnimationFrame(()=>heading.current?.scrollIntoView({block:'start',behavior:'smooth'}));
  }catch(e){setError(e instanceof Error?e.message:'Could not confirm this action. Check the current offer before retrying.');}finally{setBusy(false);}
 }
 async function issue(e:FormEvent){
  e.preventDefault();if(busy||!ack||!canPrepare)return;
  if(!file||file.type!=='application/pdf'||file.size<=0||file.size>3*1024*1024){setError('Choose an approved PDF up to 3 MiB.');return;}
  if(!date||!deadline||!designation.trim()||(offer&&!revisionReason.trim())){setError('Complete the offer details and revision reason for a replacement.');return;}
  // Preserve the same request ID if a network response is lost; the API issues once.
  const id=requestId.current??crypto.randomUUID();requestId.current=id;
  await run(async()=>{const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return api.issueUploadedOffer(detail.id,{requestId:id,designation:designation.trim(),joiningDate:date,respondBy:new Date(deadline).toISOString(),annualCtc:salary?Number(salary):null,fileName:file.name,contentBase64:btoa(binary),revisionReason:revisionReason.trim()||undefined});});
 }
 async function download(id:string,name:string){setError('');try{const blob=await api.downloadOffer(detail.id,id);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch{setError('Could not download the offer.');}}
 async function loadHistory(next:number){setBusy(true);setError('');try{setRows(await api.offers(detail.id,next));setPage(next);setHistory(true);}catch{setError('Could not load offer history.');}finally{setBusy(false);}}
 const actions=(o:NonNullable<ApplicationDetail['offer']>)=><div className="flex flex-wrap gap-2"><PrivateDocumentPreview fileName={o.fileName} mimeType="application/pdf" load={signal=>api.downloadOffer(detail.id,o.id,signal)}/><button type="button" className={secondary} onClick={()=>void download(o.id,o.fileName)}>Download PDF</button></div>;
 return <section data-live-dirty={busy||!!confirm||!!file||!!revisionReason||!!deadline||!!date||!!salary?'true':undefined} className="space-y-4 rounded-xl border border-brandBorder bg-slate-50 p-4">
 <header><h2 ref={heading} className="scroll-mt-24 text-lg font-bold">Offer letter management</h2><p className="text-sm text-slate-600">Upload the approved company PDF and issue it directly to {detail.fullName}. The applicant receives a secure portal link by email automatically.</p></header>
 {notice&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
 {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
 {canPrepare&&<form onSubmit={issue} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
 <h3 className="text-base font-semibold">{offer?'Upload replacement offer letter':'Upload and issue offer letter'}</h3>
 <div className="space-y-2 rounded-lg border border-blue-100 bg-blue-50 p-3"><label className="block text-sm font-medium">Approved offer letter (PDF, max 3 MB)<input type="file" accept="application/pdf,.pdf" className={input} required disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);invalidate();}}/></label>{file&&<PrivateDocumentPreview key={file.name+file.lastModified} file={file} fileName={file.name} mimeType="application/pdf" label="Preview selected PDF"/>}<p className="text-xs text-slate-600">Choose only the correct approved offer letter, not an SRS, résumé or another file.</p></div>
 {offer&&<label className="block text-sm font-medium">Revision reason <span className="text-red-700">*</span><textarea className={input} required maxLength={500} value={revisionReason} onChange={e=>{setRevisionReason(e.target.value);invalidate();}}/><span className="text-xs text-slate-500">Required when issuing a replacement version. The previous offer is retained in history.</span></label>}
 <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Designation *<input className={input} maxLength={150} required value={designation} onChange={e=>{setDesignation(e.target.value);invalidate();}}/></label><label className="text-sm font-medium">Joining date *<input type="date" className={input} required value={date} onChange={e=>{setDate(e.target.value);invalidate();}}/></label><label className="text-sm font-medium">Response deadline (device local time) *<input type="datetime-local" className={input} required value={deadline} onChange={e=>{setDeadline(e.target.value);invalidate();}}/></label><label className="text-sm font-medium">Annual CTC (INR, optional)<input type="number" min={1} max={100000000} className={input} value={salary} onChange={e=>{setSalary(e.target.value);invalidate();}}/></label></div>
 <label className="flex items-start gap-2 rounded-lg border bg-slate-50 p-3 text-sm"><input className="mt-1" type="checkbox" required checked={ack} onChange={e=>setAck(e.target.checked)}/> I confirm this is the approved offer PDF for {detail.fullName} and the dates match the offer. Issuing publishes the PDF to this applicant and queues an email.</label>
 <button className={primary} type="submit" disabled={busy||!file||!ack}>{busy?'Issuing…':'Upload and issue offer'}</button></form>}
 {offer&&<OfferSummary offer={offer} download={actions(offer)}>
 <p className="text-xs text-slate-600">{offer.preparedBy&&'Prepared by '+offer.preparedBy}{offer.issuedBy&&' · Issued by '+offer.issuedBy}{offer.revisionReason&&' · Revision: '+offer.revisionReason}</p>
 {offer.state==='DRAFT'&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Existing private draft. Preview it and issue it, or discard it before uploading a replacement.</p>}
 {['DRAFT','RELEASED'].includes(offer.state)&&<div className="flex flex-wrap gap-2">{offer.state==='DRAFT'&&<button type="button" className={primary} disabled={busy} onClick={()=>setConfirm('release')}>Issue existing draft</button>}<button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm('withdraw')}>{offer.state==='DRAFT'?'Discard draft':'Withdraw outstanding offer'}</button></div>}
 {confirm&&<div className="rounded-lg bg-amber-50 p-3 space-y-2"><p className="text-sm">{confirm==='release'?'Confirm this existing private draft is approved for the applicant. Issuing queues an email.':'Withdraw this offer version? It will no longer be available for acceptance.'}</p><button type="button" className={primary} disabled={busy} onClick={()=>void run(()=>confirm==='release'?api.releaseOffer(detail.id,offer.id):api.withdrawOffer(detail.id,offer.id))}>Confirm {confirm==='release'?'issue':'withdrawal'}</button> <button type="button" className={secondary} disabled={busy} onClick={()=>setConfirm(null)}>Cancel</button></div>}
 </OfferSummary>}
 {offer&&<button type="button" className={secondary} disabled={busy} onClick={()=>history?setHistory(false):void loadHistory(1)}>{history?'Hide':'View'} offer history</button>}
 {history&&rows&&<div className="space-y-3">{rows.data.map(o=><OfferSummary key={o.id} offer={o} download={actions(o)}><p className="text-xs text-slate-600">{o.preparedBy&&'Prepared by '+o.preparedBy}{o.issuedBy&&' · Issued by '+o.issuedBy}{o.revisionReason&&' · Revision: '+o.revisionReason}</p></OfferSummary>)}<div className="flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy||page<=1} onClick={()=>void loadHistory(page-1)}>Previous</button><span>Page {page} of {Math.max(1,rows.pagination.totalPages)}</span><button type="button" className={secondary} disabled={busy||page>=rows.pagination.totalPages} onClick={()=>void loadHistory(page+1)}>Next</button></div></div>}
 </section>
}
