import { describe, expect, it } from 'vitest';
import { createProject } from '../src/lib/domain/model.js';
import { createFichaField, createFichaRecord } from '../src/lib/domain/fichas.js';
import { createElement } from '../src/lib/domain/elements.js';
import {
  fichaCollectionRecords,
  fichaCollectionPage,
  fichaCollectionView,
  foldFichaText,
  normaliseFichaCollection
} from '../src/lib/domain/ficha-collection.js';
import { buildSite } from '../src/lib/export/site.js';
import { fichaCollectionHtml } from '../src/lib/export/ficha-collection.js';

function fixture() {
  const project = createProject({ title: 'Archivo', locale: 'es' });
  project.fichaSchema.fields = [
    createFichaField({ id: 'fld_author', label: 'Autor', key: 'autor' }),
    createFichaField({ id: 'fld_year', label: 'Año', key: 'anio' })
  ];
  project.fichas.f_2 = createFichaRecord({
    id: 'f_2',
    code: 'OBJ-002',
    label: 'Bosque',
    values: { fld_author: 'Ana', fld_year: '2024' }
  });
  project.fichas.f_1 = createFichaRecord({
    id: 'f_1',
    code: 'OBJ-001',
    label: 'Casa',
    values: { fld_author: 'Sergio', fld_year: '2025' }
  });
  return project;
}

describe('ficha collection', () => {
  it('normalizes config and sorts records', () => {
    const project = fixture();
    const config = normaliseFichaCollection({
      columns: 9,
      sort: 'label',
      filterFieldIds: ['fld_author', 'fld_author', 'missing'],
      search: false
    });
    expect(config.columns).toBe(6);
    expect(config.sort).toBe('label');
    expect(config.filterFieldIds).toEqual(['fld_author', 'missing']);
    expect(config.search).toBe(false);
    expect(fichaCollectionRecords(project, config).map((record) => record.label)).toEqual([
      'Bosque',
      'Casa'
    ]);
  });

  it('creates a shared accent-insensitive collection view', () => {
    const project = fixture();
    project.fichas.f_1.label = 'Antoñín';
    project.fichas.f_1.values.fld_author = 'Muñoz';
    const config = normaliseFichaCollection({ filterFieldIds: ['fld_author'] });
    const view = fichaCollectionView(project, config);
    const card = view.cards.find((item) => item.record.id === 'f_1');
    expect(foldFichaText('Antoñín')).toBe('antonin');
    expect(card.search).toContain('antonin');
    expect(card.filters.fld_author).toBe('munoz');
    expect(view.filterFields[0].values).toContain('Muñoz');
  });

  it('shares filtering and pagination with the editor', () => {
    const project = fixture();
    const view = fichaCollectionView(project, { pageSize: 1, filterFieldIds: ['fld_author'] });
    const page = fichaCollectionPage(view, { query: 'casa', filters: { fld_author: 'sergio' } });
    expect(page.records.map((record) => record.label)).toEqual(['Casa']);
    expect(page.pages).toBe(1);
    expect(page.pageCards).toHaveLength(1);
  });

  it('renders the editor preview from the canonical collection renderer', () => {
    const project = fixture();
    const element = createElement('fichaCollection', {
      project,
      page: project.pages[0],
      collection: { filterFieldIds: ['fld_author'], pageSize: 1 }
    });
    const html = fichaCollectionHtml(project, project.pages[0], element, {
      preview: true,
      editor: true,
      state: { query: 'casa', filters: {}, page: 0 },
      assetHref: () => ''
    });
    expect(html).toContain('ficha-archive');
    expect(html).toContain('data-ficha-interactive');
    expect(html).not.toContain('data-ficha-dialog');
  });

  it('keeps interactive dialogs in the actual preview build', () => {
    const project = fixture();
    const element = createElement('fichaCollection', { project, page: project.pages[0] });
    const html = fichaCollectionHtml(project, project.pages[0], element, {
      preview: true,
      assetHref: () => ''
    });
    expect(html).toContain('data-ficha-dialog');
    expect(html).toContain('data-ficha-payload');
  });

  it('renders table mode as a real table, not a card grid', () => {
    const project = fixture();
    const element = createElement('fichaCollection', {
      project,
      page: project.pages[0],
      collection: { view: 'table' }
    });
    const html = fichaCollectionHtml(project, project.pages[0], element, {
      assetHref: () => ''
    });
    expect(html).toContain('ficha-archive-table');
    expect(html).toContain('<th>Ficha</th>');
    expect(html).toContain('ficha-archive-row');
    expect(html).not.toContain('ficha-archive-card');
  });

  it('wires interactive figure and detail scripts into export', () => {
    const project = fixture();
    project.pages[0].elements.push(
      createElement('fichaFigure', {
        project,
        page: project.pages[0],
        figure: { kind: 'waffle', fieldId: 'fld_author' }
      })
    );
    const site = buildSite(project);
    expect(site.pages[0].html).toContain('data-ficha-figure');
    expect(site.pages[0].html).toContain('data-ficha-group=');
    const js = site.files.find((file) => file.path === 'cajita.js').content;
    expect(js).toContain('data-ficha-group');
    expect(js).toContain('showModal');
    expect(() => new Function(js)).not.toThrow();
  });

  it('exports searchable cards and filter controls', () => {
    const project = fixture();
    const element = createElement('fichaCollection', {
      project,
      page: project.pages[0],
      collection: { filterFieldIds: ['fld_author'], columns: 2, view: 'list', pageSize: 1 }
    });
    project.pages[0].elements.push(element);
    const site = buildSite(project);
    const html = site.pages[0].html;
    expect(html).toContain('data-ficha-collection');
    expect(html).toContain('data-ficha-search');
    expect(html).toContain('data-ficha-filter="autor"');
    expect(html).toContain('data-ficha-card');
    expect(html).toContain('data-ficha-open="f_1"');
    expect(html).toContain('data-ficha-dialog');
    expect(html).toContain('data-ficha-payload');
    expect(html).toContain('data-ficha-field-autor="sergio"');
    expect(html).toContain('data-ficha-search="obj-001 casa sergio 2025"');
    expect(html).toContain('--ficha-columns:2');
    expect(html).toContain('ficha-archive--list');
    expect(html).toContain('data-ficha-page-size="1"');
    expect(html).toContain('data-ficha-pager');
  });
});
