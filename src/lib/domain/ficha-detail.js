import { fichaCardRows } from './fichas.js';

export function fichaDetailView(project, record) {
  if (!record) return { record: null, fields: [], images: [] };
  const images = [record.assetId, ...(record.assetIds ?? [])]
    .filter(Boolean)
    .filter((id, index, list) => list.indexOf(id) === index)
    .map((id) => project?.assets?.[id])
    .filter(Boolean);
  return {
    record,
    fields: fichaCardRows(project, record).filter((row) => row.field.visible !== false),
    images
  };
}
