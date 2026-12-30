import type {Page} from '../lib/types';
export default function TabIcon({page}:{page:Page}){
 return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {page==='home'?<><path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-7h6v7"/></>:page==='today'?<><path d="M3 10v4m3-7v10m12-10v10m3-7v4M6 12h12"/></>:page==='calendar'?<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h2m4 0h2"/></>:page==='dashboard'?<><path d="M3 20V4m0 16h18M7 15l5-5 4 3 5-7"/></>:<><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>}
 </svg>;
}
