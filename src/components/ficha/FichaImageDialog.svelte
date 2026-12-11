<script>
  import Dialog from '../ui/Dialog.svelte';
  import { assetUrl } from '../../lib/state/asset-urls.svelte.js';
  import { t } from '../../lib/i18n/index.svelte.js';

  let { open = $bindable(false), projectId = null, asset = null } = $props();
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
</script>

<Dialog bind:open title={asset?.name || t('ficha.gallery')} wide>
  <div class="full-image">
    {#if url}
      <img src={url} alt={asset?.name || ''} />
    {:else}
      <p>{t('ficha.loadingImage')}</p>
    {/if}
  </div>
</Dialog>

<style>
  .full-image { display: grid; place-items: center; min-height: 240px; max-height: calc(100vh - 160px); overflow: auto; background: var(--panel); }
  img { display: block; max-width: 100%; max-height: calc(100vh - 180px); object-fit: contain; }
  p { color: var(--muted); }
</style>
