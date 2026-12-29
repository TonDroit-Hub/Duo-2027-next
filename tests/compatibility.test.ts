import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeBackup,emptyData} from '../lib/storage.ts';
import {localDate,weekDate,sessionKey,actualKey,unit,targetLabel,workout} from '../lib/program.ts';
import {library} from '../lib/library.ts';
import {plans} from '../lib/plans.ts';

test('DUO 0.3: conserve exactement les données et clés JSON',()=>{
 const original={sessions:{'2027-01-04A0':[true,null,false]},actual:{'2027-01-04A0:0':12},completed:{'2027-01-04A':{date:'2027-01-04',p:'A',day:1,feel:'Adapté',done:1,total:9,actual:[{name:'Pompes murales',sets:[12,null,null]}]}},measures:[{date:'2027-01-04',p:'B',w:'75',waist:''}],extension:{arbitrary:42}};
 assert.deepEqual(decodeBackup(JSON.stringify(original)),original);
});
test('DUO 0.1–0.2: champs optionnels complétés sans effacer les séries',()=>{
 assert.deepEqual(decodeBackup('{"sessions":{"2027-01-04B0":[true]},"measures":[]}'),{...emptyData(),sessions:{'2027-01-04B0':[true]}});
});
test('refuse une sauvegarde mal formée',()=>{
 for(const payload of ['{','null','{}','{"sessions":[],"measures":[]}','{"sessions":{},"measures":[],"actual":{"x":"invalid"}}','{"sessions":{},"measures":[null]}'])assert.throws(()=>decodeBackup(payload));
});
test('clés et date compatibles avec le dimanche de début de semaine en v0.3',()=>{
 const now=new Date(2027,0,4,22,30);
 assert.equal(localDate(now),'2027-01-04');
 assert.equal(weekDate(0,now),'2027-01-03');
 assert.equal(weekDate(6,now),'2027-01-09');
 assert.equal(sessionKey(weekDate(1,now),'A',2),'2027-01-04A2');
 assert.equal(actualKey('2027-01-04','B',2,1),'2027-01-04B2:1');
});
test('7 jours × 2 profils : chaque prescription possède sa fiche technique',()=>{
 assert.equal(Object.keys(library).length,17);
 for(const day of Object.values(plans))for(const p of ['A','B'] as const)for(const [name,sets] of day[p]){assert.ok(library[name],name);assert.ok(sets>0);}
 assert.equal(unit(workout(1,'B')[3]),'secondes');
 assert.equal(targetLabel(workout(1,'B')[3]),'15 s');
 assert.equal(unit(workout(0,'B')[0]),'secondes');
});
