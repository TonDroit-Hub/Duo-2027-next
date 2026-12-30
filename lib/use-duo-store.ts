'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {DuoData} from './types';
import {KEY,decodeBackup,emptyData,downloadBackup} from './storage';
import {cloudClient,cloudConfigured,membership,readRemote,saveRemote} from './cloud-api';
import {ACTIVE_KEY,cacheKey,parseMember,parseCache,sameMember,mergeData,sameData,pending,stable,type CloudCache,type Member,type Remote,type Conflict} from './sync';
type Candidate={member:Member;remote:Remote;existing:CloudCache|null};
type Clash={remote:Remote;cache:CloudCache;conflicts:Conflict[]};
const describe=(error:unknown)=>error&&typeof error==='object'&&'message' in error?String(error.message):'Vérifiez la connexion et la configuration Supabase.';
function readLegacy(){const raw=localStorage.getItem(KEY);return raw===null?emptyData():decodeBackup(raw);}
function loadCache(m:Member){const raw=localStorage.getItem(cacheKey(m));if(!raw)throw Error('Copie locale absente.');return parseCache(raw,m);}
const readPointer=()=>{const raw=localStorage.getItem(ACTIVE_KEY);return raw?parseMember(JSON.parse(raw)):null;};
function hasActive(m:Member){const ptr=readPointer();return !!ptr&&sameMember(ptr,m);}

export function useDuoStore(){
 const [data,setData]=useState<DuoData|null>(null),dataRef=useRef<DuoData|null>(null);
 const [loadError,setLoadError]=useState(false),[rawBackup,setRawBackup]=useState<string|null>(null);
 const [member,setMember]=useState<Member|null>(null),memberRef=useRef<Member|null>(null);
 const [cache,setCache]=useState<CloudCache|null>(null);
 const [candidate,setCandidate]=useState<Candidate|null>(null);
 const [conflict,setConflict]=useState<Clash|null>(null);
 const [notice,setNotice]=useState('Mode local'),[authNotice,setAuthNotice]=useState('');
 const [busy,setBusy]=useState(false),[authBusy,setAuthBusy]=useState(false);
 const [reauth,setReauth]=useState(false);
 const syncLock=useRef(false),authLock=useRef(false),debounce=useRef<ReturnType<typeof setTimeout>|null>(null);
 const show=useCallback((d:DuoData|null)=>{dataRef.current=d;setData(d);},[]);
 const selectLocal=useCallback(()=>{
   memberRef.current=null;setMember(null);setCache(null);setConflict(null);setReauth(false);setNotice('Mode local');
   try{show(readLegacy());setLoadError(false);setRawBackup(null);}
   catch{show(null);setLoadError(true);try{setRawBackup(localStorage.getItem(KEY));}catch{setRawBackup(null);}}
 },[show]);
 const displayCache=useCallback((c:CloudCache)=>{
   memberRef.current=c.member;setMember(c.member);setCache(c);show(c.data);setLoadError(false);setRawBackup(null);
 },[show]);
 const writeCache=useCallback((c:CloudCache)=>{
   // Save one envelope atomically before displaying or sending edits.
   localStorage.setItem(cacheKey(c.member),JSON.stringify(c));
   displayCache(c);
 },[displayCache]);
 const sync=useCallback(async()=>{
   const m=memberRef.current;
   if(!m||syncLock.current||authLock.current)return;
   if(!cloudConfigured){setNotice('Supabase non configuré · copie locale');return;}
   if(!navigator.onLine){setNotice('Hors ligne · modifications conservées');return;}
   syncLock.current=true;setBusy(true);
   try{
     const c=cloudClient(),{data:auth,error:authError}=await c.auth.getSession();
     if(authError||auth.session?.user.id!==m.userId){setReauth(true);setNotice('Reconnexion nécessaire · copie conservée');return;}
     if(!hasActive(m))return;
     setReauth(false);setNotice('Synchronisation…');
     for(let attempt=0;attempt<3;attempt++){
       const remote=await readRemote(c,m);
       if(!hasActive(m))return;
       const current=loadCache(m);
       const plan=mergeData(current.base,current.data,remote.payload);
       if(plan.conflicts.length){setConflict({remote,cache:current,conflicts:plan.conflicts});setNotice('Conflit à résoudre · données conservées');return;}
       // Ensure the merged data fits on the device before publishing. Do not replace the user's current copy yet.
       const provisional={...current,base:remote.payload,data:plan.data,revision:remote.revision};
       if(JSON.stringify(provisional).length>4_000_000)throw Error('Copie locale trop volumineuse. Exportez vos données.');
       const saved=sameData(plan.data,remote.payload)?remote:await saveRemote(c,m,remote.revision,plan.data);
       if(!saved)continue; // Compare-and-swap refused a newer remote version; fetch again.
       if(!hasActive(m))return;
       const latest=loadCache(m);
       if(latest.revision!==current.revision||!sameData(latest.base,current.base))continue; // Another tab integrated new data.
       // Edits made during the network request must not be lost.
       const after=mergeData(current.data,latest.data,saved.payload);
       if(after.conflicts.length){
         const retained={...latest,revision:saved.revision,base:current.data,lastSync:saved.updated_at};
         writeCache(retained);setConflict({remote:saved,cache:retained,conflicts:after.conflicts});setNotice('Conflit à résoudre · données conservées');return;
       }
       const next:CloudCache={...latest,revision:saved.revision,base:saved.payload,data:after.data,lastSync:saved.updated_at};
       writeCache(next);setConflict(null);
       setAuthNotice('');setNotice(pending(next)?'Modifications locales en attente':'Synchronisé');
       if(!pending(next))return;
     }
     setNotice('Modifications en attente · réessayez');
   }catch(e){
     setNotice('Synchronisation indisponible · données locales conservées');
     setAuthNotice(describe(e));
   }finally{syncLock.current=false;setBusy(false);}
 },[writeCache]);
 const schedule=useCallback(()=>{
   if(debounce.current!==null)clearTimeout(debounce.current);
   debounce.current=setTimeout(()=>{debounce.current=null;void sync();},1400);
 },[sync]);
 useEffect(()=>{
   function read(){
     try{
       const m=readPointer();
       if(!m){selectLocal();return;}
       const local=loadCache(m);displayCache(local);
       setNotice(navigator.onLine?'Copie locale · vérification…':'Hors ligne · copie conservée');
     }catch{
       memberRef.current=null;setMember(null);setCache(null);show(null);setLoadError(true);setNotice('Copie locale inaccessible');
       try{const ptr=readPointer();setRawBackup(ptr?localStorage.getItem(cacheKey(ptr)):localStorage.getItem(KEY));}catch{setRawBackup(null);}
     }
   }
   read();void sync();
   const handleStorage=(e:StorageEvent)=>{
     const m=memberRef.current;
     if(e.key===ACTIVE_KEY||e.key===null||(!m&&e.key===KEY)||(m&&e.key===cacheKey(m))){read();schedule();}
   };
   const online=()=>void sync(),offline=()=>{if(memberRef.current)setNotice('Hors ligne · modifications conservées');};
   const visible=()=>{if(document.visibilityState==='visible')void sync();};
   window.addEventListener('storage',handleStorage);window.addEventListener('online',online);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',visible);
   const interval=setInterval(()=>{if(document.visibilityState==='visible')void sync();},25000);
   return()=>{window.removeEventListener('storage',handleStorage);window.removeEventListener('online',online);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visible);clearInterval(interval);if(debounce.current!==null)clearTimeout(debounce.current);};
 },[displayCache,selectLocal,show,sync,schedule]);
 const commit=useCallback((mutate:(d:DuoData)=>DuoData):boolean=>{
   if(!dataRef.current)return false;
   try{
     const m=readPointer();
     if(m){
       const c=loadCache(m),next=mutate(c.data);
       writeCache({...c,data:next});setConflict(null);setNotice(navigator.onLine?'Modifications locales en attente':'Hors ligne · modifications conservées');schedule();
     }else{
       const next=mutate(readLegacy());localStorage.setItem(KEY,JSON.stringify(next));show(next);
     }
     return true;
   }catch{return false;}
 },[show,writeCache,schedule]);
 const signIn=async(email:string,password:string)=>{
   if(authLock.current||syncLock.current)return;
   authLock.current=true;setAuthBusy(true);setAuthNotice('');
   try{
     const c=cloudClient(),{data:auth,error}=await c.auth.signInWithPassword({email:email.trim(),password});
     if(error||!auth.user)throw error??Error('Connexion impossible.');
     const active=memberRef.current;
     if(active&&active.userId!==auth.user.id){
       await c.auth.signOut({scope:'local'});
       throw Error('Utilisez le compte déjà rattaché à cet appareil, ou déconnectez-le d’abord.');
     }
     const m=await membership(c,auth.user.id),remote=await readRemote(c,m);
     if(active){
       if(!sameMember(active,m))throw Error('Le rattachement de ce compte a changé. Exportez votre copie puis contactez l’administrateur.');
       setReauth(false);setNotice('Compte reconnecté');return;
     }
     const raw=localStorage.getItem(cacheKey(m));
     const existing=raw?parseCache(raw,m):null;
     setCandidate({member:m,remote,existing});setAuthNotice('');
   }catch(e){setAuthNotice(describe(e));}
   finally{authLock.current=false;setAuthBusy(false);if(memberRef.current)void sync();}
 };
 const join=(importLocal:boolean)=>{
   if(!candidate||authLock.current)return;
   try{
     const {member:m,remote,existing}=candidate;
     let next:CloudCache=existing??{version:1,member:m,revision:remote.revision,base:remote.payload,data:remote.payload,lastSync:remote.updated_at};
     if(!existing&&importLocal){
       const local=readLegacy(),plan=mergeData(emptyData(),local,remote.payload);
       // Keep the full local source when a conflict must be reviewed. Legacy file unaffected.
       next=plan.conflicts.length?{...next,base:emptyData(),data:local}:{...next,data:plan.data};
     }
     // Save first; active pointer is written only after a valid copy exists.
     localStorage.setItem(cacheKey(m),JSON.stringify(next));
     localStorage.setItem(ACTIVE_KEY,JSON.stringify(m));
     displayCache(next);setCandidate(null);setAuthNotice('');setNotice('Espace privé ouvert');
     void sync();
   }catch(e){setAuthNotice(describe(e));}
 };
 const cancelJoin=async()=>{
   if(authLock.current)return;setCandidate(null);setAuthNotice('');
   try{await cloudClient().auth.signOut({scope:'local'});}catch{/* no active workspace */}
 };
 const resolve=(choice:'local'|'remote')=>{
   if(!conflict||syncLock.current)return;
   const m=memberRef.current;if(!m)return;
   try{
     const current=loadCache(m);
     if(current.revision!==conflict.cache.revision||!sameData(current.base,conflict.cache.base)||!sameData(current.data,conflict.cache.data)){setConflict(null);void sync();return;}
     const plan=mergeData(current.base,current.data,conflict.remote.payload,choice);
     if(!window.confirm('Appliquer cette version uniquement aux éléments en conflit ? Les autres éléments seront fusionnés. Exportez les deux copies avant de continuer si nécessaire.'))return;
     writeCache({...current,revision:conflict.remote.revision,base:conflict.remote.payload,data:plan.data});
     setConflict(null);setNotice('Résolution enregistrée · synchronisation en attente');void sync();
   }catch(e){setAuthNotice(describe(e));}
 };
 const signOut=async()=>{
   if(syncLock.current||authLock.current)return;
   const m=memberRef.current;if(!m)return;
   authLock.current=true;setAuthBusy(true);
   try{
     const c=loadCache(m);
     if(!window.confirm(pending(c)?'Des modifications ne sont pas encore synchronisées. Elles restent sur cet appareil pour votre prochaine connexion. Déconnecter ?':'Déconnecter cet appareil du duo ? La copie cloud restera sur Supabase.'))return;
     // Hide the connected data before any network request. Keep unsent changes for SAME account only.
     localStorage.removeItem(ACTIVE_KEY);
     if(!pending(c))localStorage.removeItem(cacheKey(m));
     selectLocal();setCandidate(null);setAuthNotice('');
     if(cloudConfigured){
       try{
         const auth=cloudClient().auth;
         const result=await auth.signOut({scope:'local'});
         if(result.error)throw result.error;
       }catch{
         // Offline or server failure: clear this application's credentials locally.
         // A remote token cannot be revoked when the network is unavailable.
         try{await cloudClient().auth.stopAutoRefresh();}catch{}
         for(const k of ['duo2027-auth-v1','duo2027-auth-v1-code-verifier','duo2027-auth-v1-user'])localStorage.removeItem(k);
         window.location.reload();
       }
     }
   }catch(e){setAuthNotice(describe(e));}
   finally{authLock.current=false;setAuthBusy(false);}
 };
 const restore=(d:DuoData):boolean=>{
   // Never replace the cloud workspace through a legacy backup import.
   try{if(readPointer())return false;localStorage.setItem(KEY,JSON.stringify(d));selectLocal();return true;}catch{return false;}
 };
 const recoverLocal=()=>{
   if(!window.confirm('Quitter la copie cloud inaccessible et revenir aux anciennes données locales ? La copie cloud est conservée sur cet appareil.'))return;
   try{localStorage.removeItem(ACTIVE_KEY);selectLocal();}catch{setAuthNotice('Stockage local inaccessible.');}
 };
 const exportConflict=(which:'local'|'remote')=>{if(conflict)downloadBackup(JSON.stringify(which==='local'?conflict.cache.data:conflict.remote.payload,null,2),'duo-conflit-'+which+'.json');};
 // The active v0.7 store is never changed by cloud imports, logout, or sync.
 return {data,loadError,rawBackup,commit,restore,recoverLocal,member,cache,candidate,conflict,notice,authNotice,busy,authBusy,reauth,configured:cloudConfigured,signIn,join,cancelJoin,signOut,sync,resolve,exportConflict};
}
export type DuoStore=ReturnType<typeof useDuoStore>;
