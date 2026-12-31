'use client';
import {useState} from 'react';
import type {DuoData,Person} from '../lib/types';
import {people} from '../lib/program';
import {annualDay,dateLabel,dateOf,monthLength,monthNames,phaseGoals,sessionState,START,END} from '../lib/calendar';
import {todayKey,weekday} from '../lib/progression';
const persons=['A','B'] as const;
const stateLabel={complete:'complète',partial:'partielle',draft:'commencée',none:'non enregistrée'};
function clamp(date:string){return date<START?START:date>END?END:date;}
export default function Calendar({data,date,onOpen,onMeasure}:{data:DuoData;date:string;onOpen:(date:string)=>void;onMeasure:()=>void}){
 const [selected,setSelected]=useState(clamp(date||todayKey()));
 const month=Number(selected.slice(5,7))-1,today=todayKey(),a=annualDay(selected);
 const dates=Array.from({length:monthLength(month)},(_,i)=>dateOf(month,i+1));
 const padding=(weekday(dates[0])+6)%7;
 function change(m:number){if(m>=0&&m<12)setSelected(dateOf(m,1));}
 const counts=(p:Person)=>dates.filter(d=>['complete','partial'].includes(sessionState(data,d,p))).length;
 return <><h2>Calendrier 2027</h2><section className="calendar-section">
 <div className="calendar-heading"><button aria-label="Mois précédent" disabled={month===0} onClick={()=>change(month-1)}>‹</button><h3>{monthNames[month]} 2027</h3><button aria-label="Mois suivant" disabled={month===11} onClick={()=>change(month+1)}>›</button></div>
 <div className="topline"><span className="tag">{a.phase}</span><button className="small-button" onClick={()=>setSelected(clamp(today))}>{today<START?'Début 2027':today>END?'Fin 2027':'Aujourd’hui'}</button></div>
 <div className="calendar-grid">{['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(d=><small className="calendar-weekday" key={d}>{d}</small>)}
 {Array.from({length:padding},(_,i)=><span key={'blank'+i}/>)}
 {dates.map(d=>{const meta=annualDay(d);return <button key={d} className={'calendar-day '+meta.kind+(meta.light?' deload':'')+(d===selected?' chosen':'')} aria-label={d+' – '+meta.title+' – '+persons.map(p=>people[p]+' : '+stateLabel[sessionState(data,d,p)]).join(', ')} aria-pressed={d===selected} aria-current={d===today?'date':undefined} onClick={()=>setSelected(d)}><span>{Number(d.slice(-2))}</span><span className="calendar-dots" aria-hidden="true">{persons.map(p=><i key={p} className={'dot '+sessionState(data,d,p)}/>)}</span></button>;})}</div>
 <div className="calendar-legend"><span><i className="dot complete"/> Complète</span><span><i className="dot partial"/> Partielle</span><span><i className="dot draft"/> Commencée</span><span><i className="dot none"/> Non enregistrée</span></div><small>Deux points par jour : Monsieur, puis Madame. Contour pointillé : semaine allégée.</small>
 <div className="duo-progress">{persons.map(p=><div key={p}><small>{people[p]}</small><b>{counts(p)}</b><small>séance(s) enregistrée(s) ce mois</small></div>)}</div>
 </section><section><span className="tag">{dateLabel(selected)}</span><h2>{a.title}</h2><p>{a.cycle===0?'Jours de démarrage':`Cycle ${a.cycle} · semaine ${a.week}/4`}{a.light?' · récupération active':''} · {a.duration}</p><p className="muted">{phaseGoals[a.phaseIndex]}</p>
 {persons.map(p=><p key={p}><b>{people[p]} :</b> {stateLabel[sessionState(data,selected,p)]}</p>)}
 {a.checkIn&&<div className="status"><b>Bilan mensuel facultatif</b><p>Faire le point sur vos mesures, votre confort et votre régularité.</p><button onClick={onMeasure}>Ouvrir Mesures</button></div>}
 <button className="primary" onClick={()=>onOpen(selected)}>Ouvrir la séance</button></section>
 <p className="muted">Les journées non enregistrées ne sont pas des échecs. Reprenez à votre rythme, sans cumuler les séances manquées.</p></>;
}
