'use client';
import {useState} from 'react';
import type {DuoData,Person} from '../lib/types';
import {testMetrics,latestRetest,retestRows,readInitialFile,validRetest,type InitialTest,type Retest,type RetestMetric} from '../lib/assessments';
import {deltaLabel} from '../lib/dashboard';
export default function AssessmentPanel({data,p,today,onInitial,onRetest}:{data:DuoData;p:Person;today:string;onInitial:(tests:Record<Person,InitialTest>)=>boolean;onRetest:(test:Retest)=>boolean}){
 const [date,setDate]=useState(today),[values,setValues]=useState<Partial<Record<RetestMetric,string>>>({}),[note,setNote]=useState(''),[error,setError]=useState(''),[showForm,setShowForm]=useState(false);
 const initial=data.initialTests?.[p],history=retestRows(data,p,today);
 async function load(file:File){try{const initial=readInitialFile(await file.text());if(onInitial(initial))setError('');}catch{setError('Fichier de repères invalide. Utilisez le fichier JSON privé DUO fourni séparément.');}}
 return <>
 <section className="dashboard-section">
 <h3>Repères du test initial</h3>
 {initial?<p className="muted">Test déclaré en {initial.period==='2026-12'?'décembre 2026':initial.period}. Ce sont les valeurs effectivement observées, pas des maxima ni des objectifs à dépasser.</p>:<p className="muted">Les repères initiaux ne sont pas intégrés au site public. Importe le fichier JSON privé pour afficher les données de départ des deux profils.</p>}
 <label className="file-label">Importer les repères initiaux (JSON)<input type="file" accept=".json,application/json" aria-label="Importer les repères initiaux" onChange={e=>{const file=e.target.files?.[0];if(file)void load(file);e.target.value='';}}/></label>
 {error&&<p role="alert" className="status error">{error}</p>}
 {initial&&<div className="baseline-list">{testMetrics.map(m=>{
  const base=initial.values[m.id];if(!base)return null;
  const latest=m.id==='knee'?undefined:latestRetest(data,p,m.id,today),current=m.id==='knee'?undefined:latest?.values[m.id];
  return <div className="baseline-row" key={m.id}><b>{m.label}</b><div className="baseline-values"><div><small>Initial</small><strong>{base.value} {m.unit}</strong></div><div><small>Dernier suivi</small><strong>{current===undefined?'—':current+' '+m.unit}</strong></div><div><small>Écart</small><strong>{current===undefined?'—':deltaLabel(current-base.value,0)+' '+m.unit}</strong></div></div>{base.note&&<small>{base.note}</small>}{m.id==='knee'?<small>Archive uniquement · pas de nouveau test demandé.</small>:latest&&<small>Suivi du {latest.date}{latest.note?' · '+latest.note:''}</small>}</div>;
 })}</div>}
 <p className="muted">Les valeurs ne sont comparables que pour le même mouvement, la même technique et des conditions comparables. Un écart n’est pas une preuve de gain de force ou de perte de force.</p>
 </section>
 <section className="dashboard-section"><h3>Test de suivi facultatif</h3><p>Enregistrez seulement des observations déjà réalisées sans douleur, à effort confortable. Ne cherchez pas un maximum ; laissez vide tout mouvement non réalisé, interrompu ou modifié.</p>
 {!showForm?<button className="primary" onClick={()=>{setShowForm(true);setError('');}}>Saisir un test de suivi</button>:<form onSubmit={e=>{
  e.preventDefault();const numbers:Retest['values']={};
  for(const m of testMetrics)if(m.id!=='knee'&&values[m.id]!==undefined&&values[m.id]!.trim()!=='')numbers[m.id]=Number(values[m.id]);
  const r:Retest={date,p,values:numbers,...(note.trim()?{note:note.trim()}:{})};
  if(!validRetest(r)||date>today){setError('Indiquer au moins une valeur entière valide et une date passée ou aujourd’hui.');return;}
  if(onRetest(r)){setValues({});setNote('');setShowForm(false);setError('');}
 }}>
  <label>Date du test<input aria-label="Date du test" type="date" value={date} max={today} required onChange={e=>setDate(e.target.value)}/></label>
  <div className="retest-grid">{testMetrics.filter(m=>m.id!=='knee').map(m=>{
   const id=m.id as RetestMetric;
   return <label key={id}>{m.label} ({m.unit})<input aria-label={m.label+' ('+m.unit+')'} type="number" inputMode="numeric" min="0" max={m.max} step="1" value={values[id]??''} placeholder="—" onChange={e=>setValues(v=>({...v,[id]:e.target.value}))}/></label>;
  })}</div>
  <label>Note de confort ou technique (facultatif)<textarea rows={2} maxLength={300} value={note} onChange={e=>setNote(e.target.value)}/></label>
  {error&&<p role="alert" className="status error">{error}</p>}
  <button type="submit" className="primary">Enregistrer le test de suivi</button><button className="full" type="button" onClick={()=>{setShowForm(false);setError('');}}>Annuler</button>
 </form>}
 </section>
 <section className="dashboard-section"><h3>Historique des tests</h3>{history.length?history.map(r=><details className="dashboard-details" key={r.date}><summary>{r.date} · {Object.keys(r.values).length} observation(s)</summary><ul>{testMetrics.map(m=>m.id!=='knee'&&r.values[m.id]!==undefined?<li key={m.id}>{m.label} : {r.values[m.id]} {m.unit}</li>:null)}</ul>{r.note&&<p>{r.note}</p>}</details>):<p className="muted">Aucun test de suivi enregistré.</p>}</section>
 </>;
}
