import { projectBeforeEvent, projectAt } from './projector.js';
import { allocateCents } from './centAllocation.js';
import { valueAtCents } from './valuation.js';
import { resolveShareEvent } from './shareUnits.js';
import { recordedContributions } from './purchaseFinancing.js';
import { shareTotal } from './domain.js';

// Read-only reconstruction at the precise event position, not end of day.
// Monetary allocations always use the common integer-cent allocator.
export function historyDetails(project, event, {itemId=null,personId=null}={}) {
  const before=projectBeforeEvent(project,event.id,event.date,event.order);
  const children=event.type==='redistribution-executed' ? event.events || [] : [event];
  const items=[];
  for(const child of children) {
    if(!['item-added','item-ended','shares-set'].includes(child.type) || (itemId && child.itemId!==itemId)) continue;
    const old=before.activeItems.find(i=>i.id===child.itemId);
    if(child.type!=='item-added' && !old) continue;
    const valueCents=child.type==='item-added'
      ? valueAtCents(child.valuation,child.initialValue,event.date,event.date) : old.valueCents;
    const prior=child.type==='item-added'?{}:old.shares;
    let next;
    try {
      next=child.type==='item-ended'?{}:child.type==='item-added'?child.shares||{}:resolveShareEvent(prior,child);
    } catch { items.push({itemId:child.itemId,incomplete:true,rows:[]}); continue; }
    const a=allocateCents(valueCents,prior), b=allocateCents(valueCents,next);
    const contributions=child.type==='item-added'?recordedContributions(child):null;
    const rows=[...new Set([...Object.keys(prior),...Object.keys(next),...Object.keys(contributions||{})])].map(id=>({
      personId:id,beforeUnits:prior[id]||0,afterUnits:next[id]||0,
      beforeTotal:shareTotal(prior),afterTotal:shareTotal(next),
      beforeCents:a[id]||0,afterCents:b[id]||0,
      deltaCents:(b[id]||0)-(a[id]||0),
      fundedCents:contributions?contributions[id]||0:null
    })).filter(r=>!personId || r.personId===personId);
    if(personId && !rows.some(r=>r.beforeUnits||r.afterUnits||r.fundedCents)) continue;
    items.push({itemId:child.itemId,valueCents,rows,financialMode:child.financialMode??event.financialMode,
      reason:child.reason||'',type:child.type});
  }
  return {items,beforePersonCents:personId?before.allPeople.find(p=>p.id===personId)?.totalValueCents??0:null,
    deltaCents:items.reduce((sum,item)=>sum+item.rows.reduce((s,r)=>s+r.deltaCents,0),0)};
}

// Compare the same holdings at each date, with and without depreciation.
// The difference is not cumulative lifetime depreciation.
export function personalValueAt(project,personId,date) {
  const p=projectAt(project,date);
  const holdings=p.allPeople.find(person=>person.id===personId)?.holdings||[];
  return {date,residualCents:holdings.reduce((s,h)=>s+h.valueCents,0),
    originalCents:holdings.reduce((s,h)=>s+(allocateCents(Math.round(h.item.runtime.initialValue*100),h.item.shares)[personId]||0),0)};
}
