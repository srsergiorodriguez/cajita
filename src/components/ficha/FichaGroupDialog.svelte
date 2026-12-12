<script>
  import Dialog from '../ui/Dialog.svelte';
  import AssetThumb from '../shell/AssetThumb.svelte';
  import FichaDetailDialog from './FichaDetailDialog.svelte';
  import { t } from '../../lib/i18n/index.svelte.js';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';

  let { open = $bindable(false), project = null, title = '', recordIds = [] } = $props();
  let selected = $state(null);
  let selectedOpen = $state(false);
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(`--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`);
  const records = $derived(
    recordIds.map((id) => project?.fichas?.[id]).filter(Boolean)
  );
</script>

<Dialog bind:open {title} wide>
  <div class="group-gallery" style={vars}>
    {#each records as record (record.id)}
      <button type="button" class="group-card" onclick={() => { selected = record; selectedOpen = true; }}>
        {#if record.assetId && project.assets?.[record.assetId]}
          <AssetThumb asset={project.assets[record.assetId]} projectId={project.id} fit={project.fichaSettings?.fit ?? 'contain'} bare />
        {:else}
          <span class="empty">{t('ficha.image')}</span>
        {/if}
        <span class="copy">
          {#if project.fichaSettings?.showCode !== false}<small>{record.code}</small>{/if}
          <strong>{record.label}</strong>
        </span>
      </button>
    {:else}
      <p class="empty">{t('ficha.collectionEmptyDefault')}</p>
    {/each}
  </div>
  {#if records.length}<p class="count">{t('ficha.groupCount', { count: records.length })}</p>{/if}
</Dialog>

{#if selected}
  <FichaDetailDialog bind:open={selectedOpen} {project} record={selected} />
{/if}

<style>
  .group-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--space-3); max-height: calc(100vh - 220px); overflow: auto; padding-right: 4px; }
  .group-card { display: flex; flex-direction: column; gap: var(--space-2); padding: 0; border: var(--ficha-border) solid var(--ficha-accent); border-radius: var(--ficha-radius); background: var(--ficha-bg); color: var(--ficha-ink); font-family: var(--ficha-body); text-align: left; cursor: pointer; }
  .group-card :global(.asset-thumb) { width: 100%; aspect-ratio: 1; border: 0; }
  .group-card > .empty { display: grid; place-items: center; aspect-ratio: 1; color: var(--muted); font: var(--text-2xs) 'Space Mono', monospace; }
  .copy { display: flex; flex-direction: column; gap: 2px; padding: 0 var(--space-2) var(--space-2); min-width: 0; }
  .copy small { color: var(--ficha-accent); font: var(--text-3xs) 'Space Mono', monospace; text-transform: uppercase; }
  .copy strong { overflow: hidden; font-family: var(--ficha-heading); font-size: var(--text-sm); line-height: 1.15; text-overflow: ellipsis; }
  .count { margin: var(--space-2) 0 0; color: var(--ficha-ink); font: var(--text-2xs) var(--ficha-body), 'Space Mono', monospace; opacity: .65; }
  .empty { grid-column: 1 / -1; color: var(--ficha-ink); opacity: .65; }
</style>
