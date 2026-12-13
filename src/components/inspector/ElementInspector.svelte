<script>
  import Button from '../ui/Button.svelte';
  import Field from '../ui/Field.svelte';
  import RangeField from '../ui/RangeField.svelte';
  import Section from '../ui/Section.svelte';
  import SegmentedControl from '../ui/SegmentedControl.svelte';
  import Select from '../ui/Select.svelte';
  import FichaCard from '../cards/FichaCard.svelte';
  import ImageMaskDialog from './ImageMaskDialog.svelte';
  import ShapeFields from './ShapeFields.svelte';
  import MediaFitFields from './MediaFitFields.svelte';
  import TextStyleFields from './TextStyleFields.svelte';
  import { t } from '../../lib/i18n/index.svelte.js';
  import { BUILTIN_FONTS } from '../../lib/domain/elements.js';
  import { emptyMeta, hasMetaContent } from '../../lib/domain/links.js';
  import { fichaCardRows, fichaFields, fichaRecord } from '../../lib/domain/fichas.js';
  import {
    activePage,
    deleteElements,
    duplicateElementById,
    moveLayer,
    session,
    updateElement,
    applyTextStyleToElement
  } from '../../lib/state/project.svelte.js';
  import { toast } from '../../lib/state/ui.svelte.js';

  let { element } = $props();

  let frame = $state({ x: 0, y: 0, w: 1, h: 1, rotation: 0 });
  let text = $state('');
  let metaDraft = $state(emptyMeta());
  let urlDraft = $state('');
  let urlError = $state('');
  let confirming = $state(false);
  let maskOpen = $state(false);
  let drawingOpen = $state(false);
  let buttonOpen = $state(false);
  const collection = $derived(element.collection ?? {});
  const textStyleOptions = $derived([
    { value: '', label: t('text.styleCustom') },
    ...Object.values(session.project?.textStyles ?? {}).map((style) => ({
      value: style.id,
      label: style.name
    }))
  ]);

  $effect(() => {
    if (element) {
      frame = { ...element.frame };
      text = element.text ?? '';
      metaDraft = { ...emptyMeta(), ...(element.meta ?? {}) };
      urlDraft = element.link?.kind === 'url' ? element.link.url : '';
      urlError = '';
      confirming = false;
    }
  });

  const page = $derived(activePage());
  const currentFicha = $derived(
    element.type === 'ficha' ? fichaRecord(session.project, element.fichaId) : null
  );
  const fichaRows = $derived(
    currentFicha ? fichaCardRows(session.project, currentFicha) : []
  );
  const typographySummary = $derived(
    `${t('text.lineHeight')} ${element.lineHeight} · ${t('text.letterSpacing')} ${element.letterSpacing}px`
  );
  const geometrySummary = $derived(
    `x ${Math.round(frame.x)} · y ${Math.round(frame.y)} · ${Math.round(frame.w)}×${Math.round(frame.h)} · ${Math.round(frame.rotation)}°`
  );
  const linkKind = $derived(element.link?.kind ?? 'none');
  const hasMask = $derived((element.mask?.length ?? 0) >= 3);
  const linkPages = $derived(session.project?.pages ?? []);
  const linkOptions = $derived([
    { value: 'none', label: t('link.none') },
    { value: 'page', label: t('link.page') },
    { value: 'url', label: t('link.url') },
    ...(element.link?.kind === 'meta' || hasMetaContent(element.meta)
      ? [{ value: 'meta', label: t('link.metaLegacy') }]
      : [])
  ]);
  const fontOptions = $derived([
    ...BUILTIN_FONTS.map((font) => ({ value: font.id, label: font.label })),
    ...Object.values(session.project?.fonts ?? {}).map((font) => ({
      value: font.id,
      label: font.name
    }))
  ]);

  function apply(action) {
    try {
      action();
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), 'error');
    }
  }

  function setCollection(patch) {
    apply(() =>
      updateElement(element.id, {
        collection: { ...collection, ...patch }
      })
    );
  }

  function toggleFilterField(fieldId, checked) {
    const ids = new Set(collection.filterFieldIds ?? []);
    if (checked) ids.add(fieldId);
    else ids.delete(fieldId);
    setCollection({ filterFieldIds: [...ids] });
  }

  function setFrame(key, value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    if ((key === 'w' || key === 'h') && number < 1) return;
    frame = { ...frame, [key]: number };
    apply(() =>
      updateElement(
        element.id,
        { frame: { [key]: number } },
        {
          coalesceKey: `frame:${element.id}:${key}`
        }
      )
    );
  }

  function setText(value) {
    text = value;
    apply(() =>
      updateElement(
        element.id,
        { text: value },
        {
          coalesceKey: `text:${element.id}`
        }
      )
    );
  }

  function setField(key, value) {
    apply(() => updateElement(element.id, { [key]: value }));
  }

  function setName(value) {
    apply(() =>
      updateElement(
        element.id,
        { name: value },
        { coalesceKey: `name:${element.id}` }
      )
    );
  }

  function setNumberField(key, value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    apply(() =>
      updateElement(
        element.id,
        { [key]: number },
        {
          coalesceKey: `${element.id}:${key}`
        }
      )
    );
  }

  function setLinkKind(kind) {
    if (kind === 'none') {
      apply(() => updateElement(element.id, { link: null }));
      return;
    }
    if (kind === 'page') {
      const fallback = linkPages[0]?.id;
      const pageId = element.link?.kind === 'page' ? element.link.pageId : fallback;
      if (pageId) {
        apply(() => updateElement(element.id, { link: { kind: 'page', pageId } }));
      }
      return;
    }
    if (kind === 'url') {
      const url = element.link?.kind === 'url' ? element.link.url : 'https://';
      const newTab = element.link?.kind === 'url' ? Boolean(element.link.newTab) : false;
      urlDraft = url;
      apply(() => updateElement(element.id, { link: { kind: 'url', url, newTab } }));
      return;
    }
    if (kind === 'meta') {
      const meta = hasMetaContent(element.meta)
        ? { ...emptyMeta(), ...element.meta }
        : { ...emptyMeta(), title: element.name || text.slice(0, 40) || t('meta.title') };
      metaDraft = meta;
      apply(() => updateElement(element.id, { link: { kind: 'meta' }, meta }));
    }
  }

  function setLinkPage(pageId) {
    apply(() => updateElement(element.id, { link: { kind: 'page', pageId } }));
  }

  function setUrlDraft(value) {
    urlDraft = value;
    urlError = '';
  }

  function commitUrl() {
    if (!/^(https?:|mailto:|tel:)/i.test(urlDraft.trim())) {
      urlError = t('link.invalid');
      return;
    }
    const newTab = element.link?.kind === 'url' ? Boolean(element.link.newTab) : false;
    apply(() =>
      updateElement(element.id, { link: { kind: 'url', url: urlDraft.trim(), newTab } })
    );
  }

  function setLinkWindow(value) {
    const url =
      element.link?.kind === 'url' ? element.link.url : urlDraft.trim() || 'https://';
    apply(() =>
      updateElement(element.id, {
        link: { kind: 'url', url, newTab: value === 'new' }
      })
    );
  }

  function setMetaDraft(key, value) {
    metaDraft = { ...metaDraft, [key]: value };
  }

  function commitMeta() {
    apply(() => updateElement(element.id, { meta: { ...metaDraft } }));
  }

  function duplicate() {
    apply(() => duplicateElementById(element.id));
  }

  function remove() {
    apply(() => {
      deleteElements([element.id]);
      confirming = false;
    });
  }
</script>

<div class="inspector-body">
  <Section label={t('element.title')}>
    <Field
      label={t('element.name')}
      value={element.name ?? ''}
      placeholder={t('element.namePlaceholder')}
      oninput={(event) => setName(event.currentTarget.value)}
    />
  </Section>

  {#if element.type === 'text'}
    <Section label={t('text.title')}>
      <label class="text-label">
        <span>{t('text.content')}</span>
        <textarea
          value={text}
          rows="4"
          oninput={(event) => setText(event.currentTarget.value)}></textarea>
      </label>
      <TextStyleFields
        value={element}
        {fontOptions}
        showAlign
        showHeading
        styleOptions={textStyleOptions}
        textStyleId={element.textStyleId ?? ''}
        onstyle={(styleId) => (styleId ? applyTextStyleToElement(element.id, styleId) : setField('textStyleId', null))}
        onchange={(patch) => {
          for (const [key, next] of Object.entries(patch)) {
            if (key === 'fontSize') setNumberField(key, next);
            else setField(key, next);
          }
          if (element.textStyleId) setField('textStyleId', null);
        }}
      />
    </Section>

    <Section label={t('text.precise')} collapsible summary={typographySummary}>
      <div class="field-grid">
        <Field
          label={t('text.lineHeight')}
          type="number"
          value={element.lineHeight}
          oninput={(event) => setNumberField('lineHeight', event.currentTarget.value)}
        />
        <Field
          label={t('text.letterSpacing')}
          type="number"
          value={element.letterSpacing}
          suffix="px"
          oninput={(event) => setNumberField('letterSpacing', event.currentTarget.value)}
        />
      </div>
    </Section>
  {/if}

  {#if element.type === 'image' || element.type === 'drawing'}
    <Section label={element.type === 'drawing' ? t('drawing.title') : t('image.title')}>
      <Field
        label={t('image.alt')}
        value={element.alt}
        oninput={(event) => setField('alt', event.currentTarget.value)}
      />
      <MediaFitFields
        value={element.fit}
        onchange={(value) => setField('fit', value)}
        drawing={element.type === 'drawing'}
        onedit={() => (drawingOpen = true)}
      />
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.pixelated)}
          onchange={(event) => setField('pixelated', event.currentTarget.checked)}
        />
        <span>{t('image.pixelated')}</span>
      </label>
      <div class="mask-row">
        <span class="param-label">{t('mask.title')}</span>
        <Button size="sm" variant="ghost" onclick={() => (maskOpen = true)}>
          {hasMask ? t('mask.edit') : t('mask.add')}
        </Button>
      </div>
      {#if hasMask}<p class="hint">{t('image.maskedFit')}</p>{/if}
    </Section>
  {/if}

  {#if element.type === 'video'}
    <Section label={t('video.title')}>
      <div class="segmented-row">
        <span class="param-label">{t('video.fit')}</span>
        <SegmentedControl
          label={t('video.fit')}
          value={element.fit}
          options={[
            { value: 'cover', label: t('image.cover') },
            { value: 'contain', label: t('image.contain') }
          ]}
          onchange={(value) => setField('fit', value)}
        />
      </div>
      <label class="check">
        <input
          type="checkbox"
          checked={element.controls !== false}
          onchange={(event) => setField('controls', event.currentTarget.checked)}
        />
        <span>{t('video.controls')}</span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.autoplay)}
          onchange={(event) => setField('autoplay', event.currentTarget.checked)}
        />
        <span>{t('video.autoplay')}</span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.loop)}
          onchange={(event) => setField('loop', event.currentTarget.checked)}
        />
        <span>{t('video.loop')}</span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.muted)}
          onchange={(event) => setField('muted', event.currentTarget.checked)}
        />
        <span>{t('video.muted')}</span>
      </label>
    </Section>
  {/if}

  {#if element.type === 'audio'}
    <Section label={t('audio.title')}>
      <Field
        label={t('audio.label')}
        value={element.label}
        oninput={(event) => setField('label', event.currentTarget.value)}
      />
      <label class="check">
        <input
          type="checkbox"
          checked={element.controls !== false}
          onchange={(event) => setField('controls', event.currentTarget.checked)}
        />
        <span>{t('audio.controls')}</span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.autoplay)}
          onchange={(event) => setField('autoplay', event.currentTarget.checked)}
        />
        <span>{t('audio.autoplay')}</span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={Boolean(element.loop)}
          onchange={(event) => setField('loop', event.currentTarget.checked)}
        />
        <span>{t('audio.loop')}</span>
      </label>
    </Section>
  {/if}

  {#if element.type === 'ficha'}
    <Section label={t('ficha.title')}>
      {#if currentFicha}
        <div class="ficha-summary">
          <span class="mono-label">{currentFicha.code}</span>
          <strong>{currentFicha.label}</strong>
        </div>
        {#if fichaRows.length}
          <dl class="ficha-fields">
            {#each fichaRows as row (row.field.id)}
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            {/each}
          </dl>
        {:else}
          <p class="hint">{t('ficha.noFields')}</p>
        {/if}
        <p class="hint">{t('ficha.inspectorHint')}</p>
      {:else}
        <p class="hint">{t('ficha.missing')}</p>
      {/if}
    </Section>
  {/if}

  {#if element.type === 'composition'}
    <Section label={t('composition.title')}>
      <Field
        label={t('composition.label')}
        value={element.label ?? ''}
        oninput={(event) => setField('label', event.currentTarget.value)}
      />
      <Button size="sm" variant="secondary" onclick={() => (buttonOpen = true)}>
        {t('composition.edit')}
      </Button>
      <p class="hint">{t('composition.inspectorHint')}</p>
    </Section>
  {/if}

  {#if element.type === 'fichaCollection'}
    <Section label={t('ficha.collection')}>
      <label class="check">
        <input
          type="checkbox"
          checked={collection.search !== false}
          onchange={(event) => setCollection({ search: event.currentTarget.checked })}
        />
        <span>{t('ficha.collectionSearch')}</span>
      </label>
      <Select
        label={t('ficha.collectionView')}
        value={collection.view ?? 'grid'}
        options={[
          { value: 'grid', label: t('ficha.viewGrid') },
          { value: 'list', label: t('ficha.viewList') },
          { value: 'table', label: t('ficha.viewTable') }
        ]}
        onchange={(value) => setCollection({ view: value })}
      />
      <Field
        label={t('ficha.collectionPageSize')}
        type="number"
        min="1"
        max="100"
        value={collection.pageSize ?? 12}
        oninput={(event) => setCollection({ pageSize: Number(event.currentTarget.value) })}
      />
      <Field
        label={t('ficha.collectionColumns')}
        type="number"
        min="1"
        max="6"
        value={collection.columns ?? 3}
        oninput={(event) => setCollection({ columns: Number(event.currentTarget.value) })}
      />
      <Select
        label={t('ficha.collectionSort')}
        value={collection.sort ?? 'code'}
        options={[
          { value: 'code', label: t('ficha.code') },
          { value: 'label', label: t('ficha.label') }
        ]}
        onchange={(value) => setCollection({ sort: value })}
      />
      <Field
        label={t('ficha.collectionEmpty')}
        value={collection.emptyText ?? ''}
        oninput={(event) => setCollection({ emptyText: event.currentTarget.value })}
      />
      <p class="hint">{t('ficha.collectionFilters')}</p>
      <div class="collection-filters">
        {#each fichaFields(session.project) as field (field.id)}
          <label class="check">
            <input
              type="checkbox"
              checked={(collection.filterFieldIds ?? []).includes(field.id)}
              onchange={(event) => toggleFilterField(field.id, event.currentTarget.checked)}
            />
            <span>{field.label || field.key}</span>
          </label>
        {/each}
      </div>
    </Section>
  {/if}

  {#if element.type === 'fichaFigure'}
    <Section label={t('ficha.figure')}>
      <Select
        label={t('ficha.figureKind')}
        value={element.figure?.kind === 'network' ? 'sankey' : (element.figure?.kind ?? 'bar')}
        options={[
          { value: 'bar', label: t('ficha.figureBar') },
          { value: 'timeline', label: t('ficha.figureTimeline') },
          { value: 'waffle', label: t('ficha.figureWaffle') },
          { value: 'tree', label: t('ficha.figureTree') },
          { value: 'sankey', label: t('ficha.figureSankey') },
          { value: 'map', label: t('ficha.figureMap') },
          { value: 'compare', label: t('ficha.figureCompare') }
        ]}
        onchange={(kind) => setField('figure', { ...(element.figure ?? {}), kind })}
      />
      {#if element.figure?.kind === 'compare'}
        <Select
          label={t('ficha.figureFirstFicha')}
          value={element.figure?.firstFichaId ?? ''}
          options={[{ value: '', label: t('ficha.figureChooseFicha') }, ...Object.values(session.project?.fichas ?? {}).map((record) => ({ value: record.id, label: `${record.code} · ${record.label}` }))]}
          onchange={(firstFichaId) => setField('figure', { ...(element.figure ?? {}), firstFichaId })}
        />
        <Select
          label={t('ficha.figureSecondFicha')}
          value={element.figure?.secondFichaId ?? ''}
          options={[{ value: '', label: t('ficha.figureChooseFicha') }, ...Object.values(session.project?.fichas ?? {}).filter((record) => record.id !== element.figure?.firstFichaId).map((record) => ({ value: record.id, label: `${record.code} · ${record.label}` }))]}
          onchange={(secondFichaId) => setField('figure', { ...(element.figure ?? {}), secondFichaId })}
        />
      {:else}
        <Select
          label={t('ficha.figureField')}
          value={element.figure?.fieldId ?? ''}
          options={[
            { value: '', label: t('ficha.figureChooseField') },
            ...fichaFields(session.project).map((field) => ({ value: field.id, label: field.label || field.key }))
          ]}
          onchange={(fieldId) => setField('figure', { ...(element.figure ?? {}), fieldId })}
        />
      {/if}
      {#if ['tree', 'sankey', 'network'].includes(element.figure?.kind)}
        <Select
          label={t('ficha.figureSecondField')}
          value={element.figure?.secondFieldId ?? ''}
          options={[
            { value: '', label: t('ficha.figureChooseField') },
            ...fichaFields(session.project).filter((field) => field.id !== element.figure?.fieldId).map((field) => ({ value: field.id, label: field.label || field.key }))
          ]}
          onchange={(secondFieldId) => setField('figure', { ...(element.figure ?? {}), secondFieldId })}
        />
      {/if}
      {#if ['tree', 'network'].includes(element.figure?.kind)}
        <Select
          label={t('ficha.figureThirdField')}
          value={element.figure?.thirdFieldId ?? ''}
          options={[
            { value: '', label: t('ficha.figureNoThirdField') },
            ...fichaFields(session.project)
              .filter((field) => field.id !== element.figure?.fieldId && field.id !== element.figure?.secondFieldId)
              .map((field) => ({ value: field.id, label: field.label || field.key }))
          ]}
          onchange={(thirdFieldId) => setField('figure', { ...(element.figure ?? {}), thirdFieldId })}
        />
      {/if}
      {#if !['timeline', 'map', 'compare'].includes(element.figure?.kind)}
        <Field label={t('ficha.figureTop')} type="number" min="1" max="30" value={element.figure?.top ?? 8} oninput={(event) => setField('figure', { ...(element.figure ?? {}), top: Number(event.currentTarget.value) })} />
      {/if}
    </Section>
  {/if}

  {#if element.type === 'shape'}
    <Section label={t('shape.title')}>
      <ShapeFields
        value={element}
        onchange={(patch) => {
          for (const [key, next] of Object.entries(patch)) {
            if (key === 'fontSize') setNumberField(key, next);
            else setField(key, next);
          }
        }}
      />
    </Section>
  {/if}

  {#if element.type === 'html'}
    <Section label={t('html.title')}>
      <Field
        label={t('html.elementTitle')}
        value={element.title ?? ''}
        oninput={(event) => setField('title', event.currentTarget.value)}
      />
      <Field
        label={t('html.caption')}
        value={element.caption ?? ''}
        oninput={(event) => setField('caption', event.currentTarget.value)}
      />
      <p class="hint">{t('html.elementHint')}</p>
    </Section>
  {/if}

  {#if element.type === 'embed'}
    <Section
      label={t(
        element.provider === 'observable'
          ? 'embed.observable'
          : element.provider === 'p5'
            ? 'embed.p5'
            : 'embed.youtube'
      )}
    >
      <Field
        label={t('embed.name')}
        value={element.title}
        oninput={(event) => setField('title', event.currentTarget.value)}
      />
      <Field
        label={t('embed.caption')}
        value={element.caption}
        oninput={(event) => setField('caption', event.currentTarget.value)}
      />
      <Field label={t('embed.source')} value={element.url} readonly />
      <p class="hint">{t('embed.liveNote')}</p>
    </Section>
  {/if}

  <Section label={t('element.precise')} collapsible summary={geometrySummary}>
    <div class="field-grid">
      <Field
        label={t('element.x')}
        type="number"
        value={frame.x}
        oninput={(event) => setFrame('x', event.currentTarget.value)}
      />
      <Field
        label={t('element.y')}
        type="number"
        value={frame.y}
        oninput={(event) => setFrame('y', event.currentTarget.value)}
      />
      <Field
        label={t('element.w')}
        type="number"
        value={frame.w}
        oninput={(event) => setFrame('w', event.currentTarget.value)}
      />
      <Field
        label={t('element.h')}
        type="number"
        value={frame.h}
        oninput={(event) => setFrame('h', event.currentTarget.value)}
      />
      <Field
        label={t('element.rotation')}
        type="number"
        value={frame.rotation}
        suffix="°"
        oninput={(event) => setFrame('rotation', event.currentTarget.value)}
      />
    </div>
    <RangeField
      label={t('element.opacity')}
      value={element.opacity}
      min={0.05}
      max={1}
      step={0.05}
      oninput={(value) => setField('opacity', value)}
    />
  </Section>


  {#if element.type !== 'embed' && element.type !== 'ficha'}
    <Section label={t('link.title')}>
      <Select
        label={t('link.type')}
        value={linkKind}
        options={linkOptions}
        onchange={setLinkKind}
      />
      <p class="hint">{t('link.oneAction')}</p>

      {#if linkKind === 'page'}
        <Select
          label={t('link.target')}
          value={element.link?.pageId ?? ''}
          options={linkPages.map((item) => ({
            value: item.id,
            label: `${item.title} /${item.slug}`
          }))}
          onchange={setLinkPage}
        />
        {#if element.link?.pageId === page?.id}
          <p class="hint">{t('link.self')}</p>
        {/if}
      {:else if linkKind === 'url'}
        <Field
          label={t('link.url')}
          value={urlDraft}
          hint={urlError || t('link.urlHint')}
          oninput={(event) => setUrlDraft(event.currentTarget.value)}
          onchange={commitUrl}
        />
        <div class="segmented-row">
          <span class="param-label">{t('link.window')}</span>
          <SegmentedControl
            label={t('link.window')}
            value={element.link?.kind === 'url' && element.link.newTab ? 'new' : 'same'}
            options={[
              { value: 'same', label: t('link.sameWindow') },
              { value: 'new', label: t('link.newWindow') }
            ]}
            onchange={setLinkWindow}
          />
        </div>
      {:else if linkKind === 'meta'}
        <FichaCard {element} project={session.project} />
        <p class="hint">{t('meta.preview')}</p>
      {/if}
    </Section>

    {#if linkKind === 'meta' || hasMetaContent(element.meta)}
      <Section label={t('meta.title')}>
        {#each ['title', 'creator', 'date', 'medium', 'rights', 'source', 'description'] as field (field)}
          <Field
            label={t(`meta.${field === 'title' ? 'titleField' : field}`)}
            value={metaDraft[field]}
            oninput={(event) => setMetaDraft(field, event.currentTarget.value)}
            onchange={commitMeta}
          />
        {/each}
      </Section>
    {/if}
  {/if}

  <ImageMaskDialog bind:open={maskOpen} {element} />
  {#if drawingOpen}
    {#await import('../drawing/DrawingDialog.svelte') then { default: DrawingDialog }}
      <DrawingDialog bind:open={drawingOpen} {element} />
    {/await}
  {/if}
  {#if buttonOpen}
    {#await import('../button/CompositionStudio.svelte') then { default: CompositionStudio }}
      <CompositionStudio bind:open={buttonOpen} {element} />
    {/await}
  {/if}

  <Section label={t('element.actions')}>
    <div class="action-grid">
      <Button size="sm" variant="secondary" onclick={duplicate}>
        {t('element.duplicate')}
      </Button>
      <Button size="sm" variant="ghost" onclick={() => moveLayer(element.id, 999)}>
        {t('element.bringFront')}
      </Button>
      <Button size="sm" variant="ghost" onclick={() => moveLayer(element.id, -999)}>
        {t('element.sendBack')}
      </Button>
    </div>
    <div class="danger-row">
      {#if confirming}
        <span>{t('element.delete')}</span>
        <Button size="sm" variant="ghost" onclick={() => (confirming = false)}>
          {t('common.cancel')}
        </Button>
        <Button size="sm" variant="danger" onclick={remove}>
          {t('common.delete')}
        </Button>
      {:else}
        <Button size="sm" variant="danger" onclick={() => (confirming = true)}>
          {t('element.delete')}
        </Button>
      {/if}
    </div>
  </Section>
</div>

<style>
  .inspector-body {
    display: flex;
    flex-direction: column;
  }

  .field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }

  .segmented-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .text-label {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .text-label span {
    color: var(--muted);
    font-size: var(--text-2xs);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  textarea {
    width: 100%;
    min-height: 74px;
    padding: 5px 6px;
    border: var(--border-control) solid var(--line);
    border-radius: 0;
    background: var(--panel-2);
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: var(--text-xs);
    line-height: 1.35;
    resize: vertical;
  }

  textarea:focus {
    outline: var(--focus-ring-width) solid var(--focus);
    outline-offset: 0;
  }

  .check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--ink-2);
    font-size: var(--text-xs);
  }

  .check input {
    accent-color: var(--accent);
  }

  .hint {
    color: var(--muted);
    font-size: var(--text-2xs);
    line-height: 1.4;
  }

  .action-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-1);
  }

  .action-grid :global(.btn) {
    width: 100%;
  }

  .action-grid :global(.btn:first-child) {
    grid-column: 1 / -1;
  }

  .danger-row {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    padding-top: var(--space-2);
    border-top: 1px solid var(--line-soft);
    color: var(--danger);
    font-size: var(--text-2xs);
  }

  .danger-row :global(.btn:only-child) {
    width: 100%;
  }

  .danger-row span {
    flex: 1;
  }

  .ficha-summary {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .ficha-summary strong {
    font-family: var(--font-wordmark);
    font-size: var(--text-lg);
    font-weight: var(--wordmark-weight);
  }

  .ficha-fields {
    display: grid;
    grid-template-columns: 80px minmax(0, 1fr);
    gap: 3px 8px;
    margin: 0;
  }

  .ficha-fields dt {
    color: var(--muted);
    font-size: var(--text-2xs);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .ficha-fields dd {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: var(--text-xs);
  }

  .mask-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding-top: var(--space-2);
    border-top: 1px solid var(--line-soft);
  }
  .collection-filters {
    display: flex;
    flex-direction: column;
    gap: 3px;
    max-height: 160px;
    overflow: auto;
    padding: var(--space-2);
    border: 1px solid var(--line-soft);
  }
</style>
