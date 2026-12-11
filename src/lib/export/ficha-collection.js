import { fichaCollectionView } from '../domain/ficha-collection.js';
import { fichaCardRows } from '../domain/fichas.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}


export function fichaCollectionHtml(project, page, element, options) {
  const view = fichaCollectionView(project, element.collection);
  const { config, records, filterFields: filtered } = view;
  const es = project.locale !== 'en';
  const searchPlaceholder = es ? 'buscar fichas…' : 'search fichas…';
  const allLabel = es ? 'todos' : 'all';
  const countLabel = es ? 'fichas' : 'fichas';
  const emptyText = config.emptyText.trim() || (es ? 'No hay fichas que coincidan.' : 'No fichas match.');

  const detailPayload = records.map((record) => ({
    id: record.id,
    code: record.code,
    label: record.label,
    images: [record.assetId, ...(record.assetIds ?? [])]
      .filter(Boolean)
      .filter((id, index, list) => list.indexOf(id) === index)
      .map((id) => project.assets?.[id])
      .filter(Boolean)
      .map((asset) => ({
        src: options.assetHref(project, page, asset),
        alt: record.alt || record.label,
        fit: project.fichaSettings?.fit ?? 'contain'
      })),
    fields: fichaCardRows(project, record).map((row) => ({
      label: row.label,
      value: row.value,
      type: row.field.type
    }))
  }));
  const cards = view.cards.map(({ record, rows, search, filters }) => {
    const asset = project.assets?.[record.assetId];
    const dataFilters = filtered
      .map(({ field }) => `data-ficha-field-${escapeHtml(field.key)}="${escapeHtml(filters[field.id] ?? '')}"`)
      .join(' ');
    return `<article class="ficha-archive-card" tabindex="0" role="button" data-ficha-open="${escapeHtml(record.id)}" data-ficha-card data-ficha-search="${escapeHtml(search)}" ${dataFilters}>
      ${asset ? `<img class="ficha-archive-image" src="${escapeHtml(options.assetHref(project, page, asset))}" alt="${escapeHtml(record.alt || record.label)}" loading="lazy" style="object-fit:${project.fichaSettings?.fit ?? 'contain'}" />` : '<div class="ficha-archive-image ficha-archive-image--empty">ficha</div>'}
      <div class="ficha-archive-copy">
        ${config.showCode ? `<span class="ficha-archive-code">${escapeHtml(record.code)}</span>` : ''}
        <strong>${escapeHtml(record.label)}</strong>
        ${rows.length ? `<dl>${rows.map((row) => `<dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd>`).join('')}</dl>` : ''}
      </div>
    </article>`;
  }).join('');

  const toolbar = config.search || filtered.length
    ? `<div class="ficha-archive-toolbar">
        ${config.search ? `<input type="search" data-ficha-search placeholder="${escapeHtml(searchPlaceholder)}" aria-label="${escapeHtml(searchPlaceholder)}" />` : ''}
        ${filtered.map(({ field, values }) => `<label class="ficha-archive-filter"><span>${escapeHtml(field.label)}</span><select data-ficha-filter="${escapeHtml(field.key)}"><option value="">${escapeHtml(allLabel)}</option>${values.map((value) => `<option value="${escapeHtml(value.toLowerCase())}">${escapeHtml(value)}</option>`).join('')}</select></label>`).join('')}
        <span class="ficha-archive-count"><b data-ficha-count>${records.length}</b> ${escapeHtml(countLabel)}</span>
      </div>`
    : '';

  return `<div class="ficha-archive ficha-archive--${config.view}" data-ficha-collection data-ficha-page-size="${config.pageSize}" style="--ficha-columns:${config.columns}">
    ${toolbar}
    <div class="ficha-archive-grid">${cards}</div>
    <p class="ficha-archive-empty" data-ficha-empty${records.length ? ' hidden' : ''}>${escapeHtml(emptyText)}</p>
    <div class="ficha-archive-pager" data-ficha-pager><button type="button" data-ficha-prev aria-label="${escapeHtml(es ? 'anterior' : 'previous')}">←</button><span data-ficha-page-status></span><button type="button" data-ficha-next aria-label="${escapeHtml(es ? 'siguiente' : 'next')}">→</button></div>
    <dialog class="ficha-dialog" data-ficha-dialog><div class="ficha-dialog-card"><button type="button" class="ficha-dialog-close" data-ficha-close aria-label="${escapeHtml(es ? 'cerrar' : 'close')}">×</button><div data-ficha-body></div></div></dialog>
    <script type="application/json" data-ficha-payload>${JSON.stringify(detailPayload).replace(/</g, '\\u003c')}</script>
  </div>`;
}
