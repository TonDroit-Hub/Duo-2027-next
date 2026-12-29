import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coupleBlocks,coupleRounds,changeSet,stopExercise,saveFeedback,progress,resumeIndex,snapshot,timedTarget,setStatus} from '../lib/couple.ts';
import {decodeBackup,emptyData} from '../lib/storage.ts';
import {workout,actualKey} from '../lib/program.ts';
import type {Day,Person} from '../lib/types';
const date='2027-01-04';
test('Tous les jours: aucun exercice ni série perdu, déplacé ou ajouté pour chacun',()=>{
 for(let day=0;day<7;day++)for(const p of ['A','B'] as Person[]){
  const blocks=coupleBlocks(day as Day);
  assert.deepEqual(blocks.flatMap(b=>b[p]?[b[p]!.prescription]:[]),workout(day as Day,p));
  assert.deepEqual(blocks.flatMap(b=>b[p]?[b[p]!.index]:[]),workout(day as Day,p).map((_,i)=>i));
  const rounds=coupleRounds(day as Day);
  assert.equal(rounds.filter(r=>r.assigned[p]&&r.round<r.assigned[p]!.prescription[1]).length,workout(day as Day,p).reduce((sum,x)=>sum+x[1],0));
 }
});
test('Appariement de variantes et série solitaire: lundi',()=>{
 const blocks=coupleBlocks(1);
 assert.ok(blocks.some(b=>b.A?.prescription[0]==='Squats contrôlés'&&b.B?.prescription[0]==='Assis-debout sur chaise'));
 assert.ok(blocks.some(b=>b.A?.prescription[0]==='Gainage sur avant-bras'&&b.B?.prescription[0]==='Gainage au mur'));
 assert.ok(blocks.some(b=>b.A?.prescription[0]==='Pompes inclinées sur support stable'&&!b.B));
});
test('Validation indépendante, passage, reprise et annulation',()=>{
 let data=emptyData();const rounds=coupleRounds(1);
 data=changeSet(data,date,'A',0,0,'completed');
 assert.equal(resumeIndex(data,date,rounds),0);
 assert.equal(setStatus(data,date,'B',0,0),'pending');
 data=changeSet(data,date,'B',0,0,'skipped');
 assert.equal(resumeIndex(data,date,rounds),1);
 assert.deepEqual(progress(data,date,1,'B'),{done:0,skipped:1,total:9,pending:8});
 data=changeSet(data,date,'B',0,0,'pending');
 assert.equal(resumeIndex(data,date,rounds),0);
 data=changeSet(data,date,'B',0,0,'completed');
 assert.equal(data.skipped?.[actualKey(date,'B',0,0)],undefined);
});
test('Inconfort: passer les séries restantes sans effacer une série déjà validée ou toucher le conjoint',()=>{
 let data=changeSet(emptyData(),date,'A',0,0,'completed');
 data=saveFeedback(data,date,'A',0,{feel:'Inconfort',technique:'À améliorer'});
 data=stopExercise(data,date,1,'A',0);
 assert.equal(setStatus(data,date,'A',0,0),'completed');
 assert.equal(setStatus(data,date,'A',0,1),'skipped');
 assert.equal(setStatus(data,date,'A',0,2),'skipped');
 assert.equal(setStatus(data,date,'B',0,1),'pending');
 const record=snapshot(data,date,1,'A');assert.deepEqual(record.actual?.[0].skipped,[1,2]);
 assert.equal(record.actual?.[0].feedback?.feel,'Inconfort');
 assert.equal(record.done,1);
 data.completed[date+'A']=record;
 assert.deepEqual(decodeBackup(JSON.stringify(data)),data);
});
test('Chronos: borne inférieure du temps prescrit, secondes ou minutes, jamais une fausse durée pour les répétitions',()=>{
 assert.equal(timedTarget(workout(1,'B')[3]),15);
 assert.equal(timedTarget(workout(1,'A')[3]),15);
 assert.equal(timedTarget(workout(0,'B')[0]),300);
 assert.equal(timedTarget(workout(1,'A')[0]),null);
});
test('Refuse les nouvelles données mal formées',()=>{
 assert.throws(()=>decodeBackup(JSON.stringify({...emptyData(),skipped:{x:false}})));
 assert.throws(()=>decodeBackup(JSON.stringify({...emptyData(),exerciseFeedback:{x:{feel:'inconnu'}}})));
});
