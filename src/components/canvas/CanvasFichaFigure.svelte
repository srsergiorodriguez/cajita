<script>
  import FichaGroupDialog from '../ficha/FichaGroupDialog.svelte';
  import { fichaFigureHtml } from '../../lib/export/ficha-figure.js';
  import { FICHA_FIGURE_CSS } from '../../lib/export/ficha-figure-css.js';

  let { project, element } = $props();
  let host = $state(null);
  let groupOpen = $state(false);
  let groupTitle = $state('');
  let groupIds = $state([]);
  const html = $derived(fichaFigureHtml(project, element, { preview: true }));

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
<div class="ficha-figure-host" use:figureEvents bind:this={host}>
  {@html html}
</div>
<FichaGroupDialog bind:open={groupOpen} project={project} title={groupTitle} recordIds={groupIds} />

<style>
  .ficha-figure-host { width: 100%; height: 100%; }
</style>
