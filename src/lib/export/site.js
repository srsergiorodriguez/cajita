import { elementToCss, pxToCqw } from '../domain/geometry.js';
import { BUILTIN_FONTS } from '../domain/elements.js';
import { fontFamily } from '../domain/fonts.js';
import { assetFileName } from '../domain/assets.js';
import { META_FIELDS } from '../domain/links.js';
import { canonicalBase, canonicalPageUrl } from '../domain/publish/domain.js';
import { embedProvider, embedSrc } from '../domain/embeds.js';
import { shapeSvg } from '../domain/shapes.js';
import { maskClipPath } from '../domain/mask.js';
import { HTML_SANDBOX } from '../domain/html.js';
import { DEFAULT_FICHA_STYLE, normaliseFichaStyle } from '../domain/ficha-style.js';
import { fichaCardRows, isSafeFichaUrl } from '../domain/fichas.js';
import { FICHA_MOVE_SCRIPT } from './ficha-move.js';
import { AUDIO_PLAYER_SCRIPT } from './audio-player.js';
import { FICHA_FILTER_SCRIPT } from './ficha-filter.js';
import { FICHA_DETAIL_SCRIPT } from './ficha-detail.js';
import { FICHA_FIGURE_SCRIPT } from './ficha-figure-script.js';
import { COMPOSITION_SCRIPT } from './composition-script.js';
import { fichaCollectionHtml } from './ficha-collection.js';
import { fichaFigureHtml } from './ficha-figure.js';
import { compositionHtml } from './composition.js';

const BUILTIN_FAMILIES = Object.fromEntries(
  BUILTIN_FONTS.map((font) => [font.id, `'${font.family}', ${font.fallback ?? 'Georgia, serif'}`])
);

const TRANSITION_RUNTIME = `(function(){var k='cajita:transition';function mode(){return document.documentElement.getAttribute('data-transition')||'cut';}window.addEventListener('pageswap',function(){try{sessionStorage.setItem(k,mode());}catch(e){}});window.addEventListener('pagereveal',function(e){var m='';try{m=sessionStorage.getItem(k)||'';sessionStorage.removeItem(k);}catch(err){}if(m==='fade'||m==='slide'){try{if(e.viewTransition&&e.viewTransition.types)e.viewTransition.types.add(m);}catch(err){}}});})();`;

const META_LABELS = {
  es: {
    title: 'Título',
    creator: 'Autor',
    date: 'Fecha',
    medium: 'Medio',
    rights: 'Derechos',
    source: 'Fuente',
    description: 'Descripción'
  },
  en: {
    title: 'Title',
    creator: 'Creator',
    date: 'Date',
    medium: 'Medium',
    rights: 'Rights',
    source: 'Source',
    description: 'Description'
  }
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function rootPrefix(project, page) {
  return page?.id === project.startPageId ? '' : '../';
}

export function pagePath(project, page) {
  return page.id === project.startPageId ? 'index.html' : `${page.slug}/index.html`;
}

export function pageHref(project, fromPage, toPage) {
  if (!toPage) return '';
  const prefix = rootPrefix(project, fromPage);
  return toPage.id === project.startPageId
    ? `${prefix}index.html`
    : `${prefix}${toPage.slug}/`;
}

export function assetHref(project, page, asset) {
  const prefix = rootPrefix(project, page);
  return `${prefix}assets/${assetFileName(asset.hash, asset.name, asset.mime)}`;
}

export function isSafeUrl(url) {
  return /^(https?:|mailto:|tel:)/i.test(String(url ?? ''));
}

export function siteCss(project, { fontFaces = [], preview = false } = {}) {
  const theme = project.theme ?? {};
  const stage = project.stage ?? {};
  const ratio = (stage.width || 1200) / (stage.height || 800);
  const fichaStyle = normaliseFichaStyle(project.fichaStyle ?? DEFAULT_FICHA_STYLE);
  const fichaHeading = BUILTIN_FAMILIES[fichaStyle.headingFont] ?? BUILTIN_FAMILIES.fraunces;
  const fichaBody = BUILTIN_FAMILIES[fichaStyle.bodyFont] ?? BUILTIN_FAMILIES['space-mono'];
  const fonts = fontFaces
    .map(
      (font) =>
        `@font-face{font-family:'${font.family}';src:url('${font.src}') format('${font.format || 'woff2'}');font-weight:${font.weight ?? 400};font-style:${font.style ?? 'normal'};font-display:swap;}`
    )
    .join('\n');

  return `${fonts}
:root{color-scheme:light;}
*,*::before,*::after{box-sizing:border-box;}
html,body{margin:0;min-height:100%;}
body{
  --link-accent:${project.palette?.[2] ?? theme.accent ?? '#a82a1e'};
  --ficha-bg:${fichaStyle.background};
  --ficha-ink:${fichaStyle.ink};
  --ficha-accent:${fichaStyle.accent};
  --ficha-border:${fichaStyle.borderWidth}px;
  --ficha-radius:${fichaStyle.radius}px;
  --ficha-heading:${fichaHeading};
  --ficha-body:${fichaBody};
  display:flex;
  flex-direction:column;
  align-items:center;
  min-height:100svh;
  background:${project.siteBackground ?? theme.background ?? '#f7f1e5'};
  color:${theme.ink ?? '#24303f'};
  font-family:${BUILTIN_FAMILIES['space-mono']};
  -webkit-font-smoothing:antialiased;
}
.stage{
  position:relative;
  width:min(100vw, ${stage.maxWidth ?? 1280}px);
  aspect-ratio:${stage.width ?? 1200} / ${stage.height ?? 800};
  overflow:hidden;
  background:${stage.background?.color ?? '#ffffff'};
  container-type:size;
}
body.fit-width .stage{width:clamp(${stage.minWidth ?? 360}px, 100vw, ${stage.maxWidth ?? 1280}px);}
body.fit-width{justify-content:flex-start;}
body.align-left{align-items:flex-start;}
${preview ? `body.preview .stage{width:calc(100vw * var(--preview-zoom, 1)); max-width:none;}` : ''}
.el{
  position:absolute;
  left:var(--x);top:var(--y);
  width:var(--w);height:var(--h);
  z-index:var(--z);
  transform:rotate(var(--rot));
  opacity:var(--opacity,1);
  margin:0;
}
.el-link{color:inherit;text-decoration:none;transition:filter 160ms ease,opacity 160ms ease;}
.el-link:hover,.el-link:focus-visible{filter:brightness(1.1);}
.el-text.el-link:hover,.el-text.el-link:focus-visible{opacity:.86;text-decoration:underline;text-decoration-color:var(--link-accent);text-decoration-thickness:max(1px,.08em);text-underline-offset:.16em;}
.el-link:focus-visible{outline:2px solid var(--link-accent);outline-offset:3px;}
.el-text{white-space:pre-wrap;overflow-wrap:anywhere;overflow:visible;}
.el-text h1,.el-text p,.el-text div{margin:0;font:inherit;white-space:pre-wrap;}
.el-image,.el-drawing,.el-composition{overflow:hidden;}
.el-composition{display:block;text-decoration:none;color:inherit;container-type:size;}
.composition-shell{position:absolute;inset:0;}
.composition-frame{position:absolute;inset:0;display:none;}
.composition--button .composition-frame.is-idle{display:block;}
.composition--button:hover .composition-frame.is-idle,.composition--button:focus-visible .composition-frame.is-idle{display:none;}
.composition--button:hover .composition-frame.is-hover,.composition--button:focus-visible .composition-frame.is-hover{display:block;}
.composition--button:active .composition-frame.is-idle,.composition--button:active .composition-frame.is-hover{display:none;}
.composition--button:active .composition-frame.is-pressed{display:block;}
.composition--animation .composition-frame.is-active{display:block;}
.el-composition:focus-visible{outline:2px solid var(--link-accent);outline-offset:3px;}
.composition-child{position:absolute;overflow:hidden;}
.composition-child svg{display:block;width:100%;height:100%;overflow:visible;}
.composition-text{display:flex;align-items:center;width:100%;height:100%;overflow:hidden;overflow-wrap:anywhere;}
.el-image img,.el-drawing img{display:block;width:100%;height:100%;object-fit:var(--fit,contain);}
.el-video{overflow:hidden;background:#000;}
.el-video video{display:block;width:100%;height:100%;object-fit:var(--fit,cover);}
.el-audio{display:block;padding:0;background:transparent;border:0;font-size:2cqw;}
.el-shape svg{display:block;width:100%;height:100%;overflow:visible;}
.el-embed,.el-html{overflow:hidden;background:#fff;}
.el-html iframe{display:block;width:100%;height:100%;border:0;background:#fff;}
.el-embed--youtube{background:#000;}
.embed-frame{position:relative;width:100%;height:100%;background:transparent;}
.el-embed--youtube .embed-frame{background:#000;}
.embed-frame iframe{display:block;width:100%;height:100%;border:0;background:transparent;}
.embed-source{position:absolute;right:4px;bottom:4px;padding:2px 4px;background:rgba(0,0,0,.72);color:#fff;font-size:10px;line-height:1.2;text-decoration:none;}
.embed-source:hover{text-decoration:underline;}
.audio-inner{display:flex;align-items:center;gap:1.8cqw;width:100%;height:100%;padding:1.5cqw 2cqw;background:var(--panel,#ffffff);border:1px solid currentColor;font-size:1.6cqw;}
.audio-inner audio{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;}
.audio-inner--label{padding:1.4cqw;}
.audio-play{flex:0 0 auto;display:grid;place-items:center;width:5cqw;height:5cqw;min-width:26px;min-height:26px;padding:0;border:0;background:currentColor;color:inherit;font:inherit;cursor:pointer;}
.audio-play span{color:var(--panel,#ffffff);}
.audio-copy{display:flex;flex-direction:column;gap:.7cqw;min-width:0;flex:1;}
.audio-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.audio-line{display:flex;align-items:center;gap:1cqw;}
.audio-bar{position:relative;display:block;flex:1;height:2px;background:color-mix(in srgb,currentColor 22%,transparent);cursor:pointer;}
.audio-bar i{display:block;width:0;height:100%;background:currentColor;}
.audio-time{color:inherit;font-size:1.2cqw;opacity:.72;white-space:nowrap;}
.summary-el{display:block;width:100%;height:100%;}
.el-meta{overflow:visible;}
.el-meta > summary{display:block;width:100%;height:100%;list-style:none;cursor:pointer;}
.el-meta > summary::-webkit-details-marker{display:none;}
.el-meta > summary img{display:block;width:100%;height:100%;object-fit:cover;}
.el-ficha{overflow:visible;}
.el-ficha.is-movable>summary{cursor:grab;touch-action:none;user-select:none;}
.el-ficha.is-movable>summary:active{cursor:grabbing;}
.el-ficha.is-movable>summary img{pointer-events:none;user-drag:none;-webkit-user-drag:none;}
.el-ficha>summary{display:block;width:100%;height:100%;list-style:none;cursor:pointer;}
.el-ficha>summary::-webkit-details-marker{display:none;}
.el-ficha>summary img{display:block;width:100%;height:100%;object-fit:cover;}
.ficha-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;height:100%;padding:12px;background:var(--ficha-bg);color:var(--ficha-ink);border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);text-align:center;}
.ficha-empty span{font-family:var(--ficha-body);font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.65;}
.ficha-empty strong{font-family:var(--ficha-heading);font-size:20px;line-height:1.05;}
.ficha-code{margin:0 0 10px;font-family:var(--ficha-body);font-size:10px;letter-spacing:.08em;text-transform:uppercase;opacity:.65;}
.meta-card{
  position:absolute;left:50%;top:calc(100% + 8px);transform:translateX(-50%) rotate(-1deg);
  width:min(360px, 80vw);padding:18px;background:var(--ficha-bg);color:var(--ficha-ink);
  border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);box-shadow:0 18px 42px rgba(0,0,0,.2);z-index:1000;
}
.meta-card h2{margin:0 0 8px;font-family:var(--ficha-heading);font-size:24px;line-height:1.05;}
.meta-card dl{display:grid;grid-template-columns:80px 1fr;gap:4px 10px;margin:0;}
.meta-card dt{font-family:var(--ficha-body);font-size:10px;text-transform:uppercase;letter-spacing:.08em;opacity:.65;}
.meta-card dd{margin:0;font-family:var(--ficha-body);font-size:12px;line-height:1.4;overflow-wrap:anywhere;}
.meta-card a{color:var(--ficha-accent);text-underline-offset:2px;}
.ficha-reset{position:absolute;right:10px;bottom:10px;z-index:1002;padding:3px 7px;border:1px solid var(--ficha-accent);background:var(--ficha-bg);color:var(--ficha-ink);font:11px/1.2 'Space Mono',monospace;letter-spacing:.04em;text-transform:lowercase;cursor:pointer;}
.ficha-reset:hover{filter:brightness(1.05);}
.ficha-detail-open{margin-top:10px;padding:3px 7px;border:1px solid var(--ficha-accent);background:transparent;color:var(--ficha-ink);font:11px 'Space Mono',monospace;cursor:pointer;}
.ficha-card{left:50%;top:50%;width:min(360px,calc(100% - 16px));transform:translate(-50%,-50%) rotate(-1deg);max-height:calc(100% - 16px);overflow:auto;z-index:1001;}
.ficha-archive{display:flex;flex-direction:column;gap:1.2cqw;width:100%;height:100%;overflow:hidden;color:var(--ficha-ink);}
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
.ficha-figure{display:flex;flex-direction:column;gap:12px;width:100%;height:100%;padding:14px;background:var(--ficha-bg);color:var(--ficha-ink);border:var(--ficha-border) solid var(--ficha-accent);border-radius:var(--ficha-radius);font-family:var(--ficha-body);overflow:hidden;}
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
.ficha-archive-pager{display:flex;align-items:center;justify-content:flex-end;gap:8px;font:11px 'Space Mono',monospace;}
.ficha-archive-pager button{padding:3px 7px;border:1px solid var(--ficha-accent);background:transparent;color:inherit;font:inherit;cursor:pointer;}
.ficha-archive-pager button:disabled{opacity:.35;cursor:default;}
.ficha-archive-empty{margin:auto;padding:2cqw;font:1.4cqw 'Space Mono',monospace;text-align:center;opacity:.65;}
.ficha-dialog{border:var(--ficha-border) solid var(--ficha-accent);background:var(--ficha-bg);color:var(--ficha-ink);padding:0;max-width:min(760px,calc(100vw - 32px));max-height:calc(100vh - 32px);}
.ficha-dialog::backdrop{background:rgba(0,0,0,.55);}
.ficha-dialog-card{position:relative;max-height:calc(100vh - 34px);overflow:auto;padding:24px;}
.ficha-dialog-close{position:absolute;right:8px;top:8px;z-index:1;width:28px;height:28px;border:1px solid var(--ficha-accent);background:var(--ficha-bg);color:var(--ficha-ink);font:18px/1 'Space Mono',monospace;cursor:pointer;}
.ficha-dialog-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:18px;}
.ficha-dialog-gallery button{display:block;padding:0;border:0;background:transparent;cursor:zoom-in;}
.ficha-lightbox{border:0;background:transparent;padding:0;max-width:94vw;max-height:94vh;}
.ficha-lightbox::backdrop{background:rgba(0,0,0,.82);}
.ficha-lightbox img{display:block;max-width:94vw;max-height:94vh;object-fit:contain;}
.ficha-dialog-gallery img{display:block;width:100%;aspect-ratio:1;object-fit:cover;}
.ficha-dialog-code{margin:0 0 4px;font:10px 'Space Mono',monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.65;}
.ficha-dialog h2{margin:0 0 18px;font-family:var(--ficha-heading);font-size:30px;line-height:1.05;}
.ficha-dialog dl{display:grid;grid-template-columns:minmax(90px,.3fr) minmax(0,1fr);gap:8px 14px;margin:0;}
.ficha-dialog dt{font:10px 'Space Mono',monospace;letter-spacing:.06em;text-transform:uppercase;opacity:.65;}
.ficha-dialog dd{margin:0;font:13px/1.4 'Space Mono',monospace;overflow-wrap:anywhere;}
.ficha-dialog dd a{color:var(--ficha-accent);}
@media print{.ficha-dialog{display:none!important;}}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}
a:focus-visible,summary:focus-visible,video:focus-visible,audio:focus-visible{outline:3px solid ${theme.accent ?? '#2e5a88'};outline-offset:3px;}
@media (prefers-reduced-motion: reduce){*{scroll-behavior:auto!important;}.el-link{transition:none;filter:none;}}
@media (max-width: 700px){body.fit-contain .stage{width:100vw;height:auto;}}
@view-transition{navigation:auto;}
::view-transition-old(root),::view-transition-new(root){animation:none;}
html:active-view-transition-type(fade)::view-transition-old(root){animation:cajita-fade-out 1000ms ease both;}
html:active-view-transition-type(fade)::view-transition-new(root){animation:cajita-fade-in 1000ms ease both;}
html:active-view-transition-type(slide)::view-transition-old(root){animation:cajita-slide-out 1000ms ease both;}
html:active-view-transition-type(slide)::view-transition-new(root){animation:cajita-slide-in 1000ms ease both;}
@keyframes cajita-fade-out{to{opacity:0;}}
@keyframes cajita-fade-in{from{opacity:0;}}
@keyframes cajita-slide-out{to{transform:translateX(-100%);}}
@keyframes cajita-slide-in{from{transform:translateX(100%);}}
@media (prefers-reduced-motion: reduce){::view-transition-old(root),::view-transition-new(root){animation:none!important;}}
`;
}

function styleFor(element, stage) {
  const css = elementToCss(element, stage);
  return Object.entries(css)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}

function textStyle(element, project, stage) {
  const family = project.fonts?.[element.font]
    ? `'${fontFamily(project.fonts[element.font])}', Georgia, serif`
    : (BUILTIN_FAMILIES[element.font] ?? BUILTIN_FAMILIES.fraunces);
  return [
    styleFor(element, stage),
    `font-family:${family}`,
    `font-size:${pxToCqw(element.fontSize, stage.width)}`,
    `line-height:${element.lineHeight}`,
    `letter-spacing:${pxToCqw(element.letterSpacing, stage.width)}`,
    `color:${element.color}`,
    `text-align:${element.align}`,
    `background:${element.background || 'transparent'}`,
    `padding:${pxToCqw(element.padding || 0, stage.width)}`,
    `font-weight:${element.heading ? 700 : 400}`
  ].join(';');
}

function metaCardHtml(element, project) {
  const fields = META_FIELDS.filter((field) => element.meta?.[field]?.trim());
  if (fields.length === 0) return '';
  return `<div class="meta-card"><dl>${fields
    .map(
      (field) =>
        `<dt>${escapeHtml(META_LABELS[project.locale]?.[field] ?? field)}</dt><dd>${escapeHtml(element.meta[field])}</dd>`
    )
    .join('')}</dl></div>`;
}

function linkFor(project, page, element, options) {
  const link = element.link;
  if (!link || link.kind === 'meta') return null;
  if (link.kind === 'page') {
    const target = project.pages.find((item) => item.id === link.pageId);
    return target
      ? { href: options.pageHref(project, page, target), pageId: target.id }
      : null;
  }
  if (link.kind === 'url' && isSafeUrl(link.url)) {
    return { href: link.url, newTab: Boolean(link.newTab) };
  }
  return null;
}

function printPlaceholder(element, project) {
  const label =
    element.title ||
    element.caption ||
    element.label ||
    element.type;
  return `<div class="print-placeholder"><span>${escapeHtml(label)}</span></div>`;
}

function contentFor(element, project, stage, options, page) {
  if (options.print && ['video', 'audio', 'html', 'embed'].includes(element.type)) {
    return printPlaceholder(element, project);
  }
  if (element.type === 'image' || element.type === 'drawing') {
    const asset = project.assets?.[element.assetId];
    if (!asset) return '';
    const mask = maskClipPath(element.mask, element.maskCurve);
    return `<img src="${escapeHtml(options.assetHref(project, page, asset))}" alt="${escapeHtml(element.alt)}" loading="lazy" style="object-fit:${mask || element.fit === 'contain' ? 'contain' : 'cover'};${element.pixelated ? 'image-rendering:pixelated;' : ''}${mask ? `clip-path:${mask};` : ''}" />`;
  }
  if (element.type === 'video') {
    const asset = project.assets?.[element.assetId];
    if (!asset) return '';
    const controls = element.controls === false ? '' : ' controls';
    return `<video src="${escapeHtml(options.assetHref(project, page, asset))}"${controls}${element.autoplay ? ' autoplay' : ''}${element.loop ? ' loop' : ''}${element.muted ? ' muted' : ''} playsinline preload="metadata" style="object-fit:${element.fit === 'contain' ? 'contain' : 'cover'}"></video>`;
  }
  if (element.type === 'audio') {
    const asset = project.assets?.[element.assetId];
    if (!asset) return '';
    const src = escapeHtml(options.assetHref(project, page, asset));
    const label = escapeHtml(element.label || asset.name);
    if (element.controls === false) {
      return `<div class="audio-inner audio-inner--label"><span class="audio-label">${label}</span></div>`;
    }
    return `<div class="audio-inner"><button class="audio-play" type="button" data-audio-toggle aria-label="${project.locale === 'en' ? 'play audio' : 'reproducir audio'}"><span data-audio-icon>▶</span></button><div class="audio-copy"><span class="audio-label">${label}</span><div class="audio-line"><span class="audio-bar" data-audio-bar><i></i></span><span class="audio-time" data-audio-time>0:00</span></div></div><audio src="${src}"${element.autoplay ? ' autoplay' : ''}${element.loop ? ' loop' : ''} preload="metadata"></audio><noscript><audio src="${src}" controls preload="metadata"></audio></noscript></div>`;
  }
  if (element.type === 'shape') {
    return shapeSvg(element);
  }
  if (element.type === 'fichaCollection') {
    return fichaCollectionHtml(project, page, element, options);
  }
  if (element.type === 'fichaFigure') {
    return fichaFigureHtml(project, element, options, page);
  }
  if (element.type === 'composition') {
    return compositionHtml(project, page, element, options);
  }
  if (element.type === 'html') {
    const asset = project.assets?.[element.assetId];
    if (!asset) return '';
    const content = options.htmlContent?.get(asset.id);
    const src = escapeHtml(options.assetHref(project, page, asset));
    const title = element.title || element.caption || asset.name || 'HTML';
    const source =
      content !== undefined
        ? `srcdoc="${escapeHtml(content)}"`
        : `src="${src}"`;
    return `<iframe ${source} title="${escapeHtml(title)}" loading="lazy" referrerpolicy="no-referrer" sandbox="${HTML_SANDBOX}"></iframe>`;
  }
  if (element.type === 'embed') {
    const src = embedSrc(element);
    const provider = embedProvider(element.provider);
    if (!src || !provider) return '';
    const label = element.title || provider.label;
    return `<div class="embed-frame"><iframe src="${escapeHtml(src)}" title="${escapeHtml(element.caption ? `${label}: ${element.caption}` : label)}" loading="lazy" referrerpolicy="${element.provider === 'youtube' || element.provider === 'p5' ? 'strict-origin-when-cross-origin' : 'no-referrer'}" sandbox="${provider.sandbox}"${provider.allow ? ` allow="${provider.allow}"` : ''}${element.provider === 'youtube' ? ' allowfullscreen' : ''}></iframe><a class="embed-source" href="${escapeHtml(element.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(provider.label)} ↗</a></div>`;
  }
  const tag = element.heading ? 'h1' : 'p';
  return `<${tag}>${escapeHtml(element.text)}</${tag}>`;
}

function renderElement(element, project, page, options) {
  const stage = project.stage;
  if (element.type === 'embed') {
    return `<div class="el el-embed el-embed--${element.provider}" style="${styleFor(element, stage)}">${contentFor(element, project, stage, options, page)}</div>`;
  }

  if (element.type === 'fichaFigure') {
    return `<div class="el el-ficha-figure" style="${styleFor(element, stage)}">${contentFor(element, project, stage, options, page)}</div>`;
  }
  if (element.type === 'fichaCollection') {
    return `<div class="el el-ficha-collection" style="${styleFor(element, stage)}">${contentFor(element, project, stage, options, page)}</div>`;
  }

  if (element.type === 'composition') {
    const href = linkFor(project, page, element, options);
    const content = contentFor(element, project, stage, options, page);
    const app = element.composition?.preset === 'animation' ? 'div' : href ? 'a' : 'div';
    if (app === 'a') {
      const previewPage = options.preview && href.pageId;
      const url = previewPage ? '#' : href.href;
      const data = previewPage ? ` data-cajita-page="${escapeHtml(href.pageId)}"` : '';
      const target = href.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="el el-composition" href="${escapeHtml(url)}"${data}${target} aria-label="${escapeHtml(element.label || 'Composición')}" style="${styleFor(element, stage)}">${content}</a>`;
    }
    return `<div class="el el-composition" aria-label="${escapeHtml(element.label || 'Composición')}" style="${styleFor(element, stage)}">${content}</div>`;
  }

  if (element.type === 'ficha') {
    const record = project.fichas?.[element.fichaId];
    if (!record) return '';
    const asset = project.assets?.[record.assetId];
    const image = asset
      ? `<img src="${escapeHtml(options.assetHref(project, page, asset))}" alt="${escapeHtml(record.alt || record.label)}" loading="lazy" style="object-fit:${project.fichaSettings?.fit ?? 'contain'}" />`
      : `<div class="ficha-empty"><span>ficha</span><strong>${escapeHtml(record.label)}</strong></div>`;
    const rows = fichaCardRows(project, record)
      .map(({ field, label, value }) => {
        const content =
          field.type === 'url' && isSafeFichaUrl(value)
            ? `<a href="${escapeHtml(value)}" target="_blank" rel="noopener noreferrer">${escapeHtml(value)}</a>`
            : escapeHtml(value);
        return `<dt>${escapeHtml(label)}</dt><dd>${content}</dd>`;
      })
      .join('');
    const singlePayload = [{
      id: record.id,
      code: project.fichaSettings?.showCode === false ? '' : record.code,
      label: record.label,
      images: [record.assetId, ...(record.assetIds ?? [])]
        .filter(Boolean)
        .filter((id, index, list) => list.indexOf(id) === index)
        .map((id) => project.assets?.[id])
        .filter(Boolean)
        .map((asset) => ({ src: options.assetHref(project, page, asset), alt: record.alt || record.label, fit: project.fichaSettings?.fit ?? 'contain' })),
      fields: fichaCardRows(project, record).map((row) => ({ label: row.label, value: row.value, type: row.field.type }))
    }];
    return `<details class="el el-ficha" style="${styleFor(element, stage)}" data-ficha-id="${escapeHtml(record.id)}" data-ficha-element="${escapeHtml(element.id)}" data-ficha-single><summary>${image}</summary><div class="meta-card ficha-card"><h2>${escapeHtml(record.label)}</h2>${project.fichaSettings?.showCode !== false ? `<p class="ficha-code">${escapeHtml(record.code)}</p>` : ''}${rows ? `<dl>${rows}</dl>` : ''}<button type="button" class="ficha-detail-open" data-ficha-open="${escapeHtml(record.id)}">${project.locale === 'en' ? 'view ficha' : 'ver ficha'}</button></div><dialog class="ficha-dialog" data-ficha-dialog><div class="ficha-dialog-card"><button type="button" class="ficha-dialog-close" data-ficha-close aria-label="${project.locale === 'en' ? 'close' : 'cerrar'}">×</button><div data-ficha-body></div></div></dialog><script type="application/json" data-ficha-payload>${JSON.stringify(singlePayload).replace(/</g, '\\u003c')}</script></details>`;
  }

  const href = linkFor(project, page, element, options);
  const style =
    element.type === 'text'
      ? textStyle(element, project, stage)
      : styleFor(element, stage);
  const content = contentFor(element, project, stage, options, page);

  if (element.link?.kind === 'meta') {
    return `<details class="el el-${element.type} el-meta" style="${style}"><summary>${content}</summary>${metaCardHtml(element, project)}</details>`;
  }
  if (href) {
    const previewPage = options.preview && href.pageId;
    const url = previewPage ? '#' : href.href;
    const data = previewPage ? ` data-cajita-page="${escapeHtml(href.pageId)}"` : '';
    const target = href.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="el el-${element.type} el-link" href="${escapeHtml(url)}"${data}${target} style="${style}">${content}</a>`;
  }
  return `<div class="el el-${element.type}" style="${style}">${content}</div>`;
}

export function buildPageHtml(project, page, options = {}) {
  const stage = project.stage;
  const base = canonicalBase(project);
  const canonical = canonicalPageUrl(base, page, project.startPageId);
  const pageBackground = page.background?.color ?? stage.background?.color ?? '#ffffff';
  const opts = {
    pageHref,
    assetHref,
    preview: false,
    cssHref: (project, page) => `${rootPrefix(project, page)}cajita.css`,
    jsHref: (project, page) => `${rootPrefix(project, page)}cajita.js`,
    ...options
  };
  const hasHeading = (page.elements ?? []).some(
    (element) => element.type === 'text' && element.heading
  );
  const heading = hasHeading ? '' : `<h1 class="sr-only">${escapeHtml(page.title)}</h1>`;
  const elements = (page.elements ?? [])
    .slice()
    .sort((a, b) => (a.z ?? 0) - (b.z ?? 0))
    .filter((element) => !element.hidden)
    .map((element) => renderElement(element, project, page, opts))
    .join('');

  const cssTag = opts.inlineCss
    ? `<style>${opts.inlineCss}</style>`
    : `<link rel="stylesheet" href="${escapeHtml(opts.cssHref(project, page))}" />`;
  const jsTag =
    opts.inlineScript !== undefined
      ? `<script>${opts.inlineScript}</script>`
      : `<script src="${escapeHtml(opts.jsHref(project, page))}" defer></script>`;
  const description = project.meta?.description
    ? `<meta name="description" content="${escapeHtml(project.meta.description)}" />`
    : '';
  const canonicalTags = canonical
    ? `<link rel="canonical" href="${escapeHtml(canonical)}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${escapeHtml(page.title)}" />
<meta property="og:url" content="${escapeHtml(canonical)}" />${
        project.meta?.description
          ? `
<meta property="og:description" content="${escapeHtml(project.meta.description)}" />`
          : ''
      }`
    : '';

  return `<!doctype html>
<html lang="${escapeHtml(project.locale)}" data-transition="${escapeHtml(page.transition ?? 'cut')}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(page.title === 'Inicio' ? project.title : `${page.title} — ${project.title}`)}</title>
${description}
${canonicalTags}
<script>${TRANSITION_RUNTIME}</script>
${cssTag}
${jsTag}
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><rect width=%2232%22 height=%2232%22 fill=%22${encodeURIComponent(project.theme?.accent ?? '#2e5a88')}%22/></svg>" />
</head>
<body class="fit-${escapeHtml(project.stage.fit)} align-${escapeHtml(project.stage.align)}${options.preview ? ' preview' : ''}"${project.fichaSettings?.movable ? ` data-ficha-movable="true" data-ficha-project="${escapeHtml(project.id)}" data-ficha-page="${escapeHtml(page.id)}"` : ''} style="background:${escapeHtml(project.siteBackground ?? project.theme?.background ?? '#f7f1e5')}">
<main class="stage" style="--stage-w:${stage.width};--stage-h:${stage.height};background:${escapeHtml(pageBackground)}">
${heading}${elements}${project.fichaSettings?.movable && elements.includes('el-ficha') ? `<button class="ficha-reset" type="button" data-ficha-reset>${escapeHtml(project.locale === 'en' ? 'reset fichas' : 'reiniciar fichas')}</button>` : ''}
</main>
</body>
</html>`;
}

export function buildRedirectHtml(project, redirect) {
  const target = project.pages.find((page) => page.id === redirect.toPageId);
  if (!target) return '';
  const href = target.id === project.startPageId ? '../index.html' : `../${target.slug}/`;
  return `<!doctype html><html lang="${escapeHtml(project.locale)}" data-transition="${escapeHtml(target.transition ?? 'cut')}"><head><meta charset="utf-8"><title>Redirigiendo…</title><meta http-equiv="refresh" content="0;url=${escapeHtml(href)}"><link rel="canonical" href="${escapeHtml(href)}"></head><body><p><a href="${escapeHtml(href)}">Continuar</a></p></body></html>`;
}

export function sitemapXml(project) {
  const base = canonicalBase(project);
  if (!base) return '';
  const urls = project.pages
    .map((page) => canonicalPageUrl(base, page, project.startPageId))
    .map((url) => `  <url><loc>${escapeHtml(url)}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(project) {
  const base = canonicalBase(project);
  return `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}sitemap.xml\n` : ''}`;
}

export function buildSite(project, options = {}) {
  const opts = {
    assetHref,
    pageHref,
    ...options
  };
  const css = siteCss(project, {
    fontFaces: options.fontFaces ?? [],
    preview: Boolean(options.preview)
  });
  const pages = project.pages.map((page) => ({
    page,
    path: pagePath(project, page),
    html: buildPageHtml(project, page, {
      ...opts,
      inlineCss: options.inlineCss ? css : undefined
    })
  }));
  const redirects = (project.redirects ?? []).map((redirect) => ({
    redirect,
    path: `${redirect.from}/index.html`,
    html: buildRedirectHtml(project, redirect)
  }));
  const assets = usedAssets(project);
  const base = canonicalBase(project);
  const customDomain = project.publish?.customDomain;
  const files = [
    ...pages.map((page) => ({
      path: page.path,
      content: page.html,
      mime: 'text/html'
    })),
    ...redirects.map((item) => ({
      path: item.path,
      content: item.html,
      mime: 'text/html'
    })),
    { path: 'cajita.css', content: css, mime: 'text/css' },
    {
      path: 'cajita.js',
      content: `${AUDIO_PLAYER_SCRIPT}\n${FICHA_FILTER_SCRIPT}\n${FICHA_DETAIL_SCRIPT}\n${FICHA_FIGURE_SCRIPT}\n${COMPOSITION_SCRIPT}\n${project.fichaSettings?.movable ? `${FICHA_MOVE_SCRIPT}\n` : ''}`,
      mime: 'text/javascript'
    },
    { path: 'robots.txt', content: robotsTxt(project), mime: 'text/plain' },
    { path: '.nojekyll', content: '', mime: 'text/plain' },
    {
      path: '404.html',
      content: `<meta charset="utf-8"><title>No encontrado</title><p><a href="./">Volver al inicio</a></p>`,
      mime: 'text/html'
    }
  ];
  if (base) {
    files.push({
      path: 'sitemap.xml',
      content: sitemapXml(project),
      mime: 'application/xml'
    });
  }
  if (customDomain) {
    files.push({ path: 'CNAME', content: `${customDomain}\n`, mime: 'text/plain' });
  }
  return { css, pages, redirects, assets, files };
}

export function usedAssets(project) {
  const ids = new Set();
  for (const page of project.pages ?? []) {
    for (const element of page.elements ?? []) {
      if (element.assetId) ids.add(element.assetId);
      if (element.type === 'composition') {
        for (const frame of element.composition?.frames ?? []) {
          for (const child of frame.children ?? []) {
            if (child.assetId) ids.add(child.assetId);
          }
        }
      }
      if (element.type === 'fichaCollection') {
        for (const record of Object.values(project.fichas ?? {})) {
          if (record.assetId) ids.add(record.assetId);
          for (const assetId of record.assetIds ?? []) ids.add(assetId);
        }
      }
      if (element.type === 'ficha') {
        const record = project.fichas?.[element.fichaId];
        if (record?.assetId) ids.add(record.assetId);
        for (const assetId of record?.assetIds ?? []) ids.add(assetId);
      }
    }
  }
  const usedFontIds = new Set();
  for (const page of project.pages ?? []) {
    for (const element of page.elements ?? []) {
      if (element.type === 'text' && project.fonts?.[element.font]) {
        usedFontIds.add(element.font);
      }
    }
  }
  for (const font of Object.values(project.fonts ?? {})) {
    if (font.assetId && usedFontIds.has(font.id)) ids.add(font.assetId);
  }
  return [...ids]
    .map((id) => project.assets?.[id])
    .filter(Boolean)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function usedBuiltinFontIds(project) {
  const ids = new Set();
  for (const page of project.pages ?? []) {
    for (const element of page.elements ?? []) {
      if (element.type === 'text' && BUILTIN_FAMILIES[element.font])
        ids.add(element.font);
    }
    if (project.fichaStyle?.headingFont && BUILTIN_FAMILIES[project.fichaStyle.headingFont]) {
      ids.add(project.fichaStyle.headingFont);
    }
    if (project.fichaStyle?.bodyFont && BUILTIN_FAMILIES[project.fichaStyle.bodyFont]) {
      ids.add(project.fichaStyle.bodyFont);
    }
  }
  return [...ids];
}
