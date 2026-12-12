<script>
  import FichaGroupDialog from '../ficha/FichaGroupDialog.svelte';
  import { fichaFigureHtml } from '../../lib/export/ficha-figure.js';
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { FICHA_FIGURE_CSS } from '../../lib/export/ficha-figure-css.js';

  let { project, element } = $props();
  let host = $state(null);
  let groupOpen = $state(false);
  let groupTitle = $state('');
  let groupIds = $state([]);
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(`--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`);
  const html = $derived(fichaFigureHtml(project, element, { preview: true, editor: true }));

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
    const keydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (!event.target.closest('[data-ficha-group]')) return;
      event.preventDefault();
      activate(event.target);
    };
    node.addEventListener('click', click);
    node.addEventListener('keydown', keydown);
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
