'use client';

import {useEffect,useRef} from 'react';
const EVENT='gts:recruitment-data-changed';
const CHANNEL='gts-data-updates';
export const LIVE_INTERVAL_MS=15000;

// No data travels between browsers or accounts. Local changes only invalidate
// the displayed reads, which always pass through the existing authorization.
export function notifyDataChanged(){
 if(typeof window==='undefined')return;
 window.dispatchEvent(new Event(EVENT));
 try{const channel=new BroadcastChannel(CHANNEL);channel.postMessage('refresh');channel.close();}catch{/* periodic revalidation remains available */}
}

export function useLiveRefresh(load:(signal:AbortSignal)=>Promise<unknown>|unknown,options:{enabled?:boolean;key?:unknown;intervalMs?:number;pauseOnInput?:boolean}={}){
 const {enabled=true,key='',intervalMs=LIVE_INTERVAL_MS,pauseOnInput=false}=options;
 const latest=useRef(load);latest.current=load;
 useEffect(()=>{
  if(!enabled)return;
  let active:AbortController|null=null,timer:ReturnType<typeof setTimeout>|undefined,stopped=false;
  function eligible(){
   if(stopped||document.visibilityState!=='visible'||navigator.onLine===false)return false;
   if(pauseOnInput&&(document.activeElement?.matches('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open],[role="dialog"][aria-modal="true"],[data-live-dirty="true"]')))return false;
   return true;
  }
  async function refresh(){
   if(active||!eligible())return;
   const controller=new AbortController();active=controller;
   try{await latest.current(controller.signal);}catch{/* Preserve last successfully loaded data on transient refresh errors. */}
   finally{if(active===controller)active=null;}
  }
  function queue(){clearTimeout(timer);timer=setTimeout(()=>void refresh(),250);}
  function invalidate(){active?.abort();active=null;queue();}
  const interval=setInterval(()=>void refresh(),intervalMs);
  let channel:BroadcastChannel|undefined;
  try{channel=new BroadcastChannel(CHANNEL);channel.onmessage=invalidate;}catch{/* use interval */}
  window.addEventListener(EVENT,invalidate);window.addEventListener('focus',queue);window.addEventListener('online',queue);
  document.addEventListener('visibilitychange',queue);
  return()=>{stopped=true;clearInterval(interval);clearTimeout(timer);active?.abort();channel?.close();window.removeEventListener(EVENT,invalidate);window.removeEventListener('focus',queue);window.removeEventListener('online',queue);document.removeEventListener('visibilitychange',queue);};
 },[enabled,key,intervalMs,pauseOnInput]);
}
