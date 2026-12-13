import { fichaFields, fichaValue, parseCoordinates } from './fichas.js';

export const DEFAULT_FICHA_FIGURE = Object.freeze({
  kind: 'bar',
  fieldId: '',
  secondFieldId: '',
  thirdFieldId: '',
  firstFichaId: '',
  secondFichaId: '',
  top: 8
});

const KINDS = ['bar', 'timeline', 'waffle', 'tree', 'sankey', 'map', 'compare'];

export function normaliseFichaFigure(raw = {}) {
  return {
    kind: KINDS.includes(raw?.kind) ? raw.kind : raw?.kind === 'network' ? 'sankey' : 'bar',
    fieldId: typeof raw?.fieldId === 'string' ? raw.fieldId : '',
    secondFieldId: typeof raw?.secondFieldId === 'string' ? raw.secondFieldId : '',
    thirdFieldId: typeof raw?.thirdFieldId === 'string' ? raw.thirdFieldId : '',
    firstFichaId: typeof raw?.firstFichaId === 'string' ? raw.firstFichaId : '',
    secondFichaId: typeof raw?.secondFichaId === 'string' ? raw.secondFichaId : '',
    top: Math.max(1, Math.min(30, Math.round(Number(raw?.top) || 8)))
  };
}

function timelineYear(value) {
  const match = /^(\d{4})/.exec(String(value ?? '').trim());
  return match ? match[1] : '';
}

function sortedCounts(counts) {
  return [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es', { numeric: true })
  );
}

function topGroups(counts, limit, itemsByValue = null) {
  const sorted = sortedCounts(counts);
  const groups = sorted.slice(0, limit).map(([label, count]) => ({
    label,
    count,
    items: itemsByValue?.get(label) ?? []
  }));
  const rest = sorted.slice(limit);
  const other = rest.reduce((sum, [, count]) => sum + count, 0);
  if (other) {
    groups.push({
      label: 'Otros',
      count: other,
      other: true,
      items: rest.flatMap(([label]) => itemsByValue?.get(label) ?? [])
    });
  }
  return groups;
}

function waffleCells(groups) {
  const total = groups.reduce((sum, group) => sum + group.count, 0) || 1;
  const exact = groups.map((group) => (group.count / total) * 100);
  const cells = exact.map((value) => Math.floor(value));
  const remaining = 100 - cells.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (let i = 0; i < remaining; i += 1) cells[order[i % order.length].index] += 1;
  const output = [];
  cells.forEach((count, groupIndex) => {
    for (let i = 0; i < count; i += 1) output.push(groupIndex);
  });
  return output;
}

function graphLayout(left, right, edges) {
  const leftX = 180;
  const rightX = 820;
  const top = 54;
  const bottom = 346;
  const place = (nodes, x) => nodes.map((node, index) => ({
    ...node,
    x,
    y: nodes.length === 1 ? 200 : top + (index * (bottom - top)) / (nodes.length - 1),
    radius: 9 + Math.min(9, Math.log2(node.count + 1) * 3)
  }));
  const leftNodes = place(left, leftX);
  const rightNodes = place(right, rightX);
  const byLabel = (nodes) => new Map(nodes.map((node) => [node.label, node]));
  const leftMap = byLabel(leftNodes);
  const rightMap = byLabel(rightNodes);
  const links = edges
    .map((edge) => ({
      ...edge,
      from: leftMap.get(edge.left),
      to: rightMap.get(edge.right)
    }))
    .filter((edge) => edge.from && edge.to);
  const maxCount = Math.max(1, ...links.map((edge) => edge.count));
  return { left: leftNodes, right: rightNodes, links, maxCount };
}

export function fichaFigureData(project, config = {}) {
  const figure = normaliseFichaFigure(config);
  const fields = fichaFields(project);
  const field = fields.find((item) => item.id === figure.fieldId) ?? null;
  const secondField = fields.find((item) => item.id === figure.secondFieldId) ?? null;
  const records = Object.values(project?.fichas ?? {});
  const thirdField = fields.find((item) => item.id === figure.thirdFieldId) ?? null;
  const empty = {
    figure, field: null, secondField: null, thirdField: null, bars: [], years: [],
    groups: [], cells: [], tree: [], network: null, points: [], compare: null, total: records.length
  };
  if (figure.kind === 'compare') {
    const all = Object.values(project?.fichas ?? {});
    const first = project?.fichas?.[figure.firstFichaId] ?? all[0] ?? null;
    const second = project?.fichas?.[figure.secondFichaId] ?? all.find((record) => record.id !== first?.id) ?? null;
    return { ...empty, compare: first && second ? { first, second } : null };
  }
  if (!field) return empty;

  const counts = new Map();
  const itemsByValue = new Map();
  for (const record of records) {
    const value = String(fichaValue(record, field)).trim();
    if (!value) continue;
    const key = figure.kind === 'timeline' ? timelineYear(value) : value;
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (!itemsByValue.has(key)) itemsByValue.set(key, []);
    itemsByValue.get(key).push(record.id);
  }

  if (figure.kind === 'timeline') {
    const years = [...counts.entries()]
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => Number(a.year) - Number(b.year));
    return { ...empty, field, secondField, years };
  }

  if (figure.kind === 'waffle') {
    const groups = topGroups(counts, Math.min(figure.top, 7), itemsByValue);
    return { ...empty, field, secondField, groups, cells: waffleCells(groups) };
  }

  if (figure.kind === 'map') {
    const points = new Map();
    for (const record of records) {
      const coord = parseCoordinates(fichaValue(record, field));
      if (!coord) continue;
      const key = `${coord.lat},${coord.lon}`;
      if (!points.has(key)) points.set(key, { lat: coord.lat, lon: coord.lon, count: 0, items: [] });
      const point = points.get(key);
      point.count += 1;
      point.items.push(record.id);
    }
    return { ...empty, field, points: [...points.values()].sort((a, b) => b.count - a.count) };
  }

  if (figure.kind === 'tree' || figure.kind === 'sankey') {
    const levelFields = [field, secondField, thirdField].filter(Boolean);
    function buildLevel(source, level) {
      if (!levelFields[level]) return [];
      const buckets = new Map();
      for (const record of source) {
        const value = String(fichaValue(record, levelFields[level])).trim();
        if (!value) continue;
        if (!buckets.has(value)) buckets.set(value, { label: value, count: 0, items: [], records: [] });
        const bucket = buckets.get(value);
        bucket.count += 1;
        bucket.items.push(record.id);
        bucket.records.push(record);
      }
      return [...buckets.values()]
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es', { numeric: true }))
        .slice(0, Math.min(figure.top, 8))
        .map((bucket) => ({
          label: bucket.label,
          count: bucket.count,
          items: bucket.items,
          children: level + 1 < levelFields.length && figure.kind === 'tree'
            ? buildLevel(bucket.records, level + 1)
            : []
        }));
    }
    if (figure.kind === 'tree') {
      return { ...empty, field, secondField, thirdField, tree: buildLevel(records, 0) };
    }
    const left = topGroups(counts, Math.min(figure.top, 8), itemsByValue);
    const right = secondField ? topGroups(
      (() => {
        const next = new Map();
        for (const record of records) {
          const value = String(fichaValue(record, secondField)).trim();
          if (value) next.set(value, (next.get(value) ?? 0) + 1);
        }
        return next;
      })(),
      Math.min(figure.top, 8)
    ) : [];
    const edges = new Map();
    if (secondField) {
      for (const record of records) {
        const parent = String(fichaValue(record, field)).trim();
        const child = String(fichaValue(record, secondField)).trim();
        if (!parent || !child) continue;
        const key = `${parent}\u0000${child}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    const edgeList = [...edges.entries()].map(([key, count]) => {
      const [a, b] = key.split('\u0000');
      return { left: a, right: b, count };
    });
    return { ...empty, field, secondField, thirdField, network: graphLayout(left, right, edgeList) };
  }

  const bars = [...counts.entries()]
    .map(([label, count]) => ({ label, count, items: itemsByValue.get(label) ?? [] }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, project?.locale ?? 'es', { numeric: true }))
    .slice(0, figure.top);
  const max = Math.max(1, ...bars.map((bar) => bar.count));
  return { ...empty, field, secondField, bars: bars.map((bar) => ({ ...bar, width: (bar.count / max) * 100 })) };
}

export function timelineLayout(years = []) {
  const points = years
    .map((entry) => ({ ...entry, yearNumber: Number(entry.year) }))
    .filter((entry) => Number.isFinite(entry.yearNumber))
    .sort((a, b) => a.yearNumber - b.yearNumber);
  if (!points.length) return { points: [], min: 0, max: 0, labels: [], maxCount: 1 };
  const min = points[0].yearNumber;
  const max = points[points.length - 1].yearNumber;
  const span = max - min || 1;
  const maxCount = Math.max(1, ...points.map((point) => point.count));
  const mapped = points.map((point) => ({
    ...point,
    x: 64 + ((point.yearNumber - min) / span) * 872,
    y: 150,
    radius: 9 + (point.count / maxCount) * 12
  }));
  const step = Math.max(1, Math.ceil(points.length / 10));
  const labels = mapped.filter(
    (point, index) => index % step === 0 || index === mapped.length - 1
  );
  return { points: mapped, min, max, labels, maxCount };
}


function hexToHsl(hex) {
  const value = String(hex ?? '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(value)) return { h: 0, s: 60, l: 45 };
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - c / 2;
  const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${rgb.map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function fichaFigureColors(project, count = 4) {
  const palette = project?.palette ?? [];
  const background = String(project?.siteBackground ?? palette[0] ?? '').toLowerCase();
  const base = [palette[2], palette[3], palette[4], palette[1], palette?.[0]]
    .filter(Boolean)
    .filter((color) => String(color).toLowerCase() !== background);
  const seed = hexToHsl(base[0] ?? project?.fichaStyle?.accent ?? '#a82a1e');
  const colors = base.slice(0, Math.max(1, count));
  for (let index = colors.length; index < count; index += 1) {
    const hue = (seed.h + (index - base.length + 1) * 47 + 360) % 360;
    const lightness = 38 + ((index * 17) % 4) * 8;
    colors.push(hslToHex(hue, Math.max(48, seed.s), lightness));
  }
  return colors.length ? colors : ['#a82a1e'];
}


export function dendrogramLayout(tree = []) {
  let leafIndex = 0;
  let maxDepth = 0;
  let sequence = 0;
  const nodes = [];
  const labelWidths = [];
  const estimate = (label) => String(label ?? '').length * 18 * 0.62 + 24;
  function measure(node, depth) {
    maxDepth = Math.max(maxDepth, depth);
    labelWidths[depth] = Math.max(labelWidths[depth] ?? 0, estimate(node.label));
    node.depth = depth;
    node.id = `tree-${sequence++}`;
    const children = node.children ?? [];
    if (!children.length) {
      node.y = leafIndex++;
    } else {
      children.forEach((child) => measure(child, depth + 1));
      node.y = children.reduce((sum, child) => sum + child.y, 0) / children.length;
    }
    nodes.push(node);
  }
  tree.forEach((node) => measure(node, 0));
  const leaves = Math.max(1, leafIndex);
  const left = Math.max(120, (labelWidths[0] ?? 0) + 24);
  const right = Math.max(120, (labelWidths[maxDepth] ?? 0) + 24);
  const plot = Math.max(320, maxDepth * 210);
  const width = left + plot + right;
  const height = Math.max(240, leaves * 42);
  nodes.forEach((node) => {
    node.x = maxDepth ? left + (node.depth / maxDepth) * plot : left;
    node.y = 30 + (node.y / Math.max(1, leaves - 1 || 1)) * (height - 60);
    node.r = 6 + Math.min(8, Math.log2(node.count + 1) * 2);
  });
  const links = [];
  function connect(parent) {
    for (const child of parent.children ?? []) {
      links.push({ from: parent, to: child });
      connect(child);
    }
  }
  tree.forEach(connect);
  return { nodes, links, height, width };
}
