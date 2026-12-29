import type { DuoData } from './types';
export const KEY = 'duo2027-v1';
export const emptyData = (): DuoData => ({ sessions:{}, measures:[], actual:{}, completed:{} });
const object = (x:unknown): x is Record<string,unknown> => x !== null && typeof x === 'object' && !Array.isArray(x);
const person = (x:unknown) => x==='A'||x==='B';
const date = (x:unknown) => typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const integer = (x:unknown, min=0,max=600) => typeof x==='number' && Number.isInteger(x) && x>=min && x<=max;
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
  return {...d, actual, completed} as DuoData;
}
export function downloadBackup(raw:string,filename='duo-sauvegarde.json') {
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
