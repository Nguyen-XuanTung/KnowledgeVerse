// node coast-measure.mjs <neDir> <out.json>
// Measures the coast of the island of Great Britain in Natural Earth land polygons
// (public domain) with a divider ("ruler") of several lengths, Richardson style.
import fs from 'node:fs';
import path from 'node:path';

const [neDir, outFile] = process.argv.slice(2);
const R = 6371.0088; // mean Earth radius, km

const toVec = ([lon, lat]) => {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return [R * Math.cos(la) * Math.cos(lo), R * Math.cos(la) * Math.sin(lo), R * Math.sin(la)];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.sqrt(dot(a, a));
const lerp = (a, b, s) => [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])];
const toLonLat = (v) => {
  const r = len(v);
  return [(Math.atan2(v[1], v[0]) * 180) / Math.PI, (Math.asin(v[2] / r) * 180) / Math.PI];
};

// point-in-polygon on lon/lat (ray casting), good enough to pick the island
const inRing = (pt, ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

const findGB = (gj) => {
  const probe = [-1.5, 53.0]; // near Sheffield, inland England
  for (const f of gj.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const p of polys) if (inRing(probe, p[0])) return p[0];
  }
  throw new Error('GB not found');
};

const perimeter = (ring) => {
  let s = 0;
  for (let i = 1; i < ring.length; i++) s += len(sub(toVec(ring[i]), toVec(ring[i - 1])));
  return s;
};

// rotate the closed ring so it starts at the vertex nearest to a fixed start point
const rotateTo = (ring, start) => {
  const pts = ring.slice(0, -1);
  const sv = toVec(start);
  let best = 0, bd = Infinity;
  pts.forEach((p, i) => { const d = len(sub(toVec(p), sv)); if (d < bd) { bd = d; best = i; } });
  const r = pts.slice(best).concat(pts.slice(0, best));
  r.push(r[0]);
  return r;
};

// Richardson's divider walk: fixed chord length r, always the first crossing further along the line
const divider = (ring, r) => {
  const V = ring.map(toVec);
  let p = V[0], seg = 0, s0 = 0, steps = 0;
  const marks = [toLonLat(p)];
  while (true) {
    let found = false;
    for (let i = seg; i < V.length - 1; i++) {
      const a = V[i], b = V[i + 1], d = sub(b, a), f = sub(a, p);
      const A = dot(d, d), B = 2 * dot(f, d), C = dot(f, f) - r * r;
      const disc = B * B - 4 * A * C;
      if (A === 0 || disc < 0) continue;
      const sq = Math.sqrt(disc);
      const roots = [(-B - sq) / (2 * A), (-B + sq) / (2 * A)].filter((s) => s >= (i === seg ? s0 + 1e-12 : 0) && s <= 1).sort((x, y) => x - y);
      if (roots.length) { p = lerp(a, b, roots[0]); seg = i; s0 = roots[0]; steps++; marks.push(toLonLat(p)); found = true; break; }
    }
    if (!found) break;
  }
  const rest = len(sub(V[V.length - 1], p)); // last partial step back to the start
  marks.push(ring[ring.length - 1]);
  return { r, steps, rest, length: steps * r + rest, marks };
};

const out = { source: 'Natural Earth land polygons (public domain), island of Great Britain', start: 'Land’s End', scales: {}, rulers: [] };
const START = [-5.714, 50.066]; // Land's End
for (const sc of ['110m', '50m', '10m']) {
  const gj = JSON.parse(fs.readFileSync(path.join(neDir, `ne_${sc}_land.geojson`), 'utf8'));
  const ring = rotateTo(findGB(gj), START);
  out.scales[sc] = { vertices: ring.length - 1, perimeterKm: +perimeter(ring).toFixed(1) };
  if (sc === '10m') {
    for (const r of [200, 100, 50, 25, 12.5, 6.25, 3.125, 1.5625]) {
      const d = divider(ring, r);
      out.rulers.push({ rKm: r, steps: d.steps, lengthKm: +d.length.toFixed(1), marks: r >= 25 ? d.marks.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]) : undefined });
    }
    out.outline10m = ring.filter((_, i) => i % 3 === 0).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]);
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.scales));
for (const x of out.rulers) console.log(x.rKm, 'km ruler:', x.steps, 'steps ->', x.lengthKm, 'km');
