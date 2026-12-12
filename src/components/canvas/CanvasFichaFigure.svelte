<script>
  import { fontStack } from '../../lib/domain/elements.js';
  import { dendrogramLayout, fichaFigureColors, fichaFigureData, timelineLayout } from '../../lib/domain/ficha-figure.js';
  import FichaGroupDialog from '../ficha/FichaGroupDialog.svelte';

  let { project, element } = $props();
  const data = $derived(fichaFigureData(project, element.figure));
  const style = $derived(project?.fichaStyle ?? {});
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`
  );
  const layout = $derived(timelineLayout(data.years));
  const colors = $derived(fichaFigureColors(project, data.figure.kind === 'tree' ? 4 : Math.max(1, data.groups.length || data.bars.length || 1)));
  const colorAt = (index) => colors[index] ?? colors[0];
  const accent = $derived(colorAt(0));
  const treeLayout = $derived(dendrogramLayout(data.tree));
  let groupOpen = $state(false);
  let groupTitle = $state('');
  let groupIds = $state([]);
  function openGroup(label, items) {
    if (!items?.length) return;
    groupTitle = label;
    groupIds = items;
    groupOpen = true;
  }
</script>

<div class="figure" style={vars}>
  {#if !data.field}
    <p class="empty">elige un campo</p>
  {:else if data.figure.kind === 'waffle'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    <div class="waffle">
      {#each data.cells as group, index (index)}<button type="button" class="cell" style:background={colorAt(group)} aria-label={data.groups[group]?.label} onclick={() => openGroup(data.groups[group]?.label, data.groups[group]?.items)}></button>{/each}
    </div>
    <div class="legend">
      {#each data.groups as group, index (group.label)}
        <button type="button" class="legend-item" onclick={() => openGroup(group.label, group.items)}><i style:background={colorAt(index)}></i>{group.label} <b>{group.count}</b></button>
      {/each}
    </div>
  {:else if data.figure.kind === 'tree'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    {#if data.tree.length}
      <svg class="tree" viewBox={`0 0 ${treeLayout.width} ${treeLayout.height}`} preserveAspectRatio="xMidYMid meet">
        {#each treeLayout.links as link, index (index)}
          <path d={`M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}`} fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="1.5" />
        {/each}
        {#each treeLayout.nodes as node (node)}
          <g class="node" role="button" tabindex="0" onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}>
            <circle cx={node.x} cy={node.y} r={node.r} fill={colorAt(Math.min(node.depth, colors.length - 1))} />
            {#if node.children?.length}
              <text x={node.x - node.r - 6} y={node.y + 4} text-anchor="end" font-size="18" fill="currentColor">{node.label.length > 24 ? node.label.slice(0, 23) + '…' : node.label}</text>
            {:else}
              <text x={node.x + node.r + 6} y={node.y + 4} font-size="18" fill="currentColor">{node.label.length > 24 ? node.label.slice(0, 23) + '…' : node.label}</text>
            {/if}
            <text x={node.children?.length ? node.x - node.r - 6 : node.x + node.r + 6} y={node.y + 20} text-anchor={node.children?.length ? 'end' : 'start'} font-size="14" fill="currentColor" opacity=".55">{node.count}</text>
          </g>
        {/each}
      </svg>
    {:else}
      <p class="empty">elige dos campos</p>
    {/if}
  {:else if data.figure.kind === 'sankey'}
    <p class="title">{data.field.label || data.field.key} · {data.total}</p>
    {#if data.network?.links.length}
      <svg class="network" viewBox="0 0 1000 400">
        {#each data.network.links as link (link.left + link.right)}
          <path d={`M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}`} stroke={accent} stroke-opacity={0.18 + (link.count / data.network.maxCount) * 0.55} stroke-width={1 + (link.count / data.network.maxCount) * 4} fill="none" />
        {/each}
        {#each data.network.left as node (node.label)}
          <g class="node" role="button" tabindex="0" onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}><circle cx={node.x} cy={node.y} r={node.radius} fill={accent} /><text x={node.x - node.radius - 8} y={node.y + 4} text-anchor="end" font-size="24" fill="currentColor">{node.label.length > 24 ? node.label.slice(0, 23) + '…' : node.label}</text><text x={node.x - node.radius - 8} y={node.y + 20} text-anchor="end" font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
        {/each}
        {#each data.network.right as node (node.label)}
          <g class="node" role="button" tabindex="0" onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}><circle cx={node.x} cy={node.y} r={node.radius} fill={project?.palette?.[1] ?? accent} /><text x={node.x + node.radius + 8} y={node.y + 4} font-size="24" fill="currentColor">{node.label.length > 24 ? node.label.slice(0, 23) + '…' : node.label}</text><text x={node.x + node.radius + 8} y={node.y + 20} font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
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
        <button type="button" class="row" onclick={() => openGroup(bar.label, bar.items)}><span>{bar.label}</span><i><b style:width={`${bar.width}%`}></b></i><em>{bar.count}</em></button>
      {/each}
    </div>
  {/if}
</div>
<FichaGroupDialog bind:open={groupOpen} project={project} title={groupTitle} recordIds={groupIds} />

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
  .waffle .cell { width: 100%; height: 100%; min-height: 4px; padding: 0; border: 0; cursor: pointer; }
  .legend { display: flex; flex-wrap: wrap; gap: 5px 12px; font: clamp(12px, 1.7cqw, 15px) 'Space Mono', monospace; }
  .legend-item { display: flex; align-items: center; gap: 4px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
  .legend i { width: 8px; height: 8px; flex: 0 0 8px; }
  .legend b { opacity: .6; font-weight: 400; }
  .tree { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: auto; font-family: 'Space Mono', monospace; }
  .node { cursor: pointer; }
  .row { border: 0; background: transparent; color: inherit; text-align: left; padding: 0; cursor: pointer; }
  .network { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: visible; font-family: 'Space Mono', monospace; }
  .timeline { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: visible; font-family: 'Space Mono', monospace; }
  .empty { margin: auto; opacity: .6; font: 1.2cqw 'Space Mono', monospace; }
</style>
