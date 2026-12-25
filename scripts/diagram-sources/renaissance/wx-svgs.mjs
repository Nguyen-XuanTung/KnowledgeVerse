import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

// 1. The daily chain from measurements to the morning forecast
{
  const W = 760, H = 700;
  let s = head(W, H, 'Sơ đồ chuỗi làm ra bản tin thời tiết. Bước 1, quan trắc: bóng thám không thả từ hơn 800 trạm trên thế giới quanh 00 và 12 giờ UTC, tức 7 giờ sáng và 7 giờ tối ở Việt Nam, cùng trạm mặt đất, máy bay, tàu, phao, radar và vệ tinh. Bước 2, đồng hóa số liệu: số đo mới được ghép với một dự báo ngắn hạn từ lần chạy trước để có bản phân tích, tức trạng thái ban đầu tốt nhất của khí quyển. Bước 3, mô hình: khí quyển được chia thành ô lưới, máy tính tính sự thay đổi qua từng bước thời gian theo các định luật vật lý. Bước 4, tổ hợp: ECMWF chạy 51 dự báo, một dự báo kiểm soát và 50 dự báo với điều kiện ban đầu và mô hình được làm nhiễu nhẹ. Bước 5, dự báo viên đọc kết quả và viết bản tin, có thể nói theo xác suất. Một mũi tên vòng cho thấy dự báo ngắn hạn của lần chạy này lại được dùng cho lần đồng hóa tiếp theo.');
  s += T(28, 42, 'Từ quả bóng thám không tới bản tin buổi sáng', { s: 21, w: 700 });
  s += lines(28, 66, ['Mỗi chu kỳ dự báo đi qua năm bước, và dự báo của lần trước được dùng lại để bắt đầu lần sau.'], { s: 13.2, c: SL }, 18);
  const bx = 28, bw = 520;
  const steps = [
    ['1. Quan trắc', TEAL, LTEAL, ['Bóng thám không từ hơn 800 trạm, thả quanh 00 và 12 giờ UTC', '(7 giờ sáng, 7 giờ tối ở Việt Nam); trạm mặt đất, máy bay,', 'tàu, phao, radar, vệ tinh.']],
    ['2. Đồng hóa số liệu', S1, LS1, ['Số đo mới thưa và có sai số, nên được ghép với một dự báo', 'ngắn hạn từ lần chạy trước để ra bản phân tích: trạng thái', 'ban đầu tốt nhất của khí quyển.']],
    ['3. Mô hình', AMB, LAMB, ['Khí quyển chia thành ô lưới. Máy tính tính xem gió, nhiệt,', 'ẩm, áp suất ở mỗi ô thay đổi ra sao sau một bước thời gian', 'ngắn, theo các định luật vật lý, rồi lặp lại.']],
    ['4. Tổ hợp', GRN, LGRN, ['ECMWF chạy 51 dự báo: 1 dự báo kiểm soát và 50 dự báo có', 'điều kiện ban đầu và mô hình được làm nhiễu nhẹ.', 'Độ phân giải 9 km từ năm 2023.']],
    ['5. Bản tin', RED, LRED, ['Dự báo viên đọc các kết quả, tinh chỉnh chi tiết và nói', 'theo xác suất, ví dụ 70% khả năng nhiệt độ vượt một ngưỡng.']],
  ];
  let y = 90;
  steps.forEach(([t, c, lc, body], i) => {
    const h = body.length === 3 ? 92 : 76;
    s += box(bx, y, bw, h, lc, t, c, body, { bs: 12.4 });
    if (i < steps.length - 1) s += A(bx + 60, y + h, bx + 60, y + h + 18, SL, 2);
    steps[i].y = y; steps[i].h = h;
    y += h + 20;
  });
  // loop arrow from model back to assimilation
  const yA = steps[1].y + steps[1].h / 2, yM = steps[2].y + steps[2].h / 2;
  s += P(`M ${bx + bw} ${yM} H ${bx + bw + 40} V ${yA} H ${bx + bw + 8}`, S1, { w: 2.2, m: 1 });
  s += lines(bx + bw + 52, yA + 2, ['dự báo ngắn hạn', 'của lần này dùng', 'cho lần sau'], { s: 12, c: S1, w: 700 }, 16);
  s += lines(bx + bw + 52, steps[3].y + 20, ['Vì khí quyển hỗn', 'loạn, một sai lệch', 'nhỏ lúc đầu có thể', 'thành khác biệt lớn', 'về sau. Tổ hợp đo', 'độ bất định ấy.'], { s: 11.8, c: GRN }, 15);
  s += lines(28, H - 38, ['Nguồn: NOAA National Weather Service, Radiosonde Observation; ECMWF, Fact sheet: Earth system data assimilation (2025), Fact sheet:', 'Ensemble weather forecasting (2017), thông báo nâng cấp IFS Cycle 48r1 ngày 27/6/2023; Met Office, How the Met Office make a forecast (2025).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-weather-forecast-chain.svg', s + tail);
}

// 2. Grid boxes to scale: 1950 ENIAC vs 1922 Richardson vs ECMWF 2023
{
  const W = 760, H = 600;
  let s = head(W, H, 'So sánh kích thước ô lưới theo đúng tỷ lệ. Một ô vuông lớn cạnh 736 km là khoảng cách lưới trong các dự báo trên ENIAC năm 1950. Bên trong, một ô vuông cạnh 200 km là khoảng cách lưới theo vĩ độ trong ví dụ tính tay của Richardson năm 1922. Ở góc là một ô rất nhỏ cạnh 9 km, độ phân giải của mô hình toàn cầu ECMWF từ năm 2023. Tính theo diện tích, một ô 736 km chứa khoảng 6.700 ô 9 km. Bảng bên phải: Richardson dùng bước thời gian 6 giờ và năm lớp khí quyển; ENIAC dùng lưới 15 x 18 khoảng, một mặt 500 mb, bước thời gian 1 giờ rồi tăng lên 3 giờ; ECMWF năm 2023 phủ toàn cầu, 9 km.');
  s += T(28, 42, 'Mỗi ô lưới to cỡ nào?', { s: 21, w: 700 });
  s += lines(28, 66, ['Vẽ đúng tỷ lệ. Máy tính chỉ biết một giá trị gió, nhiệt, áp suất cho mỗi ô; mọi thứ nhỏ hơn ô đều phải ước lượng.'], { s: 13.2, c: SL }, 18);
  const x0 = 40, y0 = 96, side = 380, k = side / 736;
  s += R(x0, y0, side, side, LS1, { rx: 0, st: S1 });
  s += T(x0 + side / 2, y0 + side + 22, '736 km: ENIAC, 1950', { s: 13, w: 700, a: 'middle', c: S1 });
  const r = 200 * k;
  s += R(x0 + side - r - 24, y0 + 24, r, r, LAMB, { rx: 0, st: AMB });
  s += lines(x0 + side - r - 16, y0 + 50, ['200 km:', 'Richardson,', '1922'], { s: 12, w: 700, c: AMB }, 15);
  const q = 9 * k;
  s += R(x0 + 40, y0 + side - 60, q, q, RED, { rx: 0 });
  s += A(x0 + 110, y0 + side - 100, x0 + 40 + q + 4, y0 + side - 60 - 2, RED, 1.6);
  s += lines(x0 + 114, y0 + side - 116, ['9 km: ECMWF, 2023', '(chấm đỏ nhỏ)'], { s: 12, w: 700, c: RED }, 15);
  s += lines(x0 + 20, y0 + 140, ['Một ô của năm 1950', 'chứa khoảng 6.700 ô 9 km'], { s: 14, w: 700, c: INK }, 19);
  const tx = 450;
  const rows = [
    ['Richardson, 1922', AMB, ['Tính tay cho Trung Âu', 'khoảng 200 km theo vĩ độ', 'bước thời gian 6 giờ', 'năm lớp khí quyển']],
    ['ENIAC, 1950', S1, ['lưới 15 x 18 khoảng', 'một mặt áp suất 500 mb', 'bước 1 giờ, rồi tăng lên 3 giờ', 'dự báo 24 giờ']],
    ['ECMWF, 2023', RED, ['toàn cầu, 9 km', 'cả dự báo tổ hợp 51 thành viên', 'cùng độ phân giải 9 km']],
  ];
  let ty = 96;
  rows.forEach(([t, c, body]) => { const h = 30 + body.length * 17; s += box(tx, ty, 282, h + 8, '#FFFFFF', t, c, body, { bs: 12.2, st: LGREY }); ty += h + 20; });
  s += lines(28, H - 64, ['Phép tính số ô theo diện tích: (736 / 9)² ≈ 6.700, chỉ để hình dung; lưới ECMWF không gồm các ô vuông đều nhau.'], { s: 11.5, c: SL, i: 1 }, 15);
  s += lines(28, H - 38, ['Nguồn: L. F. Richardson, Weather Prediction by Numerical Process (1922), chương 3; Charney, Fjørtoft và von Neumann,', 'Tellus 2(4): 237-254 (1950); ECMWF, thông báo nâng cấp IFS Cycle 48r1 ngày 27/6/2023.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-weather-grid-scale.svg', s + tail);
}

// 3. Racing the weather: compute time vs forecast length (log scale)
{
  const W = 760, H = 540;
  let s = head(W, H, 'Biểu đồ thanh ngang, thang logarit, so thời gian tính với độ dài dự báo. Richardson, trong Thế chiến thứ nhất: gần sáu tuần, khoảng 1.000 giờ, để soạn mẫu tính và tính thay đổi 6 giờ cho hai cột khí quyển. ENIAC năm 1950: khoảng 24 giờ để tính dự báo 24 giờ, vừa đủ theo kịp thời tiết; phần lớn thời gian dành cho xử lý thẻ đục lỗ. Ước tính của nhóm năm 1950: ENIAC có thể làm trong 12 giờ nếu làm thành nề nếp, và máy mới của Viện Nghiên cứu Cao cấp Princeton có thể tính trong khoảng nửa giờ với lưới dày gấp đôi. Mỗi thanh có một vạch đánh dấu độ dài dự báo; thanh dừng trước vạch nghĩa là tính nhanh hơn thời tiết.');
  s += T(28, 42, 'Cuộc đua với thời tiết', { s: 21, w: 700 });
  s += lines(28, 66, ['Thời gian tính (thanh) so với độ dài dự báo (vạch đỏ). Thanh dừng trước vạch nghĩa là kết quả có trước khi thời tiết xảy ra.'], { s: 13.2, c: SL }, 18);
  const gx = 250, gw = 470, lo = Math.log10(0.25), hi = Math.log10(2000);
  const X = (h) => gx + ((Math.log10(h) - lo) / (hi - lo)) * gw;
  const ticks = [[0.5, '½ giờ'], [1, '1 giờ'], [6, '6 giờ'], [24, '1 ngày'], [168, '1 tuần'], [1008, '6 tuần']];
  const top = 100, rowH = 78, n = 4, bottom = top + rowH * n;
  ticks.forEach(([h, t]) => { s += L(X(h), top - 6, X(h), bottom, LGREY, { w: 1 }) + T(X(h), bottom + 18, t, { s: 11.5, a: 'middle', c: SL }); });
  const rows = [
    ['Richardson, 1916-1918', 'tính tay, 2 cột khí quyển', 1008, 6, AMB, 'gần 6 tuần, kể cả soạn mẫu tính'],
    ['ENIAC, 1950', 'thực tế', 24, 24, S1, 'khoảng 24 giờ cho dự báo 24 giờ'],
    ['ENIAC, ước tính', 'nếu làm thành nề nếp', 12, 24, '#7FB2EE', '12 giờ'],
    ['Máy IAS, ước tính', 'lưới dày gấp đôi', 0.5, 24, GRN, 'khoảng ½ giờ'],
  ];
  rows.forEach(([t, sub, comp, fc, c, lab], i) => {
    const y = top + i * rowH + 14;
    s += T(28, y + 14, t, { s: 13.2, w: 700, c: INK }) + T(28, y + 32, sub, { s: 11.8, c: SL });
    s += bar(gx, y, X(comp) - gx, 26, c);
    s += L(X(fc), y - 8, X(fc), y + 34, RED, { w: 3 });
    const lx = X(comp) + 8 > gx + gw - 150 ? X(comp) - 8 : X(comp) + 8;
    s += T(lx, y + 50, lab, { s: 11.8, c: INK, a: X(comp) + 8 > gx + gw - 150 ? 'end' : 'start' });
  });
  s += lines(28, bottom + 46, ['Phần lớn 24 giờ năm 1950 dành cho đọc, in, sao và xếp thẻ đục lỗ: bốn dự báo tạo ra khoảng 100.000 thẻ', 'và khoảng 1 triệu phép nhân, chia. Hai dòng ước tính là dự đoán của chính nhóm tác giả năm 1950.'], { s: 12.2, c: INK }, 17);
  s += lines(28, H - 22, ['Nguồn: L. F. Richardson, Weather Prediction by Numerical Process (1922), tr. 219; Charney, Fjørtoft và von Neumann, Tellus 2(4): 237-254 (1950).'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-weather-race-1922-1950.svg', s + tail);
}
console.log('ok');
