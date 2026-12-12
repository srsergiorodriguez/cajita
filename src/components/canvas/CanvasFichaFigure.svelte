<script>
  import { fontStack } from '../../lib/domain/elements.js';
  import { fichaFigureColors, fichaFigureData, timelineLayout } from '../../lib/domain/ficha-figure.js';

  let { project, element } = $props();
  const data = $derived(fichaFigureData(project, element.figure));
  const style = $derived(project?.fichaStyle ?? {});
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`
  );
  const layout = $derived(timelineLayout(data.years));
  const colors = $derived(fichaFigureColors(project, Math.max(1, data.groups.length)));
  const colorAt = (index) => colors[index] ?? colors[0];
  const accent = $derived(colorAt(0));
</script>

<div class="figure" style={vars}>
  {#if !data.field}
    <p class="empty">elige un campo</p>
  {:else if data.figure.kind === 'waffle'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    <div class="waffle">
      {#each data.cells as group, index (index)}<span style:background={colorAt(group)}></span>{/each}
    </div>
    <div class="legend">
      {#each data.groups as group, index (group.label)}
        <span><i style:background={colorAt(index)}></i>{group.label} <b>{group.count}</b></span>
      {/each}
    </div>
  {:else if data.figure.kind === 'tree'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    <ul class="tree">
      {#each data.tree as parent (parent.label)}
        <li><div class="parent"><span>{parent.label}</span><b>{parent.count}</b></div>
          {#if parent.children.length}
            <ul>{#each parent.children as child (child.label)}<li><span>{child.label}</span><b>{child.count}</b></li>{/each}</ul>
          {/if}
        </li>
      {/each}
    </ul>
  {:else if data.figure.kind === 'sankey'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    {#if data.network?.links.length}
      <svg class="network" viewBox="0 0 1000 400">
        {#each data.network.links as link (link.left + link.right)}
          <path d={`M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}`} stroke={accent} stroke-opacity={0.18 + (link.count / data.network.maxCount) * 0.55} stroke-width={1 + (link.count / data.network.maxCount) * 4} fill="none" />
        {/each}
        {#each data.network.left as node (node.label)}
          <g><circle cx={node.x} cy={node.y} r={node.radius} fill={accent} /><text x={node.x - node.radius - 8} y={node.y + 4} text-anchor="end" font-size="24" fill="currentColor">{node.label}</text><text x={node.x - node.radius - 8} y={node.y + 20} text-anchor="end" font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
        {/each}
        {#each data.network.right as node (node.label)}
          <g><circle cx={node.x} cy={node.y} r={node.radius} fill={project?.palette?.[1] ?? accent} /><text x={node.x + node.radius + 8} y={node.y + 4} font-size="24" fill="currentColor">{node.label}</text><text x={node.x + node.radius + 8} y={node.y + 20} font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
        {/each}
      </svg>
    {:else}
      <p class="empty">elige dos campos relacionados</p>
    {/if}
  {:else if data.figure.kind === 'timeline'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    <svg class="timeline" viewBox="0 0 1000 280">
      <line x1="64" y1="150" x2="936" y2="150" stroke="currentColor" stroke-opacity=".35" />
      {#each layout.points as point (point.year)}
        <g>
          <circle cx={point.x} cy={point.y} r={point.radius} fill="var(--ficha-accent)">
            <title>{point.year}: {point.count}</title>
          </circle>
          <text x={point.x} y={point.y - point.radius - 9} text-anchor="middle" font-size="18" fill="currentColor">{point.count}</text>
        </g>
      {/each}
      {#each layout.labels as point (point.year)}
        <text x={point.x} y="196" text-anchor="middle" font-size="24" fill="currentColor">{point.year}</text>
      {/each}
    </svg>
  {:else}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    <div class="bars">
      {#each data.bars as bar (bar.label)}
        <div class="row"><span>{bar.label}</span><i><b style:width={`${bar.width}%`}></b></i><em>{bar.count}</em></div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .figure { display: flex; flex-direction: column; gap: 1cqw; width: 100%; height: 100%; padding: 1.4cqw; overflow: hidden; border: var(--ficha-border) solid var(--ficha-accent); border-radius: var(--ficha-radius); background: var(--ficha-bg); color: var(--ficha-ink); font-family: var(--ficha-body); }
  .title { margin: 0; font-family: var(--ficha-heading); font-size: clamp(16px, 2.8cqw, 30px); font-weight: 700; line-height: 1.1; }
  .bars { display: flex; flex-direction: column; flex: 1; justify-content: space-evenly; gap: .5cqw; overflow: auto; min-height: 0; }
  .row { display: grid; grid-template-columns: minmax(60px, 28%) 1fr auto; align-items: center; gap: .6cqw; font-size: clamp(12px, 2cqw, 18px); }
  .row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row i { display: block; height: clamp(8px, 1.6cqw, 16px); background: color-mix(in srgb, currentColor 15%, transparent); }
  .row i b { display: block; height: 100%; background: var(--ficha-accent); }
  .row em { font-style: normal; font-family: 'Space Mono', monospace; opacity: .7; }
  .waffle { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); align-content: stretch; gap: 3px; flex: 1; min-height: 0; }
  .waffle span { width: 100%; height: 100%; min-height: 4px; }
  .legend { display: flex; flex-wrap: wrap; gap: 5px 12px; font: clamp(12px, 1.7cqw, 15px) 'Space Mono', monospace; }
  .legend span { display: flex; align-items: center; gap: 4px; }
  .legend i { width: 8px; height: 8px; flex: 0 0 8px; }
  .legend b { opacity: .6; font-weight: 400; }
  .tree { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; overflow: auto; min-height: 0; list-style: none; font: clamp(12px, 1.7cqw, 15px) 'Space Mono', monospace; }
  .tree ul { margin: 4px 0 0 14px; padding: 0 0 0 10px; border-left: 1px solid color-mix(in srgb, currentColor 25%, transparent); list-style: none; display: flex; flex-direction: column; gap: 3px; }
  .tree li > div, .tree ul li { display: flex; justify-content: space-between; gap: 10px; }
  .tree .parent { font-weight: 700; }
  .tree b { opacity: .55; font-weight: 400; }
  .network { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: visible; font-family: 'Space Mono', monospace; }
  .timeline { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: visible; font-family: 'Space Mono', monospace; }
  .empty { margin: auto; opacity: .6; font: 1.2cqw 'Space Mono', monospace; }
</style>
