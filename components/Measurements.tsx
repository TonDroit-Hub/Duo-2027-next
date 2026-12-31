'use client';
import {useState} from 'react';
import type {DuoData, Measurement, Person} from '../lib/types';
import {people,localDate} from '../lib/program';
export default function Measurements({data,onAdd,initialPerson='A'}:{data:DuoData;onAdd:(m:Measurement)=>boolean;initialPerson?:Person}){
 const [p,setP]=useState<Person>(initialPerson),[w,setW]=useState(''),[waist,setWaist]=useState('');
 return <><h2>Suivi des mensurations</h2><section><form onSubmit={e=>{e.preventDefault();if(!w&&!waist){window.alert('Indiquer au moins une mesure.');return;}if(onAdd({p,w,waist,date:localDate(new Date())})){setW('');setWaist('');}}}><label>Profil<select aria-label="Profil" value={p} onChange={e=>setP(e.target.value as Person)}><option value="A">{people.A}</option><option value="B">{people.B}</option></select></label><label>Poids (kg)<input type="number" value={w} onChange={e=>setW(e.target.value)} step="0.1" min="20" max="300" inputMode="decimal"/></label><label>Tour de taille (cm)<input type="number" value={waist} onChange={e=>setWaist(e.target.value)} step="0.1" min="30" max="250" inputMode="decimal"/></label><button type="submit" className="primary">Enregistrer</button></form></section>{data.measures.slice().reverse().map((m,i)=><div className="card" key={i}>{m.date} · {people[m.p]}<p>{m.w?m.w+' kg':''}{m.w&&m.waist?' / ':''}{m.waist?m.waist+' cm':''}</p></div>)}</>;
}
