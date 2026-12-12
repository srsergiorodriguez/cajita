export const FICHA_COLLECTION_CSS = `.ficha-archive{display:flex;flex-direction:column;gap:1.2cqw;width:100%;height:100%;overflow:hidden;color:var(--ficha-ink);}
.ficha-archive-toolbar{display:flex;align-items:end;flex-wrap:wrap;gap:1cqw;padding-bottom:.8cqw;border-bottom:1px solid color-mix(in srgb,var(--ficha-accent) 35%,transparent);}
.ficha-archive-toolbar input[type=search]{min-width:12cqw;flex:1 1 14cqw;padding:.6cqw .8cqw;border:1px solid var(--ficha-accent);background:var(--ficha-bg);color:var(--ficha-ink);font:1.25cqw 'Space Mono',monospace;}
.ficha-archive-filter{display:flex;flex-direction:column;gap:.3cqw;font:1.05cqw 'Space Mono',monospace;text-transform:uppercase;letter-spacing:.06em;}
.ficha-archive-filter select{padding:.45cqw .6cqw;border:1px solid var(--ficha-accent);background:var(--ficha-bg);color:var(--ficha-ink);font:1.15cqw 'Space Mono',monospace;}
.ficha-archive-count{margin-left:auto;font:1.1cqw 'Space Mono',monospace;opacity:.7;}
.ficha-archive--list .ficha-archive-grid,.ficha-archive--table .ficha-archive-grid{grid-template-columns:1fr;}
.ficha-archive--list .ficha-archive-card,.ficha-archive--table .ficha-archive-card{flex-direction:row;}
.ficha-archive--list .ficha-archive-image,.ficha-archive--table .ficha-archive-image{width:22%;flex:0 0 22%;aspect-ratio:1;}
.ficha-archive-grid{display:grid;grid-template-columns:repeat(var(--ficha-columns,3),minmax(0,1fr));gap:1.2cqw;align-content:start;overflow:auto;min-height:0;padding-right:.4cqw;}
.ficha-archive-card{display:flex;flex-direction:column;overflow:hidden;border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);background:var(--ficha-bg);color:var(--ficha-ink);}
.ficha-archive-card[hidden]{display:none;}
.ficha-archive-image{display:block;width:100%;aspect-ratio:1;object-fit:cover;}
.ficha-archive-image--empty{display:grid;place-items:center;font:1.2cqw 'Space Mono',monospace;text-transform:uppercase;letter-spacing:.1em;opacity:.5;}
.ficha-archive-copy{display:flex;flex-direction:column;gap:.45cqw;padding:1cqw;}
.ficha-archive-code{font:1cqw 'Space Mono',monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.65;}
.ficha-archive-copy strong{font-family:var(--ficha-heading);font-size:1.7cqw;line-height:1.05;font-weight:700;}
.ficha-archive-copy dl{display:grid;grid-template-columns:auto 1fr;gap:.2cqw .7cqw;margin:.4cqw 0 0;}
.ficha-archive-copy dt{font:1cqw 'Space Mono',monospace;text-transform:uppercase;letter-spacing:.06em;opacity:.6;}
.ficha-archive-copy dd{margin:0;font:1.1cqw 'Space Mono',monospace;line-height:1.3;overflow-wrap:anywhere;}
.ficha-archive-pager{display:flex;align-items:center;justify-content:flex-end;gap:8px;font:11px 'Space Mono',monospace;}
.ficha-archive-pager button{padding:3px 7px;border:1px solid var(--ficha-accent);background:transparent;color:inherit;font:inherit;cursor:pointer;}
.ficha-archive-pager button:disabled{opacity:.35;cursor:default;}
.ficha-archive-empty{margin:auto;padding:2cqw;font:1.4cqw 'Space Mono',monospace;text-align:center;opacity:.65;}

.ficha-archive-card{cursor:pointer;}
.ficha-archive-image>.asset-thumb{width:100%;height:100%;border:0;}
`;
