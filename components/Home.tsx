import type {DuoData,Person,Page} from '../lib/types';
import {annualDay,dateLabel,sessionState,START,END} from '../lib/calendar';
import {effectiveWorkout,weekday} from '../lib/progression';
import {progress} from '../lib/couple';

import {people as personName} from '../lib/program';
const statusName={none:'À faire',draft:'En cours',complete:'Terminée',partial:'Bilan partiel'};
export function Home({data,date,person,onStart,onTogether,onGo}:{data:DuoData;date:string;person:Person;onStart:()=>void;onTogether:()=>void;onGo:(page:Page)=>void}){
 const a=annualDay(date),state=sessionState(data,date,person),p=progress(data,date,weekday(date),person);
 const count=effectiveWorkout(data,date,weekday(date),person).length;
 const stateText=date<START?'Démarrage le 1er janvier':date>END?'Programme 2027 terminé':statusName[state];
 const action=state==='draft'?'Reprendre ma séance':state==='complete'||state==='partial'?'Consulter ma séance':'Commencer ma séance';
 return <div className="home">
   <div className="home-heading"><p className="eyebrow">{dateLabel(date)}</p><h1>Un jour à la fois.</h1><p className="muted">À votre rythme, ensemble.</p></div>
   <section className="today-card">
     <div className="hero-top"><span className="hero-chip">{a.active?stateText:'Séance de référence'}</span><small>{personName[person]}</small></div>
     <h2>{a.title}</h2>
     <p className="hero-phase">{a.phase}{a.active&&a.cycle>0?' · Semaine '+a.week+'/4':''}</p>
     <div className="hero-stats"><div><strong>{a.duration}</strong><small>Durée indicative</small></div><div><strong>{count}</strong><small>Mouvements</small></div></div>
     {!a.active&&<p className="hero-note">{date<START?'Votre programme annuel commence le 1er janvier 2027. Vous pouvez découvrir une séance de référence.':'Le calendrier annuel reste disponible pour consulter vos séances de 2027.'}</p>}
     {state!=='none'&&<div className="hero-progress"><small>{p.done}/{p.total} séries cochées</small><div className="progress" role="progressbar" aria-label="Ma séance : séries cochées" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done}><i style={{width:p.total?100*p.done/p.total+'%':'0%'}}/></div></div>}
     <button className="hero-primary" onClick={onStart}>{!a.active&&state==='none'?'Découvrir la séance':action}<span aria-hidden="true">→</span></button>
     <button className="hero-secondary" onClick={onTogether}>S’entraîner ensemble</button>
   </section>
   <div className="home-section-heading"><h2>Votre duo aujourd’hui</h2><button className="text-button" onClick={()=>onGo('calendar')}>Calendrier ›</button></div>
   <section className="duo-today" aria-label="État des séances du duo">
    {(['A','B'] as const).map(who=>{const s=sessionState(data,date,who);const v=progress(data,date,weekday(date),who);return <div key={who} className="duo-today-item"><span className={'person-avatar avatar-'+who.toLowerCase()} aria-hidden="true">{who}</span><div><strong>{personName[who]}</strong><small><span className={'dot '+s}/> {statusName[s]}</small></div><div className="duo-today-count"><strong>{v.done}/{v.total}</strong><small>séries</small></div></div>})}
   </section>
   <button className="quick-link" onClick={()=>onGo('dashboard')}><div><strong>Mon évolution</strong><small>Mesures, assiduité et progrès</small></div><span aria-hidden="true">›</span></button>
 </div>;
}
export const moreLinks:[Page,string,string][]=[
 ['history','Historique','Retrouver vos séances enregistrées'],
 ['measure','Mesures','Ajouter un relevé de poids ou de tour de taille'],
 ['progression','Progression','Consulter les adaptations proposées'],
 ['library','Exercices','Technique et variantes des mouvements'],
 ['info','Programme','Calendrier annuel et sauvegardes'],
 ['account','Compte','Connexion, espace DUO et synchronisation'],
];
export function More({onGo}:{onGo:(page:Page)=>void}){
 return <><h1>Plus</h1><div className="more-list">{moreLinks.map(([id,title,description])=><button key={id} className="quick-link" aria-label={title} onClick={()=>onGo(id)}><div><strong>{title}</strong><small>{description}</small></div><span aria-hidden="true">›</span></button>)}</div></>;
}
