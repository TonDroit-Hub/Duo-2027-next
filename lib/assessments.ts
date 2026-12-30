import type {DuoData,Person} from './types';
import {validDay} from './progression.ts';
export const testMetrics=[
 {id:'wall',label:'Pompes au mur',unit:'rép.',max:300},
 {id:'knee',label:'Pompes sur les genoux',unit:'rép.',max:300,archive:true},
 {id:'squat',label:'Squats (même variante)',unit:'rép.',max:300},
 {id:'bridge',label:'Pont fessier',unit:'rép.',max:300},
 {id:'plank',label:'Planche (même variante)',unit:'s',max:600},
 {id:'balanceR',label:'Équilibre jambe droite',unit:'s',max:600},
 {id:'balanceL',label:'Équilibre jambe gauche',unit:'s',max:600},
 {id:'walk',label:'Marche active',unit:'s',max:600}
] as const;
export type Metric=typeof testMetrics[number]['id'];
export type RetestMetric=Exclude<Metric,'knee'>;
export type InitialTest={period:string;values:Partial<Record<Metric,{value:number;note?:string}>>};
export type Retest={date:string;p:Person;values:Partial<Record<RetestMetric,number>>;note?:string};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const note=(v:unknown)=>v===undefined||(typeof v==='string'&&v.length<=300);
const amount=(v:unknown,max:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=max;
export function validInitial(v:unknown):v is InitialTest{
 if(!obj(v)||typeof v.period!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.period)||!obj(v.values))return false;
 const entries=Object.entries(v.values);
 return entries.length>0&&entries.every(([id,a])=>{const m=testMetrics.find(x=>x.id===id);return !!m&&obj(a)&&amount(a.value,m.max)&&note(a.note);});
}
export function validRetest(v:unknown):v is Retest{
 if(!obj(v)||typeof v.date!=='string'||!validDay(v.date)||!['A','B'].includes(String(v.p))||!obj(v.values)||!note(v.note))return false;
 const entries=Object.entries(v.values);
 return entries.length>0&&entries.every(([id,a])=>{const m=testMetrics.find(x=>x.id===id&&x.id!=='knee');return !!m&&amount(a,m.max);});
}
export function readInitialFile(raw:string):Record<Person,InitialTest>{
 const f:unknown=JSON.parse(raw);
 if(!obj(f)||f.format!=='duo2027-initial-tests-v1'||!obj(f.profiles)||Object.keys(f.profiles).length!==2||!validInitial(f.profiles.A)||!validInitial(f.profiles.B))throw Error('Fichier de repères initiaux DUO invalide.');
 return {A:f.profiles.A,B:f.profiles.B};
}
export function latestRetest(data:DuoData,p:Person,metric:RetestMetric,today:string){
 return Object.values(data.retests??{}).filter(r=>r.p===p&&r.date<=today&&r.values[metric]!==undefined).sort((a,b)=>b.date.localeCompare(a.date))[0];
}
export function retestRows(data:DuoData,p:Person,today:string){
 return Object.values(data.retests??{}).filter(r=>r.p===p&&r.date<=today).sort((a,b)=>b.date.localeCompare(a.date));
}
