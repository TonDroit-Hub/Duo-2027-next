import type {DuoData,Person} from './types';
import {people} from './program.ts';
import {decodeBackup,emptyData} from './storage.ts';
export type Member={userId:string;duoId:string;profile:Person};
export type Remote={id:string;revision:number;payload:DuoData;updated_at:string};
export type CloudCache={version:1;member:Member;revision:number;base:DuoData;data:DuoData;lastSync?:string};
export const ACTIVE_KEY='duo2027-active-cloud-v1';
export const cacheKey=(m:Member)=>'duo2027-cloud-v1:'+m.userId+':'+m.duoId;
export const sameMember=(a:Member,b:Member)=>a.userId===b.userId&&a.duoId===b.duoId&&a.profile===b.profile;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseMember(value:unknown):Member{
 const m=value as Member;
 if(!m||!uuid.test(m.userId)||!uuid.test(m.duoId)||!['A','B'].includes(m.profile))throw Error('Espace local invalide.');
 return m;
}
export function parseRemote(value:unknown,duoId:string):Remote{
 const r=value as Remote;
 if(!r||r.id!==duoId||!Number.isSafeInteger(r.revision)||r.revision<0||typeof r.updated_at!=='string')throw Error('Réponse Supabase invalide.');
 return {...r,payload:decodeBackup(JSON.stringify(r.payload))};
}
export function parseCache(raw:string,member:Member):CloudCache{
 const c=JSON.parse(raw) as CloudCache;
 if(c?.version!==1||!sameMember(parseMember(c.member),member)||!Number.isSafeInteger(c.revision)||c.revision<0)throw Error('Copie synchronisée invalide.');
 return {...c,base:decodeBackup(JSON.stringify(c.base)),data:decodeBackup(JSON.stringify(c.data))};
}
// Stable comparison independent of PostgreSQL jsonb key order.
export function stable(value:unknown):string{
 if(value===undefined)return 'undefined';
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(v=>v===undefined?'null':stable(v)).join(',')+']';
 return '{'+Object.keys(value).sort().filter(k=>(value as Record<string,unknown>)[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable((value as Record<string,unknown>)[k])).join(',')+'}';
}
const maps=['sessions','actual','completed','skipped','exerciseFeedback','sessionFeels','schedule','prescriptions'] as const;
type Group={entries: {field:string;key:string;value:unknown}[];label:string};
type Groups=Map<string,Group>;
function decompose(d:DuoData):Groups{
 const g:Groups=new Map();
 const add=(id:string,label:string,field:string,key:string,value:unknown)=>{
  if(!g.has(id))g.set(id,{label,entries:[]});
  g.get(id)!.entries.push({field,key,value});
 };
 const person=(p:string)=>p==='A'?people.A:people.B;
 for(const field of maps)for(const [key,value] of Object.entries(d[field]??{})){
  const m=key.match(/^(\d{4}-\d{2}-\d{2})([AB])/);
  if(m)add('session:'+m[1]+m[2],m[1]+' · '+person(m[2])+' (séance)',field,key,value);
  else add('legacy:'+field+':'+key,'Donnée ancienne · '+field+' · '+key,field,key,value);
 }
 // v0.9: follow-up tests are separate atomic records, not part of daily workouts.
 for(const [p,value] of Object.entries(d.initialTests??{}))add('initial:'+p,person(p)+' (repères initiaux)','initialTests',p,value);
 for(const [key,value] of Object.entries(d.retests??{}))add('retest:'+key,value.date+' · '+person(value.p)+' (test de suivi)','retests',key,value);
 // Preserve simultaneous independent profiles/dates; same-day measurement records are treated atomically.
 d.measures.forEach((value,i)=>add('measure:'+value.date+value.p,value.date+' · '+person(value.p)+' (mesures)','measures',String(i),value));
 (d.progressionChanges??[]).forEach((value,i)=>add('progression:'+value.p+':'+value.name,person(value.p)+' · '+value.name+' (progression)','progressionChanges',String(i),value));
 for(const [key,value] of Object.entries(d))if(![...maps,'measures','progressionChanges','initialTests','retests'].includes(key as never))add('extra:'+key,'Donnée complémentaire · '+key,'extra',key,value);
 return g;
}
const normalize=(g:Group|undefined)=>g?.entries.map(e=>e.field==='measures'||e.field==='progressionChanges'?{...e,key:''}:e).sort((a,b)=>(a.field+':'+a.key).localeCompare(b.field+':'+b.key));
const equalGroup=(a:Group|undefined,b:Group|undefined)=>stable(normalize(a))===stable(normalize(b));
function compose(groups:Groups):DuoData{
 const fields:Map<string,Map<string,unknown>>=new Map();
 const measures:unknown[]=[],progressionChanges:unknown[]=[];
 const extra:Map<string,unknown>=new Map();
 for(const g of groups.values())for(const e of g.entries){
  if(e.field==='measures')measures.push(e.value);
  else if(e.field==='progressionChanges')progressionChanges.push(e.value);
  else if(e.field==='extra')extra.set(e.key,e.value);
  else {if(!fields.has(e.field))fields.set(e.field,new Map());fields.get(e.field)!.set(e.key,e.value);}
 }
 const result={...emptyData(),...Object.fromEntries(extra),...Object.fromEntries([...fields].map(([k,v])=>[k,Object.fromEntries(v)])),measures,...(progressionChanges.length?{progressionChanges}:{})};
 return decodeBackup(JSON.stringify(result));
}
export type Conflict={id:string;label:string};
export type MergeResult={data:DuoData;conflicts:Conflict[]};
export function mergeData(base:DuoData,local:DuoData,remote:DuoData,choice?:'local'|'remote'):MergeResult{
 const b=decompose(base),l=decompose(local),r=decompose(remote),result:Groups=new Map();
 const conflicts:Conflict[]=[];
 for(const id of new Set([...b.keys(),...l.keys(),...r.keys()])){
  const before=b.get(id),left=l.get(id),right=r.get(id);
  let chosen:Group|undefined;
  if(equalGroup(left,right))chosen=left;
  else if(equalGroup(left,before))chosen=right;
  else if(equalGroup(right,before))chosen=left;
  else {conflicts.push({id,label:(left??right??before)!.label});chosen=choice==='local'?left:right;}
  if(chosen)result.set(id,chosen);
 }
 return {data:compose(result),conflicts};
}
export function sameData(a:DuoData,b:DuoData):boolean{
 const l=decompose(a),r=decompose(b);
 return l.size===r.size&&[...l].every(([id,g])=>equalGroup(g,r.get(id)));
}
export const pending=(c:CloudCache)=>!sameData(c.base,c.data);
export const summarize=(d:DuoData)=>({sessions:Object.keys(d.completed).length,measures:d.measures.length,drafts:Object.keys(d.prescriptions??{}).filter(k=>!d.completed[k]).length});
