import { fichaFields, fichaValue } from './fichas.js';

export const DEFAULT_FICHA_FIGURE = Object.freeze({
  kind: 'bar',
  fieldId: '',
  top: 8
});

export function normaliseFichaFigure(raw = {}) {
  return {
    kind: raw?.kind === 'timeline' ? 'timeline' : 'bar',
    fieldId: typeof raw?.fieldId === 'string' ? raw.fieldId : '',
    top: Math.max(1, Math.min(30, Math.round(Number(raw?.top) || 8)))
  };
}

function timelineYear(value) {
  const match = /^(\d{4})/.exec(String(value ?? '').trim());
  return match ? match[1] : '';
}

export function fichaFigureData(project, config = {}) {
  const figure = normaliseFichaFigure(config);
  const field = fichaFields(project).find((item) => item.id === figure.fieldId) ?? null;
  const records = Object.values(project?.fichas ?? {});
  if (!field) return { figure, field: null, bars: [], years: [], total: records.length };

  const counts = new Map();
  for (const record of records) {
    const value = String(fichaValue(record, field)).trim();
    if (!value) continue;
    const key = figure.kind === 'timeline' ? timelineYear(value) : value;
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  if (figure.kind === 'timeline') {
    const years = [...counts.entries()]
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => Number(a.year) - Number(b.year));
    return { figure, field, bars: [], years, total: records.length };
  }

  const bars = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, project?.locale ?? 'es', { numeric: true }))
    .slice(0, figure.top);
  const max = Math.max(1, ...bars.map((bar) => bar.count));
  return { figure, field, bars: bars.map((bar) => ({ ...bar, width: (bar.count / max) * 100 })), years: [], total: records.length };
}
