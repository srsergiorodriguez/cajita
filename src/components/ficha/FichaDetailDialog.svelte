<script>
  import Dialog from '../ui/Dialog.svelte';
  import FichaDetail from './FichaDetail.svelte';
  import { t } from '../../lib/i18n/index.svelte.js';

  let { open = $bindable(false), project = null, record = null } = $props();
</script>

<Dialog bind:open title={record?.label || t('ficha.title')} wide>
  <FichaDetail {project} {record} />
</Dialog>
