import type {DuoData,Person,CompletedSession,Prescription} from './types';
import {annualDay,recordedBase,START,END} from './calendar.ts';
import {eligible,plusDays,validDay,weekday,variants} from './progression.ts';
import {unit} from './program.ts';
export type Range={from:string;to:string};
export type Period='7'|'30'|'90'|'2027';
export type Point={date:string;value:number};
export const within=(date:string,r:Range)=>validDay(date)&&date>=r.from&&date<=r.to;
export function bounds(period:Period,today:string):Range{
 return {from:period==='2027'?START:plusDays(today,1-Number(period)),to:period==='2027'&&today>END?END:today};
}
export function calendarWeek(today:string):Range{return {from:plusDays(today,-((weekday(today)+6)%7)),to:today};}
export const calendarMonth=(today:string):Range=>({from:today.slice(0,7)+'-01',to:today});
export function rows(data:DuoData,p:Person,range:Range):CompletedSession[]{
 const result=new Map<string,CompletedSession>();
 for(const r of Object.values(data.completed))if(r.p===p&&within(r.date,range)&&!result.has(r.date))result.set(r.date,data.completed[r.date+p]?.p===p?data.completed[r.date+p]:r);
 return [...result.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function sessionSummary(data:DuoData,p:Person,range:Range){
 const completed=rows(data,p,range);
 const days=new Set(completed.map(r=>r.date));
 let scheduled=0,registered=0,recovery=0,drafts=0;
 const from=range.from<START?START:range.from,to=range.to>END?END:range.to;
 if(from<=to)for(let d=from;d<=to;d=plusDays(d,1)){
  if(annualDay(d).kind==='rest'){if(days.has(d))recovery++;continue;}
  scheduled++;if(days.has(d))registered++;
 }
 const started=new Set<string>();
 for(const field of [data.sessions,data.actual,data.skipped??{},data.exerciseFeedback??{},data.sessionFeels??{},data.prescriptions??{}])for(const key of Object.keys(field)){
  const date=key.slice(0,10);if(key[10]===p&&within(date,range)&&!days.has(date))started.add(date);
 }
 drafts=started.size;
 const discomfort=new Set<string>();
 const feedbackDates=new Set<string>();
 for(const r of completed){
  if(r.feel==='Inconfort'||r.actual?.some(a=>a.feedback?.feel==='Inconfort'))discomfort.add(r.date);
  if(['Facile','Difficile','Inconfort'].includes(r.feel)||r.actual?.some(a=>a.feedback?.feel))feedbackDates.add(r.date);
 }
 for(const [key,fb] of Object.entries(data.exerciseFeedback??{})){
  const date=key.slice(0,10);if(key[10]!==p||!within(date,range))continue;
  if(fb.feel)feedbackDates.add(date);if(fb.feel==='Inconfort')discomfort.add(date);
 }
 for(const [key,fb] of Object.entries(data.sessionFeels??{})){
  const date=key.slice(0,10);if(key[10]!==p||!within(date,range))continue;
  feedbackDates.add(date);if(fb==='Inconfort')discomfort.add(date);
 }
 const full=completed.filter(r=>r.total>0&&r.done===r.total).length;
 return {count:completed.length,full,partial:completed.length-full,drafts,validated:completed.reduce((s,r)=>s+r.done,0),
  prescribed:completed.reduce((s,r)=>s+r.total,0),scheduled,registered,recovery,discomfort:discomfort.size,feedbackDays:feedbackDates.size};
}
export function measureValue(raw:string|number,metric:'w'|'waist'):number|null{
 if(typeof raw==='string'&&!/^\d+(?:[.,]\d+)?$/.test(raw.trim()))return null;
 const n=typeof raw==='number'?raw:Number(raw.trim().replace(',','.'));
 const [min,max]=metric==='w'?[20,300]:[30,250];
 return Number.isFinite(n)&&n>=min&&n<=max?n:null;
}
export function measurementPoints(data:DuoData,p:Person,metric:'w'|'waist',range:Range):Point[]{
 const points=new Map<string,number>();
 for(const m of data.measures)if(m.p===p&&within(m.date,range)){const value=measureValue(m[metric],metric);if(value!==null)points.set(m.date,value);}
 return [...points].sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value}));
}
export function pointSummary(points:Point[]){
 return {first:points[0]??null,last:points.at(-1)??null,change:points.length>1?points.at(-1)!.value-points[0].value:null,best:points.length?Math.max(...points.map(p=>p.value)):null};
}
export const strengthNames=(p:Person)=>variants(p).filter(eligible);
export function performancePoints(data:DuoData,p:Person,name:string,range:Range):{points:Point[];unit:string;ignored:number}{
 const points:Point[]=[];let ignored=0,units='';
 if(!strengthNames(p).includes(name))return {points,unit:'',ignored};
 for(const r of rows(data,p,range)){
  const a=r.actual?.find(a=>a.name===name);if(!a)continue;
  const base=recordedBase(data,r.date,r.day,p).find(x=>x[0]===name);
  const saved=data.prescriptions?.[r.date+p]?.find(x=>x[0]===name);
  const spec:Prescription|undefined=a.prescribed?[name,a.prescribed.sets,a.prescribed.target]:saved??base;
  if(!spec){ignored++;continue;}
  const u=unit(spec);if(units&&units!==u){ignored++;continue;}units=u;
  const samples=a.sets.filter((v,i):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&a.completedSets?.[i]===true&&!a.skipped?.includes(i));
  if(samples.length)points.push({date:r.date,value:Math.max(...samples)});else ignored++;
 }
 // Unit from the planned variant, even if no recorded result exists.
 if(!units){for(const d of [0,1,2,3,4,5,6] as const){const spec=recordedBase(data,'2026-12-01',d,p).find(x=>x[0]===name);if(spec){units=unit(spec);break;}}}
 return {points,unit:units,ignored};
}
export const numberLabel=(n:number,digits=1)=>new Intl.NumberFormat('fr-CA',{maximumFractionDigits:digits}).format(n);
export const deltaLabel=(n:number,digits=1)=>{const rounded=Math.round(n*10**digits)/10**digits;return (rounded>0?'+':'')+numberLabel(rounded,digits);};
export const shortDate=(d:string)=>d.slice(8,10)+'/'+d.slice(5,7);
