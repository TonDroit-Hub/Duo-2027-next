import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {DuoData,CompletedSession,Person} from '../lib/types';
import {emptyData,decodeBackup} from '../lib/storage.ts';
import {bounds,calendarWeek,calendarMonth,sessionSummary,measurementPoints,performancePoints,pointSummary,measureValue,deltaLabel} from '../lib/dashboard.ts';
import {readInitialFile,validInitial,validRetest,latestRetest} from '../lib/assessments.ts';
import {mergeData,sameData} from '../lib/sync.ts';
import {weekday} from '../lib/progression.ts';
const r=(date:string,p:Person,done=2,total=2,feel='Adapté'):CompletedSession=>({date,p,done,total,feel,day:weekday(date)});
test('Fenêtres calendaires : dates ISO, semaine lundi, mois et aucune journée future en 2027',()=>{
 assert.deepEqual(bounds('7','2027-01-04'),{from:'2026-12-29',to:'2027-01-04'});
 assert.deepEqual(calendarWeek('2027-01-03'),{from:'2026-12-28',to:'2027-01-03'});
 assert.deepEqual(calendarWeek('2027-01-04'),{from:'2027-01-04',to:'2027-01-04'});
 assert.deepEqual(calendarMonth('2027-02-06'),{from:'2027-02-01',to:'2027-02-06'});
 assert.deepEqual(bounds('2027','2028-01-02'),{from:'2027-01-01',to:'2027-12-31'});
 assert.equal(sessionSummary(emptyData(),'A',bounds('2027','2026-12-30')).scheduled,0);
});
test('Assiduité : hors repos, un bilan partiel compte comme enregistré, profil et futur exclus',()=>{
 const data:DuoData={...emptyData(),completed:{
  '2027-01-01A':r('2027-01-01','A',1,3),
  '2027-01-02A':r('2027-01-02','A',2,2),
  '2027-01-03A':r('2027-01-03','A',1,1),
  '2027-01-04B':r('2027-01-04','B',3,3),
  '2027-01-05A':r('2027-01-05','A',4,4)
 },sessions:{'2027-01-04A0':[true]},actual:{'2027-01-04A0:0':10}};
 const s=sessionSummary(data,'A',bounds('2027','2027-01-04'));
 assert.deepEqual({count:s.count,full:s.full,partial:s.partial,drafts:s.drafts,validated:s.validated,prescribed:s.prescribed,scheduled:s.scheduled,registered:s.registered,recovery:s.recovery},{count:3,full:2,partial:1,drafts:1,validated:4,prescribed:6,scheduled:3,registered:2,recovery:1});
});
test('Inconfort et ressenti : dates uniques, brouillons inclus, défaut Adapté non assimilé à une saisie explicite',()=>{
 const d:DuoData={...emptyData(),completed:{'2027-01-04A':r('2027-01-04','A',1,2,'Inconfort'),'2027-01-02A':r('2027-01-02','A')},exerciseFeedback:{'2027-01-04A0':{feel:'Inconfort'},'2027-01-03A0':{feel:'Inconfort'},'2027-01-01B0':{feel:'Inconfort'}},sessionFeels:{'2027-01-04A':'Inconfort'}};
 const s=sessionSummary(d,'A',bounds('30','2027-01-04'));assert.equal(s.discomfort,2);assert.equal(s.feedbackDays,2);
});
test('Mensurations : vide, décimales françaises, valeurs invalides et mesures multiples par date',()=>{
 const d:DuoData={...emptyData(),measures:[
 {p:'A',date:'2027-01-01',w:'97,5',waist:'101'},
 {p:'A',date:'2027-01-01',w:'97.2',waist:''},
 {p:'A',date:'2027-01-02',w:'',waist:'100'},
 {p:'B',date:'2027-01-02',w:'75',waist:'80'},
 {p:'A',date:'2027-01-03',w:'94',waist:'99'},
 {p:'A',date:'2027-01-04',w:'oops',waist:'0'},
 {p:'A',date:'2027-02-04',w:'80',waist:'89'}]};
 const range=bounds('30','2027-01-04');assert.deepEqual(measurementPoints(d,'A','w',range),[{date:'2027-01-01',value:97.2},{date:'2027-01-03',value:94}]);
 assert.deepEqual(measurementPoints(d,'A','waist',range).map(p=>p.value),[101,100,99]);
 assert.equal(pointSummary([]).change,null);assert.equal(pointSummary([{date:'2027-01-01',value:4}]).change,null);
 assert.equal(deltaLabel(pointSummary(measurementPoints(d,'A','w',range)).change!),'-3,2');
 assert.equal(measureValue(' ', 'w'),null);assert.equal(measureValue('0','waist'),null);assert.equal(measureValue('1e2','w'),null);
});
test('Performance : séries chiffrées et validées, variantes distinctes, dates et profils indépendants',()=>{
 const name='Pompes murales';
 const d:DuoData={...emptyData(),completed:{
 '2027-01-04A':{...r('2027-01-04','A'),actual:[{name,sets:[12,20,13],completedSets:[true,false,true],skipped:[2],prescribed:{sets:3,target:12}}]},
 '2027-01-07A':{...r('2027-01-07','A'),actual:[{name,sets:[14,15],completedSets:[true,true],prescribed:{sets:2,target:12}}]},
 '2027-01-11A':{...r('2027-01-11','A'),actual:[{name,sets:[30]}]},
 '2027-01-04B':{...r('2027-01-04','B'),actual:[{name,sets:[50],completedSets:[true]}]},
 '2027-01-16A':{...r('2027-01-16','A'),actual:[{name:'Pompes inclinées ou murales',sets:[80],completedSets:[true]}]},
 '2027-01-18A':{...r('2027-01-18','A'),actual:[{name,sets:[100],completedSets:[true]}]} }};
 const stat=performancePoints(d,'A',name,bounds('30','2027-01-16'));
 assert.deepEqual(stat.points,[{date:'2027-01-04',value:12},{date:'2027-01-07',value:15}]);assert.equal(stat.ignored,1);assert.equal(stat.unit,'répétitions');
 assert.equal(performancePoints(d,'A','Pompes inclinées ou murales',bounds('30','2027-01-16')).points.length,0);
 assert.equal(performancePoints(d,'B','Gainage au mur',bounds('30','2027-01-16')).unit,'secondes');
});
test('Import privé des repères, validation de test, dernier suivi par mouvement (pas par séance)',()=>{
 const tests=readInitialFile(JSON.stringify({format:'duo2027-initial-tests-v1',profiles:{A:{period:'2026-12',values:{wall:{value:12}}},B:{period:'2026-12',values:{wall:{value:4}}}}}));
 assert.equal(tests.B.values.wall?.value,4);
 assert.throws(()=>readInitialFile('{}'));
 assert.equal(validInitial({period:'2026-99',values:{wall:{value:1}}}),false);
 assert.equal(validRetest({p:'A',date:'2027-01-04',values:{knee:3}}),false);
 assert.equal(validRetest({p:'A',date:'2027-01-04',values:{wall:2.5}}),false);
 const d:DuoData={...emptyData(),initialTests:tests,retests:{
  '2027-01-04A':{date:'2027-01-04',p:'A',values:{wall:15,bridge:8}},
  '2027-01-05A':{date:'2027-01-05',p:'A',values:{bridge:12}},
  '2027-01-06B':{date:'2027-01-06',p:'B',values:{wall:20}},
  '2027-01-10A':{date:'2027-01-10',p:'A',values:{wall:99}}
 }};
 assert.equal(latestRetest(d,'A','wall','2027-01-07')?.values.wall,15);
 assert.deepEqual(decodeBackup(JSON.stringify(d)),d);
 assert.throws(()=>decodeBackup(JSON.stringify({...d,retests:{wrong:d.retests!['2027-01-04A']}})));
});
test('Fusion cloud : repères et tests de suivi séparés par profil/date, même date concurrente signalée',()=>{
 const base=emptyData();
 const l:DuoData={...base,initialTests:{A:{period:'2026-12',values:{wall:{value:12}}}},retests:{'2027-01-04A':{date:'2027-01-04',p:'A',values:{wall:14}}}};
 const r:DuoData={...base,initialTests:{B:{period:'2026-12',values:{wall:{value:6}}}},retests:{'2027-01-04B':{date:'2027-01-04',p:'B',values:{wall:7}}}};
 const combined=mergeData(base,l,r);assert.equal(combined.conflicts.length,0);assert.equal(Object.keys(combined.data.initialTests!).length,2);assert.equal(Object.keys(combined.data.retests!).length,2);
 const other={...l,retests:{'2027-01-04A':{date:'2027-01-04',p:'A' as const,values:{wall:13}}}};
 assert.deepEqual(mergeData(base,l,other).conflicts.map(c=>c.id),['retest:2027-01-04A']);
 assert.ok(sameData(base,decodeBackup(JSON.stringify(base))));
});
