import { dendrogramLayout, fichaFigureColors, fichaFigureData, timelineLayout } from '../domain/ficha-figure.js';
import { fichaDetailView } from '../domain/ficha-detail.js';
import { fichaDetailHtml } from './ficha-detail-html.js';
import { WORLD_MAP_PATH, WORLD_MAP_VIEWBOX } from '../domain/world-map.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function fichaFigureHtml(project, element, options = null, page = null) {
  const data = fichaFigureData(project, element.figure);
  const es = project.locale !== 'en';
  const colors = fichaFigureColors(project, data.figure.kind === 'tree' ? 4 : Math.max(1, data.groups.length || data.bars.length || 1));
  const colorAt = (index) => colors[index] ?? colors[0];
  const accent = colorAt(0);
  const title = data.field ? `${data.field.label || data.field.key} · ${data.total}` : '';
  const groups = [];
  const groupFor = (label, items = []) => {
    const records = items
      .map((id) => project.fichas?.[id])
      .filter(Boolean)
      .map((record) => {
        const asset = project.assets?.[record.assetId];
        const detail = fichaDetailView(project, record);
        const images = detail.images.map((item) => ({ src: options?.assetHref ? options.assetHref(project, page, item) : '', alt: record.alt || record.label }));
        return {
          id: record.id,
          code: record.code,
          label: record.label,
          alt: record.alt || record.label,
          image: asset && options?.assetHref ? options.assetHref(project, page, asset) : '',
          images,
          fields: detail.fields.map((row) => ({ label: row.label, value: row.value, type: row.field.type })),
          detailHtml: fichaDetailHtml(project, record, { assetHref: options?.assetHref, page })
        };
      });
    groups.push({ title: label, records });
    return groups.length - 1;
  };
  const wrap = (html) => {
    if (!groups.length) return `<div class="ficha-figure-wrap">${html}</div>`;
    return `<div class="ficha-figure-wrap" data-ficha-figure>${html}<dialog class="ficha-dialog" data-ficha-figure-dialog><div class="ficha-dialog-card"><button type="button" class="ficha-dialog-close" data-ficha-figure-close aria-label="${es ? 'cerrar' : 'close'}">×</button><div data-ficha-group-view><h2 data-ficha-group-title></h2><div class="ficha-group-grid" data-ficha-group-body></div></div><div data-ficha-group-detail hidden><button type="button" class="ficha-group-back" data-ficha-group-back>${es ? '← volver' : '← back'}</button><div data-ficha-group-detail-body></div></div></div></dialog><script type="application/json" data-ficha-figure-payload>${JSON.stringify(groups).replace(/</g, '\\u003c')}</script></div>`;
  };

  if (data.figure.kind === 'compare') {
    if (!data.compare) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige dos fichas para comparar.' : 'Choose two fichas to compare.'}</p></div>`;
    const firstImage = fichaDetailView(project, data.compare.first).images[0];
    const secondImage = fichaDetailView(project, data.compare.second).images[0];
    if (!firstImage || !secondImage) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Las dos fichas necesitan imagen.' : 'Both fichas need an image.'}</p></div>`;
    const first = options?.assetHref ? options.assetHref(project, page, firstImage) : '';
    const second = options?.assetHref ? options.assetHref(project, page, secondImage) : '';
    return `<div class="ficha-figure-wrap" data-ficha-figure><div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(data.compare.first.label)} / ${escapeHtml(data.compare.second.label)}</p><div class="ficha-compare" data-ficha-compare><img class="ficha-compare-base" src="${escapeHtml(second)}" alt="${escapeHtml(data.compare.second.label)}" /><img class="ficha-compare-clip" src="${escapeHtml(first)}" alt="${escapeHtml(data.compare.first.label)}" /><span class="ficha-compare-line"></span><span class="ficha-compare-label left">${escapeHtml(data.compare.first.label)}</span><span class="ficha-compare-label right">${escapeHtml(data.compare.second.label)}</span><input type="range" min="0" max="100" value="50" data-ficha-compare-range aria-label="${es ? 'comparar imágenes' : 'compare images'}" /></div></div></div>`;
  }
  if (!data.field) {
    return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige un campo para la visualización.' : 'Choose a field for the visualization.'}</p></div>`;
  }

  if (data.figure.kind === 'waffle') {
    if (!data.groups.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Sin datos.' : 'No data.'}</p></div>`;
    const groupIndexes = data.groups.map((group) => groupFor(group.label, group.items));
    return wrap(`<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-waffle">${data.cells.map((group) => `<button type="button" class="ficha-waffle-cell" data-ficha-interactive data-ficha-group="${groupIndexes[group]}" style="background:${escapeHtml(colorAt(group))}"></button>`).join('')}</div><div class="ficha-legend">${data.groups.map((group, index) => `<button type="button" class="ficha-legend-item" data-ficha-interactive data-ficha-group="${groupIndexes[index]}"><i style="background:${escapeHtml(colorAt(index))}"></i>${escapeHtml(group.label)} <b>${group.count}</b></button>`).join('')}</div></div>`);
  }

  if (data.figure.kind === 'map') {
    if (!data.points.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Sin coordenadas válidas.' : 'No valid coordinates.'}</p></div>`;
    const indexes = data.points.map((point) => groupFor(`${point.lat}, ${point.lon}`, point.items));
    const markers = data.points.map((point, index) => {
      const x = ((point.lon + 180) / 360) * 1000;
      const y = ((90 - point.lat) / 180) * 500;
      const radius = 6 + Math.min(12, Math.sqrt(point.count) * 3);
      return `<g class="ficha-map-point" role="button" tabindex="0" data-ficha-interactive data-ficha-group="${indexes[index]}"><circle cx="${x}" cy="${y}" r="${radius}" fill="${escapeHtml(accent)}" stroke="var(--ficha-bg)" stroke-width="2"><title>${escapeHtml(point.lat)}, ${escapeHtml(point.lon)} · ${point.count}</title></circle></g>`;
    }).join('');
    return wrap(`<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-map" viewBox="${WORLD_MAP_VIEWBOX}" preserveAspectRatio="xMidYMid meet"><path d="${WORLD_MAP_PATH}" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-opacity=".3" stroke-width=".7" />${markers}</svg></div>`);
  }



  if (data.figure.kind === 'tree') {
    if (!data.secondField || !data.tree.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige dos campos para el árbol.' : 'Choose two fields for the tree.'}</p></div>`;
    const layout = dendrogramLayout(data.tree);
    const indexes = new Map();
    layout.nodes.forEach((node) => indexes.set(node, groupFor(`${node.label} · ${node.depth + 1}`, node.items)));
    const links = layout.links.map((link) => `<path d="M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}" fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="1.5" />`).join('');
    const nodes = layout.nodes.map((node) => `<g class="ficha-tree-node" role="button" tabindex="0" data-ficha-interactive data-ficha-group="${indexes.get(node)}"><circle cx="${node.x}" cy="${node.y}" r="${node.r}" fill="${escapeHtml(colorAt(Math.min(node.depth, colors.length - 1)))}" />${node.children?.length ? `<text x="${node.x - node.r - 6}" y="${node.y + 4}" text-anchor="end" font-size="18" fill="currentColor">${escapeHtml(node.label)}</text>` : `<text x="${node.x + node.r + 6}" y="${node.y + 4}" font-size="18" fill="currentColor">${escapeHtml(node.label)}</text>`}<text x="${node.x + (node.children?.length ? -node.r - 6 : node.r + 6)}" y="${node.y + 20}" text-anchor="${node.children?.length ? 'end' : 'start'}" font-size="14" fill="currentColor" opacity=".55">${node.count}</text></g>`).join('');
    return wrap(`<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-tree" viewBox="0 0 ${layout.width} ${layout.height}" preserveAspectRatio="xMidYMid meet">${links}${nodes}</svg></div>`);
  }

  if (data.figure.kind === 'sankey') {
    if (!data.secondField || !data.network?.links.length) return `<div class="ficha-figure ficha-figure--empty"><p>${es ? 'Elige dos campos con relaciones.' : 'Choose two related fields.'}</p></div>`;
    const network = data.network;
    const leftIndexes = network.left.map((node) => groupFor(node.label, node.items));
    const links = network.links.map((link) => `<path d="M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}" stroke="${escapeHtml(accent)}" stroke-opacity="${0.18 + (link.count / network.maxCount) * 0.55}" stroke-width="${1 + (link.count / network.maxCount) * 4}" fill="none" />`).join('');
    const nodes = [...network.left.map((node, index) => `<g class="ficha-sankey-node" role="button" tabindex="0" data-ficha-interactive data-ficha-group="${leftIndexes[index]}"><circle cx="${node.x}" cy="${node.y}" r="${node.radius}" fill="${escapeHtml(accent)}" /><text x="${node.x - node.radius - 8}" y="${node.y + 4}" text-anchor="end" font-size="24" fill="currentColor">${escapeHtml(node.label)}</text><text x="${node.x - node.radius - 8}" y="${node.y + 20}" text-anchor="end" font-size="18" fill="currentColor" opacity=".6">${node.count}</text></g>`), ...network.right.map((node) => `<g><circle cx="${node.x}" cy="${node.y}" r="${node.radius}" fill="${escapeHtml(project.palette?.[1] ?? accent)}" /><text x="${node.x + node.radius + 8}" y="${node.y + 4}" font-size="24" fill="currentColor">${escapeHtml(node.label)}</text><text x="${node.x + node.radius + 8}" y="${node.y + 20}" font-size="18" fill="currentColor" opacity=".6">${node.count}</text></g>`)].join('');
    return wrap(`<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-network" viewBox="0 0 1000 400">${links}${nodes}</svg></div>`);
  }

  if (data.figure.kind === 'timeline') {
    const layout = timelineLayout(data.years);
    return `<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><svg class="ficha-figure-svg" viewBox="0 0 1000 280" role="img" aria-label="${escapeHtml(title)}"><line x1="64" y1="150" x2="936" y2="150" stroke="currentColor" stroke-opacity=".35" />${layout.points.map((point) => `<g><circle cx="${point.x}" cy="${point.y}" r="${point.radius}" fill="var(--ficha-fill)"><title>${escapeHtml(point.year)}: ${point.count}</title></circle><text x="${point.x}" y="${point.y - point.radius - 9}" text-anchor="middle" font-size="18" fill="currentColor">${point.count}</text></g>`).join('')}${layout.labels.map((point) => `<text x="${point.x}" y="196" text-anchor="middle" font-size="24" fill="currentColor">${escapeHtml(point.year)}</text>`).join('')}</svg></div>`;
  }

  const indexes = data.bars.map((bar) => groupFor(bar.label, bar.items));
  return wrap(`<div class="ficha-figure" style="--ficha-fill:${escapeHtml(accent)}"><p class="ficha-figure-title">${escapeHtml(title)}</p><div class="ficha-figure-bars">${data.bars.map((bar, index) => `<button type="button" class="ficha-figure-row" data-ficha-interactive data-ficha-group="${indexes[index]}"><span>${escapeHtml(bar.label)}</span><i><b style="width:${bar.width}%"></b></i><em>${bar.count}</em></button>`).join('')}</div></div>`);
}
