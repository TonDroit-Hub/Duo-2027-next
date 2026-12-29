import type {DuoData} from '../lib/types';
import {people,types} from '../lib/program';
export default function History({data}:{data:DuoData}) {
 const rows=Object.values(data.completed).sort((a,b)=>b.date.localeCompare(a.date));
 return <><h2>Historique des séances</h2>{rows.length?rows.map((r,i)=><div className="card" key={r.date+r.p+i}><b>{r.date} · {people[r.p]}</b><p>{types[r.day]} — {r.done}/{r.total} séries</p><small>{r.feel}</small>{r.actual?.map((a,j)=><p key={j}>{a.name} : {a.sets.map(v=>v===null?'—':v).join(' / ')}</p>)}</div>):<section>Aucune séance terminée pour le moment.</section>}</>;
}
