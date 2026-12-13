export const FICHA_FIGURE_CSS = `.ficha-figure{display:flex;flex-direction:column;gap:12px;width:100%;height:100%;padding:14px;background:var(--ficha-bg);color:var(--ficha-ink);border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);font-family:var(--ficha-body);overflow:hidden;}
.ficha-figure-wrap{width:100%;height:100%;}
.ficha-waffle-cell{width:100%;height:100%;min-height:4px;padding:0;border:0;border-radius:1px;cursor:pointer;}
.ficha-legend-item{padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;}
.ficha-figure-row{border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0;}
.ficha-tree-node,.ficha-sankey-node{cursor:pointer;}
.ficha-tree-node:focus-visible,.ficha-sankey-node:focus-visible,.ficha-waffle-cell:focus-visible,.ficha-legend-item:focus-visible,.ficha-figure-row:focus-visible{outline:2px solid var(--ficha-accent);outline-offset:2px;}
.ficha-group-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px;max-height:calc(100vh - 220px);overflow:auto;}
.ficha-group-back{margin-bottom:12px;padding:3px 8px;border:1px solid var(--ficha-accent);background:transparent;color:inherit;font:11px 'Space Mono',monospace;cursor:pointer;}
.ficha-group-detail-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:16px;}
.ficha-group-detail-gallery img{display:block;width:100%;aspect-ratio:1;object-fit:cover;}
.ficha-group-detail-code{font:10px 'Space Mono',monospace;letter-spacing:.08em;opacity:.6;text-transform:uppercase;}
.ficha-group-detail-body h2{margin:4px 0 16px;font-family:var(--ficha-heading);font-size:26px;}
.ficha-group-detail-body dl{display:grid;grid-template-columns:minmax(80px,.3fr) 1fr;gap:8px 12px;font:12px/1.4 'Space Mono',monospace;}
.ficha-group-detail-body dt{opacity:.6;text-transform:uppercase;}
.ficha-group-detail-body dd{margin:0;overflow-wrap:anywhere;}
.ficha-group-card{display:flex;flex-direction:column;padding:0;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:var(--ficha-bg);color:inherit;font:inherit;text-align:left;cursor:pointer;}
.ficha-group-card img{display:block;width:100%;aspect-ratio:1;object-fit:cover;}
.ficha-group-copy{display:flex;flex-direction:column;gap:2px;padding:8px;min-width:0;}
.ficha-group-copy small{font:10px 'Space Mono',monospace;opacity:.6;}
.ficha-group-copy strong{font-family:var(--ficha-heading);font-size:14px;line-height:1.15;}
.ficha-figure-title{margin:0;font-family:var(--ficha-heading);font-size:clamp(16px,2.8cqw,30px);font-weight:700;line-height:1.1;}
.ficha-figure-bars{display:flex;flex-direction:column;flex:1;justify-content:space-evenly;gap:6px;overflow:auto;min-height:0;}
.ficha-figure-row{display:grid;grid-template-columns:minmax(70px,28%) 1fr auto;align-items:center;gap:8px;font-size:clamp(12px,2cqw,18px);}
.ficha-figure-row>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ficha-figure-row>i{display:block;height:clamp(8px,1.6cqw,16px);background:color-mix(in srgb,currentColor 15%,transparent);}
.ficha-figure-row>i>b{display:block;height:100%;background:var(--ficha-fill);}
.ficha-figure-row>em{font-style:normal;font-family:'Space Mono',monospace;opacity:.7;}
.ficha-figure-svg{display:block;width:100%;height:100%;flex:1;min-height:0;overflow:visible;font-family:'Space Mono',monospace;}
.ficha-waffle{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));grid-template-rows:repeat(10,minmax(0,1fr));grid-auto-rows:1fr;align-content:stretch;gap:3px;flex:1;min-height:0;}
.ficha-waffle span{width:100%;height:100%;min-height:4px;border-radius:1px;}
.ficha-legend{display:flex;flex-wrap:wrap;gap:5px 14px;font:12px 'Space Mono',monospace;}
.ficha-legend span,.ficha-legend-item{display:flex;align-items:center;gap:4px;}
.ficha-legend i{width:8px;height:8px;flex:0 0 8px;}
.ficha-legend b{opacity:.6;font-weight:400;}
.ficha-figure-tree{display:block;width:100%;height:100%;flex:1;min-height:0;overflow:auto;font-family:'Space Mono',monospace;}
.ficha-figure-network{display:block;width:100%;height:100%;flex:1;min-height:0;overflow:visible;font-family:'Space Mono',monospace;}
.ficha-figure--empty{display:grid;place-items:center;border:1px dashed var(--ficha-accent);}

.ficha-figure .node,.ficha-figure-tree .node{cursor:pointer;}
.ficha-figure-empty{margin:auto;opacity:.6;font:1.2cqw 'Space Mono',monospace;}
.ficha-figure-map{display:block;width:100%;height:100%;flex:1;min-height:0;overflow:visible;color:var(--ficha-ink);}
.ficha-map-point{cursor:pointer;}
.ficha-compare{position:relative;flex:1;min-height:0;overflow:hidden;background:color-mix(in srgb,var(--ficha-ink) 10%,transparent);}
.ficha-compare img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;}
.ficha-compare-clip{clip-path:inset(0 calc(100% - var(--compare,50%)) 0 0);}
.ficha-compare-line{position:absolute;top:0;bottom:0;left:var(--compare,50%);width:1px;background:white;box-shadow:0 0 3px rgba(0,0,0,.6);pointer-events:none;}
.ficha-compare-label{position:absolute;top:8px;padding:2px 5px;background:rgba(0,0,0,.65);color:white;font:10px 'Space Mono',monospace;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ficha-compare-label.left{left:8px;}
.ficha-compare-label.right{right:8px;}
.ficha-compare input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:col-resize;}

`;
