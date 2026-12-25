import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, box, vn } from './helpers.mjs';

// 1. Leap second: step vs 24-hour linear smear (Google)
{
  const W = 760, H = 480;
  let s = head(W, H, 'Hai cách xử lý một giây nhuận: đồng hồ nhảy một giây lúc nửa đêm, và đồng hồ trải đều giây ấy trong 24 giờ từ trưa tới trưa như Google. Lúc nửa đêm hai đồng hồ lệch nhau nửa giây.');
  s += T(28, 42, 'Một giây nhuận, hai cách xử lý', { s: 21, w: 700 });
  s += lines(28, 66, ['Trục dọc: phần giây nhuận đã được tính vào đồng hồ. Cả hai cách đều tính đủ một giây,', 'nhưng vào những lúc khác nhau.'], { s: 13.2, c: SL }, 18);
  const x0 = 96, x1 = 700, y0 = 380, y1 = 150, xm = (x0 + x1) / 2;
  const yv = (v) => y0 - v * (y0 - y1);
  // grid
  for (const v of [0, 0.5, 1]) { s += L(x0, yv(v), x1, yv(v), LGREY, { w: 1 }); s += T(x0 - 10, yv(v) + 4, vn(v, v === 0.5 ? 1 : 0) + ' s', { s: 12, a: 'end', c: SL }); }
  const ticks = ['12:00', '18:00', '00:00', '06:00', '12:00'];
  ticks.forEach((t, i) => { const x = x0 + (i * (x1 - x0)) / 4; s += L(x, y0, x, y0 + 6, SL, { w: 1 }); s += T(x, y0 + 22, t, { s: 12, a: 'middle', c: SL }); });
  s += T(x0, y0 + 42, '31/12/2016', { s: 11.5, c: SL }) + T(xm, y0 + 42, 'nửa đêm 1/1/2017', { s: 11.5, a: 'middle', c: SL }) + T(x1, y0 + 42, '1/1/2017, giờ UTC', { s: 11.5, a: 'end', c: SL });
  // lines
  s += P(`M ${x0} ${y0} L ${x1} ${y1}`, S1, { w: 3 });
  s += P(`M ${x0} ${y0 - 1.5} L ${xm} ${y0 - 1.5} L ${xm} ${y1} L ${x1} ${y1}`, S2, { w: 3 });
  // gap bracket at midnight
  const ym = yv(0.5);
  s += C(xm, ym, 5, S1);
  s += L(xm + 16, ym, xm + 16, y0 - 2, RED, { w: 1.8 }) + L(xm + 11, ym, xm + 21, ym, RED, { w: 1.8 }) + L(xm + 11, y0 - 2, xm + 21, y0 - 2, RED, { w: 1.8 });
  s += lines(xm + 28, ym + 46, ['lệch nhau 0,5 giây', 'ngay trước khi nhảy'], { s: 12.5, w: 700, c: RED }, 16);
  // labels
  s += lines(x0 + 10, y1 + 6, ['Nhảy một lần lúc nửa đêm', '(lặp lại một giây, hoặc thêm 23:59:60)'], { s: 12.5, c: S2 }, 16);
  s += lines(128, 224, ['Trải đều 24 giờ, từ trưa tới trưa:', 'mỗi giây của máy chủ dài thêm', 'khoảng 11,6 micro giây (Google)'], { s: 12.5, c: S1 }, 16);
  s += lines(28, H - 26, ['Nguồn: Google Public NTP, trang Leap Smear. Mức chênh 0,5 giây là phép tính của KnowledgeVerse.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-leap-second-step-vs-smear.svg', s + tail);
}

// 2. Cloudflare RRDNS: how a repeated second became a failed DNS query
{
  const W = 760, H = 640;
  let s = head(W, H, 'Chuỗi lỗi trong phần mềm DNS của Cloudflare đêm giao thừa 2016: đồng hồ lùi một giây, thời gian trả lời đo được thành số âm, số trung bình âm đưa vào hàm chọn ngẫu nhiên của Go gây panic, một phần truy vấn DNS hỏng; bản vá cho chương trình quên số đo cũ khi giờ lùi.');
  s += T(28, 42, 'Một giây lặp lại đi qua phần mềm DNS', { s: 21, w: 700 });
  s += lines(28, 66, ['Phần mềm RRDNS của Cloudflare, nửa đêm UTC ngày 1/1/2017, theo bài tường trình của công ty.'], { s: 13.2, c: SL }, 18);
  const steps = [
    ['1', 'Đồng hồ máy chủ lùi một giây', ['để thêm giây nhuận; hàm time.Now() của Go', 'không bảo đảm giờ chỉ đi tới'], S1, LS1],
    ['2', 'Đo thời gian trả lời ra số âm', ['giờ nhận trừ giờ gửi; câu trả lời về sau vài', 'mili giây nhưng giờ đã lùi gần một giây'], S1, LS1],
    ['3', 'Lấy trung bình nhiều lần đo', ['sau vài lần đo âm, cả số trung bình', 'của máy phân giải ấy cũng âm'], AMB, LAMB],
    ['4', 'Chọn máy phân giải theo trọng số', ['số âm được đưa vào rand.Int63n,', 'hàm này báo lỗi panic khi gặp số âm'], AMB, LAMB],
    ['5', 'Lỗi được bắt lại, truy vấn hỏng', ['chỉ khách dùng bản ghi CNAME; lúc nặng', 'nhất khoảng 0,2% truy vấn DNS bị ảnh hưởng'], RED, LRED],
  ];
  const bx = 28, bw = 400, bh = 82, gap = 22, by0 = 92;
  steps.forEach(([n, t, body, c, bg], i) => {
    const y = by0 + i * (bh + gap);
    s += R(bx, y, bw, bh, bg, { rx: 10 });
    s += C(bx + 26, y + 30, 15, c) + T(bx + 26, y + 35, n, { s: 14, w: 700, a: 'middle', c: '#FFFFFF' });
    s += T(bx + 52, y + 28, t, { s: 14, w: 700, c });
    s += lines(bx + 52, y + 50, body, { s: 12.3, c: INK }, 16);
    if (i < steps.length - 1) s += A(bx + 26, y + bh + 2, bx + 26, y + bh + gap - 2, SL, 2);
  });
  // example on the right
  const ex = 452, ew = 280;
  s += R(ex, 92, ew, 250, '#F1F5F9', { rx: 10 });
  s += T(ex + 14, 116, 'Ví dụ minh họa cho bước 2', { s: 13.5, w: 700 });
  const rows = [
    ['gửi câu hỏi', '23:59:59,998'],
    ['đồng hồ quay lại', '23:59:59,000'],
    ['nhận trả lời sau 3 ms', '23:59:59,001'],
  ];
  rows.forEach(([a, b], i) => { const y = 146 + i * 40; s += T(ex + 14, y, a, { s: 12.3, c: SL }); s += T(ex + ew - 14, y, b, { s: 14, w: 700, a: 'end', c: INK }); s += L(ex + 14, y + 12, ex + ew - 14, y + 12, LGREY, { w: 1 }); });
  s += T(ex + 14, 280, 'hiệu số đo được', { s: 12.3, c: SL }) + T(ex + ew - 14, 280, 'âm 0,997 giây', { s: 15, w: 700, a: 'end', c: RED });
  s += lines(ex + 14, 310, ['Thời gian thật trôi qua vẫn là 3 ms.', 'Các mốc giờ là giả định để minh họa.'], { s: 11.5, c: SL }, 15);
  // fix
  s += R(ex, 364, ew, 222, LTEAL, { rx: 10 });
  s += T(ex + 14, 390, 'Bản vá', { s: 14, w: 700, c: TEAL });
  s += lines(ex + 14, 414, ['Khi thấy giờ lùi, chương trình', 'quên các số đo cũ và đo lại từ đầu,', 'nên không còn số âm lọt vào', 'bước chọn máy phân giải.', '', 'Máy bị nặng nhất được vá sau', '90 phút; toàn hệ thống hết lỗi', 'lúc 06:45 UTC.'], { s: 12.5, c: INK }, 17);
  s += lines(28, H - 26, ['Nguồn: John Graham-Cumming, How and why the leap second affected Cloudflare DNS, Cloudflare Blog, 1/1/2017.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-cloudflare-negative-time.svg', s + tail);
}

// 3. Log ruler from 1 s to 1 ns
{
  const W = 760, H = 730;
  let s = head(W, H, 'Thước chia theo lũy thừa của 10, từ một giây xuống một nano giây, đánh dấu các hạn mức đồng bộ giờ của EU, sai số GPS năm 2016, độ lệch giữa hai cách xử lý giây nhuận và độ lệch của các đồng hồ chuẩn năm 2026.');
  s += T(28, 42, 'Từ một giây tới một phần tỷ giây', { s: 21, w: 700 });
  s += lines(28, 66, ['Thước chia theo lũy thừa của 10: mỗi nấc nhỏ hơn nấc ngay trên nó 10 lần.'], { s: 13.2, c: SL }, 18);
  const ax = 170, ytop = 116, dec = 56;
  const yt = (sec) => ytop + (9 - Math.log10(sec / 1e-9)) * dec;
  const labels = ['1 s', '100 ms', '10 ms', '1 ms', '100 µs', '10 µs', '1 µs', '100 ns', '10 ns', '1 ns'];
  s += L(ax, yt(1) - 6, ax, yt(1e-9) + 6, INK, { w: 2.5 });
  labels.forEach((lab, i) => { const y = yt(10 ** -i); s += L(ax - 10, y, ax, y, INK, { w: 2 }); s += T(ax - 16, y + 4, lab, { s: 12.5, w: 700, a: 'end', c: INK }); for (let k = 2; k <= 9 && i < 9; k++) { const yy = yt(k * 10 ** -(i + 1)); s += L(ax - 5, yy, ax, yy, GREY, { w: 1 }); } });
  const FIN = AMB, INC = RED, MEAS = S1;
  const marks = [
    [1, 104, FIN, ['1 giây: hạn mức cho giao dịch qua điện thoại', 'ở EU, nơi người nói chuyện với người']],
    [0.5, 156, INC, ['0,5 giây: máy chủ trải giờ và máy chủ nhảy giờ', 'lệch nhau lúc nửa đêm giây nhuận (phép tính)']],
    [1e-3, 274, FIN, ['1 mili giây: hạn mức cho phần lớn hoạt động', 'giao dịch khác ở EU']],
    [1e-4, 330, FIN, ['100 micro giây: hạn mức cho giao dịch', 'tần suất cao ở EU']],
    [13e-6, 390, INC, ['13 micro giây: sai số giờ UTC do GPS phát,', 'rạng sáng 26/1/2016']],
    [18.6e-9, 522, MEAS, ['18,6 nano giây: khoảng dao động của bản UTC', 'ở Hà Nội (VMI) trong tháng 11/2026']],
    [3.5e-9, 574, MEAS, ['3,5 nano giây: độ lệch lớn nhất của giờ UTC', 'do GPS phát, tháng 11/2026']],
    [1e-9, 626, MEAS, ['1 nano giây: ánh sáng đi được khoảng 30 cm']],
  ];
  const lx = 300;
  for (const [sec, ly, c, txt] of marks) {
    const y = yt(sec);
    s += C(ax, y, 5.5, c);
    s += P(`M ${ax + 7} ${y.toFixed(1)} L ${lx - 40} ${y.toFixed(1)} L ${lx - 12} ${ly - 4}`, c, { w: 1.4 });
    s += lines(lx, ly, txt, { s: 12.6, c: INK }, 16);
  }
  // legend
  const lgY = H - 56;
  [[FIN, 'hạn mức trong Quy định (EU) 2017/574'], [INC, 'sự cố hoặc độ lệch do sự cố'], [MEAS, 'số đo của hệ thống giờ chuẩn']].forEach(([c, t], i) => { const x = 28 + i * 240; s += C(x + 6, lgY - 4, 5.5, c) + T(x + 18, lgY, t, { s: 12, c: SL }); });
  s += lines(28, H - 26, ['Nguồn: Quy định (EU) 2017/574; thông cáo của Không quân Mỹ, 2016; Google Public NTP; BIPM Circular T 467.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-clock-error-ruler.svg', s + tail);
}

// 4. UTC - UTC(k), November 2026, Circular T 467
{
  const W = 760, H = 500;
  let s = head(W, H, 'Biểu đồ đường UTC trừ UTC(k) của bốn viện đo lường từ 31/10 tới 30/11/2026 theo BIPM Circular T 467: VMI Hà Nội từ âm 15,6 tới 3,0 nano giây, AUS Sydney từ âm 0,3 tới âm 36,9, NIST và PTB sát 0.');
  s += T(28, 42, 'Bốn bản UTC, so với UTC tính sau', { s: 21, w: 700 });
  s += lines(28, 66, ['UTC trừ UTC(k), đơn vị nano giây, cứ năm ngày một số, từ 31/10 tới 30/11/2026.', 'Bản tin công bố ngày 11/12/2026. Giá trị âm: đồng hồ của viện nhanh hơn UTC.'], { s: 13.2, c: SL }, 18);
  const dates = ['31/10', '5/11', '10/11', '15/11', '20/11', '25/11', '30/11'];
  const series = [
    ['VMI (Hà Nội)', RED, [-15.6, -11.0, -4.3, -10.9, -4.8, -7.6, 3.0], 3.3],
    ['AUS (Sydney)', AMB, [-9.4, -0.3, -19.9, -19.4, -13.6, -36.9, -17.0], 3.3],
    ['NIST (Boulder)', S1, [0.1, -0.2, -0.2, -0.4, -0.5, -0.6, -1.0], 2.1],
    ['PTB (Braunschweig)', TEAL, [-0.1, -0.1, -0.1, -0.2, -0.2, -0.5, -0.5], 1.3],
  ];
  const x0 = 90, x1 = 560, yTop = 120, yBot = 400, vMax = 10, vMin = -40;
  const xp = (i) => x0 + (i * (x1 - x0)) / (dates.length - 1);
  const yp = (v) => yTop + ((vMax - v) / (vMax - vMin)) * (yBot - yTop);
  for (let v = vMin; v <= vMax; v += 10) { s += L(x0, yp(v), x1, yp(v), v === 0 ? '#64748B' : LGREY, { w: v === 0 ? 1.6 : 1 }); s += T(x0 - 10, yp(v) + 4, v > 0 ? '+' + v : v < 0 ? '\u2212' + -v : '0', { s: 12, a: 'end', c: SL }); }
  s += T(212, yp(0) - 8, 'đường 0: đúng bằng UTC', { s: 12, w: 700, c: '#64748B' });
  dates.forEach((d, i) => { s += L(xp(i), yBot, xp(i), yBot + 5, SL, { w: 1 }); s += T(xp(i), yBot + 20, d, { s: 12, a: 'middle', c: SL }); });
  for (const [, c, vals] of series) {
    s += P('M ' + vals.map((v, i) => `${xp(i).toFixed(1)} ${yp(v).toFixed(1)}`).join(' L '), c, { w: 2.6 });
    vals.forEach((v, i) => { s += C(xp(i), yp(v), 3.4, c); });
  }
  // right-hand labels
  const lab = (y, c, t, sub) => T(x1 + 18, y, t, { s: 12.8, w: 700, c }) + T(x1 + 18, y + 16, sub, { s: 11.5, c: SL });
  s += lab(yp(3.0) - 22, RED, 'VMI (Hà Nội)', 'từ \u221215,6 tới +3,0');
  s += lab(yp(-1) + 22, S1, 'NIST, PTB', 'không quá 1 nano giây');
  s += lab(yp(-17) + 8, AMB, 'AUS (Sydney)', 'từ \u22120,3 tới \u221236,9');
  s += lines(28, H - 44, ['Độ bất định công bố: VMI 3,3 ns, AUS 3,3 ns, NIST 2,1 ns, PTB 1,3 ns.'], { s: 11.8, c: SL }, 15);
  s += lines(28, H - 24, ['Nguồn: BIPM, Circular T 467 (11/12/2026), mục 1. Biểu đồ của KnowledgeVerse.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-utc-minus-utck-nov2026.svg', s + tail);
}
console.log('ok');
