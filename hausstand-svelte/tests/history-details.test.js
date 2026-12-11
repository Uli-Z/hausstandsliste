import test from 'node:test';
import assert from 'node:assert/strict';
import {historyDetails,personalValueAt,personalValueSeries} from '../src/lib/historyDetails.js';
const purchase={id:'buy',type:'item-added',itemId:'table',date:'2025-01-01',order:1,initialValue:300,valuation:{type:'linear',durationYears:0.1,minimumValue:90},shares:{a:1,b:1,c:1},financialMode:'derived',purchaseContributionsCents:{a:30000}};
const transfer={id:'transfer',type:'shares-set',itemId:'table',date:'2025-06-01',order:2,shareUnitDeltas:{a:1},financialMode:'none'};
const end={id:'end',type:'item-ended',itemId:'table',date:'2025-06-01',order:3,reason:'Disposed'};
const project={people:['a','b','c'].map(id=>({id,name:id})),items:[{id:'table',name:'Table'}],events:[purchase,transfer,end]};
test('history reconstructs exact same-day position, passive effects and residual value',()=>{
  const detail=historyDetails(project,transfer);
  assert.equal(detail.items[0].valueCents,9000);
  assert.deepEqual(detail.items[0].rows.map(r=>[r.personId,r.beforeUnits,r.afterUnits,r.beforeTotal,r.afterTotal,r.deltaCents]),[
    ['a',1,2,3,4,1500],['b',1,1,3,4,-750],['c',1,1,3,4,-750]]);
  const personal=historyDetails(project,transfer,{personId:'b'});
  assert.equal(personal.beforePersonCents,3000);
  assert.equal(personal.deltaCents,-750);
  const departure=historyDetails(project,end,{personId:'b'});
  assert.equal(departure.deltaCents,-2250);
  assert.equal(departure.items[0].rows[0].afterUnits,0);
});
test('purchase financing and ownership remain separate',()=>{
  const detail=historyDetails(project,purchase);
  assert.equal(detail.items[0].rows.find(r=>r.personId==='a').fundedCents,30000);
  assert.equal(detail.items[0].rows.find(r=>r.personId==='a').afterCents,10000);
});
test('personal value compares same holdings at original and residual valuations',()=>{
  assert.deepEqual(personalValueAt(project,'a','2025-05-01'),{date:'2025-05-01',originalCents:10000,residualCents:3000});
  assert.deepEqual(personalValueAt(project,'a','2025-06-01'),{date:'2025-06-01',originalCents:0,residualCents:0});
});

test('single replay series matches date projection and retains same-day transitions',()=>{
  const points=personalValueSeries(project,'a','2025-06-01');
  const last=points.at(-1);
  assert.deepEqual({date:last.date,originalCents:last.originalCents,residualCents:last.residualCents},personalValueAt(project,'a','2025-06-01'));
  assert.deepEqual(points.filter(p=>p.eventId).map(p=>[p.eventId,p.residualCents]),[['buy',10000],['transfer',4500],['end',0]]);
  for(const p of points.filter((p,i)=>!p.eventId && points[i+1]?.date!==p.date)) assert.equal(p.residualCents,personalValueAt(project,'a',p.date).residualCents);
});
