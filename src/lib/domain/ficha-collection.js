import { fichaCardRows } from './fichas.js';

export const DEFAULT_FICHA_COLLECTION = Object.freeze({
  search: true,
  columns: 3,
  pageSize: 12,
  showCode: true,
  view: 'grid',
  sort: 'code',
  filterFieldIds: [],
  emptyText: ''
});

export function normaliseFichaCollection(raw = {}) {
  raw = raw && typeof raw === 'object' ? raw : {};
  return {
    search: raw.search !== false,
    columns: Math.max(1, Math.min(6, Math.round(Number(raw.columns) || 3))),
    pageSize: Math.max(1, Math.min(100, Math.round(Number(raw.pageSize) || 12))),
    showCode: raw.showCode !== false,
    view: ['grid', 'list', 'table'].includes(raw.view) ? raw.view : 'grid',
    sort: raw.sort === 'label' ? 'label' : 'code',
    filterFieldIds: Array.isArray(raw.filterFieldIds)
      ? [...new Set(raw.filterFieldIds.filter((id) => typeof id === 'string'))].slice(0, 8)
      : [],
    emptyText: typeof raw.emptyText === 'string' ? raw.emptyText : ''
  };
}

export function fichaCollectionFields(project, config = {}) {
  const selected = new Set(normaliseFichaCollection(config).filterFieldIds);
  return (project?.fichaSchema?.fields ?? []).filter((field) => selected.has(field.id));
}

export function fichaCollectionRecords(project, config = {}) {
  const clean = normaliseFichaCollection(config);
  const records = Object.values(project?.fichas ?? {});
  return records.sort((a, b) => {
    const left = clean.sort === 'label' ? a.label : a.code;
    const right = clean.sort === 'label' ? b.label : b.code;
    return String(left).localeCompare(String(right), project?.locale ?? 'es');
  });
}

export function foldFichaText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function fichaCollectionSearchText(project, record) {
  const fields = project?.fichaSchema?.fields ?? [];
  const values = fields.map((field) => String(record?.values?.[field.id] ?? '').trim());
  return foldFichaText(
    [record?.code, record?.label, ...values].filter(Boolean).join(' ')
  );
}

export function fichaCollectionView(project, config = {}) {
  const clean = normaliseFichaCollection(config);
  const fields = fichaCollectionFields(project, clean);
  const records = fichaCollectionRecords(project, clean);
  const filterFields = fields
    .map((field) => {
      const values = [
        ...new Set(
          records
            .map((record) => String(record.values?.[field.id] ?? '').trim())
            .filter(Boolean)
        )
      ].sort((a, b) => a.localeCompare(b, project?.locale ?? 'es', { numeric: true }));
      return { field, values };
    })
    .filter((entry) => entry.values.length > 1);
  const cards = records.map((record) => ({
    record,
    rows: fichaCardRows(project, record).slice(0, 4),
    search: fichaCollectionSearchText(project, record),
    filters: Object.fromEntries(
      filterFields.map(({ field }) => [field.id, foldFichaText(record.values?.[field.id])])
    )
  }));
  return { config: clean, fields, records, filterFields, cards };
}
