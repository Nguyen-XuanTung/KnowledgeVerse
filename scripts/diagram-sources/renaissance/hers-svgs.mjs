import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

const SPEC = [['#7C3AED', 'tím'], ['#2563EB', 'lam'], ['#16A34A', 'lục'], ['#EAB308', 'vàng'], ['#F97316', 'cam'], ['#DC2626', 'đỏ']];
const DARK = '#3B3B46';
const therm = (x, y, len = 70, hot = false, lbl = '') => // vertical thermometer, bulb at bottom (x,y)
  R(x - 4, y - len, 8, len, '#FFFFFF', { rx: 4, st: '#64748B' }) + R(x - 1.5, y - (hot ? len * 0.75 : len * 0.35), 3, hot ? len * 0.75 : len * 0.35, hot ? RED : '#94A3B8', { rx: 1.5 }) + C(x, y + 4, 7, '#111827') + (lbl ? T(x, y + 28, lbl, { s: 11.5, w: 700, a: 'middle' }) : '');

// 1. The 1800 set-up: prism in the window, spectrum on the table, thermometers beyond the red
{
  const W = 760, H = 692;
  let s = head(W, H, 'Sơ đồ hai phần về thí nghiệm của William Herschel năm 1800. Phần trên nhìn từ bên cạnh: ánh nắng đi qua một lăng kính đặt ở khung cửa sổ, tách thành dải màu từ tím tới đỏ rơi xuống mặt bàn; ngay sau mép đỏ là một vùng tối không thấy ánh sáng. Ba nhiệt kế bầu bôi đen: nhiệt kế số 1 đặt ở chỗ cần đo, nhiệt kế số 2 và 3 đặt bên cạnh, ngoài ánh nắng, làm chuẩn để so. Phần dưới nhìn từ trên xuống chiếc giá nhỏ phủ giấy trong bài báo thứ hai: mép đỏ của dải màu được giữ ở vạch thứ nhất; các vạch kế tiếp cách nhau nửa inch, tức khoảng 1,27 cm. Nhiệt kế số 1 đặt ở vạch nửa inch ngoài mép đỏ tăng 6,5 độ F sau 10 phút; ở vạch 1 inch tăng 5,25 độ F sau 13 phút; ở vạch 1,5 inch tăng 3,125 độ F sau 10 phút. Nhiệt kế số 2 và 3 cách đó 2,5 và 4 inch, không bị ánh nắng chiếu tới.');
  s += T(28, 42, 'Herschel đo nhiệt ở chỗ không có ánh sáng như thế nào', { s: 21, w: 700 });
  s += lines(28, 66, ['Theo hai bài báo đọc trước Hội Hoàng gia London ngày 27/3 và 24/4/1800.'], { s: 13.2, c: SL }, 18);
  // Panel A: side view
  s += T(28, 100, 'Nhìn từ bên cạnh', { s: 14, w: 700, c: TEAL });
  // window
  s += R(40, 112, 120, 150, '#E8EEF4', { rx: 4, st: '#94A3B8' });
  s += T(100, 278, 'cửa sổ', { s: 11.5, a: 'middle', c: SL });
  // sun beam
  s += P('M 44 118 L 110 166', '#F59E0B', { w: 6 });
  s += T(48, 140, 'nắng', { s: 11.5, c: AMB, w: 700 });
  // prism
  s += P('M 100 150 L 132 150 L 116 178 Z', '#475569', { w: 1.6, f: '#DDE6EE' });
  s += T(140, 150, 'lăng kính', { s: 11.5, c: INK });
  // table
  const ty = 330;
  s += R(150, ty, 580, 12, '#C8B79B', { rx: 2 });
  s += L(170, ty + 12, 170, ty + 60, '#A89878', { w: 4 }) + L(710, ty + 12, 710, ty + 60, '#A89878', { w: 4 });
  // fan of colours from prism to table: violet lands nearest, red farthest
  const px = 118, py = 172;
  const x0 = 250, step = 34;
  SPEC.forEach(([c], i) => {
    const xa = x0 + i * step, xb = xa + step;
    s += `<path d="M ${px} ${py} L ${xa} ${ty} L ${xb} ${ty} Z" fill="${c}" fill-opacity="0.22"/>`;
    s += R(xa, ty - 5, step, 5, c, { rx: 0 });
  });
  const redEnd = x0 + 6 * step;
  s += R(redEnd, ty - 5, 150, 5, DARK, { rx: 0 });
  s += T(x0 + 3 * step, ty - 16, 'dải màu ánh sáng nhìn thấy', { s: 11.5, a: 'middle', c: INK });
  s += T(redEnd + 75, ty + 48, 'vùng tối sau mép đỏ', { s: 11.5, a: 'middle', c: INK, w: 700 });
  s += T(x0, ty + 30, 'tím', { s: 11, a: 'middle', c: '#7C3AED' }) + T(redEnd - 17, ty + 30, 'đỏ', { s: 11, a: 'middle', c: '#DC2626' });
  // thermometers
  s += therm(redEnd + 30, ty - 12, 70, true, 'số 1');
  s += therm(redEnd + 110, ty - 12, 70, false, 'số 2');
  s += therm(redEnd + 150, ty - 12, 70, false, 'số 3');
  s += lines(redEnd + 40, 150, ['bầu nhiệt kế bôi mực đen', 'để hút nhiệt tốt hơn'], { s: 11.2, c: SL }, 15);
  s += L(redEnd + 60, 186, redEnd + 34, ty - 30, SL, { w: 1, m: 1 });
  s += lines(redEnd + 98, 214, ['số 2 và số 3 nằm ngoài nắng,', 'làm chuẩn để so'], { s: 11.2, c: SL }, 15);

  // Panel B: top view of the stand (paper 2)
  const by = 420;
  s += T(28, by, 'Nhìn từ trên xuống chiếc giá phủ giấy (bài báo thứ hai)', { s: 14, w: 700, c: TEAL });
  const gx = 110, gy = by + 18, gw = 520, gh = 120;
  s += R(gx, gy, gw, gh, '#FFFFFF', { rx: 4, st: '#94A3B8' });
  // red strip arriving at the left edge up to line 1
  const inch = 180, line1 = gx + 0.25 * inch;
  s += R(gx - 70, gy + 16, 70 + (line1 - gx), 30, '#DC2626', { rx: 2 });
  s += T(gx - 66, gy + 36, 'mép đỏ', { s: 11, c: '#FFFFFF', w: 700 });
  for (let k = 0; k < 5; k++) {
    const x = line1 + k * 0.5 * inch;
    s += L(x, gy, x, gy + gh, k === 0 ? '#DC2626' : '#94A3B8', { w: k === 0 ? 2 : 1, d: k === 0 ? '' : '4 3' });
  }
  const res = [['½ inch', '+6½ °F', '10 phút'], ['1 inch', '+5¼ °F', '13 phút'], ['1½ inch', '+3⅛ °F', '10 phút']];
  res.forEach(([d, v, t], k) => {
    const x = line1 + (k + 1) * 0.5 * inch;
    s += T(x, gy + gh + 18, d, { s: 11.5, a: 'middle', w: 700 });
    s += T(x, gy + gh + 34, v, { s: 11.5, a: 'middle', c: RED, w: 700 });
    s += T(x, gy + gh + 49, t, { s: 11, a: 'middle', c: SL });
  });
  s += C(line1 + 0.5 * inch, gy + 31, 7, '#111827') + T(line1 + 0.5 * inch + 12, gy + 35, 'số 1', { s: 11, w: 700 });
  s += C(line1 + 0.5 * inch, gy + 31 + 2.5 * 28, 7, '#111827');
  s += T(line1 + 0.5 * inch + 12, gy + 31 + 2.5 * 28 + 4, 'số 2 (cách 2½ inch, ngoài nắng)', { s: 11, c: SL });
  s += lines(gx + gw + 12, gy + 20, ['nhiệt kế số 3', 'đặt xa hơn nữa,', 'cách 4 inch'], { s: 11, c: SL }, 14);
  s += lines(28, H - 50, ['Số 1 lần lượt được dời ra các vạch cách mép đỏ ½, 1 và 1½ inch (1 inch ≈ 2,54 cm); số đo là mức tăng so với nhiệt kế chuẩn.', 'Hình vẽ không theo tỉ lệ. Nguồn: W. Herschel, Philosophical Transactions 90 (1800), tr. 255-283 và 284-292, cùng tranh XI.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-herschel-setup-1800.svg', s + tail);
}

// 2. All the readings, in the order they lie along the spectrum
{
  const rows = [
    ['1 inch ngoài mép tím', 0, '12 phút', 'B', 'không tăng'],
    ['Mép tím, nơi tím vừa thấy được', 1, '15 phút', 'B'],
    ['Tím', 2, '10 phút', 'A'],
    ['Lục', 3.25, '10 phút', 'A'],
    ['Đỏ', 7, '10 phút', 'A'],
    ['Đỏ, đo lại', 7, '10 phút', 'C'],
    ['Nửa bầu trong đỏ, nửa ngoài', 8, '10 phút', 'C'],
    ['¼ inch ngoài mép đỏ, cả bầu trong tối', 9, 'thêm 10 phút', 'C'],
    ['½ inch ngoài mép đỏ', 8.75, '16 phút', 'C'],
    ['½ inch ngoài mép đỏ', 6.5, '10 phút', 'B'],
    ['1 inch ngoài mép đỏ', 5.25, '13 phút', 'B'],
    ['1½ inch ngoài mép đỏ', 3.125, '10 phút', 'B'],
  ];
  const col = { A: AMB, B: TEAL, C: BLUE };
  const frac = (v) => ({ 0: '0', 1: '1', 2: '2', 3.25: '3¼', 7: '7', 8: '8', 9: '9', 8.75: '8¾', 6.5: '6½', 5.25: '5¼', 3.125: '3⅛' })[v];
  const W = 760, H = 676;
  let s = head(W, H, 'Biểu đồ thanh nằm ngang: nhiệt kế tăng bao nhiêu độ F so với nhiệt kế chuẩn ở từng vị trí trong và ngoài dải màu, theo hai bài báo của William Herschel năm 1800, xếp từ ngoài mép tím tới ngoài mép đỏ. ' + rows.map((r) => `${r[0]}: tăng ${frac(r[1])} độ F sau ${r[2]}.`).join(' ') + ' Màu cam là bài báo thứ nhất, đọc ngày 27/3/1800. Màu xanh lục lam là loạt đo đầu trong bài báo thứ hai. Màu xanh lam là loạt đo cuối cùng buổi sáng, khi nắng đã mạnh hơn. Các lần đo khác thời gian phơi nắng nên chỉ so được trong cùng một loạt.');
  s += T(28, 42, 'Nhiệt kế nóng lên bao nhiêu ở từng vị trí', { s: 21, w: 700 });
  s += lines(28, 66, ['Mức tăng so với nhiệt kế chuẩn đặt ngoài nắng, theo số đo của Herschel năm 1800, xếp từ ngoài mép tím tới ngoài mép đỏ.'], { s: 13.2, c: SL }, 18);
  // legend
  const lg = [['A', 'Bài 1, đọc 27/3/1800'], ['B', 'Bài 2, loạt đo đầu'], ['C', 'Bài 2, loạt cuối, nắng đã mạnh hơn']];
  let lx = 28; lg.forEach(([k, t]) => { s += R(lx, 84, 14, 14, col[k], { rx: 3 }) + T(lx + 20, 96, t, { s: 12 }); lx += 20 + t.length * 6.6 + 26; });
  const x0 = 300, k = 34, y0 = 116, rh = 36;
  for (let v = 0; v <= 9; v += 1) { s += L(x0 + v * k, y0 - 4, x0 + v * k, y0 + rows.length * rh, LGREY, { w: 1 }); s += T(x0 + v * k, y0 + rows.length * rh + 16, String(v), { s: 11.5, a: 'middle', c: SL }); }
  s += T(x0 + 4.5 * k, y0 + rows.length * rh + 34, 'độ F tăng thêm (1 °F ≈ 0,56 °C)', { s: 12, a: 'middle', c: SL });
  // visible band marker on the left
  const visTop = y0 + 1 * rh, visBot = y0 + 7 * rh - 6;
  const grad = SPEC.map(([c], i) => `<stop offset="${(i / 5).toFixed(2)}" stop-color="${c}"/>`).join('');
  s += `<defs><linearGradient id="vis" x1="0" y1="0" x2="0" y2="1">${grad}</linearGradient></defs>`;
  s += R(22, visTop + 4, 8, visBot - visTop, 'url(#vis)', { rx: 3 });
  s += R(22, y0 + 7 * rh, 8, 5 * rh - 8, DARK, { rx: 3 });
  s += R(22, y0 + 4, 8, rh - 8, DARK, { rx: 3 });
  rows.forEach(([name, v, t, g, note], i) => {
    const y = y0 + i * rh;
    s += T(x0 - 8, y + 18, name, { s: 12.2, a: 'end', w: 600 });
    if (v > 0) s += bar(x0, y + 6, v * k, 18, col[g]);
    else s += L(x0, y + 6, x0, y + 24, col[g], { w: 3 });
    s += T(x0 + v * k + 6, y + 19, `+${frac(v)} °F · ${t}${note ? ' · ' + note : ''}`, { s: 11.8, w: 700, c: col[g] });
  });
  s += lines(28, H - 72, ['Dải màu sắc bên trái đánh dấu vùng ánh sáng nhìn thấy; dải xám là chỗ mắt không thấy gì. Ở vị trí ¼ inch,', 'Herschel không đưa nhiệt kế về nhiệt độ phòng mà đo nối tiếp; nó lên thêm 1 độ, tức 9 độ trên nhiệt kế chuẩn.', 'Thời gian phơi nắng khác nhau, nên chỉ so được trong cùng một màu.', 'Nguồn: W. Herschel, Philosophical Transactions 90 (1800), tr. 258-259 và 285-290.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-herschel-readings-1800.svg', s + tail);
}

// 3. Why the prism piles the red and near infrared into a narrow strip
{
  const B = [1.03961212, 0.231792344, 1.01046945], Cc = [0.00600069867, 0.0200179144, 103.56065];
  const n = (l) => { const l2 = l * l; return Math.sqrt(1 + B.reduce((a, b, i) => a + (b * l2) / (l2 - Cc[i]), 0)); };
  const Ap = (60 * Math.PI) / 180, inc = Math.asin(n(0.589) * Math.sin(Ap / 2));
  const dev = (l) => { const nn = n(l); const r1 = Math.asin(Math.sin(inc) / nn); const e = Math.asin(nn * Math.sin(Ap - r1)); return inc + e - Ap; };
  const Ls = 1320, d7 = dev(0.7), pos = (l) => Ls * Math.tan(d7 - dev(l)); // mm from 700 nm
  const W = 760, H = 580;
  const wl = [400, 500, 600, 700, 800, 1000, 1200, 1400, 1600];
  const bulbV = [0.4, null], bulbR = [0.7, null];
  // find wavelengths covered by a 12.7 mm bulb
  const cover = (start) => { let l = start; const p0 = pos(start); while (Math.abs(pos(l) - p0) < 12.7) l += 0.001; return l; };
  bulbV[1] = cover(0.4); bulbR[1] = cover(0.7);
  let s = head(W, H, `Sơ đồ so sánh hai thước. Thước trên chia bước sóng đều từ 400 tới 1.600 nanômét. Thước dưới cho biết các bước sóng ấy rơi vào đâu trên một màn đặt cách lăng kính thủy tinh 1,32 m, theo phép tính minh họa cho lăng kính thủy tinh crown góc 60 độ: từ 400 tới 700 nanômét trải dài khoảng ${vn(-pos(0.4), 0)} mm, còn từ 700 tới 1.000 nanômét chỉ chiếm khoảng ${vn(pos(1.0), 0)} mm. Một bầu nhiệt kế rộng nửa inch, tức 12,7 mm, đặt ở vùng tím chỉ hứng được khoảng ${Math.round((bulbV[1] - 0.4) * 1000)} nanômét bước sóng, nhưng đặt ngay sau mép đỏ thì hứng được khoảng ${Math.round((bulbR[1] - 0.7) * 1000)} nanômét.`);
  s += T(28, 42, 'Lăng kính dồn phần đỏ và hồng ngoại vào một dải hẹp', { s: 21, w: 700 });
  s += lines(28, 66, ['Cùng một khoảng bước sóng, lăng kính trải rộng ở phía tím nhưng ép chặt ở phía đỏ và hồng ngoại gần.'], { s: 13.2, c: SL }, 18);
  // top ruler: even wavelengths
  const tx0 = 60, tx1 = 700, ty = 132, X1 = (nm) => tx0 + ((nm - 400) / 1200) * (tx1 - tx0);
  s += T(28, ty - 22, 'Thước chia đều theo bước sóng (nanômét)', { s: 13, w: 700, c: TEAL });
  // colour band for visible on top ruler
  SPEC.forEach(([c], i) => { s += R(X1(400 + i * 50), ty - 8, X1(450) - X1(400), 8, c, { rx: 0 }); });
  s += R(X1(700), ty - 8, X1(1600) - X1(700), 8, DARK, { rx: 0 });
  s += L(tx0, ty, tx1, ty, INK, { w: 1.5 });
  wl.forEach((w) => { s += L(X1(w), ty, X1(w), ty + 8, INK, { w: 1.2 }); s += T(X1(w), ty + 24, vn(w), { s: 11.5, a: 'middle' }); });
  s += T(X1(550), ty + 42, 'ánh sáng nhìn thấy', { s: 11.5, a: 'middle', c: SL }) + T(X1(1150), ty + 42, 'hồng ngoại gần, mắt không thấy', { s: 11.5, a: 'middle', c: SL });
  // bottom ruler: positions on the screen (mm), scale 6 px per mm
  const by = 330, kx = 10.2, p400 = pos(0.4);
  const X2 = (l) => 60 + (pos(l / 1000) - p400) * kx;
  s += T(28, by - 70, 'Vị trí trên màn cách lăng kính 1,32 m (minh họa)', { s: 13, w: 700, c: TEAL });
  // continuous colour band
  for (let l = 400; l < 700; l += 5) { const c = SPEC[Math.min(5, Math.floor((l - 400) / 50))][0]; s += R(X2(l), by - 8, X2(l + 5) - X2(l) + 0.3, 8, c, { rx: 0 }); }
  s += R(X2(700), by - 8, X2(1600) - X2(700), 8, DARK, { rx: 0 });
  s += L(X2(400) - 4, by, X2(1600) + 4, by, INK, { w: 1.5 });
  wl.forEach((w, i) => {
    s += L(X1(w), ty + 50, X2(w), by - 12, '#94A3B8', { w: 1, d: '3 3' });
    s += L(X2(w), by, X2(w), by + 8, INK, { w: 1.2 });
    const lab = vn(w), up = false;
    s += T(X2(w), by + (up ? 38 : 24), lab, { s: 11, a: 'middle' });
  });
  // mm scale bar
  s += L(X2(400), by + 58, X2(400) + 10 * kx, by + 58, SL, { w: 2 }) + T(X2(400) + 5 * kx, by + 74, '10 mm', { s: 11, a: 'middle', c: SL });
  // bulbs
  const bulb = (l0, l1, lbl, c) => { const xa = X2(l0 * 1000), xb = X2(l1 * 1000); return R(xa, by + 92, xb - xa, 26, c, { rx: 13 }) + T((xa + xb) / 2, by + 110, lbl, { s: 11.5, a: 'middle', w: 700, c: '#FFFFFF' }); };
  s += bulb(0.4, bulbV[1], `~${Math.round((bulbV[1] - 0.4) * 1000)} nm`, '#6D28D9');
  s += bulb(0.7, bulbR[1], `~${Math.round((bulbR[1] - 0.7) * 1000)} nm`, RED);
  s += lines(X2(400), by + 140, ['Bầu nhiệt kế rộng ½ inch (12,7 mm):', `ở vùng tím hứng khoảng ${Math.round((bulbV[1] - 0.4) * 1000)} nm bước sóng`], { s: 11.5, c: INK }, 15);
  s += lines(X2(700) - 10, by + 140, [`ngay sau mép đỏ hứng khoảng ${Math.round((bulbR[1] - 0.7) * 1000)} nm,`, 'gom nhiều năng lượng hơn vào một chỗ'], { s: 11.5, c: INK }, 15);
  s += lines(28, H - 58, ['Tính cho lăng kính thủy tinh crown N-BK7 góc 60°, tia vào ở góc lệch nhỏ nhất của bước sóng 589 nm, màn vuông góc.', 'Lăng kính của Herschel không rõ loại, nên hình chỉ minh họa xu hướng. Nguồn: hệ số Sellmeier của N-BK7 theo bảng dữ liệu SCHOTT;', 'ý giải thích theo tài liệu lớp học của NASA và của Hội Thiên văn Hoàng gia Anh về thí nghiệm Herschel.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-herschel-prism-squeeze.svg', s + tail);
  console.log('visible span mm', -pos(0.4).toFixed(1), '700-1000 mm', pos(1.0).toFixed(1), 'bulbV nm', ((bulbV[1] - 0.4) * 1000).toFixed(0), 'bulbR nm', ((bulbR[1] - 0.7) * 1000).toFixed(0), 'x400', X2(400).toFixed(0), 'x1600', X2(1600).toFixed(0));
}
