import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

const km = (mi) => Math.round(mi * 1.609344);

// 1. Where the explosions were heard: distance from Krakatoa
{
  const rows = [
    ['Batavia (Jakarta)', 94, 'cửa kính vỡ, đèn đổ, tiếng nổ "đinh tai"'],
    ['Singapore', 522, 'tưởng tàu bắn súng cấp cứu, phái hai tàu hơi nước đi tìm'],
    ['Penang', 868, 'tưởng tàu hộ tống Mỹ bắn chào, dù tàu đã đi từ 4 giờ trước'],
    ['Mũi Saint-Jacques (Vũng Tàu)', 1138, 'nghe thấy ngày 27/8', 1],
    ['Sài Gòn', 1164, 'nghe thấy ngày 27/8', 1],
    ['Bangkok', 1413, 'nghe thấy ngày 27/8'],
    ['Manila', 1804, ''],
    ['Perth', 1902, ''],
    ['Dorey, New Guinea', 2014, 'như tiếng pháo xa, ghi vào nhật ký ngay hôm đó'],
    ['Alice Springs', 2233, ''],
    ['Diego Garcia', 2267, 'tưởng súng của một con tàu gặp nạn'],
    ['Đảo Rodrigues', 2968, '"như tiếng gầm xa xa của súng lớn"'],
  ];
  const W = 760, H = 668;
  let s = head(W, H, 'Biểu đồ thanh nằm ngang: khoảng cách từ Krakatoa tới những nơi đã nghe thấy tiếng nổ ngày 26 và 27/8/1883, theo bảng IX của báo cáo năm 1888, đổi từ dặm Anh ra kilômét. ' + rows.map((r) => `${r[0]}: ${vn(km(r[1]))} km${r[2] ? ', ' + r[2] : ''}.`).join(' '));
  s += T(28, 42, 'Tiếng nổ Krakatoa được nghe thấy ở những đâu', { s: 21, w: 700 });
  s += lines(28, 66, ['Khoảng cách từ núi lửa tới một số nơi ghi nhận nghe tiếng nổ ngày 26 và 27/8/1883, kèm điều người ở đó nghĩ.'], { s: 13.2, c: SL }, 18);
  const x0 = 232, xw = 330, max = 4800, k = xw / max, X = (v) => x0 + v * k;
  const y0 = 100, rh = 38;
  for (let v = 0; v <= 4000; v += 1000) { s += L(X(v), y0 - 8, X(v), y0 + rows.length * rh, LGREY, { w: 1 }); s += T(X(v), y0 + rows.length * rh + 16, vn(v), { s: 11.5, a: 'middle', c: SL }); }
  s += T(X(2400), y0 + rows.length * rh + 34, 'kilômét tính từ Krakatoa', { s: 12, a: 'middle', c: SL });
  rows.forEach(([name, mi, note, vnFlag], i) => {
    const y = y0 + i * rh, v = km(mi), c = vnFlag ? RED : S1;
    s += T(x0 - 8, y + 15, name, { s: 12.5, w: vnFlag ? 700 : 600, c: vnFlag ? RED : INK, a: 'end' });
    s += bar(x0, y + 3, X(v) - x0, 16, c);
    s += T(X(v) + 6, y + 16, `${vn(v)} km`, { s: 12, w: 700, c });
    if (note) s += T(X(v) + 6, y + 31, note, { s: 10.8, c: SL, i: 1 });
  });
  s += lines(28, H - 42, ['Vùng nghe thấy tiếng nổ chiếm chưa tới 1/13 bề mặt Trái Đất. Khoảng cách là đường thẳng trên mặt cầu, đổi từ dặm Anh (1 dặm = 1,609 km).', 'Nguồn: G. J. Symons (chủ biên), The Eruption of Krakatoa, and Subsequent Phenomena, Hội Hoàng gia Anh (1888), phần II của R. Strachey, bảng IX.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-krakatoa-heard-distances.svg', s + tail);
}

// 2. Seven passages of the air wave over Kew Observatory, London
{
  const t0 = 2 + 56 / 60;
  const ps = [['I', 13, 48, 0], ['II', 28, 5, 1], ['III', 50, 12, 0], ['IV', 62, 42, 1], ['V', 87, 10, 0], ['VI', 98, 0, 1], ['VII', 124, 10, 0]];
  const cal = (h, m) => { const tot = h * 60 + m; const d = 27 + Math.floor(tot / 1440); const r = tot % 1440; const dd = d > 31 ? `${d - 31}/9` : `${d}/8`; return `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')} ngày ${dd}`; };
  const W = 760, H = 600;
  let s = head(W, H, 'Trục thời gian từ lúc vụ nổ lớn, 2 giờ 56 phút giờ Greenwich ngày 27/8/1883, tới 125 giờ sau. Bảy vạch đánh dấu bảy lần sóng áp suất đi qua đài quan sát Kew ở London. Bốn lần là sóng đi thẳng từ Krakatoa, theo đường ngắn khoảng 11.600 km: sau 10 giờ 52 phút, 47 giờ 16 phút, 84 giờ 14 phút và 121 giờ 14 phút. Ba lần là sóng đi đường vòng qua điểm đối chân, khoảng 28.400 km: sau 25 giờ 9 phút, 59 giờ 46 phút và 95 giờ 4 phút. Hai lần cùng loại cách nhau khoảng 36 giờ, thời gian sóng đi trọn một vòng Trái Đất. Hình tròn nhỏ minh họa hai đường đi.');
  s += T(28, 42, 'Một tiếng nổ, bảy lần đi qua London', { s: 21, w: 700 });
  s += lines(28, 66, ['Giờ khí áp kế ở đài quan sát Kew ghi được sóng áp suất từ Krakatoa, tính từ lúc vụ nổ lớn (2:56 giờ Greenwich, 27/8/1883).'], { s: 13.2, c: SL }, 18);
  // inset globe
  const cx = 160, cy = 210, r = 84;
  s += C(cx, cy, r, '#F1F5F9', { st: GREY, sw: 1.5 });
  const ang = (deg) => [cx + r * Math.cos((deg - 180) * Math.PI / 180), cy + r * Math.sin((deg - 180) * Math.PI / 180)];
  const [kx, ky] = ang(0), [ax, ay] = ang(180), [lx, ly] = ang(104.5);
  s += P(`M ${kx} ${ky} A ${r} ${r} 0 0 1 ${lx} ${ly}`, AMB, { w: 3.5 });
  s += P(`M ${kx} ${ky} A ${r} ${r} 0 0 0 ${ax} ${ay} A ${r} ${r} 0 0 0 ${lx} ${ly}`, S1, { w: 3.5, d: '7 5' });
  s += C(kx, ky, 6, RED); s += T(kx + 10, ky + 4, 'Krakatoa', { s: 12, w: 700, c: RED });
  s += C(lx, ly, 6, INK); s += T(lx + 10, ly - 6, 'Kew, London', { s: 12, w: 700, c: INK });
  s += C(ax, ay, 4.5, '#FFFFFF', { st: SL }); s += lines(ax - 10, ay - 14, ['điểm', 'đối chân'], { s: 11.5, c: SL, a: 'end' }, 14);
  s += lines(40, cy + r + 30, ['Đường ngắn (cam): khoảng 11.600 km', 'Đường vòng qua điểm đối chân (xanh):', 'khoảng 28.400 km'], { s: 12, c: INK }, 16);
  // table
  const tx = 330; let ty = 104;
  s += T(tx, ty, 'Lần', { s: 12, w: 700, c: SL }); s += T(tx + 44, ty, 'Đường đi', { s: 12, w: 700, c: SL }); s += T(tx + 170, ty, 'Sau vụ nổ', { s: 12, w: 700, c: SL }); s += T(tx + 280, ty, 'Giờ Greenwich', { s: 12, w: 700, c: SL });
  ty += 8; s += L(tx, ty, tx + 400, ty, LGREY, { w: 1 });
  const pts = ps.map(([n, h, m, via]) => { const after = h + m / 60 - t0; const hh = Math.floor(after + 1e-9), mm = Math.round((after - hh) * 60); return { n, h, m, via, after, hh, mm }; });
  pts.forEach((p) => { ty += 26; const c = p.via ? S1 : AMB; s += T(tx, ty, p.n, { s: 13, w: 700, c }); s += T(tx + 44, ty, p.via ? 'vòng qua đối chân' : 'đi thẳng', { s: 12.5, c }); s += T(tx + 170, ty, `${p.hh} giờ ${p.mm} phút`, { s: 12.5, w: 700, c: INK }); s += T(tx + 280, ty, cal(p.h, p.m), { s: 12.5, c: INK }); });
  // timeline
  const x0 = 60, xw = 660, X = (h) => x0 + (h / 125) * xw, yB = 470;
  s += L(X(0), yB, X(125), yB, INK, { w: 1.5 });
  for (let h = 0; h <= 120; h += 24) { s += L(X(h), yB, X(h), yB + 6, INK, { w: 1.2 }); s += T(X(h), yB + 20, `${h} giờ`, { s: 11.5, a: 'middle', c: SL }); }
  s += T(X(62), yB + 40, 'thời gian sau vụ nổ lớn', { s: 12, a: 'middle', c: SL });
  s += C(X(0), yB, 6, RED); s += T(X(0), yB - 14, 'nổ', { s: 11.5, w: 700, c: RED, a: 'middle' });
  pts.forEach((p) => { const x = X(p.after), c = p.via ? S1 : AMB; const up = p.via ? 30 : 52; s += L(x, yB - up, x, yB, c, { w: 2, d: p.via ? '4 3' : '' }); s += C(x, yB, 5, c); s += T(x, yB - up - 6, p.n, { s: 13, w: 700, c, a: 'middle' }); });
  for (const [i, j] of [[0, 2], [2, 4], [4, 6]]) { const xa = X(pts[i].after), xb = X(pts[j].after); s += P(`M ${xa} ${yB - 74} H ${xb}`, AMB, { w: 1.2, d: '2 3' }); s += T((xa + xb) / 2, yB - 80, `${vn(pts[j].after - pts[i].after, 1)} giờ`, { s: 11, c: AMB, a: 'middle' }); }
  s += lines(28, H - 58, ['Lần I, III, V, VII: sóng đi thẳng từ Krakatoa. Lần II, IV, VI: sóng đã vượt qua điểm đối chân rồi quay về. Hai lần cùng loại cách nhau chừng 36 giờ,', 'đúng thời gian sóng đi trọn một vòng Trái Đất. Khoảng cách tính từ góc 104°32\' và 255°28\' trong báo cáo, 1 độ ≈ 111,2 km.'], { s: 11.2, c: SL, i: 1 }, 15);
  s += lines(28, H - 22, ['Nguồn: G. J. Symons (chủ biên), The Eruption of Krakatoa, and Subsequent Phenomena (1888), phần II của R. Strachey, bảng II, III, IV.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-krakatoa-kew-passages.svg', s + tail);
}

// 3. Speeds: Krakatoa air wave vs speed of sound vs Hunga Tonga Lamb wave
{
  const W = 760, H = 556;
  let s = head(W, H, 'Biểu đồ so sánh tốc độ, đơn vị kilômét mỗi giờ, trục từ 1.000 tới 1.300. Sóng áp suất Krakatoa năm 1883 theo báo cáo năm 1888: từ 1.085 tới 1.168 km/h. Ước tính tốc độ sóng Lamb của Krakatoa trích trong bài báo năm 2022: 1.148 km/h, sai số khoảng 11 km/h. Sóng Lamb từ vụ phun trào Hunga Tonga năm 2022 đo ở mặt đất: 1.146 km/h, sai số khoảng 22 km/h. Tốc độ âm thanh trong không khí theo báo cáo năm 1888: 1.164 km/h ở âm 18 độ C, 1.218 km/h ở 10 độ C, 1.257 km/h ở 27 độ C.');
  s += T(28, 42, 'Sóng áp suất chạy gần bằng tốc độ âm thanh', { s: 21, w: 700 });
  s += lines(28, 66, ['Tốc độ đo được của sóng áp suất năm 1883 và năm 2022, so với tốc độ âm thanh trong không khí ở các nhiệt độ khác nhau.'], { s: 13.2, c: SL }, 18);
  const x0 = 300, xw = 420, lo = 1000, hi = 1300, X = (v) => x0 + ((v - lo) / (hi - lo)) * xw;
  const yT = 104, yB = 400;
  for (let v = lo; v <= hi; v += 50) { s += L(X(v), yT - 8, X(v), yB, LGREY, { w: 1 }); s += T(X(v), yB + 18, vn(v), { s: 11.5, a: 'middle', c: SL }); }
  s += T(X(1150), yB + 36, 'kilômét mỗi giờ', { s: 12, a: 'middle', c: SL });
  const rows = [
    { t: ['Sóng áp suất Krakatoa, 1883', '(674 tới 726 dặm/giờ)'], a: 1085, b: 1168, c: AMB },
    { t: ['Ước tính sóng Lamb Krakatoa', '(318,8 ± 3 m/s, trích năm 2022)'], m: 1148, e: 11, c: AMB },
    { t: ['Sóng Lamb Hunga Tonga, 2022', '(318,2 ± 6 m/s, ở mặt đất)'], m: 1146, e: 22, c: S1 },
  ];
  rows.forEach((r, i) => {
    const y = yT + 6 + i * 62;
    s += lines(28, y + 8, r.t, { s: 12.8, w: 600, c: INK }, 17);
    if (r.a) { s += R(X(r.a), y - 4, X(r.b) - X(r.a), 22, r.c, { rx: 4 }); s += T(X(r.b) + 8, y + 12, `${vn(r.a)} tới ${vn(r.b)}`, { s: 12, w: 700, c: r.c }); }
    else { s += L(X(r.m - r.e), y + 7, X(r.m + r.e), y + 7, r.c, { w: 3 }); s += L(X(r.m - r.e), y - 1, X(r.m - r.e), y + 15, r.c, { w: 2 }); s += L(X(r.m + r.e), y - 1, X(r.m + r.e), y + 15, r.c, { w: 2 }); s += C(X(r.m), y + 7, 6, r.c); s += T(X(r.m + r.e) + 8, y + 12, `${vn(r.m)} ± ${r.e}`, { s: 12, w: 700, c: r.c }); }
  });
  const yS = yT + 6 + 3 * 62 + 6;
  s += lines(28, yS + 8, ['Tốc độ âm thanh trong không khí', '(theo báo cáo năm 1888)'], { s: 12.8, w: 600, c: INK }, 17);
  [[1164, '−18 °C'], [1218, '10 °C'], [1257, '27 °C']].forEach(([v, t]) => { s += C(X(v), yS + 6, 6, '#FFFFFF', { st: GRN, sw: 2.2 }); s += T(X(v), yS + 28, t, { s: 11.5, w: 700, c: GRN, a: 'middle' }); });
  s += L(X(1164), yS + 6, X(1257), yS + 6, GRN, { w: 1.5, d: '3 3' });
  s += lines(28, H - 74, ['Với tốc độ khoảng 1.100 km/h, sóng cần chừng 36 giờ để đi hết một vòng Trái Đất dài khoảng 40.000 km. Năm 1888, Strachey viết rằng sóng', 'áp suất này "gần như mang đặc tính của âm thanh". Nhiệt độ quy đổi từ độ F: 0 °F ≈ −18 °C, 50 °F = 10 °C, 80 °F ≈ 27 °C.'], { s: 11.2, c: SL, i: 1 }, 15);
  s += lines(28, H - 36, ['Nguồn: G. J. Symons (chủ biên), The Eruption of Krakatoa (1888), phần II của R. Strachey; C. J. Wright và cộng sự, Surface-to-space atmospheric', 'waves from Hunga Tonga-Hunga Ha\'apai eruption, Nature 609: 741-746 (2022), CC BY 4.0.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-krakatoa-wave-speeds.svg', s + tail);
}
console.log('ok');
