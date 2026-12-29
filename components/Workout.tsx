import type { Day, DuoData, Feel, Person, Profile, ExerciseFeedback } from '../lib/types';
import {actualKey,days,people,sessionKey,targetLabel,types,unit,workout} from '../lib/program';
import {help} from '../lib/help';
import {effectiveWorkout,lastDiscomfort} from '../lib/progression';
import {setStatus,type SetStatus} from '../lib/couple';
import Feedback from './Feedback';
export default function Workout({day,date,profile,data,feels,onDay,onProfile,onCheck,onActual,onFeel,onFinish,onDetail,guided,onGuided,guide,onStatus,onFeedback,onStop}:{
 day:Day;date:string;profile:Profile;data:DuoData;feels:Record<Person,Feel>;
 onDay:(d:Day)=>void;onProfile:(p:Profile)=>void;onCheck:(p:Person,i:number,s:number,v:boolean)=>void;
 onActual:(p:Person,i:number,s:number,value:string)=>void;onFeel:(p:Person,v:Feel)=>void;onFinish:(p:Person)=>void;onDetail:(name:string)=>void;
 guided:boolean;onGuided:(v:boolean)=>void;guide:React.ReactNode;
 onStatus:(p:Person,i:number,s:number,v:SetStatus)=>void;onFeedback:(p:Person,i:number,v:ExerciseFeedback)=>void;onStop:(p:Person,i:number)=>void;
}){
 const profiles:Person[]=profile==='both'?['A','B']:[profile];
 let total=0,done=0;
 for(const p of profiles)effectiveWorkout(data,date,day,p).forEach(([,sets],i)=>{total+=sets;for(let s=0;s<sets;s++)if(data.sessions[sessionKey(date,p,i)]?.[s])done++;});
 return <><section><span className="tag">Semaine type • Fondations</span><h2>{types[day]}</h2><label>Jour<select aria-label="Jour" value={day} onChange={e=>onDay(Number(e.target.value) as Day)}>{days.map((d,i)=><option key={d} value={i}>{d}</option>)}</select></label><p className="muted date">Séance du {date}</p><div className="flex">{([['A','Toi'],['B','Ton épouse'],['both','Ensemble']] as const).map(([v,l])=><button key={v} aria-pressed={profile===v} className={profile===v?'active':''} onClick={()=>onProfile(v)}>{l}</button>)}</div>{profile==='both'&&<div className="flex mode-switch"><button className={guided?'active':''} aria-pressed={guided} onClick={()=>onGuided(true)}>Mode guidé</button><button className={!guided?'active':''} aria-pressed={!guided} onClick={()=>onGuided(false)}>Liste complète</button></div>}<p className="muted">Échauffement 3–5 min : marche douce, épaules, chevilles. Repos 60–90 s entre séries. Mouvement lent et propre.</p><p>{done}/{total} séries cochées</p><div className="progress" role="progressbar" aria-label="Séries cochées" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><i style={{width:total?100*done/total+'%':'0%'}}/></div></section>
 {profile==='both'&&guided?guide:profiles.map(p=><section key={p}><h2 className="section-header">{people[p]}</h2>{data.completed[date+p]&&<p className="status success">Séance déjà enregistrée. Vous pouvez la mettre à jour.</p>}
 {effectiveWorkout(data,date,day,p).map((prescription,i)=>{
 const [name,sets]=prescription,k=sessionKey(date,p,i),feedback=data.exerciseFeedback?.[k]??{},pain=lastDiscomfort(data,p,name,date);
 return <div className="exercise" key={i}><h3>{name}</h3><small>{sets} {sets===1?'série':'séries'} × {targetLabel(prescription)}</small>{pain&&feedback.feel!=='Inconfort'&&<p className="status error">Inconfort signalé précédemment. Ne reprenez pas si le mouvement est douloureux; hausse suspendue.</p>}{help[name]&&<p className="muted">{help[name]}</p>}<button onClick={()=>onDetail(name)}>Technique et variantes</button>
 {Array.from({length:sets},(_,s)=>{const ak=actualKey(date,p,i,s),status=setStatus(data,date,p,i,s);return <div className="set-row" key={s}><label className="set-check"><input type="checkbox" disabled={feedback.feel==='Inconfort'&&status!=='completed'} checked={!!data.sessions[k]?.[s]} onChange={e=>onCheck(p,i,s,e.target.checked)} aria-label={people[p]+' – '+name+' – Série '+(s+1)}/>Série {s+1}</label><label><small>Réalisé ({unit(prescription)})</small><input key={ak} aria-label={people[p]+' – '+name+' – Réalisé, série '+(s+1)} type="number" min={0} max={600} step={1} inputMode="numeric" placeholder="—" value={data.actual[ak]??''} onChange={e=>onActual(p,i,s,e.target.value)}/></label>{status!=='completed'&&<button className="small-button list-skip" onClick={()=>onStatus(p,i,s,status==='skipped'?'pending':'skipped')}>{status==='skipped'?'Passée · annuler':'Passer'}</button>}</div>})}
 <Feedback label={people[p]+' – '+name} value={feedback} onChange={v=>onFeedback(p,i,v)} onStop={()=>onStop(p,i)}/>
 </div>})}<label>Ressenti après la séance<select aria-label={"Ressenti après la séance – "+people[p]} value={feels[p]} onChange={e=>onFeel(p,e.target.value as Feel)}>{['Facile','Adapté','Difficile','Inconfort'].map(f=><option key={f}>{f}</option>)}</select></label><button className="primary" onClick={()=>onFinish(p)}>Terminer la séance</button></section>)}</>;
}
