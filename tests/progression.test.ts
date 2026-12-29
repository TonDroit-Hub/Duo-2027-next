import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyData,decodeBackup} from '../lib/storage.ts';
import {adjusted,recommendation,acceptRecommendation,cancelScheduled,effectiveWorkout,freezeWorkout,lastDiscomfort,weekday,plusDays} from '../lib/progression.ts';
import {coupleRounds,snapshot,changeSet} from '../lib/couple.ts';
import {workout} from '../lib/program.ts';
import type {DuoData,Person,Feel,Technique,ActualExercise,Day} from '../lib/types';
const d1='2027-01-04',d2='2027-01-07',next='2027-01-11',name='Pompes murales';
const add=(d:DuoData,date:string,p:Person,exercise=name,feel:Feel='Facile',technique:Technique='Propre',bad?:Partial<ActualExercise>,sessionFeel='Adapté'):DuoData=>{
 const day=weekday(date),target=workout(day,p).find(x=>x[0]===exercise)!;
 const high=typeof target[2]==='number'?target[2]:Number(target[2].match(/\d+/g)?.at(-1));
 const entry:ActualExercise={name:exercise,sets:Array(target[1]).fill(high),completedSets:Array(target[1]).fill(true),skipped:[],feedback:{feel,technique},...bad};
 return {...d,completed:{...d.completed,[date+p]:{date,p,day,feel:sessionFeel,done:target[1],total:target[1],actual:[entry]}}};
};
const two=()=>add(add(emptyData(),d1,'A'),d2,'A');
test('Deux dates propres et faciles: proposition individuelle, pas de changement avant accord',()=>{
 const d=two(),r=recommendation(d,'A',name,d2);
 assert.equal(r.kind,'increase');assert.equal(r.nextOffset,1);
 assert.equal(recommendation(d,'B',name,d2).kind,'observe');
 assert.equal(effectiveWorkout(d,next,1,'A')[0][2],12);
 const accepted=acceptRecommendation(d,'A',name,d2,1)!;
 assert.equal(accepted.progressionChanges?.[0].from,'2027-01-08');
 assert.deepEqual(accepted.completed,d.completed);
 assert.equal(effectiveWorkout(accepted,d2,4,'A')[0][2],12);
 assert.equal(effectiveWorkout(accepted,next,1,'A')[0][2],13);
 assert.equal(effectiveWorkout(accepted,next,1,'B')[0][2],8);
 assert.equal(coupleRounds(1,accepted,next)[0].assigned.A?.prescription[2],13);
 assert.equal(coupleRounds(1,accepted,next)[0].assigned.B?.prescription[2],8);
 assert.equal(recommendation(accepted,'A',name,d2).kind,'scheduled');
 assert.equal(acceptRecommendation(accepted,'A',name,d2,1),null);
 assert.equal(recommendation(accepted,'A',name,next).kind,'observe');
 assert.deepEqual(decodeBackup(JSON.stringify(accepted)),accepted);
});
test('Annuler une modification future, pas une modification passée',()=>{
 const accepted=acceptRecommendation(two(),'A',name,d2,1)!;
 assert.equal(cancelScheduled(accepted,'A',name,'2027-01-08',next),null);
 const d=cancelScheduled(accepted,'A',name,'2027-01-08',d2)!;
 assert.equal(effectiveWorkout(d,next,1,'A')[0][2],12);
});
test('Le résultat original des séances v0.5 et les séances déjà entamées ne changent pas',()=>{
 const d=two(),legacy=changeSet(d,next,'A',0,0,'completed');
 const accepted=acceptRecommendation(legacy,'A',name,d2,1)!;
 assert.equal(effectiveWorkout(accepted,next,1,'A')[0][2],12);
 const fixed=freezeWorkout(accepted,next,1,'A');
 assert.equal(snapshot(fixed,next,1,'A').actual?.[0].prescribed?.target,12);
 assert.deepEqual(fixed.completed,legacy.completed);
 const date='2027-01-14';
 const fresh=freezeWorkout(accepted,date,4,'A');
 assert.equal(fresh.prescriptions?.[date+'A'][0][2],13);
 assert.equal(snapshot(fresh,date,4,'A').actual?.[0].prescribed?.target,13);
 assert.deepEqual(decodeBackup(JSON.stringify(fresh)),fresh);
});
test('Le même exercice nécessite deux dates distinctes et des résultats complets',()=>{
 for(const d of [
  add(emptyData(),d1,'A'),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Facile','Propre',{sets:[12,null]}),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Facile','Propre',{completedSets:[true,false],skipped:[1]}),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Facile','Propre',{sets:[12,11]}),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Adapté','Propre'),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Facile','Propre',{feedback:undefined}),
  add(add(emptyData(),d1,'A'),d2,'A',name,'Facile','Propre',{},'Inconfort')
 ]) assert.notEqual(recommendation(d,'A',name,d2).kind,'increase');
 const ancient=two();assert.equal(recommendation(ancient,'A',name,'2027-03-01').kind,'observe');
 assert.notEqual(recommendation(two(),'A',name,d1).kind,'increase');
});
test('Difficulté ou technique à améliorer: proposition de réduire, sans modifier le profil B',()=>{
 for(const d of [add(emptyData(),d2,'A',name,'Difficile'),add(emptyData(),d2,'A',name,'Facile','À améliorer')]){
  const r=recommendation(d,'A',name,d2);assert.equal(r.kind,'reduce');
  const accepted=acceptRecommendation(d,'A',name,d2,-1)!;
  assert.equal(effectiveWorkout(accepted,next,1,'A')[0][2],11);
  assert.equal(effectiveWorkout(accepted,next,1,'B')[0][2],8);
 }
});
test('Inconfort dans un bilan ou un brouillon: aucune hausse; hausse confirmée suspendue',()=>{
 const d=add(two(),d2,'A',name,'Inconfort');
 assert.equal(recommendation(d,'A',name,d2).kind,'review');
 assert.equal(acceptRecommendation(d,'A',name,d2,1),null);
 const accepted=acceptRecommendation(two(),'A',name,d2,1)!;
 const pain={...accepted,exerciseFeedback:{[d2+'A0']:{feel:'Inconfort' as const}}};
 assert.equal(lastDiscomfort(pain,'A',name,d2),d2);
 assert.equal(recommendation(pain,'A',name,d2).kind,'review');
 assert.equal(effectiveWorkout(pain,next,1,'A')[0][2],12);
 assert.equal(effectiveWorkout(pain,next,1,'B')[0][2],8);
});
test('Deux séances après modification sont nécessaires avant une deuxième hausse, les anciens objectifs restent attachés',()=>{
 let d=acceptRecommendation(two(),'A',name,d2,1)!;
 d=add(d,next,'A',name,'Facile','Propre',{prescribed:{sets:3,target:13},sets:[13,13,13]});
 assert.notEqual(recommendation(d,'A',name,next).kind,'increase');
 const thu='2027-01-14';
 d=add(d,thu,'A',name,'Facile','Propre',{prescribed:{sets:2,target:13},sets:[13,13]});
 assert.equal(recommendation(d,'A',name,thu).nextOffset,2);
});
test('Variantes et séries intactes, limites, unités, cardio manuel et restauration invalide',()=>{
 assert.deepEqual(adjusted(workout(1,'B')[3],1),['Gainage au mur',2,17]);
 assert.deepEqual(adjusted(workout(1,'A')[3],1),['Gainage sur avant-bras',2,'17–22 s']);
 assert.equal(adjusted(workout(4,'A')[2],1)[2],'7/côté');
 assert.equal(adjusted(workout(1,'B')[1],1)[2],'5–7');
 assert.equal(adjusted(workout(1,'A')[0],30)[2],15);
 assert.equal(adjusted(workout(1,'A')[0],-30)[2],1);
 assert.equal(adjusted(workout(0,'A')[0],1)[2],'5–10 min');
 assert.equal(recommendation(emptyData(),'A','Marche douce',d2).kind,'manual');
 const d=acceptRecommendation(two(),'A',name,d2,1)!;
 assert.throws(()=>decodeBackup(JSON.stringify({...d,progressionChanges:[{...d.progressionChanges![0],offset:300}]})));
 const locked=freezeWorkout(d,next,1,'A');
 assert.throws(()=>decodeBackup(JSON.stringify({...locked,prescriptions:{[next+'A']:[['Pompes murales',100,999]]}})));
});
