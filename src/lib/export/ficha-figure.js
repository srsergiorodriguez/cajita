import { fichaFigureColors, fichaFigureData, timelineLayout } from '../domain/ficha-figure.js';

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
  const colors = fichaFigureColors(project, Math.max(1, data.groups.length));
  const colorAt = (index) => colors[index] ?? colors[0];
  const accent = colorAt(0);
  if (data.figure.kind === 'waffle') {
    if (!data.groups.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Sin datos.' : 'No data.'}</p></div>`;
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-waffle">${data.cells.map((group) => `<span style="background:${escapeHtml(colorAt(group))}"></span>`).join('')}</div><div class="ficha-legend">${data.groups.map((group, index) => `<span><i style="background:${escapeHtml(colorAt(index))}"></i>${escapeHtml(group.label)} <b>${group.count}</b></span>`).join('')}</div></div>`;
  }
  if (data.figure.kind === 'tree') {
    if (!data.secondField || !data.tree.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige dos campos para el árbol.' : 'Choose two fields for the tree.'}</p></div>`;
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><ul class="ficha-tree">${data.tree.map((parent) => `<li><div class="ficha-tree-parent"><span>${escapeHtml(parent.label)}</span><b>${parent.count}</b></div>${parent.children.length ? `<ul>${parent.children.map((child) => `<li><span>${escapeHtml(child.label)}</span><b>${child.count}</b></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></div>`;
  }
  if (data.figure.kind === 'sankey') {
    if (!data.secondField || !data.network?.links.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige dos campos con relaciones.' : 'Choose two related fields.'}</p></div>`;
    const network = data.network;
    const links = network.links.map((link) => `<path d="M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}" stroke="${escapeHtml(accent)}" stroke-opacity="${0.18 + (link.count / network.maxCount) * 0.55}" stroke-width="${1 + (link.count / network.maxCount) * 4}" fill="none" />`).join('');
    const nodes = [...network.left.map((node) => `<g><circle cx="${node.x}" cy="${node.y}" r="${node.radius}" fill="${escapeHtml(accent)}" /><text x="${node.x - node.radius - 8}" y="${node.y + 4}" text-anchor="end" font-size="24" fill="currentColor">${escapeHtml(node.label)}</text><text x="${node.x - node.radius - 8}" y="${node.y + 20}" text-anchor="end" font-size="18" fill="currentColor" opacity=".6">${node.count}</text></g>`), ...network.right.map((node) => `<g><circle cx="${node.x}" cy="${node.y}" r="${node.radius}" fill="${escapeHtml(project.palette?.[1] ?? accent)}" /><text x="${node.x + node.radius + 8}" y="${node.y + 4}" font-size="24" fill="currentColor">${escapeHtml(node.label)}</text><text x="${node.x + node.radius + 8}" y="${node.y + 20}" font-size="18" fill="currentColor" opacity=".6">${node.count}</text></g>`)].join('');
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-network" viewBox="0 0 1000 400">${links}${nodes}</svg></div>`;
  }
  if (data.figure.kind === 'timeline') {
    const layout = timelineLayout(data.years);
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-svg" viewBox="0 0 1000 280" role="img" aria-label="${escapeHtml(title)}"><line x1="64" y1="150" x2="936" y2="150" stroke="currentColor" stroke-opacity=".35" />${layout.points.map((point) => `<g><circle cx="${point.x}" cy="${point.y}" r="${point.radius}" fill="var(--ficha-fill)"><title>${escapeHtml(point.year)}: ${point.count}</title></circle><text x="${point.x}" y="${point.y - point.radius - 9}" text-anchor="middle" font-size="18" fill="currentColor">${point.count}</text></g>`).join('')}${layout.labels.map((point) => `<text x="${point.x}" y="196" text-anchor="middle" font-size="24" fill="currentColor">${escapeHtml(point.year)}</text>`).join('')}</svg></div>`;
  }
  return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(project.fichaStyle?.accent ?? '#a82a1e')}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-figure-bars">${data.bars.map((bar) => `<div class="ficha-figure-row"><span>${escapeHtml(bar.label)}</span><i><b style="width:${bar.width}%"></b></i><em>${bar.count}</em></div>`).join('')}</div></div>`;
}
