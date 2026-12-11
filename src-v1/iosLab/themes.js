// Themes of the iOS lab: each iteration's palette as drawn in Figma (light, or dark for 3 and 9) and its counterpart.
// The counterpart keeps the iteration's character (fonts, radii, accent, density) and swaps the neutrals and tints.
// map recolours the few colours the drawing code writes out by hand (tints, chart greys); gmap does the same for gradients.

const INTER = { family: 'Inter', r: 'Regular', m: 'Medium', s: 'Semi Bold' };
const GEIST = { family: 'Geist', r: 'Regular', m: 'Medium', s: 'SemiBold' };
const GEIST_MONO = { family: 'Geist Mono', r: 'Regular', m: 'Medium', s: 'Medium' };

// A neutral dark set, warm or cool, with the status colours tuned for a dark surface.
const DARK = {
  cool: { bg: '#0B0B0C', surface: '#151517', sunken: '#1E1E21', border: '#27272B', borderStrong: '#34343A', text: '#EDEDEF', text2: '#A1A1AA', text3: '#6C6C75', inv: '#EDEDEF', invText: '#0B0B0C' },
  warm: { bg: '#0F0E0C', surface: '#191714', sunken: '#22201C', border: '#2C2925', borderStrong: '#38342F', text: '#EFECE6', text2: '#A8A196', text3: '#716A60', inv: '#EFECE6', invText: '#0F0E0C' },
};
const STATUS_DARK = { pos: '#3DD68C', posBg: '#12291E', warn: '#F5A524', warnBg: '#2D2311', neg: '#FF6369', negBg: '#331618' };

function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
function toHex(rgb) { return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`; }
function mix(a, b, t) { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v * t + y[i] * (1 - t))); }
function lum(h) { const [r, g, b] = hex(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }

function darkOf(th, o = {}) {
  const base = DARK[o.warm ? 'warm' : 'cool'];
  const c = th.c;
  const accent = o.accent || (lum(c.accent) < 0.25 ? base.text : c.accent);
  const accentBg = o.accentBg || (accent === base.text ? base.sunken : mix(accent, base.surface, 0.2));
  return {
    ...th, dark: true,
    c: { ...base, accent, accentBg, ...STATUS_DARK, ...(o.c || {}) },
    map: o.map || {}, gmap: o.gmap || {},
    ...(o.extra || {}),
  };
}

// A light counterpart for the two iterations drawn dark (3 and 9).
function lightOf(th, o) {
  return { ...th, dark: false, c: { ...o.c }, map: o.map || {}, gmap: o.gmap || {}, ...(o.extra || {}) };
}

const T = {};

T[0] = { c: { bg: '#F6F6F7', surface: '#FFFFFF', sunken: '#F0F0F2', border: '#EBEBEE', borderStrong: '#DFDFE3', text: '#0B0B0D', text2: '#62626D', text3: '#9C9CA6', inv: '#111113', invText: '#FFFFFF', accent: '#5E5CE6', accentBg: '#EFEFFD', pos: '#15803D', posBg: '#E9F6EE', warn: '#B45309', warnBg: '#FCF2E3', neg: '#C81E1E', negBg: '#FCEBEB' },
  font: INTER, base: 15, small: 13, radius: 18, rowPad: 12, rowPx: 14, gap: 24, card: 'card', tile: 'outline', tab: 'pill', group: 'headline', iconBtn: 'outline', titleSize: 28 };
T[1] = { c: { bg: '#FCFCFC', surface: '#FFFFFF', sunken: '#F4F4F5', border: '#ECECEE', borderStrong: '#E0E0E3', text: '#111113', text2: '#6E6E76', text3: '#A1A1A8', inv: '#111113', invText: '#FFFFFF', accent: '#111113', accentBg: '#F4F4F5', pos: '#1A7F45', posBg: '#E8F5EC', warn: '#B4580A', warnBg: '#FCF1E4', neg: '#C62828', negBg: '#FBEAEA' },
  font: GEIST, mono: GEIST_MONO, base: 14, small: 12.5, radius: 12, rowPad: 9, rowPx: 12, gap: 20, card: 'card', tile: 'mono', tab: 'bar', group: 'label', iconBtn: 'plain', titleSize: 24 };
T[2] = { c: { bg: '#F7F7F8', surface: '#FFFFFF', sunken: '#F2F2F4', border: '#E9E9EC', borderStrong: '#DEDEE2', text: '#0F0F11', text2: '#62626B', text3: '#9D9DA6', inv: '#0F0F11', invText: '#FFFFFF', accent: '#E5484D', accentBg: '#FDECEC', pos: '#2F9E5B', posBg: '#E6F6EC', warn: '#E3852B', warnBg: '#FDF1E4', neg: '#E5484D', negBg: '#FDECEC' },
  font: INTER, mono: GEIST_MONO, base: 14.5, small: 12.5, radius: 14, rowPad: 11, rowPx: 14, gap: 22, card: 'card', tile: 'outline', tab: 'pill', group: 'headline', iconBtn: 'outline', titleSize: 26 };
T[3] = { dark: true, c: { bg: '#0A0A0B', surface: '#141416', sunken: '#1C1C1F', border: '#232326', borderStrong: '#2E2E33', text: '#EDEDEF', text2: '#9A9AA2', text3: '#64646B', inv: '#EDEDEF', invText: '#0A0A0B', accent: '#8B8BFA', accentBg: '#1F1F3B', pos: '#3DD68C', posBg: '#12291E', warn: '#F5A524', warnBg: '#2D2311', neg: '#FF6369', negBg: '#331618' },
  font: INTER, mono: GEIST_MONO, base: 14.5, small: 12.5, radius: 14, rowPad: 11, rowPx: 14, gap: 22, card: 'flat', tile: 'tint', tab: 'dock', dockBg: '#1C1C1F', dockOn: '#EDEDEF', dockOnFg: '#0A0A0B', dockOff: '#7A7A82', group: 'small', iconBtn: 'filled', titleSize: 26, monoNums: true, shadow: 'none' };
T[4] = { c: { bg: '#F4F4F5', surface: '#FFFFFF', sunken: '#F1F1F2', border: '#E6E6E8', borderStrong: '#DCDCDF', text: '#121214', text2: '#5F5F68', text3: '#9A9AA3', inv: '#121214', invText: '#FFFFFF', accent: '#30A46C', accentBg: '#E7F6EE', pos: '#30A46C', posBg: '#E7F6EE', warn: '#F76B15', warnBg: '#FEEFE5', neg: '#E5484D', negBg: '#FDECEC' },
  font: INTER, base: 14.5, small: 12.5, radius: 16, rowPad: 11, rowPx: 14, gap: 16, card: 'card', tile: 'outline', tab: 'pill', group: 'small', iconBtn: 'outline', titleSize: 26 };
T[5] = { c: { bg: '#FFFFFF', surface: '#FFFFFF', sunken: '#F6F6F7', border: '#E7E7EA', borderStrong: '#DCDCE0', text: '#141416', text2: '#606069', text3: '#9C9CA5', inv: '#141416', invText: '#FFFFFF', accent: '#3E63DD', accentBg: '#EDF2FE', pos: '#2B9A66', posBg: '#E6F6EE', warn: '#D9730D', warnBg: '#FCF0E4', neg: '#DC3E42', negBg: '#FDECEC' },
  font: INTER, base: 14, small: 12.5, radius: 12, rowPad: 10, rowPx: 14, gap: 20, card: 'flat', tile: 'outline', tab: 'bar', group: 'small', iconBtn: 'outline', titleSize: 26, shadow: 'none' };
T[6] = { c: { bg: '#FAFAF9', surface: '#FFFFFF', sunken: '#F5F5F4', border: '#EAEAE8', borderStrong: '#DEDEDB', text: '#1C1917', text2: '#67625E', text3: '#A29E99', inv: '#1C1917', invText: '#FFFFFF', accent: '#2F9E5B', accentBg: '#E7F5EC', pos: '#2F9E5B', posBg: '#E7F5EC', warn: '#D97706', warnBg: '#FDF3E1', neg: '#DC2626', negBg: '#FDECEC' },
  font: INTER, base: 14.5, small: 12.5, radius: 18, rowPad: 10, rowPx: 12, gap: 16, card: 'card', tile: 'plain', tab: 'dock', dockBg: '#1C1917', dockOn: '#FFFFFF', dockOnFg: '#1C1917', dockOff: '#8A847E', group: 'small', iconBtn: 'outline', titleSize: 26, btnR: 12 };
T[7] = { c: { bg: '#FFFFFF', surface: '#FFFFFF', sunken: '#F5F5F7', border: '#E8E8EC', borderStrong: '#DDDDE2', text: '#16161A', text2: '#64646E', text3: '#9E9EA8', inv: '#16161A', invText: '#FFFFFF', accent: '#6E56CF', accentBg: '#F1EEFC', pos: '#30A46C', posBg: '#E9F6EF', warn: '#D9730D', warnBg: '#FCF0E4', neg: '#E5484D', negBg: '#FDECEC' },
  font: INTER, base: 14, small: 12.5, radius: 14, rowPad: 11, rowPx: 14, gap: 18, card: 'flat', tile: 'outline', tab: 'bar', tabOn: '#6E56CF', group: 'headline', iconBtn: 'outline', titleSize: 26, shadow: 'soft' };
T[8] = { c: { bg: '#FFFFFF', surface: '#FFFFFF', sunken: '#F7F7F8', border: '#E6E6E9', borderStrong: '#D6D6DA', text: '#18181B', text2: '#5E5E66', text3: '#A0A0A8', inv: '#18181B', invText: '#FFFFFF', accent: '#0F7B6C', accentBg: '#E6F3F1', pos: '#0F7B6C', posBg: '#E6F3F1', warn: '#C2410C', warnBg: '#FDF0E7', neg: '#C81E1E', negBg: '#FCEBEB' },
  font: { family: 'IBM Plex Sans', r: 'Regular', m: 'Medium', s: 'SemiBold' }, mono: { family: 'IBM Plex Mono', r: 'Regular', m: 'Medium', s: 'Medium' }, base: 14, small: 12.5, radius: 0, gap: 16, padX: 0, card: 'none', tab: 'minimal', tabOn: '#0F7B6C', iconBtn: 'plain', titleSize: 24, shadow: 'none', btnR: 6 };
T[9] = { dark: true, c: { bg: '#0A0A0A', surface: '#121212', sunken: '#1A1A1A', border: '#232323', borderStrong: '#2E2E2E', text: '#F2F2F2', text2: '#A3A3A3', text3: '#666666', inv: '#F5D90A', invText: '#0A0A0A', accent: '#F5D90A', accentBg: '#2A2608', pos: '#4ADE80', posBg: '#0F2A1A', warn: '#FBBF24', warnBg: '#2B2108', neg: '#F87171', negBg: '#2E1212' },
  font: INTER, mono: { family: 'JetBrains Mono', r: 'Regular', m: 'Medium', s: 'Medium' }, base: 14, small: 12.5, radius: 14, rowPad: 10, rowPx: 12, gap: 18, card: 'flat', tile: 'plain', tab: 'dock', dockBg: '#161616', dockOn: '#F5D90A', dockOnFg: '#0A0A0A', dockOff: '#777777', group: 'small', iconBtn: 'filled', titleSize: 24, monoNums: true, shadow: 'none', accentText: '#0A0A0A' };
T[10] = { c: { bg: '#FBFBFB', surface: '#FFFFFF', sunken: '#F0F0F1', border: '#EBEBED', borderStrong: '#DFDFE2', text: '#1A1A1C', text2: '#66666E', text3: '#A3A3AB', inv: '#1A1A1C', invText: '#FFFFFF', accent: '#1A1A1C', accentBg: '#F0F0F1', pos: '#22863A', posBg: '#E9F5EC', warn: '#B45309', warnBg: '#FCF2E3', neg: '#CB2431', negBg: '#FCEBEC' },
  font: GEIST, mono: GEIST_MONO, base: 14.5, small: 12.5, radius: 12, rowPad: 8, rowPx: 10, gap: 18, card: 'none', tile: 'plain', tab: 'bar', group: 'label', iconBtn: 'plain', titleSize: 24, shadow: 'soft' };
T[11] = { c: { bg: '#F3F3F4', surface: '#FFFFFF', sunken: '#EBEBED', border: '#DADADE', borderStrong: '#CFCFD4', text: '#111113', text2: '#5C5C66', text3: '#9A9AA3', inv: '#111113', invText: '#FFFFFF', accent: '#8B5CF6', accentBg: '#F1EBFE', pos: '#16A34A', posBg: '#E8F6EC', warn: '#C2410C', warnBg: '#FDF0E7', neg: '#DC2626', negBg: '#FDECEC' },
  font: INTER, mono: { family: 'JetBrains Mono', r: 'Regular', m: 'Medium', s: 'Medium' }, base: 14, small: 12.5, radius: 10, gap: 22, tab: 'minimal', tabOn: '#8B5CF6', iconBtn: 'square', titleSize: 24, monoNums: true, btnR: 8 };
T[12] = { c: { bg: '#FFFFFF', surface: '#FFFFFF', sunken: '#F5F5F5', border: '#E8E8E8', borderStrong: '#DADADA', text: '#171717', text2: '#5F5F5F', text3: '#A1A1A1', inv: '#171717', invText: '#FFFFFF', accent: '#16A34A', accentBg: '#E9F7EE', pos: '#16A34A', posBg: '#E9F7EE', warn: '#D97706', warnBg: '#FDF3E1', neg: '#DC2626', negBg: '#FDECEC' },
  font: INTER, base: 14.5, small: 12.5, radius: 14, rowPad: 10, gap: 22, card: 'flat', tile: 'outline', tab: 'pill', iconBtn: 'outline', titleSize: 26, shadow: 'soft' };
T[13] = { c: { bg: '#FBFAF7', surface: '#FFFFFF', sunken: '#F2EFE9', border: '#E7E2DA', borderStrong: '#D9D3C9', text: '#1F1D1A', text2: '#6B665F', text3: '#A39E96', inv: '#1F1D1A', invText: '#FBFAF7', accent: '#B4532A', accentBg: '#F6E9E2', pos: '#3F7D4E', posBg: '#E8F1EA', warn: '#B26B12', warnBg: '#F7EEDF', neg: '#B4342A', negBg: '#F6E5E3' },
  font: INTER, disp: { family: 'Instrument Serif', r: 'Regular', m: 'Regular', s: 'Regular' }, base: 14.5, small: 12.5, radius: 0, rowPad: 12, rowPx: 0, gap: 28, padX: 20, card: 'none', tile: 'plain', tab: 'minimal', tabOn: '#B4532A', iconBtn: 'plain', titleSize: 40, titleW: 'r', dispLs: -1, shadow: 'none', btnR: 99 };
T[14] = { c: { bg: '#F6F6F6', surface: '#FFFFFF', sunken: '#F3F3F3', border: '#E8E8E8', borderStrong: '#DCDCDC', text: '#141414', text2: '#646464', text3: '#A0A0A0', inv: '#141414', invText: '#FFFFFF', accent: '#2563EB', accentBg: '#EBF1FE', pos: '#16A34A', posBg: '#E9F7EE', warn: '#D97706', warnBg: '#FDF3E1', neg: '#DC2626', negBg: '#FDECEC' },
  font: INTER, mono: GEIST_MONO, base: 14, small: 12.5, radius: 14, rowPad: 9, rowPx: 12, gap: 16, card: 'float', tile: 'mono', tab: 'dock', dockBg: '#FFFFFF', dockOn: '#141414', dockOnFg: '#FFFFFF', dockOff: '#9A9A9A', group: 'label', iconBtn: 'plain', titleSize: 24 };
T[15] = { c: { bg: '#F7F4EF', surface: '#FFFFFF', sunken: '#F1EDE6', border: '#ECE6DC', borderStrong: '#E0D8CC', text: '#24201B', text2: '#6F675D', text3: '#A69D91', inv: '#24201B', invText: '#FFFFFF', accent: '#FF6B4A', accentBg: '#FFEDE8', pos: '#2FA37A', posBg: '#E3F5EE', warn: '#E08A1E', warnBg: '#FDF2E0', neg: '#E5484D', negBg: '#FDECEC' },
  font: { family: 'DM Sans', r: 'Regular', m: 'Medium', s: 'SemiBold' }, base: 15, small: 13, radius: 22, rowPad: 11, rowPx: 16, gap: 20, card: 'card', tile: 'circle', tab: 'pill', group: 'headline', iconBtn: 'outline', titleSize: 28, btnR: 99 };

const CHART_GREY = { '#C9C9CE': '#3A3A41', '#C9C9CF': '#3A3A41', '#D4D4D8': '#3A3A41' };

// Counterparts. For 3 and 9 (drawn dark) the counterpart is light.
const ALT = {
  0: darkOf(T[0], { accentBg: '#22223F' }),
  1: darkOf(T[1], { map: { '#111113': '#2C2C31' } }),
  2: darkOf(T[2], { accent: '#FF6369', accentBg: '#331618' }),
  3: lightOf(T[3], { c: { bg: '#F7F7F8', surface: '#FFFFFF', sunken: '#F0F0F2', border: '#E6E6E9', borderStrong: '#DADADE', text: '#111113', text2: '#62626B', text3: '#9D9DA6', inv: '#111113', invText: '#FFFFFF', accent: '#5B5BD6', accentBg: '#EEEEFC', pos: '#18794E', posBg: '#E6F4EC', warn: '#B4580A', warnBg: '#FCF1E4', neg: '#CD2B31', negBg: '#FCEBEB' },
    extra: { dockBg: '#111113', dockOn: '#FFFFFF', dockOnFg: '#111113', dockOff: '#8A8A93', shadow: 'soft' } }),
  4: darkOf(T[4], { map: { ...CHART_GREY, '#CDEBD9': '#1F4733' } }),
  5: darkOf(T[5], { accent: '#7B93F0', map: { '#8DA4EF': '#4A63C4', '#C5D1F8': '#33457E', '#E3E9FC': '#232C4D', ...CHART_GREY } }),
  6: darkOf(T[6], { warm: true, extra: { dockBg: '#2A2722', dockOn: '#EFECE6', dockOnFg: '#0F0E0C', dockOff: '#8A847E' }, map: { '#1C1917': '#3A3631', '#A29E99': '#6F6962' }, gmap: { '#FFFFFF': '#191714', '#FFF4E6': '#2A2218' } }),
  7: darkOf(T[7], { accent: '#9E8CFC', extra: { tabOn: '#9E8CFC' }, map: { '#DCD5F7': '#3D3470' } }),
  8: darkOf(T[8], { accent: '#2FB8A4', extra: { tabOn: '#2FB8A4' }, c: { pos: '#2FB8A4', posBg: '#10302B' } }),
  9: lightOf(T[9], { c: { bg: '#F7F7F5', surface: '#FFFFFF', sunken: '#F0F0ED', border: '#E4E4E0', borderStrong: '#D6D6D0', text: '#111111', text2: '#5E5E5A', text3: '#9A9A94', inv: '#111111', invText: '#FFFFFF', accent: '#E8C800', accentBg: '#FBF5CC', pos: '#15803D', posBg: '#E6F4EC', warn: '#B45309', warnBg: '#FCF1E4', neg: '#C62828', negBg: '#FBEAEA' },
    extra: { dockBg: '#111111', dockOn: '#F5D90A', dockOnFg: '#0A0A0A', dockOff: '#8A8A84', shadow: 'soft', accentText: '#0A0A0A' },
    map: { '#141414': '#FFFFFF', '#2A2A2A': '#DEDED8', '#333333': '#DEDED8' } }),
  10: darkOf(T[10], { map: { '#1A1A1C': '#2C2C31', '#A3A3AB': '#6C6C75' } }),
  11: darkOf(T[11], { accent: '#A78BFA', extra: { tabOn: '#A78BFA' }, map: { '#111113': '#2C2C31' } }),
  12: darkOf(T[12], { accent: '#3DD68C', accentBg: '#12291E' }),
  13: darkOf(T[13], { warm: true, accent: '#E07A52', extra: { tabOn: '#E07A52' }, c: { pos: '#7BC08B', posBg: '#1C2A1F', warn: '#E0A54A', neg: '#E77A6F' } }),
  14: darkOf(T[14], { accent: '#5B8DEF', extra: { dockBg: '#1E1E21', dockOn: '#EDEDEF', dockOnFg: '#0B0B0C', dockOff: '#7A7A82' }, map: { '#141414': '#2C2C31' } }),
  15: darkOf(T[15], { warm: true, accent: '#FF7A5C',
    map: { '#FFE9E3': '#3A2420', '#FDF0DC': '#352A1A', '#E1F4EC': '#18312A', '#ECEEFF': '#22264A', '#FBE8F3': '#3A2232', '#E2F3FC': '#183040', '#CFC7BB': '#4A4540' },
    gmap: { '#FFE3D9': '#3A221B', '#FFF2DF': '#2E2618', '#ECEEFF': '#22264A', '#FBE8F3': '#3A2232' } }),
};

// The theme of an iteration in a mode: 'light' or 'dark'.
export function themeFor(id, mode) {
  const own = T[id];
  const ownDark = !!own.dark;
  return (mode === 'dark') === ownDark ? own : ALT[id];
}
