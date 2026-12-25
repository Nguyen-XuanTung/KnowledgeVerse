import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

const URAN = '#65A30D', LURAN = '#D9F99D', PAPER = '#1F2937', PLATE = '#CBD5E1', CU = '#B45309';

// layered stack seen from the side: salt crust, copper cross, black paper, plate
const stack = (x, y, w, o = {}) => {
  let s = '';
  s += R(x + w * 0.18, y, w * 0.64, 12, URAN, { rx: 3 }); // uranium salt crust
  if (o.cross) s += R(x + w * 0.38, y + 13, w * 0.24, 4, CU, { rx: 1 }); // thin copper cross (edge on)
  s += R(x, y + 18, w, 6, PAPER, { rx: 1 }) + R(x, y + 25, w, 6, PAPER, { rx: 1 }); // two sheets of black paper
  s += R(x, y + 32, w, 10, PLATE, { rx: 2, st: '#94A3B8' }); // photographic plate
  return s;
};

// 1. The set-up: what he planned (sunlight) and the test that answered him (closed box in the dark)
{
  const W = 760, H = 700;
  let s = head(W, H, 'Sơ đồ ba phần về thí nghiệm của Henri Becquerel năm 1896. Phần trái: thí nghiệm ông dự định, nhìn từ bên cạnh. Từ trên xuống là miếng muối sulfat kép của urani và kali màu lục, một chữ thập bằng đồng mỏng khoảng 0,1 mm, hai lớp giấy đen dày và tấm kính ảnh Lumière. Mặt Trời chiếu vào miếng muối; ông nghĩ nắng làm muối phát lân quang và kèm theo một thứ tia vô hình đi xuyên giấy đen. Phần phải: thí nghiệm kiểm tra ngày 1/3/1896 trong phòng tối. Tấm kính ảnh nằm trong một hộp các tông, hộp ấy nằm trong một hộp các tông khác, cất trong ngăn kéo; một miếng muối đặt thẳng lên lớp ảnh, một miếng ngăn bằng tấm thủy tinh mỏng; không có ánh sáng nào lọt vào. Sau năm giờ rửa ra, hình hai miếng muối vẫn hiện đen. Phần dưới: hình trên tấm phim sau khi rửa, vệt đen là chỗ tia chiếu tới, chữ thập bằng đồng để lại một bóng sáng hơn vì đồng chặn bớt tia.');
  s += T(28, 42, 'Becquerel nghĩ nắng là thứ khởi động mọi chuyện', { s: 21, w: 700 });
  s += lines(28, 66, ['Theo các thông báo của ông trước Viện Hàn lâm Khoa học Pháp ngày 24/2 và 2/3/1896.'], { s: 13.2, c: SL }, 18);

  // Panel A
  const ax = 28, ay = 92, aw = 372, ah = 340;
  s += R(ax, ay, aw, ah, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  s += T(ax + 14, ay + 26, 'Ông dự định: phơi nắng', { s: 14.5, w: 700, c: AMB });
  // sun
  s += C(ax + 60, ay + 72, 20, '#F59E0B');
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; s += L(ax + 60 + 25 * Math.cos(a), ay + 72 + 25 * Math.sin(a), ax + 60 + 32 * Math.cos(a), ay + 72 + 32 * Math.sin(a), '#F59E0B', { w: 2.5 }); }
  s += A(ax + 82, ay + 92, ax + 150, ay + 150, '#F59E0B', 3);
  const sx = ax + 70, sy = ay + 160, sw = 240;
  s += stack(sx, sy, sw, { cross: true });
  const leg = [[URAN, 'muối sulfat kép của urani và kali'], [CU, 'chữ thập bằng đồng, dày khoảng 0,1 mm'], [PAPER, 'hai lớp giấy đen rất dày'], [PLATE, 'tấm kính ảnh Lumière']];
  leg.forEach(([c, txt], i) => { const y = sy + 66 + i * 19; s += R(ax + 30, y - 10, 22, 11, c, { rx: 2, st: c === PLATE ? '#94A3B8' : undefined }) + T(ax + 60, y, txt, { s: 11.8, c: INK }); });
  s += lines(ax + 14, ay + ah - 30, ['Giả thuyết: nắng làm muối phát lân quang,', 'kèm theo một thứ tia vô hình xuyên giấy đen.'], { s: 11.8, c: SL }, 16);

  // Panel B
  const bx = 416, by = 92, bw = 316, bh = 340;
  s += R(bx, by, bw, bh, '#F1F5F9', { rx: 10, st: '#CBD5E1' });
  s += T(bx + 14, by + 26, 'Kiểm tra ngày 1/3: không có ánh sáng', { s: 14.5, w: 700, c: TEAL });
  // drawer
  s += R(bx + 24, by + 52, bw - 48, 200, '#E7D8BF', { rx: 6, st: '#A8916B' });
  s += T(bx + bw / 2, by + 246, 'ngăn kéo', { s: 11.2, a: 'middle', c: '#6B5B3E' });
  // outer box, inner box
  s += R(bx + 44, by + 68, bw - 88, 156, '#B7A27E', { rx: 4 });
  s += T(bx + 52, by + 84, 'hộp các tông ngoài', { s: 10.8, c: '#3F3424' });
  s += R(bx + 64, by + 94, bw - 128, 116, '#8D7A58', { rx: 4 });
  s += T(bx + 72, by + 110, 'hộp các tông trong', { s: 10.8, c: '#F8F5EE' });
  // plate inside with two salt pieces
  const px = bx + 72, py = by + 160, pw = bw - 144;
  s += R(px, py, pw, 10, PLATE, { rx: 2, st: '#94A3B8' });
  s += R(px + 18, py - 11, 52, 11, URAN, { rx: 4 }); // directly on emulsion
  s += R(px + pw - 76, py - 4, 60, 4, '#E0F2FE', { rx: 1, st: '#7DD3FC' }); // thin glass
  s += R(px + pw - 70, py - 15, 48, 11, URAN, { rx: 4 });
  s += T(px + 40, py + 28, 'đặt thẳng', { s: 10.8, a: 'middle', c: '#F8F5EE' });
  s += T(px + pw - 44, py + 28, 'có kính ngăn', { s: 10.8, a: 'middle', c: '#F8F5EE' });
  s += lines(bx + 14, by + bh - 52, ['Sau 5 giờ trong tối, rửa ra,', 'hình hai miếng muối vẫn hiện đen.'], { s: 11.8, c: INK, w: 700 }, 16);

  // Panel C: the developed plate
  const cy = 456;
  s += T(28, cy + 8, 'Trên tấm phim sau khi rửa', { s: 14.5, w: 700, c: INK });
  const gx = 60, gy = cy + 24, gw = 300, gh = 150;
  s += R(gx, gy, gw, gh, '#E5E7EB', { rx: 4, st: '#9CA3AF' });
  s += `<ellipse cx="${gx + 150}" cy="${gy + 75}" rx="96" ry="50" fill="#111827" fill-opacity="0.82"/>`;
  s += R(gx + 140, gy + 38, 20, 74, '#9CA3AF', { rx: 2 }) + R(gx + 112, gy + 63, 76, 20, '#9CA3AF', { rx: 2 });
  s += lines(400, cy + 52, ['Vệt đen: tia từ muối urani đã đi qua giấy đen', 'và làm biến đổi muối bạc trong lớp ảnh.'], { s: 12.2, c: INK }, 17);
  s += lines(400, cy + 104, ['Chữ thập sáng hơn: đồng chặn bớt tia,', 'nhưng không chặn hết, nên bóng vẫn xám.'], { s: 12.2, c: INK }, 17);
  s += lines(28, H - 42, ['Hình vẽ không theo tỉ lệ. Nguồn: H. Becquerel, Comptes rendus 122 (1896): 420-421 và 501-503;', 'bài giảng Nobel của Becquerel năm 1903 (hình 1: tia đi qua giấy đen và tấm đồng mỏng hình chữ thập).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-becquerel-plate-setup.svg', s + tail);
}

// 2. Electroscope numbers
{
  const W = 760, H = 580;
  let s = head(W, H, 'Hai biểu đồ về số đo bằng điện nghiệm của Becquerel năm 1896. Biểu đồ trái, theo thông báo ngày 9/3/1896, là thời gian để lượng điện làm hai lá vàng xòe 12 độ thoát hết. Miếng muối urani đặt ngay dưới lá vàng, cách 1 tới 3 cm: 21 tới 25 phút với điện âm, 23 phút với điện dương. Cũng đặt dưới lá vàng nhưng kẹp thêm tấm nhôm dày 2 mm: 1 giờ 52 phút, tức 112 phút. Miếng muối đặt bên ngoài, sau ô cửa nhôm dày 0,12 mm: 1 giờ 48 phút, tức 108 phút. Biểu đồ phải, theo thông báo ngày 18/5/1896, là tốc độ hai lá vàng khép lại khi đặt mẫu phía trên điện nghiệm: đĩa urani đúc 78,75, muối sulfat kép urani và kali 21,53, tức urani nhanh gấp 3,65 lần.');
  s += T(28, 42, 'Đo thứ tia vô hình bằng hai lá vàng', { s: 21, w: 700 });
  s += lines(28, 66, ['Tia từ urani làm không khí dẫn điện, nên điện tích thoát dần và hai lá vàng của điện nghiệm khép lại.'], { s: 13.2, c: SL }, 18);

  // Left: time to discharge (minutes)
  const lx = 28, ly = 96;
  s += T(lx, ly + 10, 'Thời gian để lá vàng xòe 12° khép lại hết', { s: 14.5, w: 700, c: TEAL });
  s += T(lx, ly + 30, 'thông báo ngày 9/3/1896, cùng một miếng muối 45 × 25 mm', { s: 11.8, c: SL });
  const x0 = 250, x1 = 700, maxM = 120, X = (m) => x0 + (m / maxM) * (x1 - x0);
  const rows = [
    { lbl: ['Muối đặt ngay dưới lá vàng,', 'cách 1 tới 3 cm'], lo: 21, hi: 25, v: 23, txt: '21 tới 25 phút', c: URAN },
    { lbl: ['Như trên, kẹp thêm', 'tấm nhôm dày 2 mm'], v: 112, txt: '1 giờ 52 phút', c: GREY },
    { lbl: ['Muối ở ngoài, sau ô cửa', 'nhôm dày 0,12 mm'], v: 108, txt: '1 giờ 48 phút', c: GREY },
  ];
  const ry0 = ly + 66, rh = 64;
  for (let m = 0; m <= maxM; m += 30) { s += L(X(m), ry0 - 8, X(m), ry0 + rows.length * rh - 10, LGREY, { w: 1 }); s += T(X(m), ry0 + rows.length * rh + 8, `${m}`, { s: 11.5, a: 'middle', c: SL }); }
  s += T(X(maxM / 2), ry0 + rows.length * rh + 28, 'phút', { s: 11.5, a: 'middle', c: SL });
  rows.forEach((r, i) => {
    const y = ry0 + i * rh;
    s += lines(lx, y + 14, r.lbl, { s: 12.2, c: INK }, 16);
    s += bar(x0, y, X(r.v) - x0, 28, r.c);
    if (r.lo) s += L(X(r.lo), y + 14, X(r.hi), y + 14, '#1A2E05', { w: 2 }) + L(X(r.lo), y + 7, X(r.lo), y + 21, '#1A2E05', { w: 2 }) + L(X(r.hi), y + 7, X(r.hi), y + 21, '#1A2E05', { w: 2 });
    s += T((r.hi ? X(r.hi) : X(r.v)) + (r.v > 90 ? -8 : 10), y + 19, r.txt, { s: 12, w: 700, a: r.v > 90 ? 'end' : 'start', c: r.v > 90 ? '#FFFFFF' : INK });
  });

  // Right: metal vs salt (lower band)
  const ry = 402;
  s += T(lx, ry, 'Urani kim loại so với muối urani', { s: 14.5, w: 700, c: TEAL });
  s += T(lx, ry + 20, 'thông báo ngày 18/5/1896, tốc độ lá vàng khép lại khi đặt mẫu phía trên điện nghiệm', { s: 11.8, c: SL });
  const mx0 = 250, mx1 = 700, MX = (v) => mx0 + (v / 90) * (mx1 - mx0);
  const mrows = [['Đĩa urani đúc', 78.75, RED], ['Muối sulfat kép urani và kali', 21.53, URAN]];
  mrows.forEach(([lbl, v, c], i) => {
    const y = ry + 40 + i * 44;
    s += T(lx, y + 19, lbl, { s: 12.2, c: INK });
    s += bar(mx0, y, MX(v) - mx0, 28, c);
    s += T(MX(v) + 10, y + 19, vn(v, 2), { s: 12.5, w: 700, c: INK });
  });
  s += T(MX(21.53) + 70, ry + 103, '← urani nhanh gấp 3,65 lần', { s: 13.5, w: 700, c: RED });
  s += lines(28, H - 42, ['Đơn vị của tốc độ không được ghi lại cho loạt đo thứ hai; chỉ tỷ số giữa hai con số là có nghĩa.', 'Nguồn: H. Becquerel, Comptes rendus 122 (1896): 559-564 và 1086-1088.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-becquerel-electroscope.svg', s + tail);
}

// 3. Timeline 1896-1903
{
  const W = 760, H = 760;
  const ev = [
    ['Đầu 1896', 'Tin về tia X của Röntgen tới Paris', 'Becquerel định thử xem chất lân quang có phát ra tia tương tự không.', SL],
    ['24/2/1896', 'Thông báo thứ nhất', 'Muối urani phơi nắng làm đen tấm kính ảnh bọc hai lớp giấy đen.', AMB],
    ['26 và 27/2', 'Trời âm u, nắng chỉ ló từng lúc', 'Các thí nghiệm, muối vẫn đặt sẵn, được cất vào ngăn kéo.', SL],
    ['1/3', 'Rửa phim: hình đậm bất ngờ', 'Thí nghiệm trong hộp kín, rửa sau 5 giờ, hình vẫn hiện.', RED],
    ['2/3', 'Thông báo thứ hai', 'Tia phát ra cả trong bóng tối; ông chưa dám nêu giả thuyết.', AMB],
    ['3/3 tới 9/3', 'Giữ các mẫu trong tối liên tục', 'Sau hơn 160 giờ, tia không yếu đi; kẽm sulfua lân quang không có tác dụng.', SL],
    ['9/3', 'Thông báo thứ ba', 'Tia làm điện nghiệm phóng điện; đo được bằng con số.', AMB],
    ['3/5', 'Các mẫu chuyển sang hộp chì hai lớp', 'Đã hai tháng trong tối, chúng vẫn phát tia.', SL],
    ['18/5/1896', 'Thông báo thứ tư', 'Mọi muối urani đều phát tia, lân quang hay không; urani kim loại mạnh hơn.', RED],
    ['1898', 'Thori; rồi polonium và radium', 'Schmidt và Marie Curie tìm ra thori; ông bà Curie tách polonium, radium.', TEAL],
    ['12/1903', 'Giải Nobel Vật lý', 'Một nửa cho Becquerel, một nửa cho Pierre và Marie Curie.', TEAL],
  ];
  let s = head(W, H, 'Mốc thời gian từ đầu năm 1896 tới năm 1903. ' + ev.map(([d, t, b]) => `${d}: ${t}. ${b}`).join(' '));
  s += T(28, 42, 'Sáu ngày từ tấm phim phơi nắng tới bằng chứng trong bóng tối', { s: 20, w: 700 });
  s += lines(28, 66, ['Các mốc theo bốn thông báo của Becquerel năm 1896 và bài giảng Nobel của ông năm 1903.'], { s: 13.2, c: SL }, 18);
  const lineX = 170, y0 = 108, dy = 56;
  s += L(lineX, y0 - 6, lineX, y0 + (ev.length - 1) * dy + 10, '#CBD5E1', { w: 3 });
  // bracket for the 6 days
  s += P(`M ${lineX - 118} ${y0 + dy - 6} L ${lineX - 126} ${y0 + dy - 6} L ${lineX - 126} ${y0 + 3 * dy + 6} L ${lineX - 118} ${y0 + 3 * dy + 6}`, RED, { w: 2 });
  s += `<text x="${lineX - 134}" y="${y0 + 2 * dy}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${RED}" transform="rotate(-90 ${lineX - 134} ${y0 + 2 * dy})">6 ngày</text>`;
  ev.forEach(([d, t, b, c], i) => {
    const y = y0 + i * dy;
    s += C(lineX, y, 7, c, { st: '#FFFFFF', sw: 2 });
    s += T(lineX - 16, y + 5, d, { s: 12.5, w: 700, a: 'end', c: INK });
    s += T(lineX + 20, y + 5, t, { s: 13.2, w: 700, c });
    s += T(lineX + 20, y + 24, b, { s: 12, c: INK });
  });
  s += lines(28, H - 42, ['Khoảng cách giữa các mốc không theo tỉ lệ thời gian.', 'Nguồn: H. Becquerel, Comptes rendus 122 (1896): 420-421, 501-503, 559-564, 1086-1088; bài giảng Nobel, 11/12/1903.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-becquerel-1896-timeline.svg', s + tail);
}
console.log('ok');
