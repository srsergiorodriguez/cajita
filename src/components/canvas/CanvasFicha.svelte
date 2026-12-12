<script>
  import CanvasAsset from './CanvasAsset.svelte';
  import FichaDetailDialog from '../ficha/FichaDetailDialog.svelte';
  import { t } from '../../lib/i18n/index.svelte.js';

  let { projectId, project = null, record, asset, showCode = true, fit = 'contain' } = $props();
  let detailOpen = $state(false);
</script>

{#if asset}
  <CanvasAsset
    {projectId}
    assetId={asset.id}
    {fit}
    alt={record?.alt || record?.label || ''}
    pixelated={false}
  />
{:else}
  <div class="ficha-empty">
    <span>ficha</span>
    <strong>{record?.label || 'Ficha'}</strong>
  </div>
{/if}

{#if showCode && record?.code}
  <span class="ficha-badge">{record.code}</span>
{/if}

{#if record}
  <button
    type="button"
    class="ficha-detail-button"
    data-ficha-interactive
    aria-label={t('ficha.viewDetail')}
    onpointerdown={(event) => event.stopPropagation()}
    onclick={(event) => { event.stopPropagation(); detailOpen = true; }}
  >{t('ficha.viewDetail')}</button>
{/if}

<FichaDetailDialog bind:open={detailOpen} {project} {record} />

<style>
  .ficha-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    height: 100%;
    padding: 12px;
    border: 2px dashed var(--line);
    background: var(--panel-2);
    text-align: center;
  }

  .ficha-empty span {
    color: var(--muted);
    font-size: var(--text-3xs);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .ficha-empty strong {
    font-family: var(--font-wordmark);
    font-size: var(--text-lg);
    line-height: 1.05;
  }

  .ficha-detail-button {
    position: absolute;
    left: 4px;
    bottom: 4px;
    padding: 2px 5px;
    border: 1px solid var(--line);
    background: var(--panel);
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: var(--text-3xs);
    cursor: pointer;
  }

  .ficha-badge {
    position: absolute;
    right: 4px;
    bottom: 4px;
    padding: 1px 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    line-height: 1.2;
  }
</style>
