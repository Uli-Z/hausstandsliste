<script>
  import { historyDetails } from '../src/lib/historyDetails.js';
  import { itemDisplayName } from '../src/lib/itemNames.js';
  import { translate, locale, formatMoney, formatPercent } from '../src/lib/i18n.js';
  export let project;
  export let event;
  export let itemId=null;
  export let personId=null;
  $: details=historyDetails(project,event,{itemId,personId});
  $: names=new Map(project.people.map(p=>[p.id,p.name]));
  $: items=new Map(project.items.map(i=>[i.id,itemDisplayName(i)]));
  $: cash=cents=>formatMoney(cents/100,$locale);
  const fraction=(units,total)=>total?units/total:0;
</script>
{#each details.items as item}
  <section class="history-detail">
    {#if !itemId}<strong>{items.get(item.itemId)||item.itemId}</strong>{/if}
    {#if item.incomplete}
      <p role="alert">{$translate('history.incomplete')}</p>
    {:else}
      <div class="history-caption">{$translate(item.type==='item-added'?'items.startValue':'items.currentValue')}: <strong>{cash(item.valueCents)}</strong> · {event.date}</div>
      <div class="history-table">
        <table class="tight">
          <thead><tr><th>{$translate('ui.person-1i84mn4')}</th><th>{$translate('history.before')}</th><th>{$translate('history.after')}</th><th>{$translate('history.delta')}</th>{#if item.type==='item-added'&&item.rows.some(r=>r.fundedCents!==null)}<th>{$translate('history.funded')}</th>{/if}</tr></thead>
          <tbody>
          {#each item.rows as r (r.personId)}
            <tr>
              <td>{names.get(r.personId)||r.personId}</td>
              <td>{r.beforeUnits}/{r.beforeTotal}<small>{formatPercent(fraction(r.beforeUnits,r.beforeTotal),$locale)} · {cash(r.beforeCents)}</small></td>
              <td>{r.afterUnits}/{r.afterTotal}<small>{formatPercent(fraction(r.afterUnits,r.afterTotal),$locale)} · {cash(r.afterCents)}</small></td>
              <td class:positive={r.deltaCents>0} class:negative={r.deltaCents<0}>{r.deltaCents>0?'+':''}{cash(r.deltaCents)}</td>
              {#if item.type==='item-added'&&item.rows.some(r=>r.fundedCents!==null)}<td>{r.fundedCents===null?'—':cash(r.fundedCents)}</td>{/if}
            </tr>
          {/each}
          </tbody>
        </table>
      </div>
      {#if item.reason}<small>{item.reason}</small>{/if}
    {/if}
  </section>
{/each}
{#if personId && details.items.length && !details.items.some(i=>i.incomplete)}
  <p class="history-caption">{$translate('history.personalTotal')}: <strong>{cash(details.beforePersonCents)} → {cash(details.beforePersonCents+details.deltaCents)}</strong></p>
{/if}
<style>
.history-detail{display:grid;gap:7px;margin:10px 0;min-width:0}
.history-caption,small{font-size:12px;color:var(--muted)}
td small{display:block;white-space:normal}
.history-table{overflow-x:auto;max-width:100%}
td,th{vertical-align:top}
</style>
