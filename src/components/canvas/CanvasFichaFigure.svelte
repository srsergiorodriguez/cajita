<script>
  import { fontStack } from '../../lib/domain/elements.js';
  import { fichaFigureData, timelineLayout } from '../../lib/domain/ficha-figure.js';

  let { project, element } = $props();
  const data = $derived(fichaFigureData(project, element.figure));
  const style = $derived(project?.fichaStyle ?? {});
  const vars = $derived(
    `--ficha-bg:${style.background};--ficha-ink:${style.ink};--ficha-accent:${style.accent};--ficha-border:${style.borderWidth}px;--ficha-radius:${style.radius}px;--ficha-heading:${fontStack(project, style.headingFont)};--ficha-body:${fontStack(project, style.bodyFont)}`
  );
  const layout = $derived(timelineLayout(data.years));
</script>

<div class="figure" style={vars}>
  {#if !data.field}
    <p class="empty">elige un campo</p>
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
        <text x={point.x} y="196" text-anchor="middle" font-size="18" fill="currentColor">{point.year}</text>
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
  .title { margin: 0; font-family: var(--ficha-heading); font-size: clamp(12px, 2.4cqw, 24px); font-weight: 700; }
  .bars { display: flex; flex-direction: column; flex: 1; justify-content: space-evenly; gap: .5cqw; overflow: auto; min-height: 0; }
  .row { display: grid; grid-template-columns: minmax(60px, 28%) 1fr auto; align-items: center; gap: .6cqw; font-size: clamp(10px, 1.8cqw, 16px); }
  .row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row i { display: block; height: clamp(8px, 1.6cqw, 16px); background: color-mix(in srgb, currentColor 15%, transparent); }
  .row i b { display: block; height: 100%; background: var(--ficha-accent); }
  .row em { font-style: normal; font-family: 'Space Mono', monospace; opacity: .7; }
  .timeline { display: block; width: 100%; height: 100%; flex: 1; min-height: 0; overflow: visible; font-family: 'Space Mono', monospace; }
  .empty { margin: auto; opacity: .6; font: 1.2cqw 'Space Mono', monospace; }
</style>
