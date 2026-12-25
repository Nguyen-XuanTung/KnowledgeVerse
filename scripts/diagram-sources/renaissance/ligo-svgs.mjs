import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

const sup = (n) => String(n).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

// 1. Powers of ten: from a 4 km arm to the change GW150914 caused
{
  const W = 760, H = 640;
  let s = head(W, H, 'Thang lũy thừa của mười theo chiều dọc, từ 10 mũ 4 mét ở trên cùng xuống 10 mũ âm 20 mét ở dưới cùng, mỗi nấc nhỏ đi mười lần. Các mốc: cánh tay LIGO dài 4 km; một mét; một milimét; đường kính một proton cỡ 10 mũ âm 15 mét; thay đổi chênh lệch chiều dài hai cánh tay lúc tín hiệu GW150914 mạnh nhất, khoảng 4 nhân 10 mũ âm 18 mét, nhỏ hơn proton hàng trăm lần; và mức LIGO nói có thể nhận ra, nhỏ hơn 10 mũ âm 19 mét. Bên phải giải thích: biến dạng 1,0 nhân 10 mũ âm 21 nhân với chiều dài cánh tay 4 km ra 4 nhân 10 mũ âm 18 mét.');
  s += T(28, 42, 'Một cánh tay 4 km co giãn bao nhiêu?', { s: 21, w: 700 });
  s += T(28, 66, 'Mỗi nấc trên thang nhỏ đi mười lần. Thang tính bằng mét.', { s: 13.2, c: SL });
  const x = 150, y0 = 96, y1 = 600, e0 = 4, e1 = -20;
  const Y = (e) => y0 + ((e0 - e) / (e0 - e1)) * (y1 - y0);
  s += L(x, y0, x, y1, INK, { w: 2 });
  for (let e = e0; e >= e1; e--) {
    const major = e % 4 === 0 || e === -15 || e === -18 || e === -19;
    s += L(x - (major ? 10 : 5), Y(e), x, Y(e), INK, { w: 1.2 });
    if (e % 4 === 0) s += T(x - 16, Y(e) + 4, '10' + sup(e), { s: 13, a: 'end', c: INK });
  }
  const mark = (e, label, sub, c, bold = true, dy = 0) => {
    let g = C(x, Y(e), 6, c);
    g += P(`M ${x + 8} ${Y(e)} L ${x + 26} ${Y(e)} L ${x + 40} ${Y(e) + dy}`, c, { w: 1.2 });
    g += T(x + 48, Y(e) + 4 + dy, label, { s: 13.4, w: bold ? 700 : 400, c });
    if (sub) g += T(x + 48, Y(e) + 22 + dy, sub, { s: 12, c: SL });
    return g;
  };
  s += mark(Math.log10(4000), 'Cánh tay LIGO: 4 km', '4 × 10³ m', TEAL);
  s += mark(0, '1 mét', '', SL, false);
  s += mark(-3, '1 milimét', '', SL, false);
  s += mark(-15, 'Đường kính một proton: cỡ 10⁻¹⁵ m', 'theo cách LIGO ví von', SL);
  s += mark(Math.log10(4e-18), 'GW150914 lúc mạnh nhất: khoảng 4 × 10⁻¹⁸ m', 'nhỏ hơn proton hàng trăm lần', RED, true, -14);
  s += mark(-19, 'LIGO nói nhận ra được thay đổi nhỏ hơn 10⁻¹⁹ m', '', AMB, true, 12);
  // explanation box
  const bx = 470, by = 110, bw = 262;
  s += R(bx, by, bw, 210, LTEAL, { rx: 10 });
  s += T(bx + 14, by + 26, 'Con số 4 × 10⁻¹⁸ m từ đâu ra', { s: 13.6, w: 700, c: TEAL });
  s += lines(bx + 14, by + 50, ['Biến dạng lớn nhất của sóng:', 'h = 1,0 × 10⁻²¹', '', 'Chênh lệch chiều dài hai cánh tay:', 'ΔL = h × L', '= 1,0 × 10⁻²¹ × 4.000 m', '≈ 4 × 10⁻¹⁸ m'], { s: 12.6, c: INK }, 19);
  s += T(28, 628, 'Nguồn: Abbott và cộng sự, Physical Review Letters 116 (2016); thông cáo LIGO Caltech 11/2/2016. Phép nhân của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-ligo-scale.svg', s);
}

// 2. Two sites, 3002 km apart: why the 6.9 ms gap matters
{
  const W = 760, H = 520;
  let s = head(W, H, 'Sơ đồ hai đài quan sát LIGO: Hanford ở bang Washington, phía tây bắc nước Mỹ, và Livingston ở bang Louisiana, phía đông nam, cách nhau 3.002 km. Ánh sáng, và cả sóng hấp dẫn, cần khoảng 10 mili giây để đi hết quãng ấy. Bên dưới là một trục thời gian: tín hiệu GW150914 tới Livingston trước, rồi 6,9 mili giây sau mới tới Hanford. Khoảng chênh nhỏ hơn 10 mili giây đúng như với một sóng đi bằng tốc độ ánh sáng, và thứ tự tới cho biết nguồn nằm ở bầu trời bán cầu nam. Một nhiễu ở chỗ một máy dò, như xe tải hay động đất nhỏ, sẽ không xuất hiện cùng lúc ở máy kia.');
  s += T(28, 42, 'Hai máy dò cách nhau 3.002 km, và 6,9 mili giây', { s: 21, w: 700 });
  s += T(28, 66, 'Sơ đồ không theo tỉ lệ bản đồ.', { s: 13.2, c: SL });
  s += R(28, 84, 704, 230, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  const hx = 150, hy = 140, lx = 610, ly = 250;
  const site = (x, y, name, state, c) => {
    let g = R(x - 4, y - 40, 8, 40, c, { rx: 2 }) + R(x - 4, y - 4, 40, 8, c, { rx: 2 }) + C(x, y, 7, c);
    g += T(x - 10, y + 28, name, { s: 15, w: 700, c });
    g += T(x - 10, y + 46, state, { s: 12, c: SL });
    return g;
  };
  s += P(`M ${hx + 10} ${hy + 6} L ${lx - 10} ${ly - 6}`, GREY, { w: 1.5, d: '6 4' });
  s += T((hx + lx) / 2 + 14, (hy + ly) / 2 - 12, '3.002 km', { s: 14, w: 700, c: INK });
  s += T((hx + lx) / 2 + 14, (hy + ly) / 2 + 6, 'ánh sáng đi hết khoảng 10 ms', { s: 12.4, c: SL });
  s += site(hx, hy, 'Hanford', 'bang Washington', TEAL);
  s += site(lx, ly, 'Livingston', 'bang Louisiana', AMB);
  // time axis
  const ty = 380, tx0 = 120, tx1 = 680, ms = (t) => tx0 + (t / 12) * (tx1 - tx0);
  s += L(tx0, ty, tx1, ty, INK, { w: 1.6 });
  for (let t = 0; t <= 12; t += 2) s += L(ms(t), ty, ms(t), ty + 6, INK, { w: 1 }) + T(ms(t), ty + 22, t + ' ms', { s: 11.4, a: 'middle', c: SL });
  s += C(ms(0), ty, 8, AMB) + T(ms(0), ty - 16, 'tới Livingston', { s: 12.4, w: 700, a: 'middle', c: AMB });
  s += C(ms(6.9), ty, 8, TEAL) + T(ms(6.9), ty - 16, 'tới Hanford: 6,9 ms sau', { s: 12.4, w: 700, a: 'middle', c: TEAL });
  s += L(ms(10), ty - 30, ms(10), ty + 8, RED, { w: 1.4, d: '4 3' }) + T(ms(10) + 6, ty - 34, 'giới hạn: khoảng 10 ms', { s: 11.6, c: RED });
  s += lines(28, 438, ['Chênh lệch nhỏ hơn 10 ms, đúng như với một sóng đi bằng tốc độ ánh sáng. Thứ tự tới cho biết nguồn nằm ở bầu trời', 'bán cầu nam. Hai máy dò ở xa nhau cũng giúp phân biệt sóng thật với nhiễu tại chỗ của từng máy.'], { s: 12.4, c: INK }, 18);
  s += T(28, 506, 'Nguồn: Abbott và cộng sự, PRL 2016 (6,9 ms); LIGO Caltech (3.002 km, bán cầu nam). Thời gian ánh sáng do KnowledgeVerse tính.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-ligo-two-sites.svg', s);
}

// 3. Mass budget of GW150914
{
  const W = 760, H = 500;
  let s = head(W, H, 'Sơ đồ khối lượng của vụ sáp nhập GW150914, tính bằng khối lượng Mặt Trời. Bên trái: hai lỗ đen 36 và 29 lần khối lượng Mặt Trời, cộng lại 65. Bên phải: lỗ đen sau cùng 62 lần khối lượng Mặt Trời, cộng với khoảng 3 lần khối lượng Mặt Trời đã biến thành năng lượng sóng hấp dẫn. Bên dưới: công suất lúc mạnh nhất khoảng 3,6 nhân 10 mũ 56 erg mỗi giây; theo LIGO, gấp khoảng 50 lần công suất của toàn bộ vũ trụ nhìn thấy được. Mọi con số có sai số; các giá trị là trung vị.');
  s += T(28, 42, 'Ba lần khối lượng Mặt Trời biến thành sóng', { s: 21, w: 700 });
  s += T(28, 66, 'Khối lượng tính bằng số lần khối lượng Mặt Trời. Giá trị trung vị, có sai số.', { s: 13.2, c: SL });
  const k = 7, bx = 80, by = 120;
  // before
  s += T(bx, by - 14, 'Trước khi sáp nhập', { s: 14, w: 700, c: INK });
  s += R(bx, by, 36 * k, 40, TEAL, { rx: 6 }) + T(bx + 12, by + 26, 'lỗ đen thứ nhất: 36', { s: 13, w: 700, c: '#FFFFFF' });
  s += R(bx + 36 * k + 4, by, 29 * k, 40, '#2B7A8C', { rx: 6 }) + T(bx + 36 * k + 16, by + 26, 'thứ hai: 29', { s: 13, w: 700, c: '#FFFFFF' });
  s += T(bx + 65 * k + 16, by + 26, '= 65', { s: 16, w: 700, c: INK });
  // after
  const ay = 230;
  s += T(bx, ay - 14, 'Sau khi sáp nhập', { s: 14, w: 700, c: INK });
  s += R(bx, ay, 62 * k, 40, INK, { rx: 6 }) + T(bx + 12, ay + 26, 'lỗ đen sau cùng: 62', { s: 13, w: 700, c: '#FFFFFF' });
  s += R(bx + 62 * k + 4, ay, 3 * k, 40, RED, { rx: 4 });
  s += A(bx + 62 * k + 40, ay + 20, bx + 62 * k + 70, ay + 20, RED, 2);
  s += lines(bx + 62 * k + 78, ay + 14, ['khoảng 3 lần khối lượng', 'Mặt Trời thành năng lượng', 'sóng hấp dẫn'], { s: 12.4, w: 700, c: RED }, 16);
  // power box
  const py = 320;
  s += R(28, py, 704, 128, LAMB, { rx: 10 });
  s += T(44, py + 28, 'Trong chưa đầy một giây', { s: 14.5, w: 700, c: AMB });
  s += lines(44, py + 54, ['Công suất lúc mạnh nhất: khoảng 3,6 × 10⁵⁶ erg mỗi giây (tức 3,6 × 10⁴⁹ oát).', 'Theo LIGO, gấp khoảng 50 lần công suất của toàn bộ vũ trụ nhìn thấy được.', 'Bài báo ghi rằng phần năng lượng ấy được bức xạ dưới dạng sóng hấp dẫn, tức gợn sóng của không thời gian.'], { s: 12.6, c: INK }, 19);
  s += T(28, 482, 'Nguồn: Abbott và cộng sự, Physical Review Letters 116 (2016): 061102, bảng I và mục V; thông cáo của LIGO Caltech ngày 11/2/2016.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-gw150914-mass.svg', s);
}
console.log('ok');
