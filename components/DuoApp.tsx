'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Day,DuoData,Feel,Measurement,Page,Person,Profile} from '../lib/types';
import {actualKey,people,sessionKey,weekDate,workout} from '../lib/program';
import {decodeBackup,downloadBackup,emptyData,KEY} from '../lib/storage';
import {library} from '../lib/library';
import Workout from './Workout';
import History from './History';
import Measurements from './Measurements';
import ProgramInfo from './ProgramInfo';
import ExerciseDetails from './ExerciseDetails';
import RestTimer from './RestTimer';
const tabs: [Page,string][]=[['today','Séance'],['history','Historique'],['measure','Mesures'],['library','Exercices'],['info','Programme']];
const defaultFeels=():Record<Person,Feel>=>({A:'Adapté',B:'Adapté'});
export default function DuoApp(){
 const [data,setData]=useState<DuoData|null>(null);
 const dataRef=useRef<DuoData|null>(null);
 const [loadError,setLoadError]=useState(false),[rawBackup,setRawBackup]=useState<string|null>(null);
 const [message,setMessage]=useState(''),[page,setPage]=useState<Page>('today'),[detail,setDetail]=useState<string|null>(null);
 const [profile,setProfile]=useState<Profile>('A'),[day,setDay]=useState<Day>(0),[date,setDate]=useState('');
 const [feels,setFeels]=useState(defaultFeels);
 const [deadline,setDeadline]=useState<number|null>(null),[remaining,setRemaining]=useState(0);
 const [offline,setOffline]=useState('initialisation…'),[update,setUpdate]=useState(false);
 useEffect(()=>{
   const current=new Date(),d=current.getDay() as Day;setDay(d);setDate(weekDate(d,current));
   function read(){
     let raw:string|null=null;
     try{raw=localStorage.getItem(KEY);const restored=raw===null?emptyData():decodeBackup(raw);dataRef.current=restored;setData(restored);setRawBackup(null);setLoadError(false);}
     catch{dataRef.current=null;setData(null);setRawBackup(raw);setLoadError(true);}
   }
   read();const storage=(e:StorageEvent)=>{if(e.key===KEY||e.key===null)read();};window.addEventListener('storage',storage);return()=>window.removeEventListener('storage',storage);
 },[]);
 useEffect(()=>{
   if(process.env.NODE_ENV!=='production'){setOffline('non activé en développement');return;}
   if(!('serviceWorker' in navigator)){setOffline('non disponible dans ce navigateur');return;}
   let alive=true,hadController=!!navigator.serviceWorker.controller;
   const control=()=>{if(!alive)return;setOffline('prêt après mise en cache');if(hadController)setUpdate(true);hadController=true;};
   navigator.serviceWorker.addEventListener('controllerchange',control);
   navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
      if(alive&&reg.active&&navigator.serviceWorker.controller)setOffline('prêt après mise en cache');
      return navigator.serviceWorker.ready;
   }).then(()=>{if(alive&&navigator.serviceWorker.controller)setOffline('prêt après mise en cache');})
   .catch(()=>{if(alive)setOffline('mise en cache non disponible ; réessayez en ligne');});
   return()=>{alive=false;navigator.serviceWorker.removeEventListener('controllerchange',control);};
 },[]);
 const commit=useCallback((mutate:(d:DuoData)=>DuoData):boolean=>{
   try{
     // Read again before writing so another tab's most recent records are not discarded.
     const raw=localStorage.getItem(KEY);
     if(!dataRef.current)return false;
     const current=raw===null?dataRef.current:decodeBackup(raw);
     const next=mutate(current);
     localStorage.setItem(KEY,JSON.stringify(next));dataRef.current=next;setData(next);setMessage('');return true;
   }catch{setMessage('Impossible de sauvegarder. Exportez vos données et vérifiez le stockage du navigateur.');return false;}
 },[]);
 function go(p:Page){setPage(p);setDetail(null);setMessage('');window.scrollTo(0,0);}
 function selectDay(d:Day){setDay(d);setDate(weekDate(d));setFeels(defaultFeels());setMessage('');}
 function openDetail(name:string){setDetail(name);window.scrollTo(0,0);}
 function toggle(p:Person,i:number,s:number,v:boolean){const k=sessionKey(date,p,i);commit(d=>{const sets=[...(d.sessions[k]??[])];sets[s]=v;return {...d,sessions:{...d.sessions,[k]:sets}};});}
 function record(p:Person,i:number,s:number,value:string){
   const k=actualKey(date,p,i,s),n=Number(value);
   if(value!==''&&(!Number.isInteger(n)||n<0||n>600)){setMessage('Entrer un entier entre 0 et 600.');return;}
   commit(d=>{const actual={...d.actual};if(value==='')delete actual[k];else actual[k]=n;return {...d,actual};});
 }
 function finish(p:Person){
   if(!data)return;
   const plan=workout(day,p),total=plan.reduce((n,x)=>n+x[1],0);
   const count=(d:DuoData)=>plan.reduce((n,x,i)=>n+Array.from({length:x[1]},(_,s)=>!!d.sessions[sessionKey(date,p,i)]?.[s]).filter(Boolean).length,0);
   if(count(data)<total&&!window.confirm('Toutes les séries ne sont pas cochées. Enregistrer quand même ?'))return;
   if(data.completed[date+p]&&!window.confirm('Mettre à jour cette séance déjà enregistrée ?'))return;
   if(commit(d=>({...d,completed:{...d.completed,[date+p]:{date,p,day,feel:feels[p],done:count(d),total,actual:plan.map(([name,sets],i)=>({name,sets:Array.from({length:sets},(_,s)=>d.actual[actualKey(date,p,i,s)]??null)}))}}})))setMessage('Séance enregistrée pour '+people[p]+' !');
 }
 function addMeasure(m:Measurement){const ok=commit(d=>({...d,measures:[...d.measures,m]}));if(ok)setMessage('Mensurations enregistrées.');return ok;}
 function exportData(){if(data)downloadBackup(JSON.stringify(data,null,2));}
 async function importData(file:File){
   try{const d=decodeBackup(await file.text());if(!window.confirm('Remplacer les données locales par cette sauvegarde ?'))return;
     try{localStorage.setItem(KEY,JSON.stringify(d));dataRef.current=d;setData(d);setRawBackup(null);setLoadError(false);setMessage('Sauvegarde restaurée.');}
     catch{setMessage('Impossible de restaurer : le stockage local est indisponible.');}
   }catch{setMessage('Sauvegarde invalide ou illisible. Aucune donnée n’a été remplacée.');}
 }
 function startTimer(n:number){setRemaining(n);setDeadline(n?Date.now()+n*1000:null);}
 const tick=useCallback(()=>{if(deadline!==null){const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));setRemaining(n);if(!n)setDeadline(null);}},[deadline]);
 // Timer remains active across the five views; wall-clock time is used after backgrounding.
 useEffect(()=>{if(deadline===null)return;tick();const id=window.setInterval(tick,250);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};},[deadline,tick]);
 return <><header><div className="topline"><div className="tag">DUO / 2027</div><small>v0.4</small></div><h1>Un jour à la fois.</h1></header>
 {update&&<aside className="status">Une mise à jour est prête. <button onClick={()=>window.location.reload()}>Recharger</button></aside>}
 {loadError?<main><section className="error"><h2>Sauvegarde inaccessible</h2><p>Vos données n’ont pas été écrasées. Exportez la copie brute si elle est accessible, ou restaurez votre sauvegarde JSON valide.</p>{rawBackup!==null&&<button onClick={()=>downloadBackup(rawBackup,'duo-sauvegarde-brute.json')}>Exporter la copie brute</button>}<label>Restaurer une sauvegarde JSON<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void importData(f);e.target.value='';}}/></label></section>{message&&<p role="status">{message}</p>}</main>:!data?<main><section>Chargement de vos données locales…</section></main>:<>
 <nav aria-label="Navigation principale">{tabs.map(([v,l])=><button key={v} aria-current={page===v?'page':undefined} className={page===v?'active':''} onClick={()=>go(v)}>{l}</button>)}</nav>
 {message&&<p role="status" className={'status '+(/invalid|Impossible|Entrer/.test(message)?'error':'success')}>{message}</p>}
 <main>{detail?<ExerciseDetails name={detail} onBack={()=>{setDetail(null);}}/>:page==='today'?<><Workout {...{day,date,profile,data,feels}} onDay={selectDay} onProfile={setProfile} onCheck={toggle} onActual={record} onFeel={(p,v)=>setFeels(f=>({...f,[p]:v}))} onFinish={finish} onDetail={openDetail}/><RestTimer remaining={remaining} onStart={startTimer}/><p className="muted">Si douleur articulaire nette, arrêter l’exercice. Ne pas s’entraîner à travers une douleur qui augmente.</p></>:page==='history'?<History data={data}/>:page==='measure'?<Measurements data={data} onAdd={addMeasure}/>:page==='library'?<><h2>Bibliothèque des exercices</h2><p>Choisissez un mouvement pour voir les consignes et variantes.</p><section className="lib-list">{Object.keys(library).map(n=><button key={n} onClick={()=>openDetail(n)}>{n}</button>)}</section></>:<ProgramInfo onExport={exportData} onImport={importData} offline={offline}/>}</main></>}
 <footer>Données conservées dans ce navigateur. Pas de synchronisation entre appareils dans cette version.</footer></>;
}
