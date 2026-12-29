'use client';
import {useRef,useState} from 'react';
import type {Day,DuoData,ExerciseFeedback,Feel,Person} from '../lib/types';
import {actualKey,people,sessionKey,targetLabel,unit} from '../lib/program';
import {coupleRounds,persons,progress,resumeIndex,roundDone,setStatus,timedTarget,sessionFeel,type SetStatus} from '../lib/couple';
import {library} from '../lib/library';
import {lastDiscomfort} from '../lib/progression';
import Feedback from './Feedback';
import WorkClock from './WorkClock';
export type GuidedActions={
 onStatus:(p:Person,i:number,s:number,status:SetStatus)=>void;
 onActual:(p:Person,i:number,s:number,v:string)=>void;
 onFeedback:(p:Person,i:number,v:ExerciseFeedback)=>void;
 onStop:(p:Person,i:number)=>void;
 onFeel:(p:Person,v:Feel)=>void;
 onFinish:(p:Person|'both')=>void;
};
export default function GuidedWorkout({day,date,data,actions,rest}:{day:Day;date:string;data:DuoData;actions:GuidedActions;rest:React.ReactNode}){
 const rounds=coupleRounds(day,data,date);
 const [position,setPosition]=useState(()=>resumeIndex(data,date,rounds));
 const [showOverview,setShowOverview]=useState(false);
 const guideRef=useRef<HTMLElement>(null);
 const current=rounds[position],completed=rounds.filter(r=>roundDone(data,date,r)).length;
 const stepCount=rounds[rounds.length-1].block+1;
 const move=(index:number)=>{setPosition(Math.min(rounds.length,Math.max(0,index)));setShowOverview(false);requestAnimationFrame(()=>guideRef.current?.scrollIntoView({block:'start'}));};
 return <section ref={guideRef} className="guided" aria-label="Séance guidée ensemble">
 <div className="topline"><span className="tag">Séance en duo</span><button className="small-button" onClick={()=>setShowOverview(!showOverview)} aria-expanded={showOverview}>Plan</button></div>
 <div className="duo-progress">{persons.map(p=>{const {done,skipped,total}=progress(data,date,day,p);return <div key={p}><strong>{people[p]}</strong><b>{done}/{total}</b><small>{skipped?skipped+' passée(s)':'Séries validées'}</small><div className="progress"><i style={{width:100*done/total+'%'}}/></div></div>})}</div>
 {showOverview&&<div className="round-list">{rounds.map((r,i)=><button key={i} className={position===i?'active':''} onClick={()=>move(i)}><span>{r.block+1}.{r.round+1} · {persons.map(p=>r.assigned[p]?.prescription[0]).filter(Boolean).join(' / ')}</span><span>{roundDone(data,date,r)?'✓':'○'}</span></button>)}<button onClick={()=>move(rounds.length)}>Bilan</button></div>}
 {current?<><div className="guided-heading"><div><small>Bloc {current.block+1}/{stepCount} · {completed}/{rounds.length} étapes traitées</small><h2>Série {current.round+1} sur {current.rounds}</h2></div><button className="small-button" onClick={()=>move(rounds.length)}>Bilan</button></div>
 <div className="duo-cards">{persons.map(p=>{
 const e=current.assigned[p],s=current.round;
 if(!e||s>=e.prescription[1])return <article className="person-panel waiting" key={p}><span className="profile-label">{people[p]}</span><h3>Récupération</h3><p className="muted">Aucune série prévue pour toi à cette étape.</p></article>;
 const [name,sets]=e.prescription,k=sessionKey(date,p,e.index),ak=actualKey(date,p,e.index,s),status=setStatus(data,date,p,e.index,s),fb=data.exerciseFeedback?.[k]??{};
 const label=people[p]+' – '+name,blocked=fb.feel==='Inconfort',pain=lastDiscomfort(data,p,name,date);
 return <article key={p+e.index+':'+s} className={'person-panel '+(status==='completed'?'is-complete':status==='skipped'?'is-skipped':'')}>
 <span className="profile-label">{people[p]}</span><h3>{name}</h3><div className="prescription">{targetLabel(e.prescription)}</div><small>Série {s+1}/{sets}</small>{pain&&!blocked&&<p className="status error">Inconfort signalé. Ne reprenez pas si douloureux.</p>}
 <details className="technique"><summary>Technique</summary><p>{library[name]?.[1]}</p><p>{library[name]?.[2]}</p></details>
 <WorkClock label={label} target={timedTarget(e.prescription)} disabled={status!=='pending'||blocked} onRecord={n=>actions.onActual(p,e.index,s,String(n))}/>
 <label><small>Réalisé ({unit(e.prescription)})</small><input type="number" min={0} max={600} step={1} inputMode="numeric" aria-label={label+' – Réalisé, série '+(s+1)} value={data.actual[ak]??''} placeholder="—" onChange={ev=>actions.onActual(p,e.index,s,ev.target.value)}/></label>
 {status==='pending'?<><button className="primary" disabled={blocked} onClick={()=>actions.onStatus(p,e.index,s,'completed')}>Valider série</button><button className="full skip-button" onClick={()=>actions.onStatus(p,e.index,s,'skipped')}>Passer la série</button></>:<><p className={'series-status '+(status==='completed'?'success':'muted')}>{status==='completed'?'✓ Validée':'Série passée'}</p><button className="full" onClick={()=>actions.onStatus(p,e.index,s,'pending')}>Annuler</button></>}
 <Feedback label={label} value={fb} onChange={v=>actions.onFeedback(p,e.index,v)} onStop={()=>actions.onStop(p,e.index)}/>
 </article>})}</div>
 {rest}
 <div className="guided-actions"><button disabled={position===0} onClick={()=>move(position-1)}>← Précédent</button><button className="primary" disabled={!roundDone(data,date,current)} onClick={()=>move(position+1)}>{position===rounds.length-1?'Voir le bilan':'Série suivante →'}</button></div>
 {!roundDone(data,date,current)&&<small className="muted">Validez ou passez chaque série avant de continuer.</small>}
 </>:<><h2>Bilan de la séance</h2><p className="muted">Vérifiez vos résultats et enregistrez chacun votre séance.</p><div className="duo-cards">{persons.map(p=>{const stats=progress(data,date,day,p);return <article key={p} className="person-panel"><span className="profile-label">{people[p]}</span><h3>{stats.done}/{stats.total} validées</h3><p className="muted">{stats.skipped} passée(s) · {stats.pending} à faire</p>{data.completed[date+p]&&<p className="series-status">Séance enregistrée</p>}<label><small>Ressenti global</small><select aria-label={'Ressenti après la séance – '+people[p]} value={sessionFeel(data,date,p)} onChange={e=>actions.onFeel(p,e.target.value as Feel)}>{['Facile','Adapté','Difficile','Inconfort'].map(f=><option key={f}>{f}</option>)}</select></label><button className="primary" onClick={()=>actions.onFinish(p)}>Enregistrer</button></article>})}</div><button className="primary" onClick={()=>actions.onFinish('both')}>Enregistrer les deux séances</button><div className="flex"><button onClick={()=>move(rounds.length-1)}>← Dernière étape</button>{completed<rounds.length&&<button onClick={()=>move(resumeIndex(data,date,rounds))}>Reprendre les séries restantes</button>}</div></>}
 </section>;
}
