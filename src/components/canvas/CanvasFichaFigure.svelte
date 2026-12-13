<script>
  import FichaGroupDialog from '../ficha/FichaGroupDialog.svelte';
  import { fichaFigureHtml } from '../../lib/export/ficha-figure.js';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { fichaFigureData } from '../../lib/domain/ficha-figure.js';
  import { fichaDetailView } from '../../lib/domain/ficha-detail.js';
  import { assetUrl } from '../../lib/state/asset-urls.svelte.js';
  import { FICHA_FIGURE_CSS } from '../../lib/export/ficha-figure-css.js';

  let { project, element } = $props();
  let host = $state(null);
  let groupOpen = $state(false);
  let groupTitle = $state('');
  let groupIds = $state([]);
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(`--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`);
  const data = $derived(fichaFigureData(project, element.figure));
  let assetMap = $state({});
  $effect(() => {
    const ids = [];
    if (data.compare) {
      for (const record of [data.compare.first, data.compare.second]) {
        const image = fichaDetailView(project, record).images[0];
        if (image) ids.push(image.id);
      }
    }
    let cancelled = false;
    Promise.all(ids.map(async (id) => [id, await assetUrl(project.id, id)])).then((entries) => {
      if (!cancelled) assetMap = Object.fromEntries(entries);
    });
    return () => { cancelled = true; };
  });
  const html = $derived(fichaFigureHtml(project, element, { preview: true, editor: true, assetHref: (_project, _page, asset) => assetMap[asset.id] ?? '' }));

  function activate(target) {
    const node = target?.closest?.('[data-ficha-group]');
    if (!node || !host) return;
    const payload = host.querySelector('[data-ficha-figure-payload]');
    if (!payload) return;
    let groups;
    try { groups = JSON.parse(payload.textContent || '[]'); } catch { return; }
    const group = groups[Number(node.getAttribute('data-ficha-group'))];
    if (!group) return;
    groupTitle = group.title || '';
    groupIds = (group.records || []).map((record) => record.id).filter(Boolean);
    groupOpen = true;
  }

  function figureEvents(node) {
    const click = (event) => {
      if (event.target.closest('[data-ficha-group]')) {
        event.stopPropagation();
        activate(event.target);
      }
    };
    const input = (event) => {
      const range = event.target.closest('[data-ficha-compare-range]');
      if (!range) return;
      range.closest('[data-ficha-compare]')?.style.setProperty('--compare', `${range.value}%`);
    };
    const keydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (!event.target.closest('[data-ficha-group]')) return;
      event.preventDefault();
      activate(event.target);
    };
    node.addEventListener('click', click);
    node.addEventListener('keydown', keydown);
    node.addEventListener('input', input);
    return { destroy() { node.removeEventListener('click', click); node.removeEventListener('keydown', keydown); } };
  }
</script>

{@html `<style>${FICHA_FIGURE_CSS}</style>`}
<div class="ficha-figure-host" style={vars} use:figureEvents bind:this={host}>
  {@html html}
</div>
<FichaGroupDialog bind:open={groupOpen} project={project} title={groupTitle} recordIds={groupIds} />

<style>
  .ficha-figure-host { width: 100%; height: 100%; }
</style>
