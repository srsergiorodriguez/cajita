<script>
  import { assetUrl } from '../../lib/state/asset-urls.svelte.js';
  import { FICHA_LIGHTBOX_CSS } from '../../lib/export/ficha-lightbox-css.js';
  import { t } from '../../lib/i18n/index.svelte.js';

  let { open = $bindable(false), projectId = null, asset = null } = $props();
  let dialogEl = $state(null);
  let url = $state('');

  $effect(() => {
    let cancelled = false;
    url = '';
    if (!open || !asset?.id || !projectId) return;
    assetUrl(projectId, asset.id).then((next) => {
      if (!cancelled) url = next || '';
    });
    return () => { cancelled = true; };
  });

  $effect(() => {
    if (!dialogEl) return;
    if (open && !dialogEl.open) dialogEl.showModal();
    else if (!open && dialogEl.open) dialogEl.close();
  });

  function backdrop(event) {
    if (event.target === dialogEl) open = false;
  }
</script>

{@html `<style>${FICHA_LIGHTBOX_CSS}</style>`}
<dialog bind:this={dialogEl} class="ficha-lightbox" aria-label={asset?.name || t('ficha.gallery')} onclick={backdrop} onclose={() => (open = false)}>
  {#if url}
    <img src={url} alt={asset?.name || ''} />
  {:else}
    <p class="ficha-lightbox-status">{t('ficha.loadingImage')}</p>
  {/if}
</dialog>
