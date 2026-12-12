export const FICHA_DETAIL_CSS = `
.ficha-detail{display:flex;flex-direction:column;gap:16px;padding:16px;border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);background:var(--ficha-bg);color:var(--ficha-ink);font-family:var(--ficha-body);}
.ficha-detail header{display:flex;flex-direction:column;gap:3px;}
.ficha-detail-code{color:var(--ficha-accent);font-family:var(--ficha-body);font-size:11px;letter-spacing:.08em;text-transform:uppercase;}
.ficha-detail h2{margin:0;font-family:var(--ficha-heading);font-size:28px;line-height:1.05;}
.ficha-detail-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
.ficha-detail-gallery.single{grid-template-columns:minmax(0,1fr);max-width:360px;}
.ficha-detail-image{display:block;padding:0;border:0;background:transparent;cursor:zoom-in;}
.ficha-detail-image img{display:block;width:100%;aspect-ratio:1;object-fit:contain;}
.ficha-detail dl{display:grid;grid-template-columns:minmax(100px,.35fr) minmax(0,1fr);gap:8px 12px;margin:0;}
.ficha-detail dt{color:var(--ficha-accent);font-size:11px;letter-spacing:.06em;text-transform:uppercase;}
.ficha-detail dd{margin:0;overflow-wrap:anywhere;font-size:13px;line-height:1.4;}
.ficha-detail a{color:inherit;text-decoration-thickness:1px;text-underline-offset:2px;}
`;
