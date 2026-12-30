import type { DuoData, Prescription } from './types';
import { eligible,validDay,weekday,variants,adjusted } from './progression.ts';
import {annualWorkout,inYear,SCHEDULE} from './calendar.ts';
import {validInitial,validRetest} from './assessments.ts';
import { workout } from './program.ts';
export const KEY = 'duo2027-v1';
export const emptyData = (): DuoData => ({ sessions:{}, measures:[], actual:{}, completed:{} });
const object = (x:unknown): x is Record<string,unknown> => x !== null && typeof x === 'object' && !Array.isArray(x);
const person = (x:unknown) => x==='A'||x==='B';
const date = (x:unknown) => typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const integer = (x:unknown, min=0,max=600) => typeof x==='number' && Number.isInteger(x) && x>=min && x<=max;
const feels=['Facile','Adapté','Difficile','Inconfort'];
const validFeel=(x:unknown)=>typeof x==='string'&&feels.includes(x);
const feedback=(x:unknown)=>object(x)&&(x.feel===undefined||validFeel(x.feel))&&(x.technique===undefined||x.technique==='Propre'||x.technique==='À améliorer');
const allowedCache=new Map<string,Set<number|string>>();
const measurement = (x:unknown) => typeof x==='string' || (typeof x==='number' && Number.isFinite(x));
/** Never rewrite an unreadable backup, or silently remove older records. */
export function decodeBackup(raw:string): DuoData {
  const d:unknown = JSON.parse(raw);
  if(!object(d) || !object(d.sessions) || !Array.isArray(d.measures)) throw new Error('Format DUO non reconnu.');
  const actual = d.actual ?? {};
  const completed = d.completed ?? {};
  if(!object(actual)||!object(completed)) throw new Error('Performances ou historique invalides.');
  if(!Object.values(d.sessions).every(v=>Array.isArray(v)&&v.every(x=>x===null||typeof x==='boolean'))) throw new Error('Séries invalides.');
  if(!Object.values(actual).every(v=>integer(v))) throw new Error('Résultats de séries invalides.');
  if(!d.measures.every(m=>object(m)&&person(m.p)&&date(m.date)&&measurement(m.w)&&measurement(m.waist))) throw new Error('Mensurations invalides.');
  if(!Object.values(completed).every(r=>object(r)&&person(r.p)&&date(r.date)&&integer(r.day,0,6)&&typeof r.feel==='string'&&integer(r.done)&&integer(r.total)&&Number(r.done)<=Number(r.total)&&
    (r.actual===undefined||(Array.isArray(r.actual)&&r.actual.every(a=>object(a)&&typeof a.name==='string'&&Array.isArray(a.sets)&&a.sets.every(v=>v===null||integer(v))))))) throw new Error('Historique invalide.');
  if(d.skipped!==undefined&&(!object(d.skipped)||!Object.values(d.skipped).every(v=>v===true)))throw new Error('Séries passées invalides.');
  if(d.exerciseFeedback!==undefined&&(!object(d.exerciseFeedback)||!Object.values(d.exerciseFeedback).every(feedback)))throw new Error('Ressentis invalides.');
  if(d.sessionFeels!==undefined&&(!object(d.sessionFeels)||!Object.values(d.sessionFeels).every(validFeel)))throw new Error('Bilans invalides.');
  for(const r of Object.values(completed)){
    if(!object(r)||!Array.isArray(r.actual))continue;
    if(!r.actual.every(a=>object(a)&&(a.feedback===undefined||feedback(a.feedback))&&(a.skipped===undefined||(Array.isArray(a.skipped)&&a.skipped.every(i=>integer(i,0,599))))&&(a.completedSets===undefined||(Array.isArray(a.completedSets)&&a.completedSets.every(v=>typeof v==='boolean')))))throw new Error('Détails de séance invalides.');
  }
  if(d.progressionChanges!==undefined){
    if(!Array.isArray(d.progressionChanges)||!d.progressionChanges.every(c=>object(c)&&person(c.p)&&typeof c.name==='string'&&eligible(c.name)&&variants(c.p as 'A'|'B').includes(c.name)&&typeof c.from==='string'&&date(c.from)&&validDay(c.from)&&integer(c.offset,-30,30)&&(c.reason==='increase'||c.reason==='reduce')&&Array.isArray(c.evidence)&&c.evidence.length===(c.reason==='increase'?2:1)&&new Set(c.evidence).size===c.evidence.length&&c.evidence.every(e=>typeof e==='string'&&date(e)&&validDay(e)&&e<(c.from as string))))throw new Error('Progression invalide.');
    const keys=d.progressionChanges.map(c=>c.p+'|'+c.name+'|'+c.from);
    if(new Set(keys).size!==keys.length)throw new Error('Progression dupliquée.');
  }
  const allowed=(base:Prescription,target:unknown,sets:unknown)=>{
    if(sets!==base[1])return false;const key=JSON.stringify(base);
    if(!allowedCache.has(key))allowedCache.set(key,new Set([base[2],...Array.from({length:61},(_,i)=>adjusted(base,i-30)[2])]));
    return allowedCache.get(key)!.has(target as number|string);
  };
  const schedule=d.schedule??{};
  if(!object(schedule)||!Object.entries(schedule).every(([key,v])=>/^2027-\d{2}-\d{2}[AB]$/.test(key)&&validDay(key.slice(0,10))&&inYear(key.slice(0,10))&&v===SCHEDULE&&object(d.prescriptions)&&Array.isArray(d.prescriptions[key])))throw new Error('Calendrier invalide.');
  if(d.prescriptions!==undefined){
    if(!object(d.prescriptions))throw new Error('Prescriptions invalides.');
    for(const [k,list] of Object.entries(d.prescriptions)){
      const m=k.match(/^(\d{4}-\d{2}-\d{2})([AB])$/);
      if(!m||!validDay(m[1])||!Array.isArray(list))throw new Error('Prescription invalide.');
      const base=schedule[k]===SCHEDULE?annualWorkout(m[1],m[2] as 'A'|'B'):workout(weekday(m[1]),m[2] as 'A'|'B');
      if(list.length!==base.length||!list.every((v,i)=>Array.isArray(v)&&v.length===3&&v[0]===base[i][0]&&allowed(base[i],v[2],v[1])))throw new Error('Prescription invalide.');
    }
  }
  for(const r of Object.values(completed)){
    if(!object(r)||!Array.isArray(r.actual))continue;
    const base=schedule[String(r.date)+String(r.p)]===SCHEDULE?annualWorkout(String(r.date),r.p as 'A'|'B'):workout(r.day as 0|1|2|3|4|5|6,r.p as 'A'|'B');
    for(const a of r.actual){
      if(!object(a)||a.prescribed===undefined)continue;
      const original=base.find(x=>x[0]===a.name);
      if(!original||!object(a.prescribed)||!allowed(original,a.prescribed.target,a.prescribed.sets))throw new Error('Objectif historique invalide.');
    }
  }
  if(d.initialTests!==undefined&&(!object(d.initialTests)||!Object.entries(d.initialTests).every(([p,v])=>person(p)&&validInitial(v))))throw new Error('Repères initiaux invalides.');
  if(d.retests!==undefined&&(!object(d.retests)||!Object.entries(d.retests).every(([k,v])=>validRetest(v)&&k===v.date+v.p)))throw new Error('Tests de suivi invalides.');
  return {...d, actual, completed} as DuoData;
}
export function downloadBackup(raw:string,filename='duo-sauvegarde.json') {
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
