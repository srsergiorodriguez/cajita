import { fichaCollectionView } from '../domain/ficha-collection.js';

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

  const cards = view.cards.map(({ record, rows, search, filters }) => {
    const asset = project.assets?.[record.assetId];
    const dataFilters = filtered
      .map(({ field }) => `data-ficha-field-${escapeHtml(field.key)}="${escapeHtml(filters[field.id] ?? '')}"`)
      .join(' ');
    return `<article class="ficha-archive-card" data-ficha-card data-ficha-search="${escapeHtml(search)}" ${dataFilters}>
      ${asset ? `<img class="ficha-archive-image" src="${escapeHtml(options.assetHref(project, page, asset))}" alt="${escapeHtml(record.alt || record.label)}" loading="lazy" />` : '<div class="ficha-archive-image ficha-archive-image--empty">ficha</div>'}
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

  return `<div class="ficha-archive" data-ficha-collection style="--ficha-columns:${config.columns}">
    ${toolbar}
    <div class="ficha-archive-grid">${cards}</div>
    <p class="ficha-archive-empty" data-ficha-empty${records.length ? ' hidden' : ''}>${escapeHtml(emptyText)}</p>
  </div>`;
}
