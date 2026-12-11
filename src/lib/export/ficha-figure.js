import { fichaFigureData, timelineLayout } from '../domain/ficha-figure.js';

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
    const layout = timelineLayout(data.years);
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-svg" viewBox="0 0 1000 280" role="img" aria-label="${escapeHtml(title)}"><line x1="64" y1="150" x2="936" y2="150" stroke="currentColor" stroke-opacity=".35" />${layout.points.map((point) => `<g><circle cx="${point.x}" cy="${point.y}" r="${point.radius}" fill="var(--ficha-fill)"><title>${escapeHtml(point.year)}: ${point.count}</title></circle><text x="${point.x}" y="${point.y - point.radius - 9}" text-anchor="middle" font-size="18" fill="currentColor">${point.count}</text></g>`).join('')}${layout.labels.map((point) => `<text x="${point.x}" y="196" text-anchor="middle" font-size="18" fill="currentColor">${escapeHtml(point.year)}</text>`).join('')}</svg></div>`;
  }
  return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-figure-bars">${data.bars.map((bar) => `<div class="ficha-figure-row"><span>${escapeHtml(bar.label)}</span><i><b style="width:${bar.width}%"></b></i><em>${bar.count}</em></div>`).join('')}</div></div>`;
}
