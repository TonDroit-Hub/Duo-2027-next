'use client';
import {useCallback,useEffect,useState} from 'react';
import type {Day,DuoData,Feel,Measurement,Page,Person,Profile,ExerciseFeedback} from '../lib/types';
import {actualKey,people,weekDate} from '../lib/program';
import {decodeBackup,downloadBackup} from '../lib/storage';
import {library} from '../lib/library';
import Workout from './Workout';
import History from './History';
import Measurements from './Measurements';
import ProgramInfo from './ProgramInfo';
import ExerciseDetails from './ExerciseDetails';
import RestTimer from './RestTimer';
import GuidedWorkout from './GuidedWorkout';
import Progression from './Progression';
import Calendar from './Calendar';
import Account from './Account';
import Dashboard from './Dashboard';
import {Home,More} from './Home';
import TabIcon from './TabIcon';
import {validRetest,type InitialTest,type Retest} from '../lib/assessments';
import {useDuoStore} from '../lib/use-duo-store';
import {freezeWorkout,acceptRecommendation,cancelScheduled,todayKey,validDay,weekday,plusDays} from '../lib/progression';
import {changeSet,stopExercise,saveFeedback,sessionFeel,snapshot,progress,type SetStatus} from '../lib/couple';
const tabs: [Page,string][]=[['home','Accueil'],['today','Séance'],['calendar','Calendrier'],['dashboard','Bilan'],['more','Plus']];

export default function DuoApp(){
 const store=useDuoStore();
 const {data,loadError,rawBackup,member}=store;
 const [message,setMessage]=useState(''),[page,setPage]=useState<Page>('home'),[detail,setDetail]=useState<string|null>(null);
 const [profile,setProfile]=useState<Profile>('A'),[day,setDay]=useState<Day>(0),[date,setDate]=useState('');
 const [measureProfile,setMeasureProfile]=useState<Person>('A');
 const [guided,setGuided]=useState(true);
 const [deadline,setDeadline]=useState<number|null>(null),[remaining,setRemaining]=useState(0);
 const [offline,setOffline]=useState('initialisation…'),[update,setUpdate]=useState(false);
 useEffect(()=>{
   const current=new Date(),d=current.getDay() as Day;setDay(d);setDate(weekDate(d,current));
 },[]);
 useEffect(()=>{if(member){setProfile(member.profile);setMeasureProfile(member.profile);}},[member?.userId,member?.profile]);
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
 function commit(mutate:(d:DuoData)=>DuoData):boolean{
   if(store.commit(mutate)){setMessage('');return true;}
   setMessage('Impossible de sauvegarder. Exportez vos données et vérifiez le stockage du navigateur.');return false;
 }
 function go(p:Page){setPage(p);setDetail(null);setMessage('');window.scrollTo(0,0);}
 function selectDate(d:string){if(!validDay(d))return;setDay(weekday(d));setDate(d);setMessage('');}
 function selectDay(d:Day){selectDate(plusDays(date,d-weekday(date)));}
 function openDate(d:string){selectDate(d);go('today');}
 function startToday(p:Profile){setProfile(p);if(p==='both')setGuided(true);openDate(todayKey());}
 function openDetail(name:string){setDetail(name);window.scrollTo(0,0);}
 function status(p:Person,i:number,s:number,v:SetStatus){
   commit(d=>changeSet(freezeWorkout(d,date,day,p),date,p,i,s,v));
 }
 function toggle(p:Person,i:number,s:number,v:boolean){status(p,i,s,v?'completed':'pending');}
 function feedback(p:Person,i:number,v:ExerciseFeedback){commit(d=>saveFeedback(freezeWorkout(d,date,day,p),date,p,i,v));}
 function stop(p:Person,i:number){commit(d=>stopExercise(freezeWorkout(d,date,day,p),date,day,p,i));}
 function feel(p:Person,v:Feel){commit(d=>({...freezeWorkout(d,date,day,p),sessionFeels:{...d.sessionFeels,[date+p]:v}}));}
 function record(p:Person,i:number,s:number,value:string){
   const k=actualKey(date,p,i,s),n=Number(value);
   if(value!==''&&(!Number.isInteger(n)||n<0||n>600)){setMessage('Entrer un entier entre 0 et 600.');return;}
   commit(d=>{const actual={...d.actual};if(value==='')delete actual[k];else actual[k]=n;return {...freezeWorkout(d,date,day,p),actual};});
 }
 function finish(p:Person|'both'){
   if(!data)return;
   const who:Person[]=p==='both'?['A','B']:[p];
   if(who.some(id=>progress(data,date,day,id).pending>0)&&!window.confirm('Certaines séries restent à faire. Enregistrer quand même ?'))return;
   if(who.some(id=>data.completed[date+id])&&!window.confirm('Mettre à jour la ou les séances déjà enregistrées ?'))return;
   if(commit(d=>{let fixed=d;for(const id of who)fixed=freezeWorkout(fixed,date,day,id);const completed={...fixed.completed};for(const id of who)completed[date+id]=snapshot(fixed,date,day,id);return {...fixed,completed};})){
      setMessage(p==='both'?'Les deux séances sont enregistrées.':'Séance enregistrée pour '+people[p]+' !');
   }
 }
 function accept(p:Person,name:string,offset:number){
   if(!window.confirm('Appliquer cette modification aux nouvelles séances à partir de demain ? Les séances commencées et historiques ne seront pas modifiées.'))return;
   let applied=false;
   if(commit(d=>{const next=acceptRecommendation(d,p,name,todayKey(),offset);applied=!!next;return next??d;}))setMessage(applied?'Modification programmée pour demain.':'La proposition a changé. Vérifiez le nouvel avis.');
 }
 function cancel(p:Person,name:string,from:string){
   if(!window.confirm('Annuler cette modification future ? Les séances déjà commencées restent inchangées.'))return;
   let cancelled=false;
   if(commit(d=>{const next=cancelScheduled(d,p,name,from,todayKey());cancelled=!!next;return next??d;}))setMessage(cancelled?'Modification planifiée annulée.':'La modification ne peut plus être annulée.');
 }
 function addMeasure(m:Measurement){const ok=commit(d=>({...d,measures:[...d.measures,m]}));if(ok)setMessage('Mensurations enregistrées.');return ok;}
 function saveInitial(tests:Record<Person,InitialTest>){
   if(data?.initialTests&&Object.keys(data.initialTests).length&&!window.confirm('Remplacer les repères initiaux déjà importés ? Les séances et tests de suivi restent inchangés.'))return false;
   const ok=commit(d=>({...d,initialTests:{...d.initialTests,...tests}}));if(ok)setMessage('Repères initiaux importés.');return ok;
 }
 function saveRetest(r:Retest){
   if(!validRetest(r)||r.date>todayKey())return false;
   const key=r.date+r.p;
   if(data?.retests?.[key]&&!window.confirm('Ajouter ou mettre à jour les observations de ce profil à cette date ? Les autres valeurs sont conservées.'))return false;
   const ok=commit(d=>({...d,retests:{...d.retests,[key]:{...d.retests?.[key],...r,values:{...d.retests?.[key]?.values,...r.values}}}}));if(ok)setMessage('Test de suivi enregistré.');return ok;
 }
 function exportData(){if(data)downloadBackup(JSON.stringify(data,null,2));}
 async function importData(file:File){
   try{const d=decodeBackup(await file.text());if(!window.confirm('Remplacer les données locales par cette sauvegarde ?'))return;
     if(store.restore(d))setMessage('Sauvegarde restaurée.');else setMessage('Impossible de restaurer : import réservé au mode local ou stockage indisponible.');
   }catch{setMessage('Sauvegarde invalide ou illisible. Aucune donnée n’a été remplacée.');}
 }
 function startTimer(n:number){setRemaining(n);setDeadline(n?Date.now()+n*1000:null);}
 function pauseTimer(){if(deadline!==null){setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)));setDeadline(null);}else if(remaining>0)setDeadline(Date.now()+remaining*1000);}
 const rest=<RestTimer remaining={remaining} onStart={startTimer} running={deadline!==null} onPause={pauseTimer}/>;
 const actions={onStatus:status,onActual:record,onFeedback:feedback,onStop:stop,onFeel:feel,onFinish:finish};
 const tick=useCallback(()=>{if(deadline!==null){const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));setRemaining(n);if(!n)setDeadline(null);}},[deadline]);
 // Timer remains active across the five views; wall-clock time is used after backgrounding.
 useEffect(()=>{if(deadline===null)return;tick();const id=window.setInterval(tick,250);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};},[deadline,tick]);
 const activeTab=tabs.some(([p])=>p===page)?page:'more';
 const myProfile=member?.profile??(profile==='both'?'A':profile);
 return <><header className="app-header"><div className="brand"><img src="/icons/icon-192.png" width="48" height="48" alt="" /><div><div className="wordmark">DUO <span>2027</span></div><small>v1.0.1</small></div></div><button className="account-shortcut" onClick={()=>go('account')} aria-label="Ouvrir mon compte"><span className={'connection-dot '+(member&&store.notice==='Synchronisé'?'connected':'')}/><span>{member?'Mon compte':'Mode local'}</span></button></header>
 {member&&<div className="sync-banner"><small>{store.notice}</small><button className="small-button" onClick={()=>go('account')}>État du duo</button></div>}
 {update&&<aside className="status">Une mise à jour est prête. <button onClick={()=>window.location.reload()}>Recharger</button></aside>}
 {loadError?<main><section className="error"><h2>Sauvegarde inaccessible</h2><p>Vos données n’ont pas été écrasées. Exportez la copie brute si elle est accessible, ou restaurez votre sauvegarde JSON valide.</p>{rawBackup!==null&&<button onClick={()=>downloadBackup(rawBackup,'duo-sauvegarde-brute.json')}>Exporter la copie brute</button>}<button onClick={store.recoverLocal}>Revenir au mode local</button><label>Restaurer une sauvegarde JSON<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void importData(f);e.target.value='';}}/></label></section>{message&&<p role="status">{message}</p>}</main>:!data?<main><section>Chargement de vos données locales…</section></main>:<>
 <nav aria-label="Navigation principale">{tabs.map(([v,l])=><button key={v} aria-current={activeTab===v?'page':undefined} className={activeTab===v?'active':''} onClick={()=>go(v)}><TabIcon page={v}/><span>{l}</span></button>)}</nav>
 {message&&<p role="status" className={'status '+(/invalid|Impossible|Entrer/.test(message)?'error':'success')}>{message}</p>}
 <main>{detail?<ExerciseDetails name={detail} onBack={()=>{setDetail(null);}}/>:page==='home'?<Home data={data} date={todayKey()} person={myProfile} onStart={()=>startToday(myProfile)} onTogether={()=>startToday('both')} onGo={go}/>:page==='more'?<More onGo={go}/>:page==='today'?<><Workout {...{day,date,profile,data}} feels={{A:sessionFeel(data,date,'A'),B:sessionFeel(data,date,'B')}} onDay={selectDay} onDate={selectDate} onProfile={setProfile} onCheck={toggle} onActual={record} onFeel={feel} onFinish={finish} onDetail={openDetail} guided={guided} onGuided={setGuided} onStatus={status} onFeedback={feedback} onStop={stop} guide={<GuidedWorkout key={date} {...{day,date,data,actions,rest}}/>}/>{!(profile==='both'&&guided)&&rest}<p className="muted">Si douleur articulaire nette, arrêter l’exercice. Ne pas s’entraîner à travers une douleur qui augmente.</p></>:page==='calendar'?<Calendar data={data} date={date} onOpen={openDate} onMeasure={()=>go('measure')}/>:page==='dashboard'?<Dashboard data={data} defaultPerson={profile==='both'?(member?.profile??'A'):profile} onMeasure={p=>{setMeasureProfile(p);go('measure');}} onProgression={()=>go('progression')} onInitial={saveInitial} onRetest={saveRetest}/>:page==='history'?<History data={data}/>:page==='measure'?<Measurements data={data} onAdd={addMeasure} initialPerson={measureProfile}/>:page==='progression'?<Progression data={data} onAccept={accept} onCancel={cancel}/>:page==='account'?<Account store={store}/>:page==='library'?<><h2>Bibliothèque des exercices</h2><p>Choisissez un mouvement pour voir les consignes et variantes.</p><section className="lib-list">{Object.keys(library).map(n=><button key={n} onClick={()=>openDetail(n)}>{n}</button>)}</section></>:<ProgramInfo onExport={exportData} onImport={importData} offline={offline} connected={!!member}/>}</main></>}
 <footer>{member?'Espace DUO privé · copie locale et synchronisation Supabase.':'Mode local · aucune donnée transmise à Supabase.'}</footer></>;
}
