import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyData,decodeBackup} from '../lib/storage.ts';
import {mergeData,sameData,pending,parseCache,parseMember,parseRemote,type CloudCache} from '../lib/sync.ts';
import {changeSet,snapshot,saveFeedback} from '../lib/couple.ts';
import {freezeWorkout,weekday} from '../lib/progression.ts';
import type {DuoData,Person} from '../lib/types';
const day='2027-01-30';
const member={userId:'a0000000-0000-4000-8000-000000000001',duoId:'d0000000-0000-4000-8000-000000000001',profile:'A' as const};
function edit(data:DuoData,p:Person,date=day,value=60){
 const d=freezeWorkout(data,date,weekday(date),p);
 const changed=changeSet({...d,actual:{...d.actual,[date+p+'0:0']:value}},date,p,0,0,'completed');
 return {...changed,completed:{...changed.completed,[date+p]:snapshot(changed,date,weekday(date),p)}};
}
test('Première connexion : fusion des deux profils sans perte de prescriptions, historique ou mesures',()=>{
 const local=edit(emptyData(),'A'), remote=edit({...emptyData(),measures:[{p:'B',date:day,w:'75',waist:'88'}]},'B');
 const plan=mergeData(emptyData(),local,remote);
 assert.equal(plan.conflicts.length,0);
 assert.deepEqual(plan.data.completed[day+'A'],local.completed[day+'A']);
 assert.deepEqual(plan.data.completed[day+'B'],remote.completed[day+'B']);
 assert.deepEqual(plan.data.schedule,{[day+'A']:'2027-v1',[day+'B']:'2027-v1'});
 assert.deepEqual(plan.data.measures,remote.measures);
 assert.deepEqual(decodeBackup(JSON.stringify(plan.data)),plan.data);
});
test('Restaurer deux fois la même ancienne copie ne duplique aucune mesure',()=>{
 const d=edit({...emptyData(),measures:[{p:'B',date:day,w:'75',waist:''}]},'B');
 const m=mergeData(emptyData(),d,d);assert.equal(m.conflicts.length,0);assert.equal(m.data.measures.length,1);assert.ok(sameData(d,m.data));
});
test('Modifications concurrentes sur la même séance : conflit atomique, deux choix, autres profils préservés',()=>{
 const base=edit(emptyData(),'A'),l=edit(base,'A',day,45),r=edit(base,'A',day,50);
 const remote=edit(r,'B');const plan=mergeData(base,l,remote);
 assert.deepEqual(plan.conflicts.map(c=>c.id),['session:'+day+'A']);
 assert.equal(mergeData(base,l,remote,'local').data.actual[day+'A0:0'],45);
 assert.equal(mergeData(base,l,remote,'remote').data.actual[day+'A0:0'],50);
 assert.deepEqual(mergeData(base,l,remote,'local').data.completed[day+'B'],remote.completed[day+'B']);
});
test('Suppression et modification indépendantes, pas de résurrection de donnée supprimée',()=>{
 const base=edit(emptyData(),'A'),local={...base,actual:{}},remote=edit(base,'B');
 const m=mergeData(base,local,remote);assert.equal(m.conflicts.length,0);
 assert.equal(m.data.actual[day+'A0:0'],undefined);assert.equal(m.data.actual[day+'B0:0'],60);
});
test('Deux changements sur une même variante ne se combinent pas aveuglément',()=>{
 const local={...emptyData(),progressionChanges:[{p:'A' as const,name:'Pompes murales',from:'2027-01-25',offset:1,reason:'reduce' as const,evidence:['2027-01-24']}]};
 const remote={...emptyData(),progressionChanges:[{...local.progressionChanges[0],from:'2027-01-26'}]};
 assert.equal(mergeData(emptyData(),local,remote).conflicts.length,1);
});
test('Ordre des clés JSONB ignoré; modifications pendant l’envoi préservées par seconde fusion',()=>{
 const initial=edit(emptyData(),'A'),latest=edit(initial,'A','2027-02-01',12),saved=edit(initial,'B');
 const reversed=Object.fromEntries(Object.entries(initial).reverse()) as DuoData;assert.ok(sameData(initial,reversed));
 const after=mergeData(initial,latest,saved);assert.equal(after.conflicts.length,0);
 assert.equal(after.data.actual['2027-02-01A0:0'],12);assert.equal(after.data.actual[day+'B0:0'],60);
});
test('Validation stricte du rattachement, de la révision et du cache local',()=>{
 const base=emptyData(),c:CloudCache={version:1,member,revision:0,base,data:edit(base,'A')};
 assert.ok(pending(c));assert.deepEqual(parseCache(JSON.stringify(c),member),c);
 assert.throws(()=>parseCache(JSON.stringify(c),{...member,profile:'B'}));
 assert.throws(()=>parseMember({...member,userId:'foo'}));
 assert.throws(()=>parseRemote({id:member.duoId,revision:-1,payload:base,updated_at:''},member.duoId));
 assert.throws(()=>parseRemote({id:member.duoId,revision:1,payload:{sessions:[]},updated_at:''},member.duoId));
});
