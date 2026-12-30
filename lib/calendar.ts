import type {Day,DuoData,Person,Prescription} from './types';
import {phases,types,workout,days} from './program.ts';
export const START='2027-01-01',END='2027-12-31',SCHEDULE='2027-v1' as const;
export const inYear=(date:string)=>/^2027-\d{2}-\d{2}$/.test(date)&&date>=START&&date<=END;
export const monthNames=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
export const dateOf=(month:number,day:number)=>'2027-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
export const monthLength=(month:number)=>new Date(Date.UTC(2027,month+1,0)).getUTCDate();
export const dateLabel=(date:string)=>{const d=new Date(date+'T12:00:00Z');return days[d.getUTCDay()]+' '+d.getUTCDate()+' '+monthNames[d.getUTCMonth()].toLowerCase()+' '+d.getUTCFullYear();};
export const phaseGoals=['Apprendre les mouvements, construire la régularité.','Consolider la technique et la tolérance à l’effort.','Poursuivre les progrès validés, sans accélérer.','Stabiliser les acquis et privilégier la récupération.','Faire évoluer les objectifs uniquement selon les résultats.','Entretenir les acquis et dresser le bilan annuel.'];
export function annualDay(date:string){
 const d=new Date(date+'T12:00:00Z'),day=d.getUTCDay() as Day,month=d.getUTCMonth();
 const active=inYear(date),phase=Math.floor(month/2);
 const weeks=Math.floor((d.getTime()-Date.parse('2027-01-04T12:00:00Z'))/604800000);
 const cycle=weeks<0?0:Math.floor(weeks/4)+1,week=weeks<0?0:weeks%4+1;
 const light=active&&week===4;
 // Some regular Saturdays emphasize recovery rather than another strengthening session.
 const cardioSaturday=active&&day===6&&(light||weeks<0||(phase===1&&week===2)||(phase===2&&week===3)||(phase===3&&(week===1||week===3))||(phase===5&&week===2));
 const planDay=(cardioSaturday?3:day) as Day;
 const strength=![0,3].includes(planDay);
 const title=types[planDay]+(light&&strength?' · allégé':'');
 const kind=planDay===0?'rest':planDay===3?'cardio':light?'light':'strength';
 return {date,day,active,phase:active?phases[phase]:'Séance de référence',phaseIndex:phase,cycle,week,light,planDay,strength,title,kind,
  checkIn:active&&day===0&&d.getUTCDate()+7>monthLength(month),
  duration:planDay===0?'7–12 min':planDay===3?'10–15 min':light?'10–20 min':'15–30 min'};
}
export function annualWorkout(date:string,p:Person):Prescription[]{
 const a=annualDay(date);
 return workout(a.planDay,p).map(x=>[x[0],a.light&&a.strength?Math.max(1,x[1]-1):x[1],x[2]]);
}
export const tagged=(data:DuoData,date:string,p:Person)=>data.schedule?.[date+p]===SCHEDULE;
export function recordedBase(data:DuoData,date:string,day:Day,p:Person):Prescription[]{
 return tagged(data,date,p)?annualWorkout(date,p):workout(day,p);
}
export function recordedTitle(data:DuoData,date:string,day:Day,p:Person):string{
 return tagged(data,date,p)?annualDay(date).title:types[day];
}
export function sessionState(data:DuoData,date:string,p:Person){
 const k=date+p,r=data.completed[k];
 if(r)return r.done===r.total&&r.total>0?'complete':'partial';
 if(data.prescriptions?.[k]||data.sessionFeels?.[k]||[data.sessions,data.actual,data.skipped??{},data.exerciseFeedback??{}].some(o=>Object.keys(o).some(key=>key.startsWith(k))))return 'draft';
 return 'none';
}
