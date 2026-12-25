// node coast-svgs.mjs data/coast-gb.json (from the repo root: scripts/diagram-sources/renaissance/data/coast-gb.json)
import fs from 'node:fs';
import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, vn } from './helpers.mjs';

const gb = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const LAND = '#E4EDDD', LAND_ST = '#7F9873';

// 1. Map: the island of Great Britain walked with a 200 km and a 25 km ruler
{
  const W = 760, H = 744;
  const r200 = gb.rulers.find((r) => r.rKm === 200), r25 = gb.rulers.find((r) => r.rKm === 25), r156 = gb.rulers.find((r) => r.rKm === 1.5625);
  let s = head(W, H, `Hai bản đồ đảo Anh (Great Britain) đặt cạnh nhau, vẽ từ dữ liệu bờ biển Natural Earth tỉ lệ 1:10 triệu. Trên mỗi bản đồ, một đường gấp khúc màu cam đi vòng quanh đảo bằng những bước compa dài bằng nhau, bắt đầu từ mũi Land’s End ở tây nam. Bên trái, thước dài 200 km: 12 bước và một đoạn lẻ, đường gấp khúc cắt qua mọi vịnh và bán đảo, tổng cộng ${vn(r200.lengthKm)} km. Bên phải, thước dài 25 km: ${r25.steps} bước, đường gấp khúc ôm sát bờ hơn, tổng cộng ${vn(r25.lengthKm)} km. Dòng chữ dưới cùng: với thước 1,56 km, cùng dữ liệu ấy cho ${vn(r156.lengthKm)} km; Cơ quan Bản đồ Anh (Ordnance Survey) đo trên bản đồ chi tiết hơn nhiều, được 17.819 km cho riêng đảo chính.`);
  s += T(28, 42, 'Cùng một hòn đảo, hai cây thước, hai con số', { s: 21, w: 700 });
  s += T(28, 66, 'Đảo Anh trong dữ liệu Natural Earth tỉ lệ 1:10 triệu, đo bằng compa từ mũi Land’s End, đi ngược chiều kim đồng hồ.', { s: 13.2, c: SL });

  const pts = gb.outline10m;
  const lons = pts.map((p) => p[0]), lats = pts.map((p) => p[1]);
  const lon0 = Math.min(...lons), lon1 = Math.max(...lons), lat0 = Math.min(...lats), lat1 = Math.max(...lats);
  const cosl = Math.cos((54.5 * Math.PI) / 180);
  const pw = 330, ph = 520;
  const k = Math.min((pw - 30) / ((lon1 - lon0) * cosl), (ph - 30) / (lat1 - lat0));
  const proj = (ox, oy) => ([lon, lat]) => [ox + 15 + (lon - lon0) * cosl * k, oy + 15 + (lat1 - lat) * k];
  const panel = (ox, oy, ruler, title, sub) => {
    let g = R(ox, oy, pw, ph + 64, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
    const pr = proj(ox, oy + 58);
    g += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + pr(p).map((v) => v.toFixed(1)).join(' ')).join(' ')} Z" fill="${LAND}" stroke="${LAND_ST}" stroke-width="0.9"/>`;
    const m = ruler.marks.map(pr);
    g += `<path d="${m.map((p, i) => (i ? 'L' : 'M') + p.map((v) => v.toFixed(1)).join(' ')).join(' ')}" fill="none" stroke="${AMB}" stroke-width="${ruler.rKm >= 100 ? 2.4 : 1.6}" stroke-linejoin="round"/>`;
    if (ruler.rKm >= 100) for (const p of m.slice(0, -1)) g += C(p[0].toFixed(1), p[1].toFixed(1), 3.2, AMB);
    const st = m[0];
    g += C(st[0].toFixed(1), st[1].toFixed(1), 5, INK);
    g += T(ox + 16, oy + 28, title, { s: 15, w: 700, c: AMB });
    g += T(ox + 16, oy + 48, sub, { s: 12.6, c: INK });
    return { g, st };
  };
  const a = panel(28, 86, r200, 'Thước 200 km', `12 bước và một đoạn lẻ: ${vn(r200.lengthKm, 0)} km`);
  const b = panel(402, 86, r25, 'Thước 25 km', `${r25.steps} bước: ${vn(r25.lengthKm, 0)} km`);
  s += a.g + b.g;
  s += L(a.st[0] + 6, a.st[1] + 4, a.st[0] + 40, a.st[1] + 22, SL, { w: 1 }) + T(a.st[0] + 44, a.st[1] + 27, 'Land’s End', { s: 11.4, c: SL });
  s += lines(28, 690, [`Với thước 1,56 km, cùng dữ liệu này cho ${vn(r156.lengthKm, 0)} km. Ordnance Survey, đo trên bản đồ chi tiết hơn nhiều,`, 'được 17.819 km cho riêng đảo chính.'], { s: 12.6, c: INK, w: 700 }, 17);
  s += T(28, 730, 'Bản đồ và phép đo: KnowledgeVerse, trên dữ liệu Natural Earth (miền công cộng). Số của Ordnance Survey theo BGS.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-map-coast-gb-rulers.svg', s);
}

// 2. Richardson plot for the same island
{
  const W = 760, H = 540;
  const rs = gb.rulers.map((r) => [r.rKm, r.lengthKm]);
  const fitPts = rs.filter(([r]) => r >= 6.25).map(([r, l]) => [Math.log10(r), Math.log10(l)]);
  const n = fitPts.length, mx = fitPts.reduce((t, p) => t + p[0], 0) / n, my = fitPts.reduce((t, p) => t + p[1], 0) / n;
  let sxy = 0, sxx = 0; for (const [x, y] of fitPts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const slope = sxy / sxx, icpt = my - slope * mx, Dval = 1 - slope, halving = Math.pow(2, -slope);
  let s = head(W, H, `Biểu đồ thang logarit: trục ngang là chiều dài cây thước, từ 1 km tới 300 km, giảm dần từ phải sang trái; trục dọc là chiều dài bờ biển đo được, từ 2.000 km tới 8.000 km. Tám chấm cam cho tám cây thước từ 200 km xuống 1,56 km, đi lên dần khi thước ngắn lại: ${rs.map(([r, l]) => `${vn(r, r < 10 ? 2 : 0)} km cho ${vn(l, 0)} km`).join('; ')}. Một đường thẳng nét đứt khớp với sáu chấm từ 200 km tới 6,25 km, độ dốc ứng với D khoảng ${vn(Dval, 2)}: mỗi lần thước ngắn đi một nửa, chiều dài tăng khoảng ${vn((halving - 1) * 100, 0)}%. Hai chấm nhỏ nhất nằm thấp hơn đường thẳng, vì dữ liệu chỉ có một điểm cách khoảng 2 km, không còn chi tiết nhỏ hơn. Một đường ngang nhạt cho thấy một đường cong trơn sẽ cho chiều dài gần như không đổi.`);
  s += T(28, 42, 'Thước càng ngắn, bờ biển càng dài, và theo một quy luật', { s: 21, w: 700 });
  s += T(28, 66, 'Đảo Anh trong dữ liệu Natural Earth 1:10 triệu. Cả hai trục đều theo thang logarit.', { s: 13.2, c: SL });
  const gx = 96, gy = 96, gw = 600, gh = 340;
  const xmin = Math.log10(1), xmax = Math.log10(300), ymin = Math.log10(2000), ymax = Math.log10(8000);
  // ruler axis reversed: long rulers on the right, short on the left? keep natural: short on the right reads as "zooming in"
  const X = (r) => gx + ((xmax - Math.log10(r)) / (xmax - xmin)) * gw;
  const Y = (l) => gy + gh - ((Math.log10(l) - ymin) / (ymax - ymin)) * gh;
  s += R(gx, gy, gw, gh, '#FFFFFF', { rx: 4, st: '#E2E8F0' });
  for (const l of [2000, 3000, 4000, 5000, 6000, 7000, 8000]) { s += L(gx, Y(l), gx + gw, Y(l), '#EEF1F4', { w: 1 }) + T(gx - 8, Y(l) + 4, vn(l), { s: 11.4, a: 'end', c: SL }); }
  for (const r of [200, 100, 50, 25, 12.5, 6.25, 3.125, 1.5625]) { s += L(X(r), gy + gh, X(r), gy + gh + 5, SL, { w: 1 }) + T(X(r), gy + gh + 20, ({ 200: '200', 100: '100', 50: '50', 25: '25', 12.5: '12,5', 6.25: '6,25', 3.125: '3,125', 1.5625: '1,56' })[r], { s: 11.4, a: 'middle', c: SL }); }
  s += T(gx + gw / 2, gy + gh + 42, 'chiều dài cây thước (km), ngắn dần về bên phải', { s: 12.2, a: 'middle', c: INK });
  s += `<text x="${gx - 56}" y="${gy + gh / 2}" transform="rotate(-90 ${gx - 56} ${gy + gh / 2})" text-anchor="middle" font-size="12.2" fill="${INK}">chiều dài bờ biển đo được (km)</text>`;
  // smooth curve reference
  s += L(gx, Y(2479.7), gx + gw, Y(2479.7), GREY, { w: 1.2, d: '2 4' });
  s += T(gx + gw - 8, Y(2479.7) + 16, 'nếu bờ biển trơn như một đường tròn, các chấm sẽ nằm gần ngang', { s: 11.2, a: 'end', c: SL });
  // fitted line over 200..6.25 km, extended slightly
  const fx = (r) => Math.pow(10, icpt + slope * Math.log10(r));
  s += L(X(260).toFixed(1), Y(fx(260)).toFixed(1), X(4.5).toFixed(1), Y(fx(4.5)).toFixed(1), TEAL, { w: 1.8, d: '7 5' });
  for (const [r, l] of rs) s += C(X(r).toFixed(1), Y(l).toFixed(1), 6, r >= 6.25 ? AMB : '#FFFFFF', { st: AMB, sw: 2 });
  for (const [r, l] of rs) if ([200, 25, 1.5625].includes(r)) s += T((X(r) + (r === 1.5625 ? -10 : 10)).toFixed(1), (Y(l) - 10).toFixed(1), vn(l, 0) + ' km', { s: 12, w: 700, a: r === 1.5625 ? 'end' : 'start', c: INK });
  s += lines(gx + 18, gy + 28, [`Đường nét đứt: mỗi lần thước ngắn đi một nửa,`, `chiều dài tăng khoảng ${vn((halving - 1) * 100, 0)}%. Độ dốc ấy ứng với D ≈ ${vn(Dval, 2)}.`], { s: 12.6, c: TEAL, w: 700 }, 17);
  s += lines(gx + gw - 150, Y(5500), ['Chấm rỗng: thước gần bằng', 'khoảng cách giữa các điểm', 'của dữ liệu (khoảng 2 km),', 'bản đồ hết chi tiết.'], { s: 11.4, c: SL }, 14);
  s += T(28, 524, 'Phép đo và biểu đồ: KnowledgeVerse, trên dữ liệu Natural Earth (miền công cộng), theo cách đo của L. F. Richardson.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-coast-gb-richardson.svg', s);
}

// 3. Vietnam: how much longer each province's coast gets when the ruler goes from 1,000 m to 200 m
{
  const rows = [
    ['Quảng Ninh', 383.87, 301.32], ['Hải Phòng', 71.75, 60.47], ['Thái Bình', 63.39, 54.76], ['Nam Định', 98.40, 88.41], ['Ninh Bình', 16.47, 13.43],
    ['Thanh Hóa', 104.71, 94.68], ['Nghệ An', 90.71, 81.07], ['Hà Tĩnh', 145.17, 136.36], ['Quảng Bình', 116.81, 113.66], ['Quảng Trị', 68.94, 67.00],
    ['Thừa Thiên-Huế', 118.30, 114.35], ['Đà Nẵng', 92.68, 81.09], ['Quảng Nam', 91.50, 88.08], ['Quảng Ngãi', 138.46, 127.21], ['Bình Định', 185.70, 163.98],
    ['Phú Yên', 212.06, 182.93], ['Khánh Hòa', 406.23, 342.01], ['Ninh Thuận', 109.43, 94.84], ['Bình Thuận', 208.65, 198.97], ['Bà Rịa-Vũng Tàu', 119.13, 107.95],
    ['TP. Hồ Chí Minh', 53.03, 49.36], ['Tiền Giang', 30.96, 30.13], ['Bến Tre', 80.51, 75.69], ['Trà Vinh', 72.66, 70.17], ['Sóc Trăng', 77.95, 73.94],
    ['Bạc Liêu', 54.25, 52.48], ['Cà Mau', 246.84, 236.40], ['Kiên Giang', 199.13, 188.55],
  ];
  const sum200 = rows.reduce((t, r) => t + r[1], 0), sum1000 = rows.reduce((t, r) => t + r[2], 0);
  const W = 760, rowH = 18.5, top = 112, H = top + rows.length * rowH + 92;
  let s = head(W, H, `Biểu đồ thanh ngang cho 28 tỉnh, thành phố ven biển Việt Nam theo địa giới năm 2016, xếp từ bắc vào nam. Mỗi thanh cho biết bờ biển của tỉnh dài thêm bao nhiêu phần trăm khi đo bằng thước 200 m thay vì thước 1.000 m trên bản đồ địa hình tỉ lệ 1:50.000. ${rows.map((r) => `${r[0]}: ${vn(r[1], 2)} km so với ${vn(r[2], 2)} km, thêm ${vn((r[1] / r[2] - 1) * 100, 1)}%`).join('; ')}. Cả nước: ${vn(sum200, 2)} km so với ${vn(sum1000, 2)} km, thêm ${vn((sum200 / sum1000 - 1) * 100, 1)}%. Quảng Ninh dài thêm nhiều nhất; Quảng Bình, Quảng Trị và Tiền Giang dài thêm chưa tới 3%.`);
  s += T(28, 42, 'Bờ biển nào khúc khuỷu thì đổi thước sẽ dài thêm nhiều', { s: 21, w: 700 });
  s += lines(28, 66, ['Chiều dài bờ biển mỗi tỉnh tăng bao nhiêu khi đổi từ thước 1.000 m sang thước 200 m, trên bản đồ địa hình 1:50.000.', 'Số liệu của Bùi Quang Dũng và Uông Đình Khanh (Viện Địa lý), năm 2016; địa giới tỉnh năm 2016, xếp từ bắc vào nam.'], { s: 12.6, c: SL }, 17);
  const nx = 150, bx = 160, bw = 470, maxp = 30;
  s += L(bx, top - 8, bx, top + rows.length * rowH, SL, { w: 1 });
  for (const p of [0, 10, 20, 30]) { const x = bx + (p / maxp) * bw; s += L(x, top - 8, x, top + rows.length * rowH, '#E2E8F0', { w: 1 }) + T(x, top + rows.length * rowH + 16, p + '%', { s: 11.2, a: 'middle', c: SL }); }
  rows.forEach(([name, a, b], i) => {
    const pct = (a / b - 1) * 100, y = top + i * rowH;
    const strong = pct >= 15, weak = pct < 3;
    s += T(nx, y + 12.5, name, { s: 11.8, a: 'end', c: INK, w: strong || weak ? 700 : undefined });
    s += `<rect x="${bx}" y="${y + 2}" width="${((pct / maxp) * bw).toFixed(1)}" height="${rowH - 5}" rx="2" fill="${strong ? AMB : weak ? TEAL : '#CBD5E1'}"/>`;
    s += T((bx + (pct / maxp) * bw + 6).toFixed(1), y + 12.5, vn(pct, 1) + '%', { s: 11.2, c: strong ? AMB : weak ? TEAL : SL, w: strong || weak ? 700 : undefined });
  });
  const ly = top + rows.length * rowH + 40;
  s += R(28, ly - 10, 12, 12, AMB, { rx: 2 }) + T(46, ly, 'dài thêm từ 15% trở lên', { s: 11.8, c: INK });
  s += R(240, ly - 10, 12, 12, TEAL, { rx: 2 }) + T(258, ly, 'dài thêm dưới 3%', { s: 11.8, c: INK });
  s += T(28, ly + 22, `Cả nước: ${vn(sum200, 2)} km với thước 200 m, ${vn(sum1000, 2)} km với thước 1.000 m, thêm ${vn((sum200 / sum1000 - 1) * 100, 1)}%. Phần trăm do KnowledgeVerse tính từ bảng của bài báo.`, SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-coast-vn-provinces.svg', s);
  console.log('VN sums', sum200.toFixed(2), sum1000.toFixed(2), ((sum200 / sum1000 - 1) * 100).toFixed(2));
}
console.log('ok');
