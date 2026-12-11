import { fichaFigureData } from '../domain/ficha-figure.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function fichaFigureHtml(project, element) {
  const data = fichaFigureData(project, element.figure);
  const es = project.locale !== 'en';
  if (!data.field) {
    return `<div class="ficha-figure ficha-figure--empty" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p>${es ? 'Elige un campo para la visualización.' : 'Choose a field for the visualization.'}</p></div>`;
  }
  const title = `${data.field.label || data.field.key} · ${data.total}`;
  if (data.figure.kind === 'timeline') {
    const max = Math.max(1, ...data.years.map((year) => year.count));
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-figure-timeline">${data.years.map((year) => `<div class="ficha-figure-year"><span class="ficha-figure-bar" style="height:${(year.count / max) * 100}%"></span><b>${year.count}</b><small>${escapeHtml(year.year)}</small></div>`).join('')}</div></div>`;
  }
  return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-figure-bars">${data.bars.map((bar) => `<div class="ficha-figure-row"><span>${escapeHtml(bar.label)}</span><i><b style="width:${bar.width}%"></b></i><em>${bar.count}</em></div>`).join('')}</div></div>`;
}
