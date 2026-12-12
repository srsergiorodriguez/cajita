<script>
  import { fontStack } from '../../lib/domain/elements.js';
  import { resolveFichaStyle } from '../../lib/domain/ficha-style.js';
  import { dendrogramLayout, fichaFigureColors, fichaFigureData, timelineLayout } from '../../lib/domain/ficha-figure.js';
  import FichaGroupDialog from '../ficha/FichaGroupDialog.svelte';
  import { FICHA_FIGURE_CSS } from '../../lib/export/ficha-figure-css.js';

  let { project, element } = $props();
  const data = $derived(fichaFigureData(project, element.figure));
  const style = $derived(resolveFichaStyle(project));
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

{@html `<style>${FICHA_FIGURE_CSS}</style>`}
<div class="ficha-figure" style={vars}>
  {#if !data.field}
    <p class="ficha-figure-empty">elige un campo</p>
  {:else if data.figure.kind === 'waffle'}
    <p class="ficha-figure-title">{data.field.label || data.field.key} · {data.total}</p>
    <div class="ficha-waffle">
      {#each data.cells as group, index (index)}<button type="button" class="ficha-waffle-cell" data-ficha-interactive style:background={colorAt(group)} aria-label={data.groups[group]?.label} onclick={() => openGroup(data.groups[group]?.label, data.groups[group]?.items)}></button>{/each}
    </div>
    <div class="ficha-legend">
      {#each data.groups as group, index (group.label)}
        <button type="button" class="ficha-legend-item" data-ficha-interactive onclick={() => openGroup(group.label, group.items)}><i style:background={colorAt(index)}></i>{group.label} <b>{group.count}</b></button>
      {/each}
    </div>
  {:else if data.figure.kind === 'tree'}
    <p class="ficha-figure-title">{data.field.label || data.field.key} · {data.total}</p>
    {#if data.tree.length}
      <svg class="ficha-figure-tree" viewBox={`0 0 ${treeLayout.width} ${treeLayout.height}`} preserveAspectRatio="xMidYMid meet">
        {#each treeLayout.links as link, index (index)}
          <path d={`M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}`} fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="1.5" />
        {/each}
        {#each treeLayout.nodes as node (node.id)}
          <g class="node" role="button" tabindex="0" data-ficha-interactive onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}>
            <circle cx={node.x} cy={node.y} r={node.r} fill={colorAt(Math.min(node.depth, colors.length - 1))} />
            {#if node.children?.length}
              <text x={node.x - node.r - 6} y={node.y + 4} text-anchor="end" font-size="18" fill="currentColor">{node.label}</text>
            {:else}
              <text x={node.x + node.r + 6} y={node.y + 4} font-size="18" fill="currentColor">{node.label}</text>
            {/if}
            <text x={node.children?.length ? node.x - node.r - 6 : node.x + node.r + 6} y={node.y + 20} text-anchor={node.children?.length ? 'end' : 'start'} font-size="14" fill="currentColor" opacity=".55">{node.count}</text>
          </g>
        {/each}
      </svg>
    {:else}
      <p class="ficha-figure-empty">elige dos campos</p>
    {/if}
  {:else if data.figure.kind === 'sankey'}
    <p class="ficha-figure-title">{data.field.label || data.field.key} · {data.total}</p>
    {#if data.network?.links.length}
      <svg class="ficha-figure-network" viewBox="0 0 1000 400">
        {#each data.network.links as link (link.left + link.right)}
          <path d={`M${link.from.x} ${link.from.y} C ${(link.from.x + link.to.x) / 2} ${link.from.y}, ${(link.from.x + link.to.x) / 2} ${link.to.y}, ${link.to.x} ${link.to.y}`} stroke={accent} stroke-opacity={0.18 + (link.count / data.network.maxCount) * 0.55} stroke-width={1 + (link.count / data.network.maxCount) * 4} fill="none" />
        {/each}
        {#each data.network.left as node (node.label)}
          <g class="node" role="button" tabindex="0" data-ficha-interactive onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}><circle cx={node.x} cy={node.y} r={node.radius} fill={accent} /><text x={node.x - node.radius - 8} y={node.y + 4} text-anchor="end" font-size="24" fill="currentColor">{node.label}</text><text x={node.x - node.radius - 8} y={node.y + 20} text-anchor="end" font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
        {/each}
        {#each data.network.right as node (node.label)}
          <g class="node" role="button" tabindex="0" data-ficha-interactive onclick={() => openGroup(node.label, node.items)} onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openGroup(node.label, node.items); } }}><circle cx={node.x} cy={node.y} r={node.radius} fill={project?.palette?.[1] ?? accent} /><text x={node.x + node.radius + 8} y={node.y + 4} font-size="24" fill="currentColor">{node.label}</text><text x={node.x + node.radius + 8} y={node.y + 20} font-size="18" fill="currentColor" opacity=".6">{node.count}</text></g>
        {/each}
      </svg>
    {:else}
      <p class="ficha-figure-empty">elige dos campos relacionados</p>
    {/if}
  {:else if data.figure.kind === 'timeline'}
    <p class="ficha-figure-title">{data.field.label || data.field.key} · {data.total}</p>
    <svg class="ficha-figure-svg" viewBox="0 0 1000 280">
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
    <p class="ficha-figure-title">{data.field.label || data.field.key} · {data.total}</p>
    <div class="ficha-figure-bars">
      {#each data.bars as bar (bar.label)}
        <button type="button" class="ficha-figure-row" data-ficha-interactive onclick={() => openGroup(bar.label, bar.items)}><span>{bar.label}</span><i><b style:width={`${bar.width}%`}></b></i><em>{bar.count}</em></button>
      {/each}
    </div>
  {/if}
</div>
<FichaGroupDialog bind:open={groupOpen} project={project} title={groupTitle} recordIds={groupIds} />


