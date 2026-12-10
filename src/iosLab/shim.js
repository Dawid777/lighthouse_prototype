// A small stand-in for the Figma Plugin API, enough for the iOS lab drawing code (lib.js and iterations.js) that built the
// screens on the Figma page 🧪 iOS Lab. It records a tree of nodes with the same properties (auto layout, sizing, fills,
// strokes, effects, text ranges); render.jsx turns that tree into HTML and CSS. Sizes it cannot know before layout (the
// width of hugging text, for example) are estimated, which only matters for the few nodes placed with x and y.

let uid = 0;
const sizingOf = (mode) => (mode === 'AUTO' ? 'HUG' : 'FIXED');

class Node {
  constructor(type) {
    this.type = type; this.id = `n${++uid}`; this.name = type; this.children = []; this.parent = null;
    this.fills = []; this.strokes = []; this.effects = []; this.opacity = 1; this.rotation = 0; this.visible = true;
    this.x = 0; this.y = 0; this._w = 100; this._h = 100; this.wMode = 'FIXED'; this.hMode = 'FIXED';
    this.cornerRadius = 0; this.clipsContent = false; this.strokeWeight = 1; this.strokeAlign = 'INSIDE'; this.dashPattern = [];
    this.layoutMode = 'NONE'; this.itemSpacing = 0; this.counterAxisSpacing = 0; this.layoutWrap = 'NO_WRAP';
    this.paddingLeft = 0; this.paddingRight = 0; this.paddingTop = 0; this.paddingBottom = 0;
    this.primaryAxisAlignItems = 'MIN'; this.counterAxisAlignItems = 'MIN'; this.layoutPositioning = 'AUTO'; this.layoutGrow = 0;
    this.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  appendChild(c) { if (c.parent) c.parent._rm(c); c.parent = this; this.children.push(c); return c; }
  insertChild(i, c) { if (c.parent) c.parent._rm(c); c.parent = this; this.children.splice(i, 0, c); return c; }
  _rm(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
  remove() { if (this.parent) this.parent._rm(this); }
  set(p) { Object.assign(this, p); return this; }
  // Sizing: the same model as Figma. resize() fixes both sides; the axis sizing modes and layoutSizing* change them.
  resize(w, h) {
    this._w = w; this._h = h; this.wMode = 'FIXED'; this.hMode = 'FIXED';
    if (this.type === 'TEXT') this.textAutoResize = 'NONE';
  }
  resizeWithoutConstraints(w, h) { this.resize(w, h); }
  get primaryAxisSizingMode() { return (this.layoutMode === 'VERTICAL' ? this.hMode : this.wMode) === 'HUG' ? 'AUTO' : 'FIXED'; }
  set primaryAxisSizingMode(m) { if (this.layoutMode === 'VERTICAL') this.hMode = sizingOf(m); else this.wMode = sizingOf(m); }
  get counterAxisSizingMode() { return (this.layoutMode === 'VERTICAL' ? this.wMode : this.hMode) === 'HUG' ? 'AUTO' : 'FIXED'; }
  set counterAxisSizingMode(m) { if (this.layoutMode === 'VERTICAL') this.wMode = sizingOf(m); else this.hMode = sizingOf(m); }
  get layoutSizingHorizontal() { return this.wMode; }
  set layoutSizingHorizontal(v) {
    this.wMode = v;
    if (this.type === 'TEXT' && v !== 'HUG' && this.textAutoResize === 'WIDTH_AND_HEIGHT') this.textAutoResize = 'HEIGHT';
    if (this.type === 'TEXT' && v === 'HUG') this.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  get layoutSizingVertical() { return this.hMode; }
  set layoutSizingVertical(v) { this.hMode = v; }
  // Estimated size, for the code that reads width or height before layout.
  get width() { return this.wMode === 'FIXED' ? this._w : this._est().w; }
  get height() { return this.hMode === 'FIXED' ? this._h : this._est().h; }
  _est() {
    if (this.type === 'TEXT') {
      const size = this.fontSize || 15; const lh = this.lineHeight?.value || Math.round(size * 1.3);
      return { w: Math.ceil(String(this.characters).length * size * 0.56), h: lh };
    }
    if (this.layoutMode === 'NONE') return { w: this._w, h: this._h };
    const kids = this.children.filter((c) => c.visible && c.layoutPositioning !== 'ABSOLUTE');
    const ws = kids.map((c) => c.width), hs = kids.map((c) => c.height);
    const gap = this.itemSpacing * Math.max(0, kids.length - 1);
    const px = this.paddingLeft + this.paddingRight, py = this.paddingTop + this.paddingBottom;
    if (this.layoutMode === 'HORIZONTAL') return { w: ws.reduce((a, b) => a + b, 0) + gap + px, h: Math.max(0, ...hs) + py };
    return { w: Math.max(0, ...ws) + px, h: hs.reduce((a, b) => a + b, 0) + gap + py };
  }
  findAll(fn) { const out = []; const walk = (n) => n.children.forEach((c) => { if (!fn || fn(c)) out.push(c); walk(c); }); walk(this); return out; }
  findOne(fn) { return this.findAll(fn)[0] || null; }
  findAllWithCriteria({ types }) { return this.findAll((n) => types.includes(n.type)); }
  setProperties(p) { this.props = { ...(this.props || {}), ...p }; }
}

class Text extends Node {
  constructor() {
    super('TEXT'); this.wMode = 'HUG'; this.hMode = 'HUG'; this._chars = ''; this.runs = [];
    this.fontName = { family: 'Inter', style: 'Regular' }; this.fontSize = 12; this.textCase = 'ORIGINAL'; this.textAlignHorizontal = 'LEFT';
    this.textDecoration = 'NONE'; this.textTruncation = 'DISABLED'; this.maxLines = null; this.lineHeight = { unit: 'AUTO' }; this.letterSpacing = { unit: 'PERCENT', value: 0 };
  }
  get characters() { return this._chars; }
  set characters(s) { this._chars = String(s); this.runs = []; }
  // Range styles are kept as a list and applied on top of the node's own style, in order.
  setRangeFills(a, b, fills) { this.runs.push({ a, b, fills }); }
  setRangeFontSize(a, b, fontSize) { this.runs.push({ a, b, fontSize }); }
  setRangeFontName(a, b, fontName) { this.runs.push({ a, b, fontName }); }
  async setTextStyleIdAsync() {}
}

class Instance extends Node {
  constructor(kind, data) {
    super('INSTANCE'); this.kind = kind; Object.assign(this, data);
    if (kind === 'icon') {
      this.resize(20, 20);
      const v = new Node('VECTOR'); v.name = 'Vector'; v.strokes = [{ type: 'SOLID', color: { r: 0.04, g: 0.04, b: 0.05 } }];
      this.appendChild(v);
    }
  }
}

class Component {
  constructor(kind, data) { this.kind = kind; this.data = data; }
  createInstance() {
    const i = new Instance(this.kind, { ...this.data });
    if (this.kind === 'statusbar') { i.name = 'StatusBar'; i.resize(390, 54); }
    if (this.kind === 'homeindicator') { i.name = 'HomeIndicator'; i.resize(390, 34); }
    return i;
  }
}

function frame() { const f = new Node('FRAME'); f.name = 'Frame'; f.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }]; return f; }

export function makeFigma(iconNames) {
  const icons = {};
  const byId = {};
  iconNames.forEach((n) => { icons[n] = new Component('icon', { icon: n }); byId[`icon:${n}`] = icons[n]; });
  return {
    createFrame: frame,
    createAutoLayout(dir, props) {
      if (typeof dir === 'object') { props = dir; dir = 'HORIZONTAL'; }
      const f = new Node('FRAME'); f.name = 'Frame'; f.layoutMode = dir || 'HORIZONTAL'; f.wMode = 'HUG'; f.hMode = 'HUG';
      if (props) Object.assign(f, props);
      return f;
    },
    createText: () => new Text(),
    createRectangle() { const r = new Node('RECTANGLE'); r.name = 'Rectangle'; r.fills = [{ type: 'SOLID', color: { r: 0.85, g: 0.85, b: 0.85 } }]; return r; },
    createEllipse() { const e = new Node('ELLIPSE'); e.name = 'Ellipse'; e.fills = [{ type: 'SOLID', color: { r: 0.85, g: 0.85, b: 0.85 } }]; return e; },
    createNodeFromSvg(svg) {
      const n = new Node('SVG'); n.name = 'svg'; n.svg = svg; n.fills = [];
      const w = /width="([\d.]+)"/.exec(svg), h = /height="([\d.]+)"/.exec(svg);
      n._w = w ? +w[1] : 24; n._h = h ? +h[1] : 24; return n;
    },
    async getNodeByIdAsync(id) { return byId[id] || null; },
    async importComponentByKeyAsync(key) {
      return key === 'statusbar' ? new Component('statusbar', {}) : new Component('homeindicator', {});
    },
    async loadFontAsync() {},
    icons,
  };
}
