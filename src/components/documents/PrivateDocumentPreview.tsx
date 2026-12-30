'use client';

import {useEffect,useRef,useState} from 'react';
import {Download,Eye,LockKeyhole} from 'lucide-react';

type Source=({load:(signal:AbortSignal)=>Promise<Blob>;href?:never;file?:never}|{href:string;load?:never;file?:never}|{file:File;load?:never;href?:never});
type Props=Source&{fileName:string;mimeType:string;className?:string;label?:string};
const style='inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50';
const allowed=['application/pdf','image/png','image/jpeg'];

// Applicant previews use only same-origin authenticated download routes; never pass credentials
// or file data to a third-party viewer. Admin callers supply their existing authorized loader.
async function getContents(source:Source,signal:AbortSignal):Promise<Blob>{
 if(source.file)return source.file;
 if(source.load)return source.load(signal);
 const url=new URL(source.href,window.location.origin);
 if(url.origin!==window.location.origin||!url.pathname.startsWith('/api/v1/applicant/')||!url.pathname.endsWith('/download')||url.search||url.hash)throw new Error('This document preview is unavailable.');
 const response=await fetch(url.pathname,{credentials:'same-origin',cache:'no-store',signal,redirect:'error'});
 if(!response.ok)throw new Error('Could not open this private document. Check your session and try again.');
 return response.blob();
}
export function PrivateDocumentPreview(props:Props){
 const [open,setOpen]=useState(false);
 return <><button type="button" className={props.className??style} aria-label={'Preview '+props.fileName} onClick={()=>setOpen(true)}><Eye size={16} aria-hidden="true" className="inline-block shrink-0"/> {props.label??'Preview'}</button>{open&&<PreviewDialog {...props} onClose={()=>setOpen(false)}/>}</>;
}

function PreviewDialog(props:Props&{onClose:()=>void}){
 const {fileName,mimeType,onClose}=props,dialog=useRef<HTMLDialogElement>(null);
 const current=useRef(props);current.current=props;
 const [source,setSource]=useState<{url:string;mime:string}|null>(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{const el=dialog.current;if(!el)return;const opener=document.activeElement as HTMLElement|null;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true});};},[]);
 useEffect(()=>{
  const controller=new AbortController();let objectUrl:string|undefined;setSource(null);setError('');
  void(async()=>{
   try{
    const mime=mimeType.toLowerCase().split(';')[0];if(!allowed.includes(mime))throw new Error('This file type cannot be previewed. Use Download instead.');
    const contents=await getContents(current.current,controller.signal);if(controller.signal.aborted)return;
    // Restrict the browser viewer to verified PDF/JPG/PNG bytes, rather than trusting file names.
    if(!contents.size||contents.size>3*1024*1024||contents.type.toLowerCase().split(';')[0]!==mime)throw new Error('The file format or size could not be verified. Use Download instead.');
    const bytes=new Uint8Array(await contents.slice(0,8).arrayBuffer());if(controller.signal.aborted)return;
    const signature=mime==='application/pdf'?String.fromCharCode(...bytes.slice(0,5))==='%PDF-':mime==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
    if(!signature)throw new Error('The file format could not be verified. Use Download instead.');
    objectUrl=URL.createObjectURL(new Blob([contents],{type:mime}));setSource({url:objectUrl,mime});
   }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Could not preview this document.');}
  })();
  return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[fileName,mimeType,props.href,props.file,revision]);
 const download=()=>{if(!source)return;const a=document.createElement('a');a.href=source.url;a.download=fileName.replace(/[\\/\\\\\r\n]/g,'_')||'document';document.body.appendChild(a);a.click();a.remove();};
 const canInlinePdf=typeof navigator==='undefined'||navigator.pdfViewerEnabled!==false;
 return <dialog ref={dialog} aria-label={'Private document preview: '+fileName} onCancel={e=>{e.preventDefault();onClose();}} className="m-auto w-[calc(100%-1.5rem)] max-w-5xl max-h-[92dvh] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60">
  <div className="flex max-h-[92dvh] flex-col">
   <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b bg-slate-50 px-4 py-4 sm:px-6"><div className="min-w-0 flex-1"><p className="flex items-center gap-1 text-xs font-medium text-blue-700"><LockKeyhole size={14}/> Private document preview</p><h2 className="mt-1 break-all text-lg font-semibold">{fileName}</h2><p className="mt-1 text-xs text-slate-600">Previewed securely within this session.</p></div><div className="flex flex-wrap gap-2">{source&&<button type="button" className={style} onClick={download}><Download size={16}/> Download</button>}<button type="button" className={style} onClick={onClose}>Close preview</button></div></header>
   <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">{error?<div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error} <button type="button" className="font-semibold underline" onClick={()=>setRevision(n=>n+1)}>Retry</button></div>:!source?<p role="status" className="p-8 text-center text-sm text-slate-600">Loading private document…</p>:source.mime==='application/pdf'?(canInlinePdf?<iframe title={'PDF preview: '+fileName} src={source.url} className="h-[70dvh] min-h-64 w-full rounded-lg border border-slate-200" referrerPolicy="no-referrer"/>:<p className="rounded-lg bg-blue-50 p-4 text-sm">This browser does not support embedded PDFs. Select Download to view the original file.</p>):<img src={source.url} alt={'Preview: '+fileName} className="mx-auto max-h-[70dvh] max-w-full object-contain"/>}</div>
   <p className="shrink-0 border-t px-4 py-3 text-xs text-slate-500">The original document is unchanged. Close the preview to return to your current page.</p>
  </div>
 </dialog>;
}
