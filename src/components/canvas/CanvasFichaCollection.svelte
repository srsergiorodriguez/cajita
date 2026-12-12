<script>
  import AssetThumb from '../shell/AssetThumb.svelte';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { t } from '../../lib/i18n/index.svelte.js';
  import { fichaCollectionView, foldFichaText } from '../../lib/domain/ficha-collection.js';
  import FichaDetailDialog from '../ficha/FichaDetailDialog.svelte';
  import Icon from '../ui/Icon.svelte';

  let { project, element } = $props();
  let detailRecord = $state(null);
  let detailRecordOpen = $state(false);
  let query = $state('');
  let filters = $state({});
  let page = $state(0);
  const view = $derived(fichaCollectionView(project, element.collection));
  const config = $derived(view.config);
  const fields = $derived(view.filterFields);
  const filteredCards = $derived(view.cards.filter((card) =>
    (!query || card.search.includes(foldFichaText(query))) &&
    fields.every(({ field }) => !filters[field.id] || card.filters[field.id] === filters[field.id])
  ));
  const records = $derived(filteredCards.map((card) => card.record));
  const pages = $derived(Math.max(1, Math.ceil(records.length / config.pageSize)));
  const pageRecords = $derived(records.slice(page * config.pageSize, (page + 1) * config.pageSize));
  const cardRows = $derived(new Map(view.cards.map((card) => [card.record.id, card.rows])));
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)};--ficha-columns:${config.columns}`
  );
  function assetFor(record) {
    return project?.assets?.[record.assetId] ?? null;
  }
  function rows(record) {
    return cardRows.get(record.id) ?? [];
  }

  $effect(() => { if (page >= pages) page = Math.max(0, pages - 1); });
  $effect(() => { query; filters; page = 0; });
</script>

<div class="ficha-collection-preview ficha-collection-preview--{config.view}" style={vars}>
  {#if config.search || fields.length}
    <div class="collection-toolbar">
      {#if config.search}<input class="search-preview" type="search" placeholder={t('ficha.collectionSearchPlaceholder')} bind:value={query} />{/if}
      {#each fields as { field, values } (field.id)}
        <label class="filter-preview">{field.label}
          <select value={filters[field.id] ?? ''} onchange={(event) => (filters = { ...filters, [field.id]: event.currentTarget.value })}>
            <option value="">{t('ficha.collectionAll')}</option>
            {#each values as value (value)}<option value={foldFichaText(value)}>{value}</option>{/each}
          </select>
        </label>
      {/each}
      <span class="count-preview">{t('ficha.collectionCount', { count: records.length })}</span>
    </div>
  {/if}
  {#if records.length}
    <div class="collection-grid">
      {#each pageRecords as record (record.id)}
        <div
          class="collection-card"
          data-ficha-interactive
          role="button"
          tabindex="0"
          onclick={(event) => { event.stopPropagation(); detailRecord = record; detailRecordOpen = true; }}
          onkeydown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              detailRecord = record;
              detailRecordOpen = true;
            }
          }}
        >
          {#if assetFor(record)}
            <div class="collection-image"><AssetThumb asset={assetFor(record)} projectId={project.id} fit={project.fichaSettings?.fit ?? 'contain'} bare /></div>
          {:else}
            <div class="collection-image collection-image--empty">ficha</div>
          {/if}
          <div class="collection-copy">
            {#if config.showCode}<span class="collection-code">{record.code}</span>{/if}
            <strong>{record.label}</strong>
            {#if rows(record).length}
              <dl>
                {#each rows(record) as row (row.field.id)}
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                {/each}
              </dl>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <p class="collection-empty">{config.emptyText || t('ficha.collectionEmptyDefault')}</p>
  {/if}
  {#if pages > 1}
    <div class="collection-pager">
      <button type="button" data-ficha-interactive disabled={page === 0} onclick={(event) => { event.stopPropagation(); page -= 1; }} aria-label={t('ficha.previousPage')}>←</button>
      <span>{t('ficha.pageStatus', { page: page + 1, pages })}</span>
      <button type="button" data-ficha-interactive disabled={page >= pages - 1} onclick={(event) => { event.stopPropagation(); page += 1; }} aria-label={t('ficha.nextPage')}>→</button>
    </div>
  {/if}
</div>
{#if detailRecord}
  <FichaDetailDialog bind:open={detailRecordOpen} project={project} record={detailRecord} />
{/if}

<style>
  .ficha-collection-preview {
    display: flex;
    flex-direction: column;
    gap: 1.2cqw;
    width: 100%;
    height: 100%;
    overflow: hidden;
    color: var(--ficha-ink);
    pointer-events: none;
  }
  .collection-toolbar {
    display: flex;
    align-items: end;
    flex-wrap: wrap;
    gap: 1cqw;
    padding-bottom: 0.8cqw;
    border-bottom: 1px solid color-mix(in srgb, var(--ficha-accent) 35%, transparent);
  }
  .search-preview {
    flex: 1 1 14cqw;
    min-width: 12cqw;
    padding: 0.6cqw 0.8cqw;
    border: 1px solid var(--ficha-accent);
    background: var(--ficha-bg);
    color: var(--ficha-ink);
    font: 1.25cqw 'Space Mono', monospace;
  }
  .filter-preview {
    display: flex;
    flex-direction: column;
    gap: 0.3cqw;
    font: 1.05cqw 'Space Mono', monospace;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .filter-preview select {
    padding: 0.45cqw 0.6cqw;
    border: 1px solid var(--ficha-accent);
    background: var(--ficha-bg);
    color: var(--ficha-ink);
    font: 1.15cqw 'Space Mono', monospace;
    color: var(--ficha-ink);
    background: var(--ficha-bg);
    border: 1px solid var(--ficha-accent);
    padding: 0.45cqw 0.6cqw;
  }
  .count-preview {
    margin-left: auto;
    font: 1.1cqw 'Space Mono', monospace;
    opacity: 0.7;
  }
  .ficha-collection-preview--list .collection-grid,
  .ficha-collection-preview--table .collection-grid { grid-template-columns: minmax(0, 1fr); }
  .ficha-collection-preview--list .collection-card,
  .ficha-collection-preview--table .collection-card { flex-direction: row; align-items: stretch; }
  .ficha-collection-preview--list .collection-image,
  .ficha-collection-preview--table .collection-image { width: 22%; flex: 0 0 22%; }
  .collection-grid {
    display: grid;
    grid-template-columns: repeat(var(--ficha-columns, 3), minmax(0, 1fr));
    gap: 1.2cqw;
    align-content: start;
    overflow: auto;
    min-height: 0;
  }
  .collection-card {
    pointer-events: auto;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: var(--ficha-border) solid var(--ficha-accent);
    border-radius: var(--ficha-radius);
    background: var(--ficha-bg);
    color: var(--ficha-ink);
  }
  .collection-image {
    width: 100%;
    aspect-ratio: 1;
    overflow: hidden;
  }
  .collection-image :global(.asset-thumb) {
    width: 100%;
    height: 100%;
    border: 0;
  }
  .collection-image--empty {
    display: grid;
    place-items: center;
    font: 1.2cqw 'Space Mono', monospace;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    opacity: 0.5;
  }
  .collection-copy {
    display: flex;
    flex-direction: column;
    gap: 0.45cqw;
    padding: 1cqw;
  }
  .collection-code {
    font: 1cqw 'Space Mono', monospace;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    opacity: 0.65;
  }
  .collection-pager { display: flex; align-items: center; justify-content: flex-end; gap: .6cqw; font: 1cqw 'Space Mono', monospace; opacity: .75; }
  .collection-pager button { padding: .2cqw .6cqw; border: 1px solid var(--ficha-accent); background: transparent; color: inherit; font: inherit; cursor: pointer; }
  .collection-pager button:disabled { opacity: .35; cursor: default; }
  .collection-copy strong {
    font-family: var(--ficha-heading);
    font-size: 1.7cqw;
    line-height: 1.05;
    font-weight: 700;
  }
  .collection-copy dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2cqw 0.7cqw;
    margin: 0.4cqw 0 0;
  }
  .collection-copy dt {
    font: 1cqw 'Space Mono', monospace;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.6;
  }
  .collection-copy dd {
    margin: 0;
    font: 1.1cqw 'Space Mono', monospace;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .collection-empty {
    margin: auto;
    padding: 2cqw;
    font: 1.4cqw 'Space Mono', monospace;
    text-align: center;
    opacity: 0.65;
  }
</style>
