<script>
  import { personalValueAt } from '../src/lib/historyDetails.js';
  import { translate, locale, formatMoney, formatDate } from '../src/lib/i18n.js';
  export let project;
  export let personId;
  export let asOfDate;
  function build(project,id,date) {
    const end=Date.parse(date+'T00:00:00Z');
    const dates=(project.events||[]).map(e=>e.date).filter(d=>d&&d<=date).sort();
    const start=Date.parse((dates[0]||date)+'T00:00:00Z');
    const span=Math.max(86400000,end-start);
    const sampled=new Set([...dates,date]);
    for(let i=0;i<=60;i++) sampled.add(new Date(start+(end-start)*i/60).toISOString().slice(0,10));
    // Include the day before each event to show changes in holdings separately
    // from gradual depreciation. All points use the shared date projection.
    for(const d of dates) {
      const t=Date.parse(d+'T00:00:00Z')-86400000;
      if(t>=start) sampled.add(new Date(t).toISOString().slice(0,10));
    }
    const points=[...sampled].sort().map(d=>personalValueAt(project,id,d));
    const max=Math.max(1,...points.flatMap(p=>[p.originalCents,p.residualCents]));
    const x=d=>38+414*(Date.parse(d+'T00:00:00Z')-start)/span;
    const y=v=>132-110*v/max;
    const path=key=>points.map((p,i)=>(i?'L':'M')+x(p.date)+' '+y(p[key])).join(' ');
    return {points,max,original:path('originalCents'),residual:path('residualCents'),last:points.at(-1),first:points[0]};
  }
  $: curve=build(project,personId,asOfDate);
</script>
<figure class="personal-curve">
  <figcaption><strong>{$translate('history.curveTitle')}</strong></figcaption>
  <div class="curve-facts">
    <div><small>{$translate('history.original')}</small><strong>{formatMoney(curve.last.originalCents/100,$locale)}</strong></div>
    <div><small>{$translate('history.residual')}</small><strong>{formatMoney(curve.last.residualCents/100,$locale)}</strong></div>
    <div><small>{$translate('history.loss')}</small><strong>{formatMoney((curve.last.originalCents-curve.last.residualCents)/100,$locale)}</strong></div>
  </div>
  <small>{formatMoney(curve.max/100,$locale)}</small>
  <svg viewBox="0 0 480 154" role="img" aria-label={$translate('history.curveTitle')}>
    <line x1="38" y1="22" x2="38" y2="132" class="axis"/>
    <line x1="38" y1="132" x2="452" y2="132" class="axis"/>
    <path d={curve.original} class="original"/>
    <path d={curve.residual} class="residual"/>
  </svg>
  <div class="curve-dates"><small>{formatDate(curve.first.date,$locale)}</small><small>{formatDate(asOfDate,$locale)}</small></div>
  <div class="legend"><span><i class="dashed"></i>{$translate('history.original')}</span><span><i></i>{$translate('history.residual')}</span></div>
</figure>
<style>
.personal-curve{margin:0;min-width:0}
.curve-facts{display:flex;flex-wrap:wrap;gap:12px 24px;margin:12px 0}
.curve-facts div{display:grid;gap:3px}
small,.legend{color:var(--muted);font-size:12px}
svg{display:block;width:100%;height:auto;max-height:210px}
.axis{stroke:var(--border)}
.original,.residual{fill:none;stroke-width:2;stroke-linejoin:round}
.original{stroke:var(--muted);stroke-dasharray:5 4}
.residual{stroke:var(--accent)}
.curve-dates,.legend{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
.legend{justify-content:flex-start;margin-top:8px}
.legend span{display:inline-flex;align-items:center;gap:5px}
i{width:16px;border-top:2px solid var(--accent)}
i.dashed{border-top:2px dashed var(--muted)}
</style>
