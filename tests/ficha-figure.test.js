import { describe, expect, it } from 'vitest';
import { createProject } from '../src/lib/domain/model.js';
import { createFichaField, createFichaRecord } from '../src/lib/domain/fichas.js';
import { dendrogramLayout, fichaFigureColors, fichaFigureData, timelineLayout } from '../src/lib/domain/ficha-figure.js';
import { fichaFigureHtml } from '../src/lib/export/ficha-figure.js';

function fixture() {
  const project = createProject({ title: 'Figuras' });
  project.fichaSchema.fields = [
    createFichaField({ id: 'fld_author', label: 'Autor', key: 'autor' }),
    createFichaField({ id: 'fld_year', label: 'Año', key: 'anio', type: 'date' })
  ];
  project.fichas.f1 = createFichaRecord({
    id: 'f1', code: 'A', label: 'A', values: { fld_author: 'Ana', fld_year: '2024' }
  });
  project.fichas.f2 = createFichaRecord({
    id: 'f2', code: 'B', label: 'B', values: { fld_author: 'Ana', fld_year: '2024' }
  });
  project.fichas.f3 = createFichaRecord({
    id: 'f3', code: 'C', label: 'C', values: { fld_author: 'Bea', fld_year: '2025' }
  });
  return project;
}

describe('ficha figures', () => {
  it('builds bar counts and timeline years', () => {
    const project = fixture();
    const bars = fichaFigureData(project, { kind: 'bar', fieldId: 'fld_author' });
    expect(bars.bars).toEqual([
      { label: 'Ana', count: 2, items: ['f1', 'f2'], width: 100 },
      { label: 'Bea', count: 1, items: ['f3'], width: 50 }
    ]);
    const years = fichaFigureData(project, { kind: 'timeline', fieldId: 'fld_year' });
    const layout = timelineLayout(years.years);
    expect(layout.points.map((point) => point.year)).toEqual(['2024', '2025']);
    expect(layout.points[0].x).toBeLessThan(layout.points[1].x);
    expect(years.years).toEqual([
      { year: '2024', count: 2 },
      { year: '2025', count: 1 }
    ]);
  });

  it('builds waffle, tree, and network data', () => {
    const project = fixture();
    const waffle = fichaFigureData(project, { kind: 'waffle', fieldId: 'fld_author' });
    expect(waffle.cells).toHaveLength(100);
    expect(waffle.groups.map((group) => group.label)).toEqual(['Ana', 'Bea']);
    const tree = fichaFigureData(project, { kind: 'tree', fieldId: 'fld_author', secondFieldId: 'fld_year' });
    expect(tree.tree[0].children.length).toBeGreaterThan(0);
    const layout = dendrogramLayout(tree.tree);
    expect(layout.nodes.length).toBeGreaterThan(1);
    expect(layout.links.length).toBeGreaterThan(0);
    const network = fichaFigureData(project, { kind: 'sankey', fieldId: 'fld_author', secondFieldId: 'fld_year' });
    expect(network.network.links.length).toBeGreaterThan(0);
    expect(network.network.left[0].x).toBeLessThan(network.network.right[0].x);
    const legacy = fichaFigureData(project, { kind: 'network', fieldId: 'fld_author', secondFieldId: 'fld_year' });
    expect(legacy.figure.kind).toBe('sankey');
  });

  it('generates readable palette colors for many categories', () => {
    const project = fixture();
    project.siteBackground = project.palette[0];
    const colors = fichaFigureColors(project, 7);
    expect(colors).toHaveLength(7);
    expect(colors[0].toLowerCase()).not.toBe(project.siteBackground.toLowerCase());
    expect(new Set(colors).size).toBe(7);
  });

  it('builds map points and compare pairs', () => {
    const project = fixture();
    project.fichaSchema.fields.push(createFichaField({ id: 'fld_coord', label: 'Lugar', key: 'lugar', type: 'coordinates' }));
    project.fichas.f1.values.fld_coord = '4.65, -74.05';
    project.fichas.f2.values.fld_coord = '4.65, -74.05';
    const map = fichaFigureData(project, { kind: 'map', fieldId: 'fld_coord' });
    expect(map.points).toHaveLength(1);
    expect(map.points[0].count).toBe(2);
    const compare = fichaFigureData(project, { kind: 'compare', firstFichaId: 'f1', secondFichaId: 'f2' });
    expect(compare.compare.first.id).toBe('f1');
    expect(compare.compare.second.id).toBe('f2');
    const mapHtml = fichaFigureHtml(project, { figure: { kind: 'map', fieldId: 'fld_coord' } });
    expect(mapHtml).toContain('ficha-figure-map');
    expect(mapHtml).toContain('ficha-map-point');
  });

  it('exports figure markup', () => {
    const project = fixture();
    const html = fichaFigureHtml(project, { figure: { kind: 'bar', fieldId: 'fld_author' } });
    expect(html).toContain('ficha-figure');
    expect(html).toContain('Ana');
    expect(html).toContain('100%');
    expect(html).toContain('data-ficha-figure');
    expect(html).toContain('data-ficha-group=');
  });
});
