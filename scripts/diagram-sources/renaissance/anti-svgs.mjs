import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

const spiral = (cx, cy, r0, r1, turns, c, w = 2) => {
  let d = '';
  const steps = turns * 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / 72) * 2 * Math.PI - Math.PI / 2, r = r0 + ((r1 - r0) * i) / steps;
    d += (i ? ' L ' : 'M ') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
  }
  return P(d, c, { w });
};

// 1. What the dials showed
{
  const W = 760, H = 600;
  let s = head(W, H, 'Sơ đồ hai mặt của cỗ máy Antikythera theo các nghiên cứu năm 2008 và 2021. Mặt trước: vòng hoàng đạo ngoài cùng, bên trong là các vòng chỉ vị trí Mặt Trời, Mặt Trăng và năm hành tinh thời cổ biết: Sao Thủy, Sao Kim, Sao Hỏa, Sao Mộc, Sao Thổ; giữa có quả cầu chỉ pha Mặt Trăng. Mặt sau: phía trên là lịch 19 năm hình xoắn ốc năm vòng, kèm mặt số nhỏ theo chu kỳ bốn năm của các kỳ đại hội như Thế vận hội; phía dưới là mặt số Saros hình xoắn ốc bốn vòng gồm 223 tháng âm lịch, có ký hiệu báo nhật thực và nguyệt thực, kèm mặt số nhỏ Exeligmos để chỉnh giờ dự đoán.');
  s += T(28, 42, 'Một chiếc hộp, hai mặt số', { s: 21, w: 700 });
  s += lines(28, 66, ['Bố cục theo các nghiên cứu năm 2008 và 2021. Phần lớn mặt trước đã mất; vòng các hành tinh là mô hình phục dựng.'], { s: 13.2, c: SL }, 18);
  // front panel
  s += R(28, 90, 340, 420, LAMB, { rx: 12 });
  s += T(198, 118, 'Mặt trước: bầu trời', { s: 15, w: 700, a: 'middle', c: AMB });
  const fx = 198, fy = 300;
  s += C(fx, fy, 140, '#FFF8EC', { st: AMB, sw: 2.5 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; s += L(fx + 128 * Math.cos(a), fy + 128 * Math.sin(a), fx + 140 * Math.cos(a), fy + 140 * Math.sin(a), AMB, { w: 1.5 }); }
  const planets = [['Sao Thổ', 118], ['Sao Mộc', 104], ['Sao Hỏa', 90], ['Mặt Trời', 76], ['Sao Kim', 62], ['Sao Thủy', 48]];
  planets.forEach(([n, r], i) => { s += C(fx, fy, r, 'none', { st: '#C9A66B', sw: 1.2 }); const a = -Math.PI / 2 + (i * 0.55 - 1.2); s += C(fx + r * Math.cos(a), fy + r * Math.sin(a), 4.5, '#8B6B3A'); });
  s += C(fx, fy, 22, '#E5E7EB', { st: SL }) + P(`M ${fx} ${fy - 22} A 22 22 0 0 1 ${fx} ${fy + 22} A 11 22 0 0 0 ${fx} ${fy - 22}`, '#334155', { f: '#334155', w: 1 });
  s += T(fx, fy + 168, 'vòng hoàng đạo ở ngoài cùng', { s: 12, a: 'middle', c: INK });
  s += lines(44, 486, ['sáu vòng trong: Mặt Trời và năm hành tinh; quả', 'cầu ở giữa chỉ pha Mặt Trăng'], { s: 11.8, c: INK }, 15);
  // back panel
  s += R(392, 90, 340, 420, LTEAL, { rx: 12 });
  s += T(562, 118, 'Mặt sau: lịch và nhật thực', { s: 15, w: 700, a: 'middle', c: TEAL });
  s += spiral(530, 210, 22, 78, 5, TEAL, 1.8);
  s += C(650, 168, 24, '#FFFFFF', { st: TEAL }) + T(650, 172, '4 năm', { s: 10.5, a: 'middle', c: TEAL, w: 700 });
  s += lines(612, 214, ['lịch 19 năm,', 'xoắn 5 vòng'], { s: 12, c: INK, w: 700 }, 15);
  s += lines(612, 248, ['mặt số nhỏ: chu kỳ', 'đại hội 4 năm'], { s: 11.5, c: SL }, 14);
  s += spiral(530, 395, 22, 82, 4, '#B91C1C', 1.8);
  [[0.9, 60], [1.6, 70], [2.4, 52], [3.1, 76]].forEach(([t, r]) => { const a = t * 2 * Math.PI - Math.PI / 2; s += R(530 + r * Math.cos(a) - 5, 395 + r * Math.sin(a) - 5, 10, 10, '#FFFFFF', { rx: 2, st: RED }); });
  s += C(700, 458, 18, '#FFFFFF', { st: RED }) + T(700, 462, 'giờ', { s: 10.5, a: 'middle', c: RED, w: 700 });
  s += lines(612, 380, ['Saros: 223 tháng', 'âm lịch, xoắn 4 vòng'], { s: 12, c: INK, w: 700 }, 15);
  s += lines(612, 414, ['ô vuông nhỏ: ký hiệu', 'báo nhật, nguyệt thực'], { s: 11.5, c: SL }, 14);
  s += lines(408, 496, ['mặt số nhỏ "giờ" (Exeligmos): chỉnh giờ dự đoán'], { s: 11.5, c: SL }, 14);
  s += box(28, 522, 704, 40, '#FFFFFF', '', INK, ['Tên các tháng trên lịch có gốc Corinth, gợi ý các thuộc địa của Corinth ở tây bắc Hy Lạp hoặc Syracuse ở Sicily.'], { bs: 12.3, st: LGREY });
  s += lines(28, H - 22, ['Nguồn: Freeth và cộng sự, Nature 444 (2006) và 454 (2008); Freeth và cộng sự, Scientific Reports 11: 5821 (2021).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-antikythera-dials.svg', s + tail);
}

// 2. Pin and slot: uniform turning in, uneven turning out
{
  const W = 760, H = 520;
  let s = head(W, H, 'Sơ đồ cơ cấu chốt và rãnh. Hai bánh răng đặt chồng lên nhau trên hai trục lệch nhau một chút. Bánh dưới quay đều và mang một chiếc chốt. Bánh trên có một rãnh thẳng, chốt trượt trong rãnh. Vì hai trục lệch nhau, khi chốt ở xa trục bánh trên thì bánh trên quay chậm, khi chốt ở gần thì quay nhanh. Đồ thị bên phải: tốc độ bánh dưới là một đường thẳng, tốc độ bánh trên lên xuống trong mỗi vòng. Cỗ máy dùng cách này để Mặt Trăng trên mặt số lúc nhanh lúc chậm như trên bầu trời, theo lý thuyết của Hipparchos.');
  s += T(28, 42, 'Chốt và rãnh: quay đều vào, quay lúc nhanh lúc chậm ra', { s: 21, w: 700 });
  s += lines(28, 66, ['Cách cỗ máy làm Mặt Trăng trên mặt số chạy lúc nhanh lúc chậm, như Mặt Trăng thật trên bầu trời.'], { s: 13.2, c: SL }, 18);
  const ax = 190, ay = 270, bx = 212, by = 262;
  s += C(ax, ay, 120, LS1, { st: S1, sw: 2.5 });
  for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * Math.PI; s += L(ax + 120 * Math.cos(a), ay + 120 * Math.sin(a), ax + 128 * Math.cos(a), ay + 128 * Math.sin(a), S1, { w: 3 }); }
  s += C(bx, by, 86, 'rgba(244,114,48,0.18)', { st: S2, sw: 2.5 });
  s += C(ax, ay, 5, S1) + C(bx, by, 5, S2);
  s += T(ax - 6, ay + 22, 'trục A', { s: 11.5, a: 'end', c: S1, w: 700 }) + T(bx + 10, by + 22, 'trục B', { s: 11.5, c: S2, w: 700 });
  // slot on gear B, pin on gear A
  const pa = -0.6, pr = 70, px = ax + pr * Math.cos(pa), py = ay + pr * Math.sin(pa);
  const sa = Math.atan2(py - by, px - bx);
  s += `<line x1="${(bx + 14 * Math.cos(sa)).toFixed(1)}" y1="${(by + 14 * Math.sin(sa)).toFixed(1)}" x2="${(bx + 84 * Math.cos(sa)).toFixed(1)}" y2="${(by + 84 * Math.sin(sa)).toFixed(1)}" stroke="${S2}" stroke-width="12" stroke-linecap="round" opacity="0.55"/>`;
  s += C(px, py, 7, '#1E293B');
  s += A(px - 70, py - 92, px - 8, py - 10, INK, 1.6) + lines(40, py - 112, ['chốt gắn trên bánh A,', 'trượt trong rãnh của bánh B'], { s: 12, c: INK }, 15);
  s += lines(40, 430, ['Bánh A (xanh) quay đều. Bánh B (cam) nằm trên một trục lệch đi', 'một chút. Khi chốt ở xa trục B, bánh B quay chậm lại; khi chốt ở', 'gần trục B, nó quay nhanh lên.'], { s: 12.3, c: INK }, 17);
  // speed graph
  const gx = 430, gy = 130, gw = 290, gh = 220;
  s += R(gx - 10, gy - 30, gw + 30, gh + 80, '#FFFFFF', { rx: 10, st: LGREY });
  s += T(gx, gy - 8, 'tốc độ quay trong một vòng', { s: 13, w: 700, c: INK });
  s += L(gx, gy + gh, gx + gw, gy + gh, SL) + L(gx, gy, gx, gy + gh, SL);
  s += L(gx, gy + gh / 2, gx + gw, gy + gh / 2, S1, { w: 3 });
  let d = '';
  for (let i = 0; i <= 60; i++) { const t = i / 60, x = gx + t * gw, y = gy + gh / 2 - 58 * Math.sin(t * 2 * Math.PI); d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1); }
  s += P(d, S2, { w: 3 });
  s += T(gx + gw * 0.75, gy + gh / 2 - 8, 'bánh A: đều', { s: 11.5, a: 'middle', c: S1, w: 700 });
  s += T(gx + gw * 0.25, gy + gh / 2 - 66, 'nhanh', { s: 11.5, a: 'middle', c: S2, w: 700 });
  s += T(gx + gw * 0.75, gy + gh / 2 + 74, 'chậm', { s: 11.5, a: 'middle', c: S2, w: 700 });
  s += T(gx + gw / 2, gy + gh + 20, 'một vòng quay', { s: 11.5, a: 'middle', c: SL });
  s += lines(gx, gy + gh + 44, ['Đường cam là hình minh họa, không đo từ cỗ máy.'], { s: 11.2, c: SL, i: 1 }, 15);
  s += lines(28, H - 38, ['Nguồn: Freeth và cộng sự, Nature 444: 587-591 (2006), tóm tắt: cơ cấu bánh răng hiện thực hóa lý thuyết của Hipparchos về chuyển động', 'không đều của Mặt Trăng; Freeth và cộng sự, Scientific Reports 11: 5821 (2021): chốt và rãnh trên các trục lệch tâm tạo chuyển động biến đổi.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-antikythera-pin-and-slot.svg', s + tail);
}

// 3. 120 years of decoding, and how little survives
{
  const W = 760, H = 610;
  let s = head(W, H, 'Dòng thời gian giải mã cỗ máy Antikythera. 1900: thợ lặn bắt bọt biển tìm thấy con tàu đắm ở độ sâu 40 tới 50 m. 1900 tới 1902: hải quân Hy Lạp hỗ trợ trục vớt. 1905 tới 1906: A. Rehm ghi chép về một mặt số hành tinh. 1974: D. de Solla Price xuất bản Gears from the Greeks. 2002: M. T. Wright dựng hệ thống hành tinh đầu tiên chạy được. 2005: chụp cắt lớp tia X và chụp bề mặt ở Athens. 2006: phát hiện chức năng dự đoán nhật thực và lý thuyết Mặt Trăng của Hipparchos. 2008: tên tháng gốc Corinth và mặt số đại hội bốn năm. 2021: mô hình mặt trước với vòng các hành tinh. Bên dưới: 82 mảnh gồm 7 mảnh lớn và 75 mảnh nhỏ; ít nhất 30 bánh răng, 27 cái trong mảnh A; khoảng 3.000 trong ước tính 15.000 ký tự đã đọc được; chỉ còn khoảng một phần ba cỗ máy.');
  s += T(28, 42, 'Hơn một thế kỷ để đọc một khối đồng gỉ', { s: 21, w: 700 });
  s += lines(28, 66, ['Mỗi bước mới cần thêm dữ liệu: ảnh chụp, rồi tia X, rồi từng ký tự khắc cao trung bình 1,6 mm.'], { s: 13.2, c: SL }, 18);
  const ev = [
    ['1900', 'thợ lặn bắt bọt biển tìm thấy tàu đắm, sâu 40-50 m', GREY],
    ['1900-02', 'hải quân Hy Lạp hỗ trợ trục vớt tượng, đồ vật và khối đồng', GREY],
    ['1905-06', 'A. Rehm phác một mặt số hành tinh, nhưng thiếu dữ liệu', AMB],
    ['1974', 'D. de Solla Price, Gears from the Greeks: có bánh răng đã mất', AMB],
    ['2002', 'M. T. Wright dựng hệ hành tinh đầu tiên chạy được', AMB],
    ['2005', 'chụp cắt lớp tia X và chụp bề mặt 82 mảnh tại Athens', S1],
    ['2006', 'dự đoán nhật, nguyệt thực; lý thuyết Mặt Trăng của Hipparchos', S1],
    ['2008', 'tên tháng gốc Corinth; mặt số chu kỳ đại hội 4 năm', S1],
    ['2021', 'mô hình mặt trước: Mặt Trời, Mặt Trăng và năm hành tinh', RED],
  ];
  const x = 120, y0 = 96, dy = 34;
  s += L(x, y0, x, y0 + dy * (ev.length - 1), LGREY, { w: 3 });
  ev.forEach(([yr, t, c], i) => { const y = y0 + i * dy; s += C(x, y, 7, c) + T(x - 16, y + 5, yr, { s: 13, w: 700, a: 'end', c }) + T(x + 18, y + 5, t, { s: 12.8, c: INK }); });
  const tiles = [
    ['82 mảnh', ['7 mảnh lớn A-G', 'và 75 mảnh nhỏ'], TEAL, LTEAL],
    ['≥ 30 bánh răng', ['27 cái nằm', 'trong mảnh A'], AMB, LAMB],
    ['3.000 / 15.000', ['ký tự đã đọc /', 'ước tính ban đầu'], S1, LS1],
    ['khoảng 1/3', ['phần cỗ máy', 'còn sót lại'], RED, LRED],
  ];
  tiles.forEach(([big, small, c, lc], i) => { const tx = 28 + i * 178; s += R(tx, 420, 168, 92, lc, { rx: 10 }) + T(tx + 12, 456, big, { s: 19, w: 700, c }) + lines(tx + 12, 480, small, { s: 11.5, c: INK }, 15); });
  s += R(28, 524, 704, 12, LGREY, { rx: 6 }) + R(28, 524, 704 * 0.2, 12, S1, { rx: 6 });
  s += T(28 + 704 * 0.2 + 8, 534, 'khoảng 20% số ký tự đã đọc được', { s: 11.5, c: S1, w: 700 });
  s += lines(28, H - 38, ['Nguồn: Woods Hole Oceanographic Institution, trang về tàu đắm Antikythera; Freeth và cộng sự, Scientific Reports 11: 5821 (2021); Freeth,', 'PLOS ONE 9: e103275 (2014); Pakzad và cộng sự, PLOS ONE 13: e0207430 (2018); Freeth và cộng sự, Nature (2006, 2008).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-antikythera-decoding-timeline.svg', s + tail);
}
console.log('ok');
