import {test} from 'node:test';
import assert from 'node:assert/strict';
import {annualDay,annualWorkout,dateOf,monthLength,recordedTitle,sessionState,START,END} from '../lib/calendar.ts';
import {plusDays,weekday,freezeWorkout,effectiveWorkout,lastDiscomfort,recommendation} from '../lib/progression.ts';
import {emptyData,decodeBackup} from '../lib/storage.ts';
import {workout} from '../lib/program.ts';
import {snapshot,coupleRounds,changeSet,saveFeedback} from '../lib/couple.ts';
import type {DuoData} from '../lib/types';
test('Les 365 dates de 2027 sont couvertes pour les deux profils, sans doubles ni trous',()=>{
 const dates=Array.from({length:12},(_,m)=>Array.from({length:monthLength(m)},(_,i)=>dateOf(m,i+1))).flat();
 assert.equal(dates.length,365);assert.equal(new Set(dates).size,365);assert.equal(dates[0],START);assert.equal(dates.at(-1),END);
 for(const [i,date] of dates.entries()){assert.equal(date,plusDays(START,i));for(const p of ['A','B'] as const)assert.ok(annualWorkout(date,p).every(x=>x[1]>0));}
 assert.equal(annualDay(START).day,5);assert.equal(annualDay('2027-03-01').phase,'Construction');
 assert.equal(dates.filter(d=>annualDay(d).checkIn).length,12);
 assert.equal(annualDay('2027-01-25').week,4);assert.equal(annualDay('2027-01-31').light,true);assert.equal(annualDay('2027-02-01').week,1);
 assert.equal(annualDay('2027-01-30').title,'Cardio doux');
 assert.deepEqual(annualWorkout('2027-01-25','A'),workout(1,'A').map(x=>[x[0],Math.max(1,x[1]-1),x[2]]));
 assert.deepEqual(annualWorkout('2027-01-30','B'),workout(3,'B'));
});
test('Les prescriptions anciennes et brouillons restent inchangés, même le samedi allégé',()=>{
 const date='2027-01-30',day=weekday(date);
 let d=changeSet(emptyData(),date,'A',0,0,'completed');
 const old=workout(day,'A');assert.deepEqual(effectiveWorkout(d,date,day,'A'),old);
 d=freezeWorkout(d,date,day,'A');assert.equal(d.schedule,undefined);
 assert.deepEqual(d.prescriptions?.[date+'A'],old);
 d={...d,completed:{[date+'A']:snapshot(d,date,day,'A')}};
 const restored=decodeBackup(JSON.stringify(d));assert.deepEqual(restored,d);
 assert.equal(recordedTitle(restored,date,day,'A'),'Corps entier');
 assert.equal(sessionState(restored,date,'A'),'partial');
});
test('Une nouvelle séance annuelle mémorise le calendrier et la prescription exacte dans les deux modes',()=>{
 const date='2027-01-30',day=weekday(date);
 let d=freezeWorkout(emptyData(),date,day,'A');d=freezeWorkout(d,date,day,'B');
 assert.equal(d.schedule?.[date+'A'],'2027-v1');assert.equal(sessionState(d,date,'B'),'draft');
 assert.equal(coupleRounds(day,d,date)[0].assigned.A?.prescription[0],'Marche sur place');
 d=changeSet(d,date,'A',0,0,'completed');d=saveFeedback(d,date,'A',0,{feel:'Inconfort'});
 assert.equal(lastDiscomfort(d,'A','Marche sur place',date),date);
 assert.equal(lastDiscomfort(d,'A','Pompes inclinées ou murales',date),null);
 d={...d,completed:{[date+'A']:snapshot(d,date,day,'A')}};
 assert.deepEqual(decodeBackup(JSON.stringify(d)),d);
 assert.equal(recordedTitle(d,date,day,'A'),'Cardio doux');
 assert.throws(()=>decodeBackup(JSON.stringify({...d,schedule:{[date+'A']:'unknown'}})));
 assert.throws(()=>decodeBackup(JSON.stringify({...d,schedule:{[date+'A']:'2027-v1'},prescriptions:{}})));
});
test('Les semaines allégées faciles ne déclenchent pas de hausse; difficulté reste prise en compte',()=>{
 let d:DuoData=emptyData();
 for(const date of ['2027-01-25','2027-01-28']){
  const day=weekday(date);d=freezeWorkout(d,date,day,'A');
  const base=d.prescriptions![date+'A'][0],sets=Array(base[1]).fill(base[2]);
  d={...d,completed:{...d.completed,[date+'A']:{date,day,p:'A',feel:'Adapté',done:base[1],total:base[1],actual:[{name:base[0],sets,completedSets:sets.map(()=>true),prescribed:{sets:base[1],target:base[2]},feedback:{feel:'Facile',technique:'Propre'}}]}}};
 }
 assert.notEqual(recommendation(d,'A','Pompes murales','2027-01-28').kind,'increase');
 d.completed['2027-01-28A'].actual![0].feedback!.feel='Difficile';
 assert.equal(recommendation(d,'A','Pompes murales','2027-01-28').kind,'reduce');
 assert.deepEqual(decodeBackup(JSON.stringify(d)),d);
});
