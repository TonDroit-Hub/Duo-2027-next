'use client';
import {useState} from 'react';
import type {DuoData,Person} from '../lib/types';
import {people,targetLabel} from '../lib/program';
import {recommendation,variants,descriptions,todayKey,type RecommendationKind} from '../lib/progression';
const labels:Record<RecommendationKind,string>={increase:'Progression possible',reduce:'Allègement proposé',hold:'Maintien',observe:'À observer',review:'À réévaluer',manual:'Progression manuelle',scheduled:'Modification planifiée'};
const order:Record<RecommendationKind,number>={review:0,reduce:1,increase:2,scheduled:3,hold:4,observe:5,manual:6};
export default function Progression({data,onAccept,onCancel}:{data:DuoData;onAccept:(p:Person,name:string,offset:number)=>void;onCancel:(p:Person,name:string,from:string)=>void}){
 const [p,setP]=useState<Person>('A'),[onlyActions,setOnlyActions]=useState(false),today=todayKey();
 const recommendations=variants(p).map(name=>recommendation(data,p,name,today)).sort((a,b)=>order[a.kind]-order[b.kind]);
 const actions=recommendations.filter(r=>['increase','reduce','review','scheduled'].includes(r.kind));
 return <><h2>Progression individuelle</h2><section className="progression-overview"><div className="flex mode-switch">{(['A','B'] as const).map(id=><button className={p===id?'active':''} aria-pressed={p===id} key={id} onClick={()=>setP(id)}>{people[id]}</button>)}</div>
 <p>Chaque proposition repose sur les séances de ce profil. Aucune hausse ne s’applique sans votre accord.</p>
 <div className="progression-counts"><div><strong>{actions.length}</strong><small>À examiner</small></div><div><strong>{recommendations.filter(r=>r.kind==='hold').length}</strong><small>À maintenir</small></div></div>
 <label className="set-check"><input type="checkbox" checked={onlyActions} onChange={e=>setOnlyActions(e.target.checked)}/>Afficher uniquement ce qui demande une décision</label>
 <p className="muted">Les propositions prennent effet au plus tôt demain. Les séances déjà commencées restent inchangées.</p></section>
 {(onlyActions?actions:recommendations).map(r=><section className={'progression-card '+r.kind} key={r.name} aria-label={r.name}>
 <div className="topline"><span className={'decision '+r.kind}>{labels[r.kind]}</span>{r.currentOffset!==0&&<small>Adapté</small>}</div><h3>{r.name}</h3>
 <small>Objectif actuel (semaine normale)</small><div className="target-summary">{descriptions(p,r.name,r.currentOffset).join(' · ')}</div>
 <p>{r.reason}</p>
 {r.nextOffset!==undefined&&<><div className="next-target"><small>Objectif proposé pour les prochaines séances</small><strong>{descriptions(p,r.name,r.nextOffset).join(' · ')}</strong></div><button className="primary" onClick={()=>onAccept(p,r.name,r.nextOffset!)}>Confirmer {r.kind==='increase'?'la progression':'l’allègement'}</button></>}
 {r.scheduled&&<><div className="next-target"><small>{r.kind==='review'&&r.scheduled.reason==='increase'?'Hausse suspendue · initialement prévue le ':'Prévu à partir du '}{r.scheduled.from}</small><strong>{descriptions(p,r.name,r.scheduled.offset).join(' · ')}</strong></div><button className="full" onClick={()=>onCancel(p,r.name,r.scheduled!.from)}>Annuler la modification planifiée</button></>}
 {r.evidence.length>0&&<details className="progression-evidence"><summary>Voir les séances prises en compte</summary>{r.evidence.map(e=><div className="evidence-row" key={e.date}><strong>{e.date}</strong><small>Objectif : {e.prescription?e.prescription[1]+' × '+targetLabel(e.prescription):'non disponible'}</small><small>Réalisé : {e.entry.sets.map(v=>v??'—').join(' / ')}</small><small>{e.entry.completedSets?e.entry.completedSets.filter(Boolean).length+' série(s) validée(s) · ':''}{[e.entry.feedback?.feel,e.entry.feedback?.technique].filter(Boolean).join(' · ')||'Ressenti / technique non renseignés'}</small></div>)}</details>}
 </section>)}
 {onlyActions&&!actions.length&&<section>Aucune modification n’est à examiner pour le moment.</section>}
 <section><h3>Comment DUO décide</h3><ul><li>Deux séances récentes (28 jours), hors semaine allégée, faciles et propres, avec toutes les séries validées et l’objectif haut atteint, sont nécessaires avant une hausse.</li><li>Une difficulté élevée ou une technique à améliorer peut justifier un allègement.</li><li>Un inconfort impose une réévaluation, jamais une hausse.</li><li>Le moteur fait varier une seule chose : les répétitions ou la durée. Il ne change ni le nombre de séries ni la variante.</li></ul><p className="muted">Ce sont des règles prudentes de suivi, non un diagnostic. Ne forcez pas un mouvement douloureux.</p></section></>;
}
