import type {Day,DuoData,Person,Prescription,ProgressionChange,ActualExercise,CompletedSession} from './types';
import {workout,sessionKey,unit,localDate,targetLabel} from './program.ts';
import {annualDay,annualWorkout,inYear,recordedBase,tagged,SCHEDULE} from './calendar.ts';
export const daysOfWeek=[0,1,2,3,4,5,6] as const;
// A deliberately narrow whitelist. Never automatically change exercise variants or mobility/cardio.
const trainableNames=new Set(['Pompes murales','Pompes inclinées sur support stable','Squats contrôlés','Assis-debout sur chaise','Pont fessier','Élévations mollets','Gainage sur avant-bras','Gainage avant-bras','Gainage au mur','Dead bug lent','Dead bug simplifié']);
export const eligible=(name:string)=>trainableNames.has(name);
export const validDay=(date:string)=>{const t=Date.parse(date+'T12:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===date;};
export const weekday=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay() as Day;
export function plusDays(date:string,n:number):string{
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
export const todayKey=()=>localDate(new Date());
/** Original prescribed formats: fixed number, x–y, seconds, minutes or repetitions per side. */
export function targetSpec(p:Prescription){
 const target=p[2],u=unit(p);
 if(typeof target==='number')return {low:target,high:target,range:false,suffix:'',numeric:true,unit:u};
 const m=target.match(/^(\d+)(?:[–-](\d+))?(\s*(?:s|min|\/côté))?$/);
 if(!m)return null;
 const multiplier=m[3]?.trim()==='min'?60:1;
 const low=Number(m[1])*multiplier,high=Number(m[2]??m[1])*multiplier;
 return low>0&&high>=low&&high<=600?{low,high,range:!!m[2],suffix:m[3]??'',numeric:false,unit:u}:null;
}
export function adjusted(p:Prescription,offset:number):Prescription{
 if(!eligible(p[0])||offset===0)return [...p];
 const t=targetSpec(p);if(!t)return [...p];
 const timed=t.unit==='secondes',scale=timed?2:1,min=timed?5:1,max=timed?30:15;
 const clamp=(v:number)=>Math.max(min,Math.min(max,v+offset*scale));
 const low=clamp(t.low),high=clamp(t.high);
 let target:number|string=t.numeric?low:low===high?String(low)+t.suffix:low+'–'+high+t.suffix;
 return [p[0],p[1],target];
}
export function variants(p:Person):string[]{
 return [...new Set(daysOfWeek.flatMap(d=>workout(d,p).map(x=>x[0])))];
}
const changes=(d:DuoData,p:Person,name:string)=>(d.progressionChanges??[]).filter(c=>c.p===p&&c.name===name).sort((a,b)=>b.from.localeCompare(a.from));
export function activeChange(d:DuoData,p:Person,name:string,date:string){
 return changes(d,p,name).find(c=>c.from<=date);
}
export function offsetAt(d:DuoData,p:Person,name:string,date:string){
 return activeChange(d,p,name,date)?.offset??0;
}
function legacyActivity(d:DuoData,date:string,p:Person){
 const prefix=date+p;
 return !!d.completed[prefix]||!!d.sessionFeels?.[prefix]||
 [d.sessions,d.actual,d.skipped??{},d.exerciseFeedback??{}].some(record=>Object.keys(record).some(k=>k.startsWith(prefix)));
}
export function effectiveWorkout(d:DuoData,date:string,day:Day,p:Person):Prescription[]{
 const original=inYear(date)?annualWorkout(date,p):workout(day,p);
 // A started session (including an earlier version's draft) is fixed permanently.
 const fixed=d.prescriptions?.[date+p];
 if(fixed)return fixed;
 if(legacyActivity(d,date,p)&&!tagged(d,date,p))return workout(day,p);
 return original.map(x=>{
  const change=activeChange(d,p,x[0],date);
  // A newly reported discomfort vetoes an increase on unstarted sessions.
  if(change?.reason==='increase'&&lastDiscomfort(d,p,x[0],date)){
   const previous=changes(d,p,x[0]).find(c=>c.from<change.from);
   return adjusted(x,previous?.offset??0);
  }
  return adjusted(x,change?.offset??0);
 });
}
export function freezeWorkout(d:DuoData,date:string,day:Day,p:Person):DuoData{
 if(d.prescriptions?.[date+p])return d;
 const fresh=inYear(date)&&!legacyActivity(d,date,p);
 return {...d,...(fresh?{schedule:{...d.schedule,[date+p]:SCHEDULE}}:{}),prescriptions:{...d.prescriptions,[date+p]:effectiveWorkout(d,date,day,p).map(x=>[...x] as Prescription)}};
}
export type Evidence={date:string;session:CompletedSession;entry:ActualExercise;prescription:Prescription|null;base:Prescription|null;light:boolean};
function history(d:DuoData,p:Person,name:string,today:string):Evidence[]{
 const byDate=new Map<string,Evidence>();
 for(const r of Object.values(d.completed).filter(r=>r.p===p&&r.date<=today&&validDay(r.date)).sort((a,b)=>b.date.localeCompare(a.date))){
  const entry=r.actual?.find(x=>x.name===name);if(!entry||byDate.has(r.date))continue;
  const base=recordedBase(d,r.date,r.day,p).find(x=>x[0]===name)??null;
  const saved=d.prescriptions?.[r.date+p]?.find(x=>x[0]===name);
  const prescription:Prescription|null=entry.prescribed?[name,entry.prescribed.sets,entry.prescribed.target]:saved??(base&&!activeChange(d,p,name,r.date)?base:null);
  byDate.set(r.date,{date:r.date,session:r,entry,prescription,base,light:tagged(d,r.date,p)&&annualDay(r.date).light});
 }
 return [...byDate.values()];
}
/** A later unfinished workout's explicit discomfort must override older easy history.
 * No extrapolation from missing feedback; ties favor a discomfort signal. */
export function lastDiscomfort(d:DuoData,p:Person,name:string,until:string):string|null{
 const events:{date:string;feel:string}[]=[];
 for(const h of history(d,p,name,until))if(h.entry.feedback?.feel)events.push({date:h.date,feel:h.entry.feedback.feel});
 for(const [key,fb] of Object.entries(d.exerciseFeedback??{})){
  const m=key.match(/^(\d{4}-\d{2}-\d{2})([AB])(\d+)$/);
  if(!m||m[2]!==p||m[1]>until||!validDay(m[1])||!fb.feel)continue;
  const nameAt=(d.prescriptions?.[m[1]+p]??recordedBase(d,m[1],weekday(m[1]),p))[Number(m[3])]?.[0];
  if(nameAt===name){
   // Draft feedback is the current observation for that date.
   const same=events.findIndex(e=>e.date===m[1]);if(same>=0)events.splice(same,1);
   events.push({date:m[1],feel:fb.feel});
  }
 }
 events.sort((a,b)=>b.date.localeCompare(a.date));
 return events[0]?.feel==='Inconfort'?events[0].date:null;
}
export type RecommendationKind='increase'|'reduce'|'hold'|'observe'|'review'|'manual'|'scheduled';
export type Recommendation={p:Person;name:string;kind:RecommendationKind;reason:string;evidence:Evidence[];currentOffset:number;nextOffset?:number;scheduled?:ProgressionChange;};
function matchesCurrent(e:Evidence,offset:number){
 return !!e.base&&!!e.prescription&&JSON.stringify(adjusted(e.base,offset))===JSON.stringify(e.prescription);
}
function cleanHit(e:Evidence){
 const {entry,prescription,session}=e;if(!prescription)return false;
 const t=targetSpec(prescription);if(!t)return false;
 return session.feel!=='Inconfort'&&entry.feedback?.feel==='Facile'&&entry.feedback.technique==='Propre'&&
  entry.sets.length===prescription[1]&&entry.completedSets?.length===prescription[1]&&entry.completedSets.every(Boolean)&&
  !entry.skipped?.length&&entry.sets.every(v=>v!==null&&v>=t.high);
}
function hasChange(p:Person,name:string,a:number,b:number){
 return daysOfWeek.some(day=>workout(day,p).some(x=>x[0]===name&&adjusted(x,a)[2]!==adjusted(x,b)[2]));
}
export function recommendation(d:DuoData,p:Person,name:string,today:string):Recommendation{
 const evidence=history(d,p,name,today).filter(e=>e.date>=plusDays(today,-28));
 const latest=activeChange(d,p,name,today),pain=lastDiscomfort(d,p,name,today);
 const currentOffset=latest?.reason==='increase'&&pain?(changes(d,p,name).find(c=>c.from<latest.from)?.offset??0):latest?.offset??0;
 const scheduled=changes(d,p,name).find(c=>c.from>today);
 const rec=(kind:RecommendationKind,reason:string,extra:Partial<Recommendation>={}):Recommendation=>({p,name,kind,reason,evidence:evidence.slice(0,2),currentOffset,...extra});
 if(pain)return rec('review','Inconfort signalé le '+pain+'. Ne pas poursuivre un mouvement douloureux. Réévaluer avant de reprendre.'+((latest?.reason==='increase'||scheduled?.reason==='increase')?' La hausse est suspendue pour les nouvelles séances.':''),{scheduled});
 if(scheduled)return rec('scheduled','Modification confirmée, applicable à partir du '+scheduled.from+'.',{scheduled});
 if(!eligible(name))return rec('manual','Progression manuelle pour ce mouvement : pas de modification automatique de la durée ou de la variante.');
 if(!evidence.length)return rec('observe','Aucune séance récente enregistrée pour cet exercice.');
 const recent=evidence[0];
 // Only observations at the current dose, and after the last accepted adjustment.
 const current=(e:Evidence)=>matchesCurrent(e,currentOffset)&&(!latest||e.date>=latest.from);
 if(!current(recent))return rec('observe','Une nouvelle séance avec la prescription actuelle est nécessaire.');
 const f=recent.entry.feedback;
 if((f?.feel==='Difficile'||f?.technique==='À améliorer')&&recent.session.feel!=='Inconfort'){
  if(currentOffset>-30&&hasChange(p,name,currentOffset,currentOffset-1))return rec('reduce','Dernière séance : difficulté élevée ou technique à améliorer. Une légère réduction est proposée.',{nextOffset:currentOffset-1});
  return rec('review','Le seuil minimal est atteint. Réévaluer la variante ou le mouvement avant de continuer.');
 }
 if(evidence.length>=2&&evidence.slice(0,2).every(e=>!e.light&&current(e)&&cleanHit(e))){
  if(currentOffset<30&&hasChange(p,name,currentOffset,currentOffset+1))return rec('increase','Deux séances récentes distinctes : toutes les séries validées, objectif haut atteint, ressenti facile et technique propre.',{nextOffset:currentOffset+1});
  return rec('hold','Plafond du moteur atteint. Maintenir; une variante pourra être étudiée séparément.');
 }
 if(!f?.feel||!f.technique||!recent.entry.completedSets||recent.entry.sets.some(v=>v===null))return rec('observe','Il manque des résultats, le ressenti ou la technique pour décider d’une progression.');
 return rec('hold','Maintenir la prescription. Deux séances complètes et faciles hors semaine allégée sont nécessaires avant une augmentation.');
}
export function descriptions(p:Person,name:string,offset:number):string[]{
 return [...new Set(daysOfWeek.flatMap(day=>workout(day,p).filter(x=>x[0]===name).map(x=>{
  const a=adjusted(x,offset);return a[1]+' × '+targetLabel(a);
 })))];
}
export function acceptRecommendation(d:DuoData,p:Person,name:string,today:string,expected:number):DuoData|null{
 const r=recommendation(d,p,name,today);
 if((r.kind!=='increase'&&r.kind!=='reduce')||r.nextOffset!==expected)return null;
 const event:ProgressionChange={p,name,from:plusDays(today,1),offset:expected,evidence:r.evidence.slice(0,r.kind==='increase'?2:1).map(e=>e.date),reason:r.kind};
 return {...d,progressionChanges:[...(d.progressionChanges??[]),event]};
}
export function cancelScheduled(d:DuoData,p:Person,name:string,from:string,today:string):DuoData|null{
 if(from<=today||!changes(d,p,name).some(c=>c.from===from))return null;
 return {...d,progressionChanges:(d.progressionChanges??[]).filter(c=>!(c.p===p&&c.name===name&&c.from===from))};
}
