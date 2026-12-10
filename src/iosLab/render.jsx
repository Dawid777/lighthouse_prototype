import React from 'react';
import { ICONS } from './icons.js';

// Turns the node tree from shim.js into HTML: auto layout becomes flexbox, FILL / HUG / FIXED become flex and widths,
// strokes are drawn on an overlay above the children (as Figma draws them), text ranges become spans.

const rgba = (c, o = 1) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${+((c.a ?? 1) * o).toFixed(3)})`;
function paint(p) {
  if (!p || p.visible === false) return null;
  if (p.type === 'SOLID') return rgba(p.color, p.opacity ?? 1);
  if (p.type === 'GRADIENT_LINEAR') {
    const t = p.gradientTransform; const ang = t && t[0][0] === 0 ? 180 : 127;
    return `linear-gradient(${ang}deg, ${p.gradientStops.map((s) => `${rgba(s.color)} ${s.position * 100}%`).join(', ')})`;
  }
  return null;
}
const WEIGHT = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, 'Semi Bold': 600, SemiBold: 600, Semibold: 600, Bold: 700 };
function fontCss(fn) {
  const st = fn?.style || 'Regular';
  const italic = /Italic/.test(st);
  const base = st.replace(/ ?Italic/, '') || 'Regular';
  return { fontFamily: `"${fn?.family || 'Inter'}", Inter, system-ui, sans-serif`, fontWeight: WEIGHT[base] || 400, fontStyle: italic ? 'italic' : 'normal' };
}
const JUSTIFY = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between' };
const ALIGN = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', BASELINE: 'baseline' };

function sizeStyle(n, parent) {
  const s = {};
  const pl = parent && parent.layoutMode && parent.layoutMode !== 'NONE' ? parent.layoutMode : null;
  const abs = parent && (!pl || n.layoutPositioning === 'ABSOLUTE');
  if (abs) { s.position = 'absolute'; s.left = n.x; s.top = n.y; s.width = n._w; s.height = n._h; return s; }
  s.position = 'relative'; s.flexShrink = 0; s.boxSizing = 'border-box';
  if (n.wMode === 'FIXED') s.width = n._w;
  if (n.hMode === 'FIXED') s.height = n._h;
  if (pl === 'HORIZONTAL') {
    if (n.wMode === 'FILL' || n.layoutGrow === 1) { s.flex = '1 1 0'; s.minWidth = 0; delete s.width; }
    if (n.hMode === 'FILL') { s.alignSelf = 'stretch'; delete s.height; }
  } else if (pl === 'VERTICAL') {
    if (n.wMode === 'FILL') { s.alignSelf = 'stretch'; delete s.width; }
    if (n.hMode === 'FILL' || n.layoutGrow === 1) { s.flex = '1 1 0'; s.minHeight = 0; delete s.height; }
  } else {
    if (n.wMode === 'FILL') s.width = '100%';
  }
  return s;
}

function strokeOverlay(n) {
  if (!n.strokes?.length) return null;
  const col = paint(n.strokes[0]); if (!col) return null;
  const radius = n.type === 'ELLIPSE' ? '50%' : n.cornerRadius;
  const base = { position: 'absolute', inset: 0, borderRadius: radius, pointerEvents: 'none' };
  if (n.dashPattern?.length) return <span aria-hidden="true" style={{ ...base, border: `${n.strokeWeight}px dashed ${col}` }} />;
  const sides = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'].map((k) => n[k]);
  let shadow;
  if (sides.some((v) => v !== undefined)) {
    const [t = n.strokeWeight, r = n.strokeWeight, b = n.strokeWeight, l = n.strokeWeight] = sides;
    shadow = [t && `inset 0 ${t}px 0 0 ${col}`, r && `inset -${r}px 0 0 0 ${col}`, b && `inset 0 -${b}px 0 0 ${col}`, l && `inset ${l}px 0 0 0 ${col}`].filter(Boolean).join(', ');
  } else if (n.strokeAlign === 'OUTSIDE') shadow = `0 0 0 ${n.strokeWeight}px ${col}`;
  else if (n.strokeAlign === 'CENTER') shadow = `inset 0 0 0 ${n.strokeWeight / 2}px ${col}, 0 0 0 ${n.strokeWeight / 2}px ${col}`;
  else shadow = `inset 0 0 0 ${n.strokeWeight}px ${col}`;
  return <span aria-hidden="true" style={{ ...base, boxShadow: shadow }} />;
}

function effectStyle(n, s) {
  const sh = []; let blur = null;
  (n.effects || []).forEach((e) => {
    if (e.visible === false) return;
    if (e.type === 'DROP_SHADOW') sh.push(`${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread || 0}px ${rgba(e.color)}`);
    if (e.type === 'INNER_SHADOW') sh.push(`inset ${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread || 0}px ${rgba(e.color)}`);
    if (e.type === 'LAYER_BLUR') blur = e.radius / 2;
  });
  if (sh.length) s.boxShadow = sh.join(', ');
  if (blur) s.filter = `blur(${blur}px)`;
}

function textRuns(n) {
  const text = n.characters;
  if (!n.runs.length) return text;
  const cuts = new Set([0, text.length]); n.runs.forEach((r) => { cuts.add(r.a); cuts.add(r.b); });
  const pts = [...cuts].filter((v) => v >= 0 && v <= text.length).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]; if (a === b) continue;
    const st = {};
    n.runs.forEach((r) => { if (r.a <= a && r.b >= b) {
      if (r.fills) st.color = paint(r.fills[0]);
      if (r.fontSize) st.fontSize = r.fontSize;
      if (r.fontName) Object.assign(st, fontCss(r.fontName));
    } });
    out.push(<span key={i} style={st}>{text.slice(a, b)}</span>);
  }
  return out;
}

export function renderNode(n, parent, ctx, key) {
  if (!n || n.visible === false) return null;
  const s = sizeStyle(n, parent);
  if (n.opacity !== 1) s.opacity = n.opacity;
  if (n.rotation) s.transform = `rotate(${-n.rotation}deg)`;

  if (n.type === 'TEXT') {
    const f = n.fills?.[0];
    Object.assign(s, fontCss(n.fontName), {
      fontSize: n.fontSize, color: f ? paint(f) : 'inherit', margin: 0,
      lineHeight: n.lineHeight?.unit === 'PIXELS' ? `${n.lineHeight.value}px` : 'normal',
      letterSpacing: n.letterSpacing?.unit === 'PERCENT' ? `${n.letterSpacing.value / 100}em` : undefined,
      textTransform: n.textCase === 'UPPER' ? 'uppercase' : undefined,
      textAlign: (n.textAlignHorizontal || 'LEFT').toLowerCase(),
      textDecoration: n.textDecoration === 'STRIKETHROUGH' ? 'line-through' : undefined,
      whiteSpace: n.textAutoResize === 'WIDTH_AND_HEIGHT' ? 'pre' : 'pre-wrap',
      fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum"',
    });
    if (n.textTruncation === 'ENDING') {
      Object.assign(s, { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'pre', minWidth: 0, maxWidth: '100%' });
      if (parent?.layoutMode === 'HORIZONTAL') s.flexShrink = 1;
    }
    if (s.height && n.textAutoResize !== 'NONE') delete s.height;
    return <span key={key} data-name={n.name} style={{ display: 'block', ...s }}>{textRuns(n)}</span>;
  }

  if (n.type === 'SVG') {
    const svg = n.svg.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1 width="100%"').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1 height="100%"');
    return <span key={key} aria-hidden="true" data-name={n.name} style={{ display: 'block', ...s, width: s.width ?? n._w, height: s.height ?? n._h, lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: svg }} />;
  }

  if (n.type === 'INSTANCE' && n.kind === 'icon') {
    const v = n.children[0]; const col = v?.strokes?.[0] ? paint(v.strokes[0]) : 'currentColor';
    const html = `<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${ICONS[n.icon] || ''}</svg>`;
    return <span key={key} aria-hidden="true" data-name={n.name} style={{ display: 'block', ...s, width: s.width ?? n._w, height: s.height ?? n._h, lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  if (n.type === 'INSTANCE' && n.kind === 'statusbar') {
    return <StatusBar key={key} dark={n.props?.colorScheme === 'dark'} bg={ctx.bg} />;
  }

  // Frames, rectangles, ellipses.
  const fill = n.fills?.find((p) => p.visible !== false);
  if (fill) s.background = paint(fill);
  s.borderRadius = n.type === 'ELLIPSE' ? '50%' : n.cornerRadius || undefined;
  effectStyle(n, s);
  if (n.clipsContent) s.overflow = 'hidden';
  if (n.scrollX) Object.assign(s, { overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', marginRight: -16, paddingRight: 16 });
  const auto = n.layoutMode && n.layoutMode !== 'NONE';
  if (auto) {
    Object.assign(s, {
      display: 'flex', flexDirection: n.layoutMode === 'VERTICAL' ? 'column' : 'row',
      gap: n.layoutWrap === 'WRAP' ? `${n.counterAxisSpacing}px ${n.itemSpacing}px` : n.itemSpacing,
      padding: `${n.paddingTop}px ${n.paddingRight}px ${n.paddingBottom}px ${n.paddingLeft}px`,
      justifyContent: JUSTIFY[n.primaryAxisAlignItems] || 'flex-start', alignItems: ALIGN[n.counterAxisAlignItems] || 'flex-start',
      flexWrap: n.layoutWrap === 'WRAP' ? 'wrap' : 'nowrap',
    });
    if (n.wMode === 'HUG' && !s.flex && s.alignSelf !== 'stretch') s.width = 'max-content';
  }
  const kids = n.children.map((c, i) => renderNode(c, n, ctx, i));
  const over = strokeOverlay(n);
  if (n.tabTarget && ctx.onTab) {
    const on = n.tabTarget === ctx.tab;
    return (
      <button key={key} type="button" className="il-tab" aria-label={n.tabTarget} aria-current={on ? 'page' : undefined}
        onClick={() => ctx.onTab(n.tabTarget)} style={{ ...s, border: 0, font: 'inherit', cursor: 'pointer' }}>
        {kids}{over}
      </button>
    );
  }
  return <div key={key} data-name={n.name} style={s}>{kids}{over}</div>;
}

// iOS status bar: 9:41, the Dynamic Island and the signal, Wi-Fi and battery glyphs. Sticks to the top while the screen scrolls.
export function StatusBar({ dark, bg }) {
  const fg = dark ? '#FFFFFF' : '#000000';
  return (
    <div className="il-status" style={{ background: bg, color: fg }} aria-hidden="true">
      <span className="il-status-time">9:41</span>
      <span className="il-island" />
      <span className="il-status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill={fg}><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill={fg}><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3C13.3 1.5 10.8.4 8 .4S2.7 1.5.8 3.3L2 4.6c1.6-1.5 3.7-2.4 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3C11.4 4.7 9.8 4 8 4s-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.5c.5 0 1 .2 1.4.5L8 11.4 6.6 9.8c.4-.3.9-.5 1.4-.5Z" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke={fg} strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2" fill={fg} /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill={fg} fillOpacity=".5" /></svg>
      </span>
    </div>
  );
}
