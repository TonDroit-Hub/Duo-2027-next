import type { Day, DuoData, Person, Prescription, Feel, ExerciseFeedback, CompletedSession } from './types';
import { actualKey,sessionKey,unit,workout } from './program.ts';
import { effectiveWorkout } from './progression.ts';
export const persons=['A','B'] as const;
export type AssignedExercise={p:Person;index:number;prescription:Prescription};
export type Block=Partial<Record<Person,AssignedExercise>>;
export type Round={block:number;round:number;rounds:number;assigned:Block};
export type SetStatus='pending'|'completed'|'skipped';
function family(name:string){
 if(name.startsWith('Pompes'))return 'push';
 if(name.startsWith('Gainage'))return 'plank';
 if(name.startsWith('Squat')||name.startsWith('Assis-debout'))return 'squat';
 if(name.startsWith('Dead bug'))return 'deadbug';
 return name;
}
/** Longest common subsequence alignment: never changes the original exercises,
 * their indices, their order, or their volume for either person. */
export function coupleBlocks(day:Day,data?:DuoData,date?:string):Block[]{
 const [a,b]=persons.map(p=>(data&&date?effectiveWorkout(data,date,day,p):workout(day,p)).map((prescription,index)=>({p,index,prescription})));
 const equal=(i:number,j:number)=>family(a[i].prescription[0])===family(b[j].prescription[0]);
 const dp=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=equal(i,j)?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0;const out:Block[]=[];
 while(i<a.length||j<b.length){
  if(i<a.length&&j<b.length&&equal(i,j)){out.push({A:a[i++],B:b[j++]});}
  else if(i<a.length&&(j===b.length||dp[i+1][j]>=dp[i][j+1]))out.push({A:a[i++]});
  else out.push({B:b[j++]});
 }
 return out;
}
export function coupleRounds(day:Day,data?:DuoData,date?:string):Round[]{
 return coupleBlocks(day,data,date).flatMap((assigned,block)=>{
  const rounds=Math.max(...persons.map(p=>assigned[p]?.prescription[1]??0));
  return Array.from({length:rounds},(_,round)=>({block,round,rounds,assigned}));
 });
}
export function setStatus(data:DuoData,date:string,p:Person,i:number,s:number):SetStatus{
 if(data.sessions[sessionKey(date,p,i)]?.[s])return 'completed';
 return data.skipped?.[actualKey(date,p,i,s)]?'skipped':'pending';
}
export function progress(data:DuoData,date:string,day:Day,p:Person){
 let total=0,done=0,skipped=0;
 effectiveWorkout(data,date,day,p).forEach(([,sets],i)=>{for(let s=0;s<sets;s++){total++;const status=setStatus(data,date,p,i,s);if(status==='completed')done++;if(status==='skipped')skipped++;}});
 return {total,done,skipped,pending:total-done-skipped};
}
export function roundDone(data:DuoData,date:string,r:Round){
 return persons.every(p=>{const e=r.assigned[p];return !e||r.round>=e.prescription[1]||setStatus(data,date,p,e.index,r.round)!=='pending';});
}
export function resumeIndex(data:DuoData,date:string,rounds:Round[]){
 const index=rounds.findIndex(r=>!roundDone(data,date,r));return index===-1?rounds.length:index;
}
export function changeSet(data:DuoData,date:string,p:Person,i:number,s:number,status:SetStatus):DuoData{
 const key=sessionKey(date,p,i),k=actualKey(date,p,i,s);
 const sets=[...(data.sessions[key]??[])];sets[s]=status==='completed';
 const skipped={...data.skipped};if(status==='skipped')skipped[k]=true;else delete skipped[k];
 return {...data,sessions:{...data.sessions,[key]:sets},skipped};
}
export function stopExercise(data:DuoData,date:string,day:Day,p:Person,i:number):DuoData{
 let next=data;
 const prescription=effectiveWorkout(data,date,day,p)[i];
 if(!prescription)return data;
 for(let s=0;s<prescription[1];s++)if(setStatus(next,date,p,i,s)==='pending')next=changeSet(next,date,p,i,s,'skipped');
 return next;
}
export function saveFeedback(data:DuoData,date:string,p:Person,i:number,feedback:ExerciseFeedback):DuoData{
 const k=sessionKey(date,p,i),all={...data.exerciseFeedback};
 if(feedback.feel||feedback.technique)all[k]=feedback;else delete all[k];
 return {...data,exerciseFeedback:all};
}
export function sessionFeel(data:DuoData,date:string,p:Person):Feel{
 const raw=data.sessionFeels?.[date+p]??data.completed[date+p]?.feel;
 return raw==='Facile'||raw==='Difficile'||raw==='Inconfort'?raw:'Adapté';
}
export function snapshot(data:DuoData,date:string,day:Day,p:Person):CompletedSession{
 const {total,done}=progress(data,date,day,p);
 return {date,p,day,feel:sessionFeel(data,date,p),done,total,actual:effectiveWorkout(data,date,day,p).map(([name,sets,target],i)=>{
   const statuses=Array.from({length:sets},(_,s)=>setStatus(data,date,p,i,s));
   const feedback=data.exerciseFeedback?.[sessionKey(date,p,i)];
   return {name,prescribed:{sets,target},sets:statuses.map((_,s)=>data.actual[actualKey(date,p,i,s)]??null),completedSets:statuses.map(x=>x==='completed'),skipped:statuses.flatMap((x,s)=>x==='skipped'?[s]:[]),...(feedback?{feedback}:{})};
 })};
}
/** The lower bound of a timed range is a timer convenience, not a new prescription. */
export function timedTarget(prescription:Prescription):number|null{
 if(unit(prescription)!=='secondes')return null;
 const target=prescription[2],n=typeof target==='number'?target:Number(target.match(/^\d+/)?.[0]);
 return Number.isFinite(n)?n*(typeof target==='string'&&target.endsWith('min')?60:1):null;
}
