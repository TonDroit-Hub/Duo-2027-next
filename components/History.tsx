import type {DuoData} from '../lib/types';
import {people,types,targetLabel} from '../lib/program';
import {recordedTitle} from '../lib/calendar';
export default function History({data}:{data:DuoData}) {
 const rows=Object.values(data.completed).sort((a,b)=>b.date.localeCompare(a.date));
 return <><h2>Historique des séances</h2>{rows.length?rows.map((r,i)=><div className="card" key={r.date+r.p+i}><b>{r.date} · {people[r.p]}</b><p>{recordedTitle(data,r.date,r.day,r.p)} — {r.done}/{r.total} séries</p><small>{r.feel}</small>{r.actual?.map((a,j)=><div key={j} className="history-exercise"><p>{a.name} : {a.sets.map(v=>v===null?'—':v).join(' / ')}</p>{a.prescribed&&<small>Objectif enregistré : {a.prescribed.sets} × {targetLabel([a.name,a.prescribed.sets,a.prescribed.target])}</small>}{a.completedSets&&<small>{a.completedSets.filter(Boolean).length}/{a.sets.length} validées{a.skipped?.length?' · '+a.skipped.length+' passée(s)':''}</small>}{a.feedback&&(a.feedback.feel||a.feedback.technique)&&<small>{[a.feedback.feel,a.feedback.technique].filter(Boolean).join(' · ')}</small>}</div>)}</div>):<section>Aucune séance terminée pour le moment.</section>}</>;
}
