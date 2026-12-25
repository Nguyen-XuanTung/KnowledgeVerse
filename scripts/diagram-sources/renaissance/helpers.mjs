export { writeFileSync } from "node:fs";
import { fileURLToPath } from 'node:url';
// Writes into public/media/diagrams of this repository. Set KV_DIAGRAM_OUT to a folder (ending in /) to write elsewhere, for example to compare with the published files.
export const OUT = process.env.KV_DIAGRAM_OUT || fileURLToPath(new URL('../../../public/media/diagrams/', import.meta.url));
export const F = "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif";
export const head = (w, h, title) => `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">\n  <title>${title}</title>\n  <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#475569"/></marker></defs>\n  <rect x="0" y="0" width="${w}" height="${h}" rx="12" fill="#FAF9F6" stroke="#E4E2DA" stroke-width="2"/>\n  <g font-family="${F}">\n`;
export const tail = `  </g>\n</svg>\n`;
export const T = (x, y, txt, o = {}) => `<text x="${x}" y="${y}"${o.a ? ` text-anchor="${o.a}"` : ''} font-size="${o.s || 13}"${o.w ? ` font-weight="${o.w}"` : ''}${o.i ? ' font-style="italic"' : ''} fill="${o.c || '#161B26'}">${txt}</text>`;
export const lines = (x, y, arr, o = {}, dy = 17) => arr.map((l, i) => T(x, y + i * dy, l, o)).join('');
export const TEAL = '#0F4C5C', AMB = '#B45309', INK = '#161B26', SL = '#475569', LAMB = '#FDECD3', GR = '#EEF1F4', MUTE = '#94A3B8', SUN = '#F59E0B';
export const R = (x, y, w, h, fill, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 10}" fill="${fill}"${o.st ? ` stroke="${o.st}"` : ''}/>`;
export const L = (x1, y1, x2, y2, c = SL, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${o.w || 1.5}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.m ? ' marker-end="url(#ar)"' : ''}/>`;
export const C = (x, y, r, fill, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${o.st ? ` stroke="${o.st}" stroke-width="${o.sw || 1.5}"` : ''}/>`;
export const rad = (d) => (d * Math.PI) / 180;
export const RED='#B91C1C', LRED='#FBE4E4', LTEAL='#DDEEEF', GRN='#3F6212', LGRN='#ECF3DC', BLUE='#1D4ED8', LBLUE='#E3EBFB';
export const box = (x, y, w, h, bg, title, tc, body, o = {}) => R(x, y, w, h, bg, { rx: 10, st: o.st }) + (title ? T(x + 12, y + 24, title, { s: o.ts || 13.5, w: 700, c: tc }) : '') + lines(x + 12, y + (title ? 46 : 24), body, { s: o.bs || 12.5, c: INK }, o.dy || 17);
export const arc = (cx, cy, r, a0, a1, c, o = {}) => { const p0 = [cx + r * Math.cos(rad(a0)), cy + r * Math.sin(rad(a0))], p1 = [cx + r * Math.cos(rad(a1)), cy + r * Math.sin(rad(a1))]; const large = Math.abs(a1 - a0) > 180 ? 1 : 0; const sweep = a1 > a0 ? 1 : 0; return `<path d="M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" fill="none" stroke="${c}" stroke-width="${o.w || 2}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.m ? ' marker-end="url(#ar)"' : ''}/>`; };
export const P = (d, c, o = {}) => `<path d="${d}" fill="${o.f || 'none'}" stroke="${c}" stroke-width="${o.w || 2}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.m ? ' marker-end="url(#ar)"' : ''}/>`;
export const A = (x1, y1, x2, y2, c, w = 2.4) => { // arrow with own coloured head
  const ang = Math.atan2(y2 - y1, x2 - x1), h = 9;
  const a1 = [x2 - h * Math.cos(ang - 0.45), y2 - h * Math.sin(ang - 0.45)], a2 = [x2 - h * Math.cos(ang + 0.45), y2 - h * Math.sin(ang + 0.45)];
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M ${x2} ${y2} L ${a1[0].toFixed(1)} ${a1[1].toFixed(1)} L ${a2[0].toFixed(1)} ${a2[1].toFixed(1)} z" fill="${c}"/>`;
};
export const S1 = '#257de0', S2 = '#f47230';
export const LS1 = '#E3EEFB', LS2 = '#FDE7DC', GREY = '#94A3B8';
export const bar = (x0, y, w, h, c) => `<path d="M ${x0} ${y} H ${(x0 + w - 4).toFixed(1)} Q ${(x0 + w).toFixed(1)} ${y} ${(x0 + w).toFixed(1)} ${y + 4} V ${y + h - 4} Q ${(x0 + w).toFixed(1)} ${y + h} ${(x0 + w - 4).toFixed(1)} ${y + h} H ${x0} Z" fill="${c}"/>`;
export const SRC = { s: 11.2, c: SL };
export const vn = (n, d = 0) => { const s = n.toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return s.join(','); };
export const LGREY = '#E2E8F0';
