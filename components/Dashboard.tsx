'use client';
import {useState} from 'react';
import type {DuoData,Person} from '../lib/types';
import {people} from '../lib/program';
import {todayKey} from '../lib/progression';
import {bounds,calendarWeek,calendarMonth,sessionSummary,measurementPoints,performancePoints,pointSummary,strengthNames,numberLabel,deltaLabel,type Period,type Range,type Point} from '../lib/dashboard';
import type {InitialTest,Retest} from '../lib/assessments';
import TrendChart from './TrendChart';
import AssessmentPanel from './AssessmentPanel';
const periods:Record<Period,string>={'7':'7 jours','30':'30 jours','90':'90 jours','2027':'2027'};
const modes=[['overview','Synthèse'],['body','Mesures'],['strength','Exercices'],['tests','Tests']] as const;
type Mode=typeof modes[number][0];
function RangeLabel({range}:{range:Range}){return <small className="dashboard-range">{range.from>range.to?'Le programme 2027 n’a pas encore commencé.':range.from+' → '+range.to}</small>;}
function CardStat({label,value,detail}:{label:string;value:string|number;detail?:string}){return <div className="dash-stat"><small>{label}</small><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>;}
function PeriodReport({data,p,label,range}:{data:DuoData;p:Person;label:string;range:Range}){
 const s=sessionSummary(data,p,range);
 return <section className="dashboard-section period-report"><div className="topline"><h3>{label}</h3><small>{s.count} bilan(s)</small></div><RangeLabel range={range}/>
 <div className="period-metrics"><span>{s.full} complète(s)</span><span>{s.partial} partielle(s)</span><span>{s.validated} séries validées</span></div>
 {s.discomfort>0?<p className="status">Inconfort signalé sur {s.discomfort} jour(s). Ne forcez pas un mouvement douloureux.</p>:s.count===0?<p className="muted">Aucun bilan enregistré. Commencez à votre rythme.</p>:<p className="muted">{s.drafts? s.drafts+' séance(s) commencée(s) sans bilan enregistré. ':''}Poursuivre selon le ressenti et les recommandations individuelles.</p>}
 </section>;
}
function ChartCard({label,points,unit,detail,best=false}:{label:string;points:Point[];unit:string;detail:string;best?:boolean}){
 const s=pointSummary(points);
 return <section className="dashboard-section metric-chart"><h3>{label}</h3>
 <div className="chart-heading"><div><small>Dernier relevé de la période</small><strong>{s.last?numberLabel(s.last.value)+' '+unit:'—'}</strong>{s.last&&<small>{s.last.date}</small>}</div>
 <div><small>{best?'Meilleure série':'Écart sur la période'}</small><b>{best?(s.best===null?'—':numberLabel(s.best)+' '+unit):(s.change===null?'—':deltaLabel(s.change)+' '+unit)}</b>{!best&&s.change===null&&<small>2 dates nécessaires</small>}</div></div>
 <TrendChart points={points} unit={unit} label={label}/><p className="muted chart-note">{detail}</p></section>;
}
export default function Dashboard({data,defaultPerson,onMeasure,onProgression,onInitial,onRetest}:{data:DuoData;defaultPerson:Person;onMeasure:(p:Person)=>void;onProgression:()=>void;onInitial:(tests:Record<Person,InitialTest>)=>boolean;onRetest:(test:Retest)=>boolean}){
 const [p,setP]=useState(defaultPerson),[period,setPeriod]=useState<Period>('30'),[mode,setMode]=useState<Mode>('overview'),[selected,setSelected]=useState('');
 const today=todayKey(),range=bounds(period,today),s=sessionSummary(data,p,range),names=strengthNames(p),name=names.includes(selected)?selected:names[0];
 const weights=measurementPoints(data,p,'w',range),waists=measurementPoints(data,p,'waist',range);
 const performance=performancePoints(data,p,name,range);
 const lastWeight=measurementPoints(data,p,'w',{from:'1900-01-01',to:today}).at(-1);
 const lastWaist=measurementPoints(data,p,'waist',{from:'1900-01-01',to:today}).at(-1);
 return <div className="dashboard"><h2>Tableau de bord</h2>
 <section className="dashboard-section dashboard-controls"><div className="flex mode-switch" aria-label="Profil du tableau de bord">{(['A','B'] as const).map(id=><button className={p===id?'active':''} aria-pressed={p===id} key={id} onClick={()=>{setP(id);setSelected('');}}>{people[id]}</button>)}</div>
 <div className="dash-tabs" aria-label="Rubriques du bilan">{modes.map(([id,label])=><button key={id} className={mode===id?'active':''} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}</div>
 {mode!=='tests'&&<><div className="dash-period" aria-label="Période du bilan">{Object.entries(periods).map(([id,label])=><button key={id} aria-pressed={period===id} className={period===id?'active':''} onClick={()=>setPeriod(id as Period)}>{label}</button>)}</div><RangeLabel range={range}/></>}
 </section>
 {mode==='overview'&&<>
 <section className="dashboard-section overview-stats"><h3>Activité enregistrée</h3>
 <div className="dash-stat-grid"><CardStat label="Bilans" value={s.count} detail={s.full+' complets · '+s.partial+' partiels'}/><CardStat label="Séries validées" value={s.validated} detail={'sur '+s.prescribed+' prescrites dans les bilans'}/><CardStat label="Séances commencées" value={s.drafts} detail="sans bilan enregistré"/><CardStat label="Jours avec inconfort" value={s.discomfort} detail={s.feedbackDays?s.feedbackDays+' jour(s) avec ressenti':'Aucun ressenti renseigné'}/></div>
 <div className="attendance"><small>Assiduité au programme 2027 · hors récupération</small><strong>{s.scheduled?s.registered+' / '+s.scheduled+' jours':'—'}</strong>{s.scheduled>0&&<div className="progress" role="progressbar" aria-label="Jours prévus avec bilan enregistré" aria-valuemin={0} aria-valuemax={s.scheduled} aria-valuenow={s.registered}><i style={{width:100*s.registered/s.scheduled+'%'}}/></div>}<p className="muted">Jours prévus jusqu’à aujourd’hui comportant un bilan, même partiel. Les récupérations ne sont pas exigées. Une absence de signal d’inconfort ne garantit pas l’absence de gêne.</p></div>
 </section>
 <section className="dashboard-section"><h3>Dernières mesures</h3><div className="dash-stat-grid"><CardStat label="Poids" value={lastWeight?numberLabel(lastWeight.value)+' kg':'—'} detail={lastWeight?.date}/><CardStat label="Tour de taille" value={lastWaist?numberLabel(lastWaist.value)+' cm':'—'} detail={lastWaist?.date}/></div><button className="full" onClick={()=>setMode('body')}>Voir les courbes de mensurations</button></section>
 <PeriodReport data={data} p={p} label="Bilan de la semaine" range={calendarWeek(today)}/>
 <PeriodReport data={data} p={p} label="Bilan du mois" range={calendarMonth(today)}/>
 <button className="full" onClick={onProgression}>Voir les recommandations de progression</button>
 </>}
 {mode==='body'&&<>
 <ChartCard label="Poids" points={weights} unit="kg" detail="Dernière valeur valide par date. Les fluctuations ne permettent pas à elles seules de conclure à une variation de masse grasse."/>
 <ChartCard label="Tour de taille" points={waists} unit="cm" detail="Dernière valeur valide par date, sans interpolation des jours non mesurés."/>
 <button className="primary" onClick={()=>onMeasure(p)}>Enregistrer mes mensurations</button>
 </>}
 {mode==='strength'&&<>
 <section className="dashboard-section"><label>Exercice suivi<select aria-label="Exercice suivi" value={name} onChange={e=>setSelected(e.target.value)}>{names.map(n=><option key={n}>{n}</option>)}</select></label><p className="muted">Chaque point représente la meilleure série chiffrée et validée dans le bilan de ce jour, pour cette variante exacte. Il ne s’agit pas d’un test de force maximale.</p></section>
 <ChartCard label={name} points={performance.points} unit={performance.unit} best detail={performance.ignored?performance.ignored+' bilan(s) sans série chiffrée explicitement validée ou comparable. Les variantes sont distinctes.':'Seules les séries validées et chiffrées sont prises en compte. Les variantes sont distinctes.'}/>
 <button className="full" onClick={onProgression}>Consulter la progression individuelle</button>
 </>}
 {mode==='tests'&&<AssessmentPanel key={p} {...{data,p,today,onInitial,onRetest}}/>}
 </div>;
}
