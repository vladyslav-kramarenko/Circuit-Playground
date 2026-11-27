import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulate,validBoard,LESSONS,makePart,canPlace} from '../public/engine.mjs';
for(const lesson of LESSONS)test(lesson.id+' works only when switched on',()=>{
 assert.ok(validBoard(lesson.parts));
 assert.equal(simulate(lesson.parts).status,'open');
 assert.equal(simulate(lesson.parts.map(p=>p.id==='switch'?{...p,on:true}:p)).active.load,lesson.expected);
});
test('short circuit blocks loads',()=>assert.equal(simulate([makePart('b','B3B',2,1,1,1),makePart('w','3',2,1,1,2)]).status,'short'));
test('no battery',()=>assert.equal(simulate([]).status,'no-power'));
test('bounds, overlaps and duplicate ids',()=>{
 assert.ok(!canPlace([],makePart('w','3',6,4)));
 assert.ok(!validBoard([makePart('w','3',0,0),makePart('q','3',0,0)]));
 assert.ok(!validBoard([makePart('w','3',0,0),makePart('w','3',0,2)]));
});
test('inventory and polarity',()=>{
 assert.ok(!validBoard([makePart('a','S1',0,0),makePart('b','S1',0,2)]));
 const reversed=LESSONS[0].parts.map(p=>p.id==='switch'?{...p,on:true}:p.id==='load'?{...p,x:0,r:0}:p);
 assert.equal(simulate(reversed).status,'reverse');
});
