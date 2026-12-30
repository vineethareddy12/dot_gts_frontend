'use client';
import {useLiveRefresh} from '@/lib/liveData';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {COMPANY_INFO} from '@/constants/companyInfo';
import type {CompanyInfo,Address,Service} from '@/types';
export type CompanyContent=Omit<CompanyInfo,'secondaryAddress'>&{secondaryAddress?:Address|null;overviewTitle:string;overviewParagraphs:string[]};
export type SiteService=Service&{hasImage:boolean;version?:number};
type Page={page:number;pageSize:number;total:number;totalPages:number};
type Catalog={data:SiteService[];pagination:Page;categories:string[]};
const API=(process.env.NEXT_PUBLIC_API_URL||'/api/v1').replace(/\/+$/,'');
const fallback:CompanyContent={...COMPANY_INFO,overviewTitle:'Rooted in Engineering Rigor and Technological Discipline.',overviewParagraphs:["Established in Bengaluru, India's premier technology capital, GTSInfo is a specialized software services company focused on solving core enterprise engineering challenges.","Our multidisciplinary engineers collaborate across modern software architecture, scalable API layers, distributed databases, and automated testing to ensure business software remains stable, scalable, and secure."]};
const empty:Catalog={data:[],pagination:{page:1,pageSize:10,total:0,totalPages:0},categories:[]};
const Context=createContext<{company:CompanyContent;catalog:Catalog;loading:boolean;error:boolean}>({company:fallback,catalog:empty,loading:true,error:false});
export const serviceImageUrl=(id:string)=>API+'/public/services/'+encodeURIComponent(id)+'/image';
export async function fetchSite<T>(path:string,signal?:AbortSignal):Promise<T>{
 const r=await fetch(API+'/public'+path,{cache:'no-store',signal});if(!r.ok)throw Error('Website content unavailable.');return r.json();
}
export function useSiteServices(page=1,category=''){
 const [data,setData]=useState<Catalog>(empty),[loading,setLoading]=useState(true),[error,setError]=useState(false),[reload,setReload]=useState(0);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError(false);const q=new URLSearchParams({page:String(page),pageSize:'10'});if(category&&category!=='All')q.set('category',category);fetchSite<Catalog>('/services?'+q,c.signal).then(r=>{if(!c.signal.aborted){setData(r);setLoading(false);}},()=>{if(!c.signal.aborted){setData(empty);setError(true);setLoading(false);}});return()=>c.abort();},[page,category,reload]);
 useLiveRefresh(async signal=>{const q=new URLSearchParams({page:String(page),pageSize:'10'});if(category&&category!=='All')q.set('category',category);const r=await fetchSite<Catalog>('/services?'+q,signal);if(!signal.aborted){setData(r);setError(false);}},{enabled:!loading,key:page+':'+category+':'+reload,intervalMs:30000});
 return {data,loading,error,retry:()=>setReload(n=>n+1)};
}
export function PublicContentProvider({children}:{children:ReactNode}){
 const [company,setCompany]=useState<CompanyContent>(fallback);const services=useSiteServices();
 useEffect(()=>{const c=new AbortController();fetchSite<{data:CompanyContent}>('/company',c.signal).then(r=>{if(!c.signal.aborted)setCompany(r.data);},()=>{});return()=>c.abort();},[]);
 useLiveRefresh(async signal=>{const r=await fetchSite<{data:CompanyContent}>('/company',signal);if(!signal.aborted)setCompany(r.data);},{intervalMs:30000});
 return <Context.Provider value={{company,catalog:services.data,loading:services.loading,error:services.error}}>{children}</Context.Provider>;
}
export const usePublicContent=()=>useContext(Context);
