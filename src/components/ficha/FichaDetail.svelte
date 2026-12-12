<script>
  import FichaImageDialog from './FichaImageDialog.svelte';
  import { fontStack } from '../../lib/domain/elements.js';
  import { fichaDetailView } from '../../lib/domain/ficha-detail.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { fichaDetailHtml } from '../../lib/export/ficha-detail-html.js';
  import { FICHA_DETAIL_CSS } from '../../lib/export/ficha-detail-css.js';
  import { assetUrl } from '../../lib/state/asset-urls.svelte.js';

  let { project = null, record = null } = $props();
  let host = $state(null);
  let selectedImage = $state(null);
  let imageOpen = $state(false);
  let assetMap = $state({});
  const style = $derived(resolveFichaStyle(project));
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`
  );
  const view = $derived(fichaDetailView(project, record));
  const html = $derived(
    project && record
      ? fichaDetailHtml(project, record, {
          assetHref: (_project, _page, asset) => assetMap[asset.id] ?? ''
        })
      : ''
  );

  $effect(() => {
    const ids = view.images.map((asset) => asset.id);
    let cancelled = false;
    Promise.all(ids.map(async (id) => [id, await assetUrl(project.id, id)])).then((entries) => {
      if (!cancelled) assetMap = Object.fromEntries(entries);
    });
    return () => { cancelled = true; };
  });

  function events(node) {
    const click = (event) => {
      const image = event.target.closest('[data-ficha-image]');
      if (!image) return;
      event.stopPropagation();
      selectedImage = project.assets?.[image.dataset.fichaAsset] ?? null;
      imageOpen = true;
    };
    node.addEventListener('click', click);
    return { destroy() { node.removeEventListener('click', click); } };
  }
</script>

{@html `<style>${FICHA_DETAIL_CSS}</style>`}
<div class="ficha-detail-host" style={vars} bind:this={host} use:events>
  {@html html}
</div>
{#if selectedImage}
  <FichaImageDialog bind:open={imageOpen} projectId={project?.id} asset={selectedImage} />
{/if}
