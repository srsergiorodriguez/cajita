<script>
  import AssetThumb from '../shell/AssetThumb.svelte';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { t } from '../../lib/i18n/index.svelte.js';
  import { fichaCollectionPage, fichaCollectionView, foldFichaText } from '../../lib/domain/ficha-collection.js';
  import { FICHA_COLLECTION_CSS } from '../../lib/export/ficha-collection-css.js';
  import FichaDetailDialog from '../ficha/FichaDetailDialog.svelte';

  let { project, element } = $props();
  let detailRecord = $state(null);
  let detailRecordOpen = $state(false);
  let query = $state('');
  let filters = $state({});
  let page = $state(0);
  const view = $derived(fichaCollectionView(project, element.collection));
  const config = $derived(view.config);
  const fields = $derived(view.filterFields);
  const pageView = $derived(fichaCollectionPage(view, { page, query, filters }));
  const records = $derived(pageView.records);
  const pageRecords = $derived(pageView.pageCards.map((card) => card.record));
  const pages = $derived(pageView.pages);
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
  $effect(() => { if (page >= pages) page = pages - 1; });
  $effect(() => { query; filters; page = 0; });
</script>

{@html `<style>${FICHA_COLLECTION_CSS}</style>`}
<div class="ficha-archive ficha-archive--{config.view}" style={vars}>
  {#if config.search || fields.length}
    <div class="ficha-archive-toolbar">
      {#if config.search}
        <input data-ficha-interactive type="search" placeholder={t('ficha.collectionSearchPlaceholder')} bind:value={query} />
      {/if}
      {#each fields as { field, values } (field.id)}
        <label class="ficha-archive-filter">
          {field.label}
          <select data-ficha-interactive value={filters[field.id] ?? ''} onchange={(event) => (filters = { ...filters, [field.id]: event.currentTarget.value })}>
            <option value="">{t('ficha.collectionAll')}</option>
            {#each values as value (value)}<option value={foldFichaText(value)}>{value}</option>{/each}
          </select>
        </label>
      {/each}
      <span class="ficha-archive-count">{t('ficha.collectionCount', { count: records.length })}</span>
    </div>
  {/if}
  {#if records.length}
    <div class="ficha-archive-grid">
      {#each pageRecords as record (record.id)}
        <div
          class="ficha-archive-card"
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
            <div class="ficha-archive-image"><AssetThumb asset={assetFor(record)} projectId={project.id} fit={project.fichaSettings?.fit ?? 'contain'} bare /></div>
          {:else}
            <div class="ficha-archive-image ficha-archive-image--empty">ficha</div>
          {/if}
          <div class="ficha-archive-copy">
            {#if config.showCode}<span class="ficha-archive-code">{record.code}</span>{/if}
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
    <p class="ficha-archive-empty">{config.emptyText || t('ficha.collectionEmptyDefault')}</p>
  {/if}
  {#if pages > 1}
    <div class="ficha-archive-pager">
      <button type="button" data-ficha-interactive disabled={page === 0} onclick={(event) => { event.stopPropagation(); page -= 1; }} aria-label={t('ficha.previousPage')}>←</button>
      <span>{t('ficha.pageStatus', { page: page + 1, pages })}</span>
      <button type="button" data-ficha-interactive disabled={page >= pages - 1} onclick={(event) => { event.stopPropagation(); page += 1; }} aria-label={t('ficha.nextPage')}>→</button>
    </div>
  {/if}
</div>
{#if detailRecord}
  <FichaDetailDialog bind:open={detailRecordOpen} project={project} record={detailRecord} />
{/if}
