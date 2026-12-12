import { platform } from '../platform/index.js';
import { LIMITS, createId, createProject, projectStats } from '../domain/model.js';
import { parseProject, touchProject, validateProject } from '../domain/project.js';
import { checkAssetLimit, findAssetByHash, sha256Hex } from '../domain/assets.js';
import {
  appendPage,
  deletePage as deletePageInDraft,
  duplicatePage as duplicatePageInDraft,
  pageById,
  pageElementById,
  renamePageSlug as renamePageSlugInDraft,
  renamePageTitle as renamePageTitleInDraft,
  setStartPage as setStartPageInDraft,
  moveElementLayer as moveElementLayerInDraft,
  setElementOrder as setElementOrderInDraft,
  normaliseZ
} from '../domain/pages.js';
import { createElement, duplicateElement, mediaFrame } from '../domain/elements.js';
import { ensureDesign, textStyleValues, colorForToken } from '../domain/design.js';
import { normalisePrint, printContentSize } from '../domain/print.js';
import { assetUsage, assetUseCount } from '../domain/media-usage.js';
import { resizeStage } from '../domain/stage.js';
import { normaliseGrid, reflowGrid, mergeGridCells, unmergeGridCells } from '../domain/grid.js';
import { DEFAULT_PALETTE } from '../domain/model.js';
import { DEFAULT_FICHA_STYLE, normaliseFichaStyle } from '../domain/ficha-style.js';
import { normalizeCustomDomain } from '../domain/publish/domain.js';
import { appendPublishHistory } from '../domain/publish/history.js';
import { githubPagesUrl } from '../domain/publish/plan.js';
import { canAddFont, fontNameExists, fontUsage } from '../domain/fonts.js';
import { frameContainsPoint } from '../domain/geometry.js';
import {
  createFichaRecord,
  defaultFichaValues,
  fichaFieldErrors,
  nextFichaCode
} from '../domain/fichas.js';
import { refreshLibrary } from './library.svelte.js';
import { clearAssetUrl, clearAssetUrls } from './asset-urls.svelte.js';

export const session = $state({
  project: null,
  activePageId: null,
  selectedAssetId: null,
  selectedElementIds: [],
  past: [],
  future: [],
  lastCommand: null,
  savedAt: null,
  revision: 0,
  status: 'saved',
  busy: null,
  lockConflict: false,
  recovered: false,
  error: null
});

let lock = null;
let saveTimer = null;
let savePromise = null;
let saveQueued = false;
const HISTORY_LIMIT = 40;
let lastCoalesce = null;
let elementClipboard = [];
let assetClipboard = null;

export function takeProjectLock() {
  lock?.takeover();
  session.lockConflict = false;
}

export function activePage() {
  if (!session.project) return null;
  return (
    session.project.pages.find((page) => page.id === session.activePageId) ??
    session.project.pages[0] ??
    null
  );
}

function clearSaveTimer() {
  if (saveTimer) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
}

function releaseLock() {
  lock?.release();
  lock = null;
  session.lockConflict = false;
}

async function loadValidProject(id) {
  const row = await platform.projects.load(id);
  if (!row) return null;

  const parsed = parseProject(row.project);
  if (parsed.ok) {
    return { project: parsed.project, savedAt: row.savedAt, revision: row.revision ?? 0 };
  }

  const backups = await platform.projects.listBackups(id);
  for (const backup of backups) {
    const recovered = parseProject(backup.project);
    if (recovered.ok) {
      return {
        project: recovered.project,
        savedAt: backup.savedAt,
        revision: backup.revision ?? 0,
        recovered: true
      };
    }
  }

  throw new Error(
    `El proyecto no se pudo abrir: ${parsed.errors[0]?.path || 'formato'} — ${parsed.errors[0]?.message || 'inválido'}`
  );
}

function snapshotProject() {
  return structuredClone($state.snapshot(session.project));
}

function ensureActivePage(project) {
  if (!project) return;
  if (!project.pages.some((page) => page.id === session.activePageId)) {
    session.activePageId =
      project.pages.find((page) => page.id === project.startPageId)?.id ??
      project.pages[0]?.id ??
      null;
  }
}

function pruneSelection(project) {
  if (!project) {
    session.selectedElementIds = [];
    return;
  }
  const live = new Set();
  for (const page of project.pages) {
    for (const element of page.elements ?? []) live.add(element.id);
  }
  session.selectedElementIds = session.selectedElementIds.filter((id) => live.has(id));
}

export function canUndo() {
  return session.past.length > 0;
}

export function canRedo() {
  return session.future.length > 0;
}

/**
 * Every document mutation goes through here. We mutate a clone, validate it,
 * then commit. History stores snapshots, so undo never has to know command
 * internals. `coalesceKey` merges pointer moves inside a 600 ms window.
 */
export function runCommand(
  label,
  mutate,
  { coalesceKey = null, activePageId = null } = {}
) {
  if (!session.project) throw new Error('No hay un proyecto abierto.');
  if (session.lockConflict) throw new Error('El proyecto está abierto en otra pestaña.');

  const before = snapshotProject();
  const draft = structuredClone(before);
  const result = mutate(draft);

  const check = validateProject(draft);
  if (!check.ok) {
    const first = check.errors[0];
    throw new Error(`${first?.path || 'proyecto'}: ${first?.message || 'inválido'}`);
  }

  if (JSON.stringify(before) === JSON.stringify(draft)) return result;

  session.project = draft;
  if (activePageId) session.activePageId = activePageId;
  ensureActivePage(draft);
  pruneSelection(draft);

  const now = Date.now();
  const merge =
    coalesceKey && lastCoalesce?.key === coalesceKey && now - lastCoalesce.at < 600;

  if (!merge) {
    session.past.push(before);
    if (session.past.length > HISTORY_LIMIT) session.past.shift();
    session.future = [];
  }

  lastCoalesce = coalesceKey ? { key: coalesceKey, at: now } : null;
  session.lastCommand = { label, at: now };
  scheduleSave();
  return result;
}

function restoreSnapshot(project) {
  session.project = $state.snapshot(project);
  ensureActivePage(session.project);
  pruneSelection(session.project);
  lastCoalesce = null;
  scheduleSave();
}

export function undo() {
  if (!session.project || session.lockConflict || session.past.length === 0) return;
  session.future.push(snapshotProject());
  const previous = session.past.pop();
  restoreSnapshot(previous);
}

export function redo() {
  if (!session.project || session.lockConflict || session.future.length === 0) return;
  session.past.push(snapshotProject());
  const next = session.future.pop();
  restoreSnapshot(next);
}

export function selectElement(elementId, { additive = false } = {}) {
  if (!elementId) {
    session.selectedElementIds = [];
    return;
  }
  if (additive) {
    session.selectedElementIds = session.selectedElementIds.includes(elementId)
      ? session.selectedElementIds.filter((id) => id !== elementId)
      : [...session.selectedElementIds, elementId];
  } else {
    session.selectedElementIds = [elementId];
  }
  session.selectedAssetId = null;
}

export function clearElementSelection() {
  session.selectedElementIds = [];
}

export function selectedElements() {
  const page = activePage();
  if (!page) return [];
  const ids = new Set(session.selectedElementIds);
  return (page.elements ?? []).filter((element) => ids.has(element.id));
}

export function selectedElement() {
  return selectedElements()[0] ?? null;
}

export function addPage(title) {
  let page;
  runCommand('añadir página', (draft) => {
    page = appendPage(draft, { title });
  });
  if (page) {
    session.activePageId = page.id;
    session.selectedElementIds = [];
    scheduleSave();
  }
  return page;
}

export function removePage(pageId) {
  let next;
  runCommand('eliminar página', (draft) => {
    next = deletePageInDraft(draft, pageId);
  });
  if (next) session.activePageId = next.id;
  session.selectedElementIds = [];
  return next;
}

export function duplicatePage(pageId) {
  let copy;
  runCommand('duplicar página', (draft) => {
    copy = duplicatePageInDraft(draft, pageId);
  });
  if (copy) session.activePageId = copy.id;
  session.selectedElementIds = [];
  return copy;
}

export function renamePageTitle(pageId, title, { coalesceKey } = {}) {
  return runCommand(
    'renombrar página',
    (draft) => renamePageTitleInDraft(draft, pageId, title),
    { coalesceKey: coalesceKey ?? null }
  );
}

export function renamePageSlug(pageId, slug, { coalesceKey } = {}) {
  return runCommand(
    'cambiar dirección',
    (draft) => renamePageSlugInDraft(draft, pageId, slug),
    { coalesceKey: coalesceKey ?? null }
  );
}

export function makeStartPage(pageId) {
  return runCommand('marcar inicio', (draft) => setStartPageInDraft(draft, pageId));
}

export function updatePage(pageId, patch, { coalesceKey = null } = {}) {
  return runCommand(
    'actualizar página',
    (draft) => {
      const page = pageById(draft, pageId);
      if (!page) throw new Error('La página no existe.');
      if (patch.background) page.background = { ...page.background, ...patch.background };
      const rest = { ...patch };
      delete rest.background;
      Object.assign(page, rest);
      return page;
    },
    { coalesceKey }
  );
}

export function addElement(type, options = {}) {
  let element;
  runCommand(`añadir ${type}`, (draft) => {
    const page = pageById(draft, session.activePageId) ?? draft.pages[0];
    const asset = options.assetId ? draft.assets[options.assetId] : options.asset;
    const frame =
      options.frame ??
      (asset ? mediaFrame(asset, draft.stage, page.elements.length) : undefined);
    element = createElement(type, {
      project: draft,
      page,
      stage: draft.stage,
      asset,
      frame,
      text: options.text ?? '',
      provider: options.provider ?? '',
      url: options.url ?? '',
      title: options.title ?? '',
      caption: options.caption ?? '',
      fichaId: options.fichaId ?? '',
      drawingId: options.drawingId ?? '',
      alt: options.alt ?? '',
      animated: options.animated ?? true,
      composition: options.composition,
      compositionPreset: options.compositionPreset ?? 'blank',
      compositionLabel: options.compositionLabel ?? '',
      collection: options.collection,
      name: options.name ?? '',
      shape: options.shape ?? 'circle',
      fill: options.fill ?? '',
      stroke: options.stroke ?? '',
      strokeWidth: options.strokeWidth ?? 0,
      radius: options.radius ?? 0,
      index: page.elements.length
    });
    page.elements.push(element);
    normaliseZ(page);
  });
  if (element) {
    session.activePageId =
      pageById(session.project, session.activePageId)?.id ?? session.activePageId;
    session.selectedElementIds = [element.id];
    session.selectedAssetId = null;
  }
  return element;
}

export function addFichaRecord({
  code,
  label,
  assetId = '',
  alt = '',
  values = {}
} = {}) {
  let record;
  runCommand('crear ficha', (draft) => {
    record = createFichaRecord({
      code: code || nextFichaCode(draft.fichas),
      label: label || 'Ficha sin título',
      assetId,
      alt,
      values: { ...defaultFichaValues(draft.fichaSchema?.fields), ...values }
    });
    draft.fichas[record.id] = record;
  });
  return record;
}

export function updateFichaRecord(fichaId, patch, { coalesceKey = null } = {}) {
  return runCommand(
    'actualizar ficha',
    (draft) => {
      const record = draft.fichas?.[fichaId];
      if (!record) throw new Error('La ficha no existe.');
      const next = { ...record, ...patch };
      if (patch.values) next.values = { ...record.values, ...patch.values };
      draft.fichas[fichaId] = next;
      return next;
    },
    { coalesceKey }
  );
}

export function importFichaRecords(rows) {
  const createdIds = [];
  const updatedIds = [];
  runCommand('importar fichas', (draft) => {
    for (const row of rows) {
      if (row.action === 'update' && row.existingId) {
        const existing = draft.fichas?.[row.existingId];
        if (!existing) throw new Error('La ficha a actualizar ya no existe.');
        existing.code = row.code;
        existing.label = row.label;
        existing.alt = row.alt || row.label;
        existing.values = { ...existing.values, ...row.values };
        if (row.assetId) existing.assetId = row.assetId;
        else if (!row.keepAsset) existing.assetId = '';
        if (row.keepAssets) {
          // Leave gallery unchanged.
        } else if (Array.isArray(row.assetIds)) existing.assetIds = row.assetIds;
        updatedIds.push(existing.id);
        continue;
      }
      const record = createFichaRecord({
        code: row.code,
        label: row.label,
        assetId: row.assetId || '',
        assetIds: row.assetIds ?? [],
        alt: row.alt || row.label,
        values: { ...defaultFichaValues(draft.fichaSchema?.fields), ...row.values }
      });
      draft.fichas[record.id] = record;
      createdIds.push(record.id);
    }
  });
  return { count: createdIds.length + updatedIds.length, createdIds, updatedIds };
}

export function placeFichasGrid(fichaIds) {
  let placed = 0;
  runCommand('colocar fichas', (draft) => {
    const page = pageById(draft, session.activePageId) ?? draft.pages[0];
    const records = fichaIds
      .map((id) => ({ id, record: draft.fichas?.[id] }))
      .filter((item) => item.record);
    if (!records.length) return;
    const n = records.length;
    const cols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(n))));
    const rows = Math.ceil(n / cols);
    const margin = Math.max(24, Math.round(Math.min(draft.stage.width, draft.stage.height) * 0.06));
    const gap = 24;
    const cellW = (draft.stage.width - margin * 2 - gap * (cols - 1)) / cols;
    const cellH = (draft.stage.height - margin * 2 - gap * (rows - 1)) / rows;
    records.forEach(({ id, record }, index) => {
      const asset = draft.assets?.[record.assetId];
      const ratio = asset?.width && asset?.height ? asset.width / asset.height : 0.8;
      let w = cellW * 0.9;
      let h = w / ratio;
      if (h > cellH * 0.9) {
        h = cellH * 0.9;
        w = h * ratio;
      }
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = margin + col * (cellW + gap) + (cellW - w) / 2;
      const y = margin + row * (cellH + gap) + (cellH - h) / 2;
      const element = createElement('ficha', {
        project: draft,
        page,
        stage: draft.stage,
        asset,
        fichaId: id,
        name: record.label,
        frame: { x, y, w, h, rotation: 0 }
      });
      element.name = record.label;
      page.elements.push(element);
      placed += 1;
    });
    normaliseZ(page);
  });
  return placed;
}

export function deleteFichaRecord(fichaId) {
  let removedElements = 0;
  runCommand('eliminar ficha', (draft) => {
    if (!draft.fichas?.[fichaId]) throw new Error('La ficha no existe.');
    for (const page of draft.pages) {
      const before = page.elements.length;
      page.elements = page.elements.filter((element) => element.fichaId !== fichaId);
      removedElements += before - page.elements.length;
      normaliseZ(page);
    }
    delete draft.fichas[fichaId];
  });
  return removedElements;
}

export function saveFichaSchema(fields, { showCode } = {}) {
  return runCommand('actualizar esquema de fichas', (draft) => {
    const clean = fields.map((field) => ({
      id: field.id,
      label: field.label.trim(),
      key: field.key.trim(),
      type: field.type,
      required: Boolean(field.required),
      description: String(field.description ?? '').trim(),
      options: Array.isArray(field.options)
        ? field.options.map((option) => String(option).trim()).filter(Boolean)
        : [],
      aliases: (field.aliases ?? [])
        .map((alias) => String(alias).trim())
        .filter(Boolean),
      visible: field.visible !== false
    }));
    for (const field of clean) {
      const error = fichaFieldErrors(field)[0];
      if (error) throw new Error(`${field.label || field.key}: ${error}`);
    }
    const ids = new Set();
    const keys = new Set();
    for (const field of clean) {
      if (ids.has(field.id))
        throw new Error('Hay dos campos con el mismo identificador.');
      if (keys.has(field.key)) throw new Error(`El campo «${field.key}» está repetido.`);
      ids.add(field.id);
      keys.add(field.key);
    }
    draft.fichaSchema.fields = clean;
    if (typeof showCode === 'boolean') draft.fichaSettings.showCode = showCode;
    for (const record of Object.values(draft.fichas ?? {})) {
      const next = {};
      for (const field of clean) next[field.id] = record.values?.[field.id] ?? '';
      record.values = next;
    }
  });
}

export function setFichaFit(fit) {
  return runCommand('ajustar encaje de fichas', (draft) => {
    draft.fichaSettings = { ...(draft.fichaSettings ?? {}), fit: fit === 'cover' ? 'cover' : 'contain' };
  });
}

export function setFichasMovable(movable) {
  return runCommand('ajustar fichas móviles', (draft) => {
    draft.fichaSettings.movable = Boolean(movable);
  });
}

export function updateFichaSource(source = null) {
  return runCommand('fuente de fichas', (draft) => {
    if (source?.url) draft.fichaSource = { url: String(source.url), lastSyncedAt: new Date().toISOString() };
    else delete draft.fichaSource;
  });
}

export function addFichaFigure(figure = {}) {
  return addElement('fichaFigure', { figure });
}

export function addFichaElement(fichaId) {
  const record = session.project?.fichas?.[fichaId];
  if (!record) throw new Error('La ficha no existe.');
  return addElement('ficha', {
    fichaId,
    assetId: record.assetId || undefined,
    name: record.label
  });
}

export function updateElement(elementId, patch, options = {}) {
  return runCommand(
    options.label ?? 'actualizar elemento',
    (draft) => {
      let target = null;
      for (const page of draft.pages) {
        target = pageElementById(page, elementId);
        if (target) break;
      }
      if (!target) throw new Error('El elemento no existe.');
      if (patch.frame) {
        target.frame = { ...target.frame, ...patch.frame };
        const rest = { ...patch };
        delete rest.frame;
        Object.assign(target, rest);
      } else {
        Object.assign(target, patch);
      }
      return target;
    },
    { coalesceKey: options.coalesceKey ?? null }
  );
}

export function moveElements(ids, dx, dy, options = {}) {
  return runCommand(
    'mover elementos',
    (draft) => {
      const set = new Set(ids);
      for (const page of draft.pages) {
        for (const element of page.elements ?? []) {
          if (!set.has(element.id)) continue;
          element.frame = {
            ...element.frame,
            x: element.frame.x + dx,
            y: element.frame.y + dy
          };
        }
      }
    },
    { coalesceKey: options.coalesceKey ?? `move:${ids.join(',')}` }
  );
}

export function deleteElements(ids) {
  return runCommand('eliminar elementos', (draft) => {
    const set = new Set(ids);
    for (const page of draft.pages) {
      page.elements = (page.elements ?? []).filter((element) => !set.has(element.id));
      normaliseZ(page);
    }
  });
}

export function deleteSelectedElements() {
  if (!session.selectedElementIds.length) return;
  const ids = [...session.selectedElementIds];
  deleteElements(ids);
  session.selectedElementIds = [];
}

export function copySelection() {
  const elements = selectedElements();
  if (elements.length) {
    elementClipboard = structuredClone($state.snapshot(elements));
    assetClipboard = null;
    return { kind: 'elements', count: elements.length };
  }
  const asset = session.selectedAssetId
    ? session.project?.assets?.[session.selectedAssetId]
    : null;
  if (asset) {
    assetClipboard = { mode: 'reference', assetId: asset.id };
    elementClipboard = [];
    return { kind: 'asset', count: 1, name: asset.name };
  }
  return null;
}

export async function cutSelection() {
  const result = copySelection();
  if (!result) return null;
  if (result.kind === 'elements') {
    deleteElements(session.selectedElementIds);
    session.selectedElementIds = [];
    return result;
  }
  const clipboard = assetClipboard;
  const asset =
    clipboard?.mode === 'reference'
      ? session.project?.assets?.[clipboard.assetId]
      : null;
  if (!asset) return result;
  const projectId = session.project.id;
  const row = await platform.assets.get(projectId, asset.id);
  if (!row?.blob) throw new Error('No se pudo recuperar el archivo del medio.');
  const thumb = await platform.assets.getThumb?.(projectId, asset.id);
  const payload = {
    mode: 'payload',
    asset: structuredClone($state.snapshot(asset)),
    blob: row.blob,
    thumb: thumb?.blob ?? null,
    thumbHash: thumb?.hash ?? ''
  };
  assetClipboard = payload;
  try {
    await deleteAsset(asset.id);
  } catch (error) {
    assetClipboard = null;
    throw error;
  }
  return result;
}

export async function pasteSelection() {
  if (elementClipboard.length) {
    const pasted = [];
    runCommand('pegar elementos', (draft) => {
      const page = pageById(draft, session.activePageId) ?? draft.pages[0];
      for (const item of elementClipboard) {
        const copy = duplicateElement(item);
        if (
          copy.type === 'text' &&
          copy.heading &&
          page.elements.some((element) => element.type === 'text' && element.heading)
        ) {
          copy.heading = false;
        }
        page.elements.push(copy);
        pasted.push(copy.id);
      }
      normaliseZ(page);
    });
    session.selectedElementIds = pasted;
    return { kind: 'elements', count: pasted.length };
  }
  if (assetClipboard?.mode === 'reference') {
    const asset = session.project?.assets?.[assetClipboard.assetId];
    if (!asset || !['image', 'video', 'audio'].includes(asset.kind)) return null;
    addElement(asset.kind, { assetId: asset.id });
    return { kind: 'asset', count: 1, name: asset.name };
  }
  if (assetClipboard?.mode === 'payload') {
    const { asset, blob, thumb, thumbHash } = assetClipboard;
    if (!['image', 'video', 'audio'].includes(asset.kind)) return null;
    if (!session.project?.assets?.[asset.id]) {
      await platform.assets.put(session.project.id, asset, blob, thumb, thumbHash);
      runCommand('restaurar medio', (draft) => {
        draft.assets[asset.id] = asset;
      });
    }
    addElement(asset.kind, { assetId: asset.id });
    return { kind: 'asset', count: 1, name: asset.name };
  }
  return null;
}

export function duplicateElementById(elementId) {
  let copy;
  runCommand('duplicar elemento', (draft) => {
    const page = draft.pages.find((item) => pageElementById(item, elementId));
    if (!page) throw new Error('El elemento no existe.');
    const element = pageElementById(page, elementId);
    copy = duplicateElement(element);
    page.elements.push(copy);
    normaliseZ(page);
  });
  if (copy) session.selectedElementIds = [copy.id];
  return copy;
}

export function reorderLayers(orderedIds) {
  return runCommand('reordenar capas', (draft) => {
    const page = pageById(draft, session.activePageId) ?? draft.pages[0];
    if (!page) throw new Error('La página no existe.');
    setElementOrderInDraft(page, orderedIds);
  });
}

export function configurePublish({
  owner,
  repo,
  branch = 'gh-pages',
  customDomain = '',
  lastPublishedAt = ''
} = {}) {
  const domain = normalizeCustomDomain(customDomain);
  if (customDomain && !domain) {
    throw new Error('El dominio personalizado no es válido.');
  }
  return runCommand('configurar publicación', (draft) => {
    const previous = draft.publish ?? {};
    draft.publish = {
      ...previous,
      provider: 'github-pages',
      owner,
      repo,
      branch,
      ...(lastPublishedAt ? { lastPublishedAt } : {})
    };
    if (domain) draft.publish.customDomain = domain;
    else delete draft.publish.customDomain;
    draft.meta = draft.meta ?? {};
    draft.meta.canonicalUrl = domain ? `https://${domain}/` : githubPagesUrl(owner, repo);
  });
}

export function recordPublish(entry) {
  return runCommand('registrar publicación', (draft) => {
    draft.publish = draft.publish ?? {};
    draft.publish.history = appendPublishHistory(draft.publish.history, entry);
    if (entry?.kind === 'publish' || entry?.kind === 'rollback') {
      draft.publish.lastPublishedAt = entry.at;
    }
  });
}

function updatePaletteReferences(draft, index, color) {
  const sync = (item, key, valueKey, tokenKey) => {
    if (item?.[key] === index) {
      item[valueKey] = color;
      if (tokenKey) item[tokenKey] = draft.colorTokens?.[index]?.id ?? item[tokenKey];
    }
  };
  const tokenId = draft.colorTokens?.[index]?.id;
  const syncElement = (element) => {
    sync(element, 'colorIndex', 'color', 'colorToken');
    sync(element, 'fillIndex', 'fill', 'fillToken');
    sync(element, 'strokeIndex', 'stroke', 'strokeToken');
    sync(element, 'backgroundIndex', 'background', 'backgroundToken');
    if (element.textStyleId && draft.textStyles?.[element.textStyleId]?.colorToken === tokenId) {
      element.color = color;
    }
    for (const frame of element.composition?.frames ?? []) {
      for (const child of frame.children ?? []) syncElement(child);
    }
  };
  if (draft.siteBackgroundToken === tokenId) draft.siteBackground = color;
  for (const page of draft.pages ?? []) {
    if (page.background?.index === index) page.background.color = color;
    for (const element of page.elements ?? []) syncElement(element);
  }
}

export function updatePalette(index, color, { coalesceKey = null } = {}) {
  return runCommand(
    'editar paleta',
    (draft) => {
      draft.palette = [...(draft.palette ?? DEFAULT_PALETTE)];
      draft.palette[index] = color;
      updatePaletteReferences(draft, index, color);
    },
    { coalesceKey: coalesceKey ?? `palette:${index}` }
  );
}

export function updateTextStyle(styleId, patch = {}, { coalesceKey = null } = {}) {
  return runCommand(
    'editar estilo de texto',
    (draft) => {
    draft.textStyles = draft.textStyles ?? {};
    draft.textStyles[styleId] = { ...draft.textStyles[styleId], ...patch };
    const values = textStyleValues(draft, styleId);
    if (!values) return;
    const apply = (element) => {
      if (element.textStyleId === styleId) Object.assign(element, values);
      for (const frame of element.composition?.frames ?? []) {
        for (const child of frame.children ?? []) apply(child);
      }
    };
    for (const page of draft.pages ?? []) for (const element of page.elements ?? []) apply(element);
    },
    { coalesceKey: coalesceKey ?? `textStyle:${styleId}:${Object.keys(patch).join(',')}` }
  );
}

export function updateRadiusToken(tokenId, value) {
  return runCommand('editar radio', (draft) => {
    const token = draft.radiusTokens?.find((item) => item.id === tokenId);
    if (!token) return;
    token.value = value;
    const apply = (element) => {
      if (element.radiusToken === tokenId) element.radius = value;
      for (const frame of element.composition?.frames ?? []) {
        for (const child of frame.children ?? []) apply(child);
      }
    };
    for (const page of draft.pages ?? []) for (const element of page.elements ?? []) apply(element);
  });
}

export function applyTextStyleToElement(elementId, styleId) {
  return runCommand('aplicar estilo de texto', (draft) => {
    const page = (draft.pages ?? []).find((item) => item.elements?.some((child) => child.id === elementId));
    const element = page?.elements?.find((child) => child.id === elementId);
    const values = textStyleValues(draft, styleId);
    if (!element || !values) return;
    Object.assign(element, values, { textStyleId: styleId });
  });
}


export function resetPalette() {
  return runCommand('restaurar paleta', (draft) => {
    DEFAULT_PALETTE.forEach((color, index) => {
      updatePaletteReferences(draft, index, color);
    });
    draft.palette = [...DEFAULT_PALETTE];
    draft.siteBackground = DEFAULT_PALETTE[0];
    draft.siteBackgroundToken = 'background';
  });
}

export function applyGeneratedPalette(colors) {
  return runCommand('generar paleta', (draft) => {
    const next = [...(draft.palette ?? DEFAULT_PALETTE)];
    colors.slice(0, 5).forEach((color, index) => {
      if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) return;
      updatePaletteReferences(draft, index, color);
      next[index] = color;
    });
    draft.palette = next;
  });
}

export async function importHtmlFile(file) {
  if (!session.project) throw new Error('No hay un proyecto abierto.');
  if (!/\.html?$/i.test(file.name)) {
    throw new Error('Elige un archivo .html.');
  }
  if (file.size > LIMITS.htmlFileBytes) {
    throw new Error('El archivo HTML supera los 5 MB.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = await sha256Hex(bytes);
  let asset = findAssetByHash(session.project, hash);
  if (!asset) {
    const limit = checkAssetLimit(session.project, 'html', bytes.byteLength);
    if (!limit.ok) throw new Error(limit.message);
    asset = {
      id: createId('a'),
      hash,
      kind: 'html',
      name: file.name,
      mime: 'text/html',
      bytes: bytes.byteLength,
      createdAt: new Date().toISOString()
    };
    await platform.assets.put(
      session.project.id,
      asset,
      new Blob([bytes], { type: 'text/html' })
    );
  }
  let element;
  runCommand('añadir HTML', (draft) => {
    draft.assets[asset.id] = asset;
    const page = pageById(draft, session.activePageId) ?? draft.pages[0];
    element = createElement('html', {
      project: draft,
      page,
      stage: draft.stage,
      asset,
      title: file.name.replace(/\.html?$/i, '')
    });
    page.elements.push(element);
    normaliseZ(page);
  });
  return element;
}

export function addFichaCollection() {
  let element;
  runCommand('añadir colección de fichas', (draft) => {
    const page = pageById(draft, session.activePageId) ?? draft.pages[0];
    element = createElement('fichaCollection', {
      project: draft,
      page,
      stage: draft.stage
    });
    page.elements.push(element);
    normaliseZ(page);
  });
  return element;
}

export function updateFichaStyle(patch, { coalesceKey = null } = {}) {
  return runCommand(
    'estilo de fichas',
    (draft) => {
      draft.fichaStyle = normaliseFichaStyle({
        ...(draft.fichaStyle ?? DEFAULT_FICHA_STYLE),
        ...patch
      });
    },
    { coalesceKey }
  );
}

export function resetFichaStyle() {
  return runCommand('restaurar estilo de fichas', (draft) => {
    draft.fichaStyle = { ...DEFAULT_FICHA_STYLE };
  });
}

export async function saveDrawingInProject({
  elementId = null,
  drawingId = null,
  drawing,
  blob,
  thumb = null,
  mime = 'image/gif',
  name = 'dibujo.gif',
  alt = '',
  width = 1024,
  height = 1024,
  placeOnPage = true
} = {}) {
  if (!session.project) throw new Error('No hay un proyecto abierto.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const hash = await sha256Hex(bytes);
  let asset = findAssetByHash(session.project, hash);
  if (!asset) {
    const thumbHash = thumb ? await sha256Hex(await thumb.arrayBuffer()) : '';
    asset = {
      id: createId('a'),
      hash,
      kind: 'image',
      name,
      mime,
      bytes: bytes.byteLength,
      width,
      height,
      source: 'drawing',
      createdAt: new Date().toISOString()
    };
    await platform.assets.put(session.project.id, asset, blob, thumb, thumbHash);
  }
  let elementResult = null;
  let drawingResult = null;
  runCommand('guardar dibujo', (draft) => {
    const id = drawingId ?? createId('drw');
    draft.drawings = draft.drawings ?? {};
    draft.drawings[id] = {
      ...structuredClone(drawing),
      id,
      assetId: asset.id,
      updatedAt: new Date().toISOString()
    };
    draft.assets[asset.id] = asset;
    drawingResult = { drawingId: id, assetId: asset.id, asset };
    if (elementId) {
      const page = draft.pages.find((item) =>
        item.elements.some((child) => child.id === elementId)
      );
      const element = page?.elements.find((child) => child.id === elementId);
      if (!element) throw new Error('El elemento de dibujo no existe.');
      element.assetId = asset.id;
      element.drawingId = id;
      element.alt = alt || element.alt || 'Dibujo';
      element.animated = drawing.animated !== false;
      elementResult = element;
    } else if (placeOnPage) {
      const page = pageById(draft, session.activePageId) ?? draft.pages[0];
      elementResult = createElement('drawing', {
        project: draft,
        page,
        stage: draft.stage,
        asset,
        drawingId: id,
        alt: alt || 'Dibujo',
        animated: drawing.animated !== false
      });
      page.elements.push(elementResult);
      normaliseZ(page);
    }
  });
  return placeOnPage || elementId ? elementResult : drawingResult;
}

export function createGrid() {
  let grid;
  runCommand('crear cuadrícula', (draft) => {
    grid = {
      id: createId('grid'),
      name: `Cuadrícula ${Object.keys(draft.grids ?? {}).length + 1}`,
      cellSize: 80,
      marginPercent: 5,
      merges: []
    };
    draft.grids = draft.grids ?? {};
    draft.grids[grid.id] = grid;
  });
  return grid;
}

export function updateGrid(gridId, patch, { coalesceKey = null } = {}) {
  return runCommand(
    'editar cuadrícula',
    (draft) => {
      const grid = draft.grids?.[gridId];
      if (!grid) throw new Error('La cuadrícula no existe.');
      const next = { ...grid, ...patch };
      draft.grids[gridId] = {
        ...reflowGrid(next, draft.stage),
        name: next.name ?? grid.name,
        id: gridId
      };
    },
    { coalesceKey }
  );
}

export function deleteGrid(gridId) {
  return runCommand('eliminar cuadrícula', (draft) => {
    delete draft.grids?.[gridId];
    for (const page of draft.pages ?? []) {
      if (page.gridId === gridId) page.gridId = '';
    }
  });
}

export function mergeGrid(gridId, selection) {
  return runCommand('fusionar celdas', (draft) => {
    const grid = draft.grids?.[gridId];
    if (!grid) throw new Error('La cuadrícula no existe.');
    draft.grids[gridId] = {
      ...mergeGridCells(grid, selection, draft.stage),
      id: gridId,
      name: grid.name
    };
  });
}

export function unmergeGrid(gridId, selection) {
  return runCommand('separar celdas', (draft) => {
    const grid = draft.grids?.[gridId];
    if (!grid) throw new Error('La cuadrícula no existe.');
    draft.grids[gridId] = {
      ...unmergeGridCells(grid, selection, draft.stage),
      id: gridId,
      name: grid.name
    };
  });
}

export function assignPageGrid(pageId, gridId) {
  return updatePage(pageId, { gridId: gridId ?? '' });
}

export function setGridSettings(patch) {
  return runCommand('ajustar cuadrícula', (draft) => {
    draft.gridSettings = {
      show: true,
      snap: true,
      ...(draft.gridSettings ?? {}),
      ...patch
    };
  });
}

export function savePageTemplate(name = '') {
  const page = activePage();
  if (!page) return null;
  let template;
  runCommand('guardar plantilla', (draft) => {
    const pageIndex = draft.pages.findIndex((item) => item.id === page.id);
    const source = draft.pages[pageIndex];
    template = {
      id: createId('tpl'),
      name: String(name ?? '').trim() || `Plantilla ${Object.keys(draft.pageTemplates ?? {}).length + 1}`,
      background: source.background ? structuredClone($state.snapshot(source.background)) : null,
      transition: source.transition ?? 'cut',
      gridId: source.gridId ?? '',
      elements: structuredClone($state.snapshot(source.elements ?? [])),
      createdAt: new Date().toISOString()
    };
    draft.pageTemplates = draft.pageTemplates ?? {};
    draft.pageTemplates[template.id] = template;
  });
  return template;
}

export function applyPageTemplate(templateId, pageId = null) {
  const targetId = pageId ?? session.activePageId;
  let page;
  runCommand('aplicar plantilla', (draft) => {
    const template = draft.pageTemplates?.[templateId];
    page = pageById(draft, targetId);
    if (!template || !page) throw new Error('La plantilla o la página no existe.');
    const appended = (template.elements ?? []).map((element) => {
      const copy = duplicateElement(element);
      copy.frame = structuredClone(element.frame);
      copy.z = element.z ?? 0;
      if (
        copy.type === 'text' &&
        copy.heading &&
        page.elements.some((item) => item.type === 'text' && item.heading)
      ) {
        copy.heading = false;
      }
      return copy;
    });
    page.elements.push(...appended);
    if (template.background?.color) {
      page.background = structuredClone(template.background);
    } else {
      delete page.background;
    }
    page.transition = template.transition ?? 'cut';
    page.gridId =
      template.gridId && draft.grids?.[template.gridId] ? template.gridId : '';
    normaliseZ(page);
  });
  return page;
}

export function deletePageTemplate(templateId) {
  return runCommand('eliminar plantilla', (draft) => {
    delete draft.pageTemplates?.[templateId];
  });
}

export function setSiteBackground(color, { coalesceKey = null, token = null } = {}) {
  return runCommand(
    'cambiar fondo del sitio',
    (draft) => {
      draft.siteBackground = color;
      draft.siteBackgroundToken = token;
    },
    { coalesceKey }
  );
}

export function updatePrintSettings(next) {
  return runCommand('ajustes de impresión', (draft) => {
    const previous = draft.print;
    const nextPrint = normalisePrint(next);
    const previousRatio = previous ? printContentSize(previous).ratio : null;
    const nextRatio = printContentSize(nextPrint).ratio;
    draft.print = nextPrint;
    if (previousRatio === null || Math.abs(previousRatio - nextRatio) > 0.0001) {
      const width = draft.stage.width;
      const height = Math.max(320, Math.round(width / nextRatio));
      resizeStage(draft, width, height);
      draft.stage.maxWidth = width;
      draft.stage.minWidth = Math.min(draft.stage.minWidth, width);
      for (const [id, grid] of Object.entries(draft.grids ?? {})) {
        draft.grids[id] = { ...reflowGrid(grid, draft.stage), id, name: grid.name };
      }
    }
  });
}

export function updateStageLimits(minWidth, maxWidth) {
  return runCommand('cambiar límites de página', (draft) => {
    const min = Math.round(Number(minWidth));
    const max = Math.round(Number(maxWidth));
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0) {
      throw new Error('Los límites de ancho deben ser números positivos.');
    }
    if (min > max) throw new Error('El ancho mínimo no puede superar el máximo.');
    draft.stage.minWidth = min;
    draft.stage.maxWidth = max;
  });
}

export function updateStageSize(width, height, { coalesceKey = null } = {}) {
  return runCommand(
    'cambiar tamaño de página',
    (draft) => {
      const previousWidth = draft.stage.width;
      const followsWidth = draft.stage.maxWidth === previousWidth;
      resizeStage(draft, width, height);
      if (followsWidth) {
        draft.stage.maxWidth = draft.stage.width;
        draft.stage.minWidth = Math.min(draft.stage.minWidth, draft.stage.maxWidth);
      }
      for (const [id, grid] of Object.entries(draft.grids ?? {})) {
        draft.grids[id] = { ...reflowGrid(grid, draft.stage), id, name: grid.name };
      }
    },
    { coalesceKey }
  );
}

export function fitTextHeight(elementId, height) {
  if (!session.project) return;
  const page = activePage();
  const element = page?.elements?.find((item) => item.id === elementId);
  if (!element || element.type !== 'text') return;
  const next = Math.round(height * 100) / 100;
  if (!Number.isFinite(next) || next < 1 || Math.abs(element.frame.h - next) < 0.5)
    return;
  element.frame.h = next;
  touchProject(session.project);
  scheduleSave();
}

export function moveLayer(elementId, delta) {
  return runCommand('cambiar capa', (draft) => {
    const page = draft.pages.find((item) => pageElementById(item, elementId));
    if (!page) throw new Error('El elemento no existe.');
    moveElementLayerInDraft(page, elementId, delta);
  });
}

export function elementAt(point) {
  const page = activePage();
  if (!page) return null;
  const elements = [...page.elements]
    .filter((element) => !element.hidden && !element.locked)
    .sort((a, b) => (b.z ?? 0) - (a.z ?? 0));
  return elements.find((element) => frameContainsPoint(element.frame, point)) ?? null;
}

export async function addCustomFont({
  file,
  name,
  weight = 400,
  style = 'normal',
  licenseNote = ''
}) {
  if (!session.project) throw new Error('No hay un proyecto abierto.');
  if (session.lockConflict) throw new Error('El proyecto está abierto en otra pestaña.');
  const limit = canAddFont(session.project);
  if (!limit.ok) throw new Error(limit.message);
  const cleanName = String(name ?? '').trim();
  if (!cleanName) throw new Error('La tipografía necesita un nombre.');
  if (fontNameExists(session.project, cleanName)) {
    throw new Error('Ya existe una tipografía con ese nombre.');
  }

  const processed = await platform.media.processFont(file);
  const assetId = createId('a');
  const fontId = createId('f');
  const createdAt = new Date().toISOString();
  const assetMeta = {
    id: assetId,
    ...processed.meta,
    createdAt
  };
  await platform.assets.put(session.project.id, assetMeta, processed.blob, null);

  const font = {
    id: fontId,
    name: cleanName,
    assetId,
    format: processed.meta.format,
    weight: Math.min(900, Math.max(100, Number(weight) || 400)),
    style: style === 'italic' ? 'italic' : 'normal',
    licenseNote: String(licenseNote ?? '').trim(),
    createdAt
  };

  try {
    runCommand('añadir tipografía', (draft) => {
      draft.assets[assetId] = assetMeta;
      draft.fonts[fontId] = font;
    });
  } catch (error) {
    await platform.assets.remove(session.project.id, assetId);
    throw error;
  }
  return font;
}

export async function removeCustomFont(fontId) {
  if (!session.project) return;
  const font = session.project.fonts?.[fontId];
  if (!font) return;
  if (fontUsage(session.project, fontId) > 0) {
    throw new Error('La tipografía está en uso en una página.');
  }
  runCommand('eliminar tipografía', (draft) => {
    delete draft.fonts[fontId];
    delete draft.assets[font.assetId];
  });
  await platform.assets.remove(session.project.id, font.assetId);
}

export async function openProject(id) {
  clearSaveTimer();
  if (session.project) {
    await saveNow();
    clearAssetUrls(session.project.id);
  }
  releaseLock();
  session.error = null;
  session.recovered = false;

  const loaded = await loadValidProject(id);
  if (!loaded) throw new Error('El proyecto no existe.');
  session.project = ensureDesign(loaded.project);
  const legacyDefault = ['#fffdf7', '#1c1917', '#a82a1e', '#d9a441', '#2e5a88'];
  if (
    legacyDefault.every(
      (color, index) => String(session.project.palette?.[index] ?? '').toLowerCase() === color
    )
  ) {
    session.project.palette[0] = '#ffffff';
    if (session.project.siteBackgroundToken === 'background') {
      session.project.siteBackground = '#ffffff';
    }
  }
  for (const page of session.project.pages ?? []) {
    if (!page.background?.color) page.background = { color: '#ffffff' };
  }
  session.activePageId = loaded.project.startPageId;
  session.selectedAssetId = null;
  session.selectedElementIds = [];
  session.past = [];
  session.future = [];
  session.lastCommand = null;
  lastCoalesce = null;
  session.savedAt = loaded.savedAt ?? null;
  session.revision = loaded.revision ?? 0;
  session.status = 'saved';
  session.recovered = Boolean(loaded.recovered);
  session.lockConflict = false;

  lock = platform.locks.create(id, (conflicted) => {
    session.lockConflict = conflicted;
    if (conflicted) session.status = 'locked';
    else if (session.status === 'locked') session.status = 'saved';
  });
  session.lockConflict = lock.conflicted;
  if (session.lockConflict) session.status = 'locked';

  return session.project;
}

export async function createAndOpenProject({
  title,
  locale = 'es',
  stagePreset = 'wide',
  stageWidth,
  stageHeight,
  print
} = {}) {
  const project = createProject({ title, locale, stagePreset, stageWidth, stageHeight, print });
  await platform.projects.save(project, { revision: 1, backup: true });
  await refreshLibrary();
  await openProject(project.id);
  return project;
}

export function selectAsset(assetId) {
  session.selectedAssetId = assetId;
}

export function setActivePage(pageId) {
  if (!session.project) return;
  if (session.project.pages.some((page) => page.id === pageId)) {
    session.activePageId = pageId;
    session.selectedAssetId = null;
    session.selectedElementIds = [];
  }
}

export function scheduleSave() {
  if (!session.project || session.lockConflict) return;
  session.status = 'saving';
  clearSaveTimer();
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void saveNow();
  }, 600);
}

export function saveNow({ backup = true } = {}) {
  if (!session.project || session.lockConflict) return Promise.resolve();
  if (savePromise) {
    saveQueued = true;
    return savePromise;
  }

  clearSaveTimer();
  session.status = 'saving';
  savePromise = (async () => {
    try {
      do {
        saveQueued = false;
        session.revision += 1;
        touchProject(session.project);
        const snapshot = $state.snapshot(session.project);
        const saved = await platform.projects.save(snapshot, {
          revision: session.revision,
          backup
        });
        session.savedAt = saved.savedAt;
        session.status = 'saved';
      } while (saveQueued);
    } catch (error) {
      session.status = 'error';
      session.error = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      savePromise = null;
      if (saveQueued) {
        saveQueued = false;
        void saveNow({ backup });
      }
    }
  })();

  return savePromise;
}

export async function flushSave() {
  if (!session.project || session.lockConflict) return;
  await saveNow();
}

export async function closeProject() {
  clearSaveTimer();
  if (session.project) {
    try {
      await saveNow();
    } catch {
      // Keep the project open so the user can download it before closing.
      return false;
    }
  }
  if (session.project) clearAssetUrls(session.project.id);
  releaseLock();
  session.project = null;
  session.activePageId = null;
  session.selectedAssetId = null;
  session.selectedElementIds = [];
  session.past = [];
  session.future = [];
  session.lastCommand = null;
  lastCoalesce = null;
  session.savedAt = null;
  session.revision = 0;
  session.status = 'saved';
  session.error = null;
  session.recovered = false;
  await refreshLibrary();
  return true;
}

export async function importMedia(files) {
  if (!session.project) throw new Error('No hay un proyecto abierto.');
  if (session.lockConflict) throw new Error('El proyecto está abierto en otra pestaña.');

  const results = {
    added: 0,
    skipped: 0,
    errors: [],
    addedAssets: [],
    skippedAssets: []
  };
  session.busy = 'media';

  try {
    for (const file of files) {
      try {
        const processed = await platform.media.process(file, session.project.media);
        const existing = findAssetByHash(session.project, processed.meta.hash);
        if (existing) {
          results.skipped += 1;
          results.skippedAssets.push(existing);
          continue;
        }

        const limit = checkAssetLimit(
          session.project,
          processed.meta.kind,
          processed.meta.bytes
        );
        if (!limit.ok) {
          results.errors.push(`${file.name}: ${limit.message}`);
          continue;
        }

        const meta = {
          id: createId('a'),
          ...processed.meta,
          createdAt: new Date().toISOString()
        };
        await platform.assets.put(
          session.project.id,
          meta,
          processed.blob,
          processed.thumb,
          processed.thumbHash
        );
        session.project.assets[meta.id] = meta;
        results.added += 1;
        results.addedAssets.push(meta);
        scheduleSave();
      } catch (error) {
        results.errors.push(
          `${file.name}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
    return results;
  } finally {
    session.busy = null;
  }
}

export async function deleteAsset(assetId) {
  if (!session.project) return;
  const usage = assetUsage(session.project, assetId);
  if (assetUseCount(usage) > 0) {
    throw new Error('El medio está en uso y no se puede eliminar.');
  }
  await platform.assets.remove(session.project.id, assetId);
  clearAssetUrl(session.project.id, assetId);
  delete session.project.assets[assetId];
  if (session.selectedAssetId === assetId) session.selectedAssetId = null;
  scheduleSave();
}

export function stats() {
  return session.project ? projectStats(session.project) : null;
}

export async function downloadBundle() {
  if (!session.project) return;
  session.busy = 'download';
  try {
    await saveNow();
    const bytes = await platform.bundle.build(session.project);
    platform.files.downloadBytes(
      bytes,
      platform.bundle.fileName(session.project),
      'application/zip'
    );
  } finally {
    session.busy = null;
  }
}

export async function exportSite() {
  if (!session.project) return;
  session.busy = 'export-site';
  try {
    await saveNow();
    const result = await platform.site.build($state.snapshot(session.project));
    platform.files.downloadBytes(result.bytes, result.name, 'application/zip');
    return result;
  } finally {
    session.busy = null;
  }
}

export async function importBundleFile(file) {
  session.busy = 'import';
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const project = await platform.bundle.import(bytes);
    await refreshLibrary();
    await openProject(project.id);
    return project;
  } finally {
    session.busy = null;
  }
}

export async function deleteProjectById(id) {
  clearAssetUrls(id);
  if (session.project?.id === id) {
    releaseLock();
    session.project = null;
    session.activePageId = null;
    session.selectedAssetId = null;
    session.selectedElementIds = [];
    session.past = [];
    session.future = [];
  }
  await platform.projects.remove(id);
  await refreshLibrary();
}
