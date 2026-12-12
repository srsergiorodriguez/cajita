<script>
  import FichaDetailDialog from '../ficha/FichaDetailDialog.svelte';
  import { fichaCollectionHtml } from '../../lib/export/ficha-collection.js';
  import { FICHA_COLLECTION_CSS } from '../../lib/export/ficha-collection-css.js';
  import { fichaCollectionPage, fichaCollectionView } from '../../lib/domain/ficha-collection.js';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { assetUrl } from '../../lib/state/asset-urls.svelte.js';
  import { tick } from 'svelte';

  let { project, element, page = null } = $props();
  let host = $state(null);
  let query = $state('');
  let filters = $state({});
  let currentPage = $state(0);
  let detailRecord = $state(null);
  let detailRecordOpen = $state(false);
  let assetMap = $state({});
  let restoreFocus = $state(null);
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(`--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`);

  const view = $derived(fichaCollectionView(project, element.collection));
  const pageView = $derived(fichaCollectionPage(view, { page: currentPage, query, filters }));
  const html = $derived(
    fichaCollectionHtml(project, page, element, {
      preview: true,
      editor: true,
      state: { query, filters, page: currentPage },
      assetHref: (_project, _page, asset) => assetMap[asset.id] ?? ''
    })
  );

  $effect(() => {
    const ids = new Set();
    for (const record of view.records) {
      if (record.assetId) ids.add(record.assetId);
      for (const assetId of record.assetIds ?? []) ids.add(assetId);
    }
    let cancelled = false;
    Promise.all(
      [...ids].map(async (assetId) => [assetId, await assetUrl(project.id, assetId)])
    ).then((entries) => {
      if (!cancelled) assetMap = Object.fromEntries(entries);
    });
    return () => { cancelled = true; };
  });

  $effect(() => {
    const next = pageView.page;
    if (currentPage !== next) currentPage = next;
  });

  $effect(() => {
    html;
    if (!restoreFocus) return;
    const focus = restoreFocus;
    restoreFocus = null;
    tick().then(() => {
      const input = host?.querySelector(focus.selector);
      if (!input) return;
      input.focus();
      const position = Math.min(focus.position, input.value.length);
      input.setSelectionRange(position, position);
    });
  });

  function events(node) {
    const click = (event) => {
      const card = event.target.closest('[data-ficha-open]');
      if (card) {
        event.stopPropagation();
        detailRecord = project.fichas?.[card.getAttribute('data-ficha-open')] ?? null;
        if (detailRecord) detailRecordOpen = true;
        return;
      }
      const pager = event.target.closest('[data-ficha-preview-page]');
      if (pager) {
        event.stopPropagation();
        currentPage = Math.max(0, currentPage + (pager.getAttribute('data-ficha-preview-page') === 'next' ? 1 : -1));
      }
    };
    const input = (event) => {
      if (event.target.matches('[data-ficha-search]')) {
        query = event.target.value;
        currentPage = 0;
        restoreFocus = { selector: '[data-ficha-search]', position: event.target.selectionStart ?? query.length };
      }
    };
    const change = (event) => {
      const filter = event.target.closest('[data-ficha-filter]');
      if (!filter) return;
      const key = filter.getAttribute('data-ficha-filter');
      const field = view.filterFields.find((entry) => entry.field.key === key)?.field;
      filters = { ...filters, [field?.id ?? key]: filter.value };
      currentPage = 0;
    };
    const keydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('[data-ficha-open]');
      if (!card) return;
      event.preventDefault();
      detailRecord = project.fichas?.[card.getAttribute('data-ficha-open')] ?? null;
      if (detailRecord) detailRecordOpen = true;
    };
    node.addEventListener('click', click);
    node.addEventListener('input', input);
    node.addEventListener('change', change);
    node.addEventListener('keydown', keydown);
    return {
      destroy() {
        node.removeEventListener('click', click);
        node.removeEventListener('input', input);
        node.removeEventListener('change', change);
        node.removeEventListener('keydown', keydown);
      }
    };
  }
</script>

{@html `<style>${FICHA_COLLECTION_CSS}</style>`}
<div class="ficha-collection-host" style={vars} bind:this={host} use:events>
  {@html html}
</div>
{#if detailRecord}
  <FichaDetailDialog bind:open={detailRecordOpen} project={project} record={detailRecord} />
{/if}

<style>
  .ficha-collection-host { width: 100%; height: 100%; }
</style>
