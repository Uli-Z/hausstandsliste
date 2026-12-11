<script>
  import { onMount } from 'svelte';
  import { translate } from '../src/lib/i18n.js';
  import metadata from '../package.json';
  export let close;
  let element;
  const repository='https://github.com/Uli-Z/hausstandsliste';
  const version=import.meta.env.VITE_HAUSSTAND_RELEASE_TAG || metadata.version;
  onMount(()=>element.showModal());
</script>
<dialog bind:this={element} class="about-dialog" aria-labelledby="about-title" on:cancel|preventDefault={close}>
  <div class="modal-header">
    <h3 id="about-title">{$translate('about.title')}</h3>
    <button type="button" class="ghost" aria-label={$translate('sessionLog.close')} on:click={close}>✕</button>
  </div>
  <div class="modal-body stack">
    <strong>Hausstandsliste</strong>
    <p>{$translate('about.description')}</p>
    <dl>
      <dt>{$translate('about.version')}</dt><dd>{version}</dd>
      <dt>{$translate('about.license')}</dt><dd>{#if metadata.license}<a href={repository+'/blob/master/LICENSE'} target="_blank" rel="noopener noreferrer">{metadata.license}</a>{:else}{$translate('about.noLicense')}{/if}</dd>
    </dl>
    <a href={repository} target="_blank" rel="noopener noreferrer">{$translate('about.repository')}</a>
    <a href={repository+'/releases'} target="_blank" rel="noopener noreferrer">{$translate('about.releases')}</a>
  </div>
  <div class="modal-footer"><button type="button" on:click={close}>{$translate('sessionLog.close')}</button></div>
</dialog>
<style>
  .about-dialog{width:min(440px,calc(100% - 32px));max-height:90vh;padding:0;border:1px solid var(--border);border-radius:12px;background:var(--panel);color:var(--text);overflow:auto}
  .about-dialog::backdrop{background:rgba(0,0,0,.45)}
  dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0}
  dt{color:var(--muted)}
  dd{margin:0;overflow-wrap:anywhere}
  a{color:var(--accent);overflow-wrap:anywhere}
</style>
