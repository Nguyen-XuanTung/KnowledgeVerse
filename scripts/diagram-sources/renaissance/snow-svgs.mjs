import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

// 1. Fatal attacks per day, Broad Street outbreak (Snow 1855, table p. 49)
{
  const data = [
    ['26/8', 1], ['27/8', 1], ['28/8', 1], ['29/8', 1], ['30/8', 8], ['31/8', 56],
    ['1/9', 143], ['2/9', 116], ['3/9', 54], ['4/9', 46], ['5/9', 36], ['6/9', 20], ['7/9', 28], ['8/9', 12],
    ['9/9', 11], ['10/9', 5], ['11/9', 5], ['12/9', 1], ['13/9', 3], ['14/9', 0], ['15/9', 1], ['16/9', 4],
    ['17/9', 2], ['18/9', 3], ['19/9', 0], ['20/9', 0],
  ];
  const W = 760, H = 520;
  let s = head(W, H, 'Biểu đồ cột số người phát bệnh tả rồi tử vong theo từng ngày quanh phố Broad Street, từ 26/8 tới 20/9/1854. Mỗi ngày từ 26 tới 29/8 chỉ có 1 ca. Ngày 30/8 có 8 ca, 31/8 có 56 ca, đỉnh vào 1/9 với 143 ca, rồi giảm: 116, 54, 46, 36, 20, 28. Ngày 8/9, hôm tháo cần bơm, có 12 ca; sau đó 11, 5, 5, 1 và không ngày nào quá 4 ca. Số ca đã giảm mạnh trước khi cần bơm được tháo.');
  s += T(28, 42, 'Dịch đã lui trước khi cần bơm được tháo', { s: 21, w: 700 });
  s += lines(28, 66, ['Số người phát bệnh tả và sau đó tử vong, theo ngày phát bệnh, quanh phố Broad Street năm 1854.'], { s: 13.2, c: SL }, 18);
  const x0 = 70, y0 = 400, ch = 290, max = 150, bw = 20, gap = (680 - data.length * bw) / (data.length - 1);
  // grid
  for (const v of [0, 50, 100, 150]) {
    const y = y0 - (v / max) * ch;
    s += L(x0 - 6, y, 740, y, LGREY, { w: 1 }) + T(x0 - 12, y + 4, String(v), { s: 11.5, a: 'end', c: SL });
  }
  data.forEach(([d, v], i) => {
    const x = x0 + i * (bw + gap), h = (v / max) * ch;
    const c = i >= 13 ? TEAL : S2;
    if (h > 0) s += R(x, y0 - h, bw, h, c, { rx: 3 });
    if (v >= 8 || i === 13) s += T(x + bw / 2, y0 - h - 6, String(v), { s: 11.5, a: 'middle', w: 700, c: INK });
    if (i % 2 === 0 || i === 13) s += T(x + bw / 2, y0 + 18, d, { s: 11, a: 'middle', c: i === 13 ? RED : SL, w: i === 13 ? 700 : undefined });
  });
  const xh = x0 + 13 * (bw + gap) - gap / 2 - 1;
  s += L(xh, 96, xh, y0, RED, { w: 2, d: '5 4' });
  s += lines(xh + 8, 112, ['8/9: tháo cần bơm', 'trên phố Broad Street'], { s: 12.5, w: 700, c: RED }, 16);
  s += lines(xh + 8, 150, ['Snow viết rằng số ca đã giảm', 'nhiều tới mức không thể biết', 'nước giếng lúc ấy còn "chất', 'độc" dịch tả hay không.'], { s: 12, c: INK }, 16);
  s += R(x0, y0 + 36, 14, 14, S2, { rx: 3 }) + T(x0 + 20, y0 + 48, 'trước khi tháo cần bơm', { s: 12, c: INK });
  s += R(x0 + 190, y0 + 36, 14, 14, TEAL, { rx: 3 }) + T(x0 + 210, y0 + 48, 'từ ngày tháo cần bơm', { s: 12, c: INK });
  s += lines(28, H - 38, ['Nguồn: John Snow, On the Mode of Communication of Cholera, tái bản lần 2 (1855), bảng tr. 49 và tr. 51. Không vẽ 45 ca', 'không rõ ngày phát bệnh và vài ca lẻ từ 19 tới 25/8 và sau 20/9; tổng cộng 616 người chết.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-broad-street-daily-attacks.svg', s + tail);
}

// 2. The well and the cesspool at No. 40 Broad Street (York's survey, 1855)
{
  const W = 760, H = 650;
  let s = head(W, H, 'Sơ đồ mặt cắt, không theo tỷ lệ, ngôi nhà số 40 phố Broad Street và giếng nước công cộng ngay cạnh. Dưới mặt đường trước nhà có hố phân (cesspool) và ống cống của nhà. Từ thành ống cống tới mặt ngoài lớp gạch của giếng chỉ cách 2 feet 8 inch, khoảng 0,8 m. Từ đáy ống cống xuống mặt nước trong giếng sâu 9 feet 2 inch, khoảng 2,8 m. Giếng sâu khoảng 28 tới 30 feet, 8,5 tới 9,1 m, xuyên qua lớp sỏi tới lớp sét. Khi đào, đất giữa hố phân và giếng đen sũng nước, thành giếng có vệt bị nước rửa trôi cát.');
  s += T(28, 42, 'Giếng nước và hố phân của ngôi nhà số 40', { s: 21, w: 700 });
  s += lines(28, 66, ['Mặt cắt theo khảo sát của ông York, thư ký Ủy ban Điều tra Dịch tả giáo xứ St James, tháng 4/1855. Sơ đồ không theo tỷ lệ.'], { s: 13.2, c: SL }, 18);
  const gy = 150; // street level
  // ground layers
  s += R(28, gy, 704, 190, '#EFE6D2', { rx: 0 });
  s += R(28, gy + 190, 704, 140, '#E2D2B0', { rx: 0 });
  s += R(28, gy + 330, 704, 40, '#C9B48A', { rx: 0 });
  s += T(40, gy + 180, 'đất đắp', { s: 11.5, c: SL }) + T(720, gy + 320, 'lớp sỏi có nước ngầm', { s: 11.5, a: 'end', c: SL }) + T(720, gy + 356, 'lớp sét', { s: 11.5, a: 'end', c: SL });
  // house
  s += R(60, 86, 220, gy - 86, '#FFFFFF', { rx: 0, st: SL });
  s += T(170, 112, 'nhà số 40, Broad Street', { s: 12.5, w: 700, a: 'middle', c: INK });
  s += T(170, 130, 'phòng sau: gia đình em bé', { s: 11.5, a: 'middle', c: SL });
  s += L(28, gy, 732, gy, INK, { w: 2 });
  s += T(420, gy - 8, 'mặt đường', { s: 11.5, a: 'middle', c: SL });
  // front area + cesspool
  s += R(280, gy, 120, 70, '#FFFFFF', { rx: 0, st: SL });
  s += T(340, gy + 20, 'khoảng sân trũng', { s: 11, a: 'middle', c: SL }) + T(340, gy + 34, 'trước nhà', { s: 11, a: 'middle', c: SL });
  s += R(300, gy + 70, 90, 60, '#7C5A2B', { rx: 4 });
  s += T(345, gy + 96, 'hố phân', { s: 12, w: 700, a: 'middle', c: '#FFFFFF' }) + T(345, gy + 112, '(cesspool)', { s: 11, a: 'middle', c: '#FFFFFF' });
  // house drain
  s += R(200, gy + 120, 200, 14, '#9A7B4F', { rx: 3 });
  s += T(210, gy + 152, 'ống cống của nhà, gạch đã hỏng', { s: 11.5, c: INK });
  // well
  const wx = 500, ww = 70;
  s += R(wx - 8, gy, 8, 330, '#B45309', { rx: 0 }) + R(wx + ww, gy, 8, 330, '#B45309', { rx: 0 });
  s += R(wx, gy, ww, 330, '#F7F3EA', { rx: 0 });
  s += R(wx, gy + 250, ww, 80, '#9CC3D5', { rx: 0 });
  s += T(wx + ww / 2, gy + 290, 'nước', { s: 12, a: 'middle', c: TEAL, w: 700 });
  // pump
  s += R(wx + 22, 96, 26, gy - 96, '#334155', { rx: 4 }) + P(`M ${wx + 48} 112 L ${wx + 72} 104`, '#334155', { w: 5 }) + P(`M ${wx + 22} 128 L ${wx + 6} 128 L ${wx + 6} 138`, '#334155', { w: 5 });
  s += T(wx + 90, 110, 'bơm nước công cộng', { s: 12.5, w: 700, c: INK });
  s += T(wx + 90, 127, '(tháo cần bơm 8/9/1854)', { s: 11.5, c: SL });
  // seepage arrows
  s += A(392, gy + 110, wx - 12, gy + 190, '#7C5A2B', 2) + A(400, gy + 128, wx - 12, gy + 236, '#7C5A2B', 2);
  // dimension: horizontal 2 ft 8 in
  s += L(400, gy + 60, wx - 8, gy + 60, RED, { w: 1.6 }) + L(400, gy + 52, 400, gy + 68, RED) + L(wx - 8, gy + 52, wx - 8, gy + 68, RED);
  s += T((400 + wx) / 2 - 4, gy + 52, '2 ft 8 in', { s: 12, w: 700, a: 'middle', c: RED });
  s += T((400 + wx) / 2 - 4, gy + 82, '≈ 0,8 m', { s: 11.5, a: 'middle', c: RED });
  // dimension: vertical 9 ft 2 in
  const vx = wx + ww + 30;
  s += L(vx, gy + 134, vx, gy + 250, RED, { w: 1.6 }) + L(vx - 8, gy + 134, vx + 8, gy + 134, RED) + L(vx - 8, gy + 250, vx + 8, gy + 250, RED);
  s += L(400, gy + 134, vx, gy + 134, RED, { w: 1, d: '3 3' });
  s += lines(vx + 12, gy + 186, ['9 ft 2 in ≈ 2,8 m', 'từ đáy ống cống', 'xuống mặt nước giếng'], { s: 11.5, c: RED }, 15);
  // well depth note
  s += lines(wx - 170, gy + 300, ['giếng sâu 28-30 ft', '(8,5-9,1 m), xuyên', 'lớp sỏi tới lớp sét'], { s: 11.5, c: INK }, 15);
  s += box(28, gy + 386, 704, 70, LRED, '', RED, ['Khi đào, đất giữa hố phân và giếng đen và sũng nước; thành giếng có vệt cát bị nước rửa trôi.', 'Ông York kết luận chất lỏng từ ống cống đã thấm vào giếng liên tục trong một thời gian dài.', 'Mười bảy năm trước, chính hố phân này từng bị mở ra vì nghi làm bẩn giếng, và nghi ngờ ấy là đúng.'], { bs: 12, dy: 17 });
  s += lines(28, H - 30, ['Nguồn: Cholera Inquiry Committee, Report on the Cholera Outbreak in the Parish of St. James, Westminster (1855), báo cáo của ông York', 'và phần tổng hợp; độ sâu giếng theo John Snow (1855).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-broad-street-well-cesspool.svg', s + tail);
}

// 3. The "grand experiment": two water companies south of the Thames
{
  const W = 760, H = 490;
  let s = head(W, H, 'Biểu đồ thanh số người chết vì dịch tả trên mỗi 10.000 ngôi nhà trong bảy tuần đầu của đợt dịch năm 1854 ở London. Nhà dùng nước của công ty Southwark và Vauxhall, lấy từ sông Thames ở Battersea: 315 người chết trên 10.000 nhà, tổng 1.263 người trong 40.046 nhà. Nhà dùng nước của công ty Lambeth, lấy từ thượng nguồn ở Thames Ditton: 37 người trên 10.000 nhà, tổng 98 người trong 26.107 nhà. Phần còn lại của London: 59 người trên 10.000 nhà. Tỷ lệ tử vong của khách hàng Southwark và Vauxhall gấp tám tới chín lần khách hàng Lambeth.');
  s += T(28, 42, 'Hai công ty nước, cùng một khu phố', { s: 21, w: 700 });
  s += lines(28, 66, ['Số người chết vì dịch tả trên mỗi 10.000 ngôi nhà, bảy tuần đầu của đợt dịch năm 1854. Ống nước của hai công ty', 'chạy song song qua cùng các con phố; nhiều nhà sát vách nhau dùng nước của hai công ty khác nhau.'], { s: 13.2, c: SL }, 18);
  const rows = [
    ['Southwark và Vauxhall', 'lấy nước sông Thames ở Battersea', 315, '1.263 người chết / 40.046 nhà', S2],
    ['Lambeth', 'lấy nước ở thượng nguồn, Thames Ditton', 37, '98 người chết / 26.107 nhà', TEAL],
    ['Phần còn lại của London', '', 59, '1.422 người chết / 256.423 nhà', GREY],
  ];
  const x0 = 270, maxW = 420, max = 330;
  rows.forEach(([n, sub, v, note, c], i) => {
    const y = 120 + i * 84;
    s += T(28, y + 18, n, { s: 14, w: 700, c: INK });
    if (sub) s += T(28, y + 36, sub, { s: 11.5, c: SL });
    const w = (v / max) * maxW;
    s += R(x0, y, w, 30, c, { rx: 4 });
    s += T(x0 + w + 10, y + 21, String(v), { s: 16, w: 700, c });
    s += T(x0, y + 50, note, { s: 11.5, c: SL });
  });
  s += box(28, 368, 704, 72, LAMB, '', AMB, ['Snow gọi đây là một thí nghiệm "lớn nhất có thể": hơn 300.000 người, giàu nghèo đủ cả, bị chia làm hai', 'nhóm mà không được chọn, phần lớn không hề biết. Khi chủ nhà không nhớ tên công ty, Snow lấy một lọ nước', 'về thử bằng bạc nitrat: nước của Southwark và Vauxhall chứa nhiều muối hơn hẳn nước của Lambeth.'], { bs: 12, dy: 17 });
  s += lines(28, H - 30, ['Nguồn: John Snow, On the Mode of Communication of Cholera, tái bản lần 2 (1855), bảng IX và tr. 75-76.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-snow-water-companies-1854.svg', s + tail);
}
console.log('ok');
