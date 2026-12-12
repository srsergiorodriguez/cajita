import { fichaDetailView } from '../domain/ficha-detail.js';
import { isSafeFichaUrl } from '../domain/fichas.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function fichaDetailHtml(project, record, options = {}) {
  const view = fichaDetailView(project, record);
  const fit = project.fichaSettings?.fit ?? 'contain';
  const images = view.images
    .map((asset) => {
      const src = options.assetHref ? options.assetHref(project, options.page, asset) : '';
      return `<button type="button" class="ficha-detail-image" data-ficha-image="${escapeHtml(src)}" data-ficha-asset="${escapeHtml(asset.id)}" aria-label="${escapeHtml(record.alt || record.label)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(record.alt || record.label)}" loading="lazy" style="object-fit:${escapeHtml(fit)}" /></button>`;
    })
    .join('');
  const fields = view.fields
    .map((row) => {
      const content = row.field.type === 'url' && isSafeFichaUrl(row.value)
        ? `<a href="${escapeHtml(row.value)}" target="_blank" rel="noopener noreferrer">${escapeHtml(row.value)}</a>`
        : escapeHtml(row.value);
      return `<dt>${escapeHtml(row.label)}</dt><dd>${content}</dd>`;
    })
    .join('');
  return `<article class="ficha-detail"><header>${project.fichaSettings?.showCode === false ? '' : `<span class="ficha-detail-code">${escapeHtml(record.code)}</span>`}<h2>${escapeHtml(record.label)}</h2></header>${images ? `<div class="ficha-detail-gallery${view.images.length === 1 ? ' single' : ''}">${images}</div>` : ''}${fields ? `<dl>${fields}</dl>` : ''}</article>`;
}
