import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

// 1. Wind speeds the old hypotheses needed vs the breeze actually measured
{
  const W = 760, H = 540;
  let s = head(W, H, 'Biểu đồ thanh so sánh tốc độ gió. Gió đều đo được khi đá trượt năm 2013 và 2014: 4 tới 5 mét mỗi giây, cơn giật mạnh nhất ghi được 8,4 mét mỗi giây. Thử nghiệm dùng luồng gió từ cánh quạt máy bay trên mặt hồ ướt: phải hơn 20 mét mỗi giây mới đẩy được đá. Phép tính từ thử nghiệm ma sát của W. Sharp: 33 tới 45 mét mỗi giây. Phép tính cho những hòn đá thấp: tới 80 mét mỗi giây. Một đường mốc đánh dấu gió cấp 12, tức sức gió bão, từ 32,7 mét mỗi giây.');
  s += T(28, 42, 'Người ta từng nghĩ cần gió bão. Thực tế chỉ là gió nhẹ', { s: 21, w: 700 });
  s += lines(28, 66, ['Tốc độ gió cần để đẩy đá theo các giả thuyết trước năm 2014, so với gió đo được khi đá trượt thật.'], { s: 13.2, c: SL }, 18);
  const x0 = 250, xw = 470, max = 85, k = xw / max, X = (v) => x0 + v * k;
  const yTop = 104, yBot = 420;
  for (let v = 0; v <= 80; v += 20) {
    s += L(X(v), yTop - 6, X(v), yBot, LGREY, { w: 1 });
    s += T(X(v), yBot + 18, `${v}`, { s: 12, a: 'middle', c: SL });
  }
  s += T(x0 + xw / 2, yBot + 38, 'mét mỗi giây (1 m/s = 3,6 km/h)', { s: 12, a: 'middle', c: SL });
  const rows = [
    { t: ['Gió đều khi đá trượt,', '12/2013 tới 1/2014'], a: 4, b: 5, c: TEAL, lab: '4-5 m/s, khoảng 15 km/h', gust: 8.4 },
    { t: ['Thử bằng luồng gió cánh', 'quạt máy bay trên hồ ướt'], a: 20, b: 85, c: AMB, lab: 'hơn 20 m/s', open: 1 },
    { t: ['Tính từ thử nghiệm', 'ma sát của W. Sharp'], a: 33, b: 45, c: RED, lab: '33-45 m/s' },
    { t: ['Tính cho những hòn', 'đá thấp, ít đón gió'], a: 0, b: 80, c: RED, lab: 'tới 80 m/s', upto: 1 },
  ];
  rows.forEach((r, i) => {
    const y = yTop + 10 + i * 76;
    s += lines(28, y + 12, r.t, { s: 13, w: 600, c: INK }, 17);
    if (r.upto) {
      s += R(X(0), y, X(r.b) - X(0), 26, LRED, { rx: 4 });
      s += L(X(r.b), y - 4, X(r.b), y + 30, r.c, { w: 3 });
      s += T(X(r.b) - 8, y + 18, r.lab, { s: 12.5, w: 700, c: r.c, a: 'end' });
    } else if (r.open) {
      s += R(X(r.a), y, X(r.b) - X(r.a), 26, LAMB, { rx: 4 });
      s += L(X(r.a), y - 4, X(r.a), y + 30, r.c, { w: 3 });
      s += T(X(52), y + 18, r.lab, { s: 12.5, w: 700, c: r.c });
    } else {
      const w = Math.max(X(r.b) - X(r.a), 6);
      s += R(X(r.a), y, w, 26, r.c, { rx: 4 });
      s += T(X(r.b) + 10, y + 18, r.lab, { s: 12.5, w: 700, c: r.c });
    }
    if (r.gust) {
      s += C(X(r.gust), y + 46, 4.5, TEAL);
      s += T(X(r.gust) + 10, y + 50, 'cơn giật mạnh nhất ghi được: 8,4 m/s', { s: 12, c: TEAL });
    }
  });
  const yB = X(32.7);
  s += L(yB, yTop + 76, yB, yBot, SL, { w: 1.5, d: '5 4' });
  s += lines(yB + 6, yTop + 74, ['gió cấp 12 (bão): từ 32,7 m/s'], { s: 11.5, c: SL, i: 1 }, 14);
  s += lines(28, H - 58, ['Đường mốc theo thang sức gió Beaufort. Các con số giả thuyết là phép thử hoặc phép tính của những nhà nghiên cứu trước, được tóm tắt', 'trong bài báo năm 2014; gió đo bằng trạm khí tượng đặt cao 3 m trên quạt phù sa cạnh lòng hồ, ghi mỗi giây.'], { s: 11.2, c: SL, i: 1 }, 15);
  s += lines(28, H - 22, ['Nguồn: R. D. Norris và cộng sự, Sliding Rocks on Racetrack Playa, PLOS ONE 9(8): e105948 (2014), CC BY 4.0.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-racetrack-wind-speeds.svg', s + tail);
}

// 2. How thin ice pushes the rocks: four steps, cross-section
{
  const W = 760, H = 676;
  let s = head(W, H, 'Sơ đồ bốn bước, nhìn theo mặt cắt lòng hồ. Bước 1: mưa và tuyết tan đọng thành một hồ rất nông, chỗ sâu nhất khoảng 10 cm, đá vẫn nhô lên khỏi mặt nước. Bước 2: đêm lạnh, mặt hồ đóng một lớp băng mỏng 3 tới 6 mm, gọi là băng kính cửa sổ. Bước 3: gần trưa, nắng làm băng tan và nứt thành những tấm rộng hàng chục mét; gió nhẹ 4 tới 5 mét mỗi giây đẩy cả tấm băng lẫn nước bên dưới. Bước 4: các tấm băng dồn vào mặt đón gió của tảng đá và đẩy nó trượt 2 tới 5 mét mỗi phút trên lớp bùn sũng nước, để lại một vệt. Gió dồn nước về bờ bắc nên vệt mới lộ ra khi nước rút. Ghi chú: băng tan quanh đá trước, và băng quá mỏng để nâng đá lên.');
  s += T(28, 42, 'Lớp băng mỏng như kính cửa sổ đẩy đá đi thế nào', { s: 21, w: 700 });
  s += lines(28, 66, ['Mặt cắt minh họa, không theo tỷ lệ. Các con số theo quan sát từ tháng 12/2013 tới tháng 1/2014.'], { s: 13.2, c: SL }, 18);
  const mud = '#C8A97E', water = '#BFDDF0', ice = '#E8F6FF';
  const panel = (y, n, title, body, draw) => {
    s += R(28, y, 704, 118, '#FFFFFF', { rx: 10, st: LGREY });
    s += C(52, y + 26, 13, S1); s += T(52, y + 31, String(n), { s: 14, w: 700, c: '#FFFFFF', a: 'middle' });
    s += T(74, y + 31, title, { s: 14, w: 700, c: INK });
    s += lines(74, y + 54, body, { s: 12.4, c: SL }, 17);
    draw(410, y + 14);
  };
  const rock = (x, y, w = 46, h = 34) => P(`M ${x} ${y} l 6 -${h} l ${w - 14} -6 l 8 ${h + 6} z`, '#5B5048', { f: '#7A6D63', w: 1.5 });
  const ground = (x, y) => R(x, y + 70, 300, 22, mud, { rx: 2 });
  let y = 88;
  panel(y, 1, 'Hồ nước nông', ['Mưa và tuyết tan đọng lại thành một hồ rất nông,', 'chỗ sâu nhất khoảng 10 cm. Nước phải đủ sâu để', 'đóng băng, nhưng đủ nông để đá còn nhô lên.'], (x, yy) => {
    s += ground(x, yy); s += R(x, yy + 52, 300, 18, water, { rx: 0 }); s += rock(x + 130, yy + 72);
    s += T(x + 230, yy + 47, '≈ 10 cm', { s: 11.5, c: S1, w: 700 });
  });
  y += 132;
  panel(y, 2, 'Đêm lạnh đóng băng', ['Mặt hồ đóng một lớp băng 3 tới 6 mm, trong như', 'kính cửa sổ. Lớp băng phải đủ mỏng để trôi', 'được, nhưng đủ dày để không vỡ vụn.'], (x, yy) => {
    s += ground(x, yy); s += R(x, yy + 52, 300, 18, water, { rx: 0 }); s += R(x, yy + 49, 300, 5, ice, { rx: 0, st: '#8CC4E6' }); s += rock(x + 130, yy + 72);
    s += T(x + 210, yy + 42, 'băng 3-6 mm', { s: 11.5, c: S1, w: 700 });
  });
  y += 132;
  panel(y, 3, 'Gần trưa, băng nứt thành tấm', ['Nắng làm băng tan và vỡ thành những tấm rộng', 'hàng chục mét. Gió nhẹ 4 tới 5 m/s đẩy các tấm', 'băng trôi, kéo theo cả dòng nước bên dưới.'], (x, yy) => {
    s += ground(x, yy); s += R(x, yy + 52, 300, 18, water, { rx: 0 });
    s += R(x + 4, yy + 49, 88, 5, ice, { rx: 0, st: '#8CC4E6' }); s += R(x + 98, yy + 49, 30, 5, ice, { rx: 0, st: '#8CC4E6' }); s += R(x + 190, yy + 49, 106, 5, ice, { rx: 0, st: '#8CC4E6' });
    s += rock(x + 140, yy + 72);
    s += A(x + 10, yy + 26, x + 90, yy + 26, TEAL, 2.4); s += T(x + 96, yy + 30, 'gió 4-5 m/s', { s: 11.5, c: TEAL, w: 700 });
  });
  y += 132;
  panel(y, 4, 'Băng dồn vào đá và đẩy nó trượt', ['Các tấm băng chồng lên mặt đón gió của tảng đá,', 'đẩy nó trượt 2 tới 5 m mỗi phút trên bùn sũng nước.', 'Gió dồn nước về bờ bắc, vệt mới lộ ra khi nước rút.'], (x, yy) => {
    s += ground(x, yy); s += R(x, yy + 52, 300, 18, water, { rx: 0 });
    s += P(`M ${x + 20} ${yy + 70} H ${x + 170}`, '#8B6B45', { w: 4, d: '2 3' });
    s += P(`M ${x + 120} ${yy + 49} l 20 -10 l 28 6 l -4 8 z`, '#8CC4E6', { f: ice, w: 1.2 });
    s += P(`M ${x + 108} ${yy + 52} l 26 -14 l 30 8 l -6 6 z`, '#8CC4E6', { f: ice, w: 1.2 });
    s += rock(x + 168, yy + 72);
    s += A(x + 220, yy + 26, x + 280, yy + 26, AMB, 2.4); s += T(x + 196, yy + 18, '2-5 m/phút', { s: 11.5, c: AMB, w: 700 });
    s += T(x + 24, yy + 64, 'vệt để lại', { s: 11, c: '#6B4F2E' });
  });
  s += lines(28, H - 40, ['Ghi chú: băng tan quanh đá trước, và lớp băng vài milimét quá mỏng để nâng đá lên khỏi mặt bùn như một số giả thuyết đã đề xuất.', 'Nguồn: R. D. Norris và cộng sự, PLOS ONE 9(8): e105948 (2014), CC BY 4.0.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-racetrack-ice-push.svg', s + tail);
}

// 3. Plan view of the eight GPS rocks that moved, Dec 2013 - Jan 2014
{
  const W = 760, H = 680;
  const d = [['A2', '~9', 267, 20, 329, 183, 174.7], ['A3', '16,6', 269, 101, 341, 251, 157.5], ['A5', '6,7', 194, 194, 314, 383, 224.0], ['A6', '8,2', 132, 183, 191, 330, 162.4], ['A9', '11,7', 111, 305, 116, 320, 15.4], ['A10', '15,6', 2, 266, 25, 320, 58.1], ['A11', '15,4', 48, 370, 64, 404, 39.1], ['A12', '~12', 131, 411, 153, 451, 45.3]];
  let s = head(W, H, 'Bản đồ nhìn từ trên xuống, trục ngang là hướng đông, trục dọc là hướng bắc, đơn vị mét. Tám mũi tên nối điểm đầu và điểm cuối của tám hòn đá gắn GPS đã trượt trong mùa đông 2013-2014. Tất cả cùng chỉ về hướng bắc lệch đông, khoảng 20 tới 33 độ. Quãng đường của từng hòn: A5 nặng 6,7 kg đi 224 m; A2 khoảng 9 kg đi 174,7 m; A6 nặng 8,2 kg đi 162,4 m; A3 nặng 16,6 kg đi 157,5 m; A10 nặng 15,6 kg đi 58,1 m; A12 khoảng 12 kg đi 45,3 m; A11 nặng 15,4 kg đi 39,1 m; A9 nặng 11,7 kg đi 15,4 m. Bảy hòn đá còn lại không trượt hoặc chưa được thu hồi khi bài báo gửi đi.');
  s += T(28, 42, 'Tám hòn đá gắn GPS cùng trượt về một hướng', { s: 21, w: 700 });
  s += lines(28, 66, ['Điểm đầu và điểm cuối của tám hòn đá đã di chuyển trong mùa đông 2013-2014, vẽ trên cùng một hệ tọa độ, đơn vị mét.'], { s: 13.2, c: SL }, 18);
  const ox = 70, oy = 560, k = 1.0; // 1 px per metre
  const X = (m) => ox + m * k, Y = (m) => oy - m * k;
  s += R(X(-20), Y(480), 400, 500, '#F8FAFC', { rx: 6, st: LGREY });
  for (let m = 0; m <= 360; m += 100) { s += L(X(m), Y(-20), X(m), Y(480), LGREY, { w: 1 }); s += T(X(m), Y(-20) + 16, `${m}`, { s: 11, a: 'middle', c: SL }); }
  for (let m = 0; m <= 400; m += 100) { s += L(X(-20), Y(m), X(380), Y(m), LGREY, { w: 1 }); s += T(X(-20) - 6, Y(m) + 4, `${m}`, { s: 11, a: 'end', c: SL }); }
  s += T(X(180), Y(-20) + 34, 'mét về phía đông', { s: 12, a: 'middle', c: SL });
  s += `<text x="${X(-20) - 36}" y="${Y(230)}" font-size="12" fill="${SL}" text-anchor="middle" transform="rotate(-90 ${X(-20) - 36} ${Y(230)})">mét về phía bắc</text>`;
  d.forEach(([n, m, x0, y0, x1, y1, len]) => {
    s += C(X(x0), Y(y0), 3.5, '#FFFFFF', { st: AMB, sw: 1.6 });
    s += A(X(x0), Y(y0), X(x1), Y(y1), AMB, 2.4);
    const right = ['A2', 'A3', 'A5'].includes(n);
    s += T(X(x1) + (right ? 8 : -8), Y(y1) - 2, n, { s: 12, w: 700, c: INK, a: right ? 'start' : 'end' });
  });
  // north arrow
  s += A(X(350), Y(400), X(350), Y(450), INK, 2); s += T(X(350), Y(458), 'B', { s: 13, w: 700, a: 'middle' });
  // table at right
  const tx = 490; let ty = 110;
  s += T(tx, ty, 'Hòn đá, khối lượng, quãng đường', { s: 13.5, w: 700, c: INK }); ty += 10;
  [...d].sort((a, b) => b[6] - a[6]).forEach(([n, m, , , , , len]) => {
    ty += 26;
    s += T(tx, ty, n, { s: 12.5, w: 700, c: INK });
    s += T(tx + 44, ty, `${m} kg`, { s: 12.5, c: SL });
    const bw = len * 0.5; s += bar(tx + 104, ty - 12, bw, 15, AMB);
    s += T(tx + 108 + bw, ty, `${vn(len, 1)} m`, { s: 12, c: INK });
  });
  ty += 34;
  s += lines(tx, ty, ['Mọi hòn đá đi về phía bắc lệch đông,', 'khoảng 20 tới 33 độ, gần như theo', 'đường thẳng. Hòn nhẹ nhất (6,7 kg)', 'đi xa nhất, nhưng khối lượng không', 'quyết định tất cả: A9 nặng 11,7 kg', 'chỉ đi 15,4 m.'], { s: 12.2, c: SL }, 17);
  ty += 6 * 17 + 14;
  s += lines(tx, ty, ['Bảy hòn còn lại trong số 15 hòn gắn', 'GPS không trượt hoặc chưa được thu', 'hồi khi bài báo gửi đi.'], { s: 12, c: SL, i: 1 }, 16);
  s += lines(28, H - 22, ['Nguồn: R. D. Norris và cộng sự, PLOS ONE 9(8): e105948 (2014), bảng 1, CC BY 4.0. Tọa độ đổi ra mét, sai số GPS cầm tay ±5 m.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-racetrack-gps-rocks.svg', s + tail);
}
console.log('ok');
