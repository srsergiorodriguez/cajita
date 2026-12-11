<script>
  import AssetThumb from '../shell/AssetThumb.svelte';
  import FichaImageDialog from './FichaImageDialog.svelte';
  import { fontStack } from '../../lib/domain/elements.js';
  import { fichaFields, fichaCardRows, isSafeFichaUrl } from '../../lib/domain/fichas.js';
  import { normaliseFichaStyle } from '../../lib/domain/ficha-style.js';
  import { t } from '../../lib/i18n/index.svelte.js';

  let { project = null, record = null } = $props();
  const style = $derived(normaliseFichaStyle(project?.fichaStyle));
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`
  );
  const fields = $derived(
    record
      ? fichaCardRows(project, record).filter((row) => row.field.visible !== false)
      : []
  );
  let selectedImage = $state(null);
  let imageOpen = $state(false);
  const gallery = $derived(
    record
      ? [record.assetId, ...(record.assetIds ?? [])]
          .filter(Boolean)
          .filter((id, index, list) => list.indexOf(id) === index)
          .map((id) => project?.assets?.[id])
          .filter(Boolean)
      : []
  );
</script>

{#if record}
  <article class="ficha-detail" style={vars}>
    <header>
      {#if record.code}<span class="code">{record.code}</span>{/if}
      <h2>{record.label}</h2>
    </header>
    {#if gallery.length}
      <div class="gallery" class:single={gallery.length === 1}>
        {#each gallery as asset (asset.id)}
          <button type="button" class="gallery-button" onclick={() => { selectedImage = asset; imageOpen = true; }}>
            <AssetThumb {asset} projectId={project.id} fit={project.fichaSettings?.fit ?? 'contain'} bare />
          </button>
        {/each}
      </div>
    {/if}
    {#if fields.length}
      <dl>
        {#each fields as row (row.field.id)}
          <dt>{row.label}</dt>
          <dd>
            {#if row.field.type === 'url' && isSafeFichaUrl(row.value)}
              <a href={row.value} target="_blank" rel="noopener noreferrer">{row.value}</a>
            {:else}
              {row.value}
            {/if}
          </dd>
        {/each}
      </dl>
    {:else}
      <p class="empty">{t('ficha.noFields')}</p>
    {/if}
  </article>
  <FichaImageDialog bind:open={imageOpen} projectId={project?.id} asset={selectedImage} />
{/if}

<style>
  .ficha-detail {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-4);
    border: var(--ficha-border) solid var(--ficha-accent);
    border-radius: var(--ficha-radius);
    background: var(--ficha-bg);
    color: var(--ficha-ink);
    font-family: var(--ficha-body);
  }
  header { display: flex; flex-direction: column; gap: 3px; }
  .code { color: var(--ficha-accent); font-family: var(--ficha-body); font-size: var(--text-2xs); letter-spacing: 0.08em; text-transform: uppercase; }
  h2 { margin: 0; font-family: var(--ficha-heading); font-size: var(--text-xl); line-height: 1.05; }
  .gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-2); }
  .gallery.single { grid-template-columns: minmax(0, 1fr); max-width: 360px; }
  .gallery-button { display: block; padding: 0; border: 0; background: transparent; cursor: zoom-in; }
  .gallery :global(.asset-thumb) { width: 100%; aspect-ratio: 1; }
  dl { display: grid; grid-template-columns: minmax(100px, 0.35fr) minmax(0, 1fr); gap: var(--space-2) var(--space-3); margin: 0; }
  dt { color: var(--ficha-accent); font-size: var(--text-2xs); letter-spacing: 0.06em; text-transform: uppercase; }
  dd { margin: 0; overflow-wrap: anywhere; font-size: var(--text-sm); line-height: 1.4; }
  a { color: inherit; text-decoration-thickness: 1px; text-underline-offset: 2px; }
  .empty { color: inherit; opacity: 0.6; }
</style>
