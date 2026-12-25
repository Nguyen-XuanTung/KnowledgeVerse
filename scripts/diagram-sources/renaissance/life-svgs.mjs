import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

// 1. Three jobs of the first cell, with lab milestones
{
  const W = 760, H = 690;
  let s = head(W, H, 'Ba việc mà tế bào đầu tiên phải làm: sao chép thông tin, lấy năng lượng và vật liệu, có lớp vỏ. Dưới mỗi việc là những thí nghiệm đã đi được một phần đường và điều còn thiếu. Chưa thí nghiệm nào ghép đủ ba việc.');
  s += T(28, 42, 'Ba việc của tế bào đầu tiên', { s: 21, w: 700 });
  s += lines(28, 66, ['Mỗi việc đã có thí nghiệm đi được một đoạn đường. Chưa ai ghép đủ ba việc thành một thứ tự sống.'], { s: 13.2, c: SL }, 18);
  // bricks banner
  s += R(28, 86, 704, 58, '#F1F5F9', { rx: 10 });
  s += T(44, 110, 'Viên gạch đã có', { s: 14, w: 700 });
  s += lines(180, 110, ['axit amin từ tia lửa điện (Miller 1953, mẫu năm 1958 phân tích lại năm 2011);', 'bazơ nitơ và đường ribose trong thiên thạch và trong mẫu tiểu hành tinh Bennu'], { s: 12.3, c: INK }, 17);
  const cols = [
    ['Sao chép thông tin', S1, LS1, [
      ['1982', 'RNA tự cắt nối, không cần', 'protein (Cech)'],
      ['2009', 'tạo nucleotide pyrimidine từ', 'chất đơn giản (Sutherland)'],
      ['2016', 'ribozyme khuếch đại RNA hơn', '10.000 lần (Horning, Joyce)'],
    ], ['polymerase chưa đủ chính xác', 'để tự tiến hóa độc lập (2024)']],
    ['Năng lượng, vật liệu', AMB, LAMB, [
      ['2001', 'miệng phun kiềm Lost City,', 'pH 9,0 tới 9,8 (Kelley)'],
      ['2007', 'chênh lệch proton có sẵn ở', 'miệng phun (Martin, Russell)'],
      ['2015', 'chu kỳ ướt khô nối axit', 'amin thành chuỗi (nhóm Hud)'],
    ], ['chưa biết bối cảnh nào đúng:', 'đáy biển hay hồ nước nóng']],
    ['Lớp vỏ', GRN, LGRN, [
      ['2003', 'túi axit béo thành hình nhanh', 'hơn nhờ sét, lớn lên, chia ra', '(nhóm Szostak)'],
      ['2020', 'giả thuyết: tiền tế bào thành', 'hình qua chu kỳ ướt khô ở hồ', 'nóng (Damer, Deamer)'],
      ['', '', ''],
    ], ['vỏ chưa được ghép với một', 'hệ sao chép tự chủ']],
  ];
  const cw = 224, gx = 16, y0 = 164, ch = 392;
  cols.forEach(([title, c, bg, items, gap], i) => {
    const x = 28 + i * (cw + gx);
    s += R(x, y0, cw, ch, bg, { rx: 12 });
    s += C(x + 26, y0 + 30, 15, c) + T(x + 26, y0 + 35, String(i + 1), { s: 14, w: 700, a: 'middle', c: '#FFFFFF' });
    s += T(x + 50, y0 + 35, title, { s: 15, w: 700, c });
    let yy = y0 + 76;
    items.forEach(([yr, ...rest]) => {
      if (!yr) return;
      s += T(x + 16, yy, yr, { s: 13, w: 700, c });
      s += lines(x + 16, yy + 20, rest, { s: 12.3, c: INK }, 16);
      const sep = yy + 14 + 16 * rest.length;
      s += L(x + 16, sep, x + cw - 16, sep, '#FFFFFF', { w: 1.5 });
      yy = sep + 28;
    });
    const gy = y0 + ch - 82;
    s += R(x + 10, gy, cw - 20, 70, '#FFFFFF', { rx: 8 });
    s += T(x + 22, gy + 22, 'Còn thiếu', { s: 12.5, w: 700, c: RED });
    s += lines(x + 22, gy + 42, gap, { s: 12, c: INK }, 16);
  });
  s += R(28, y0 + ch + 14, 704, 40, LRED, { rx: 10 });
  s += T(380, y0 + ch + 39, 'Chưa có thí nghiệm nào ghép cả ba việc, với nguyên liệu tự nhiên, thành một hệ tự tiến hóa.', { s: 13, w: 700, a: 'middle', c: RED });
  s += lines(28, H - 50, ['Nguồn: Miller 1953; Parker và cộng sự 2011; Furukawa và cộng sự 2019; Glavin và cộng sự 2025; Nobel Hóa học 1989; Powner và cộng sự 2009;', 'Horning và Joyce 2016; Papastavrou và cộng sự 2024; Kelley và cộng sự 2001; Martin và Russell 2007; Forsythe và cộng sự 2015;', 'Hanczyc và cộng sự 2003; Damer và Deamer 2020.'], { s: 10.6, c: SL }, 14);
  writeFileSync(OUT + 'kv-diag-life-three-jobs.svg', s + tail);
}

// 2. Alkaline vent vs hot spring pool
{
  const W = 760, H = 596;
  let s = head(W, H, 'Hai bối cảnh được đề xuất cho sự sống đầu tiên. Bên trái: miệng phun kiềm dưới đáy biển như Lost City, nước 40 tới 75 độ C, pH 9 tới 9,8, ống khói carbonate, chênh lệch proton giữa nước kiềm và nước biển. Bên phải: hồ nước nóng trên đất núi lửa, chu kỳ ướt khô ẩm nối phân tử thành chuỗi và bọc vào túi lipid. Hình minh họa, không theo tỷ lệ.');
  s += T(28, 42, 'Đáy biển hay suối nóng', { s: 21, w: 700 });
  s += lines(28, 66, ['Hai bối cảnh đang được đề xuất cho sự sống đầu tiên. Hình minh họa, không theo tỷ lệ.'], { s: 13.2, c: SL }, 18);
  // left panel
  const lx = 28, py = 86, pw = 344, ph = 404;
  s += R(lx, py, pw, ph, '#E6EEF5', { rx: 12 });
  s += T(lx + 16, py + 28, 'Miệng phun kiềm dưới đáy biển', { s: 15, w: 700, c: TEAL });
  // seawater band and chimney
  s += R(lx + 16, py + 44, pw - 32, 170, '#C9DCEB', { rx: 8 });
  s += T(lx + 28, py + 66, 'nước biển', { s: 12, c: SL });
  s += R(lx + 16, py + 184, pw - 32, 30, '#8A9BA8', { rx: 4 });
  s += T(lx + 28, py + 204, 'đá manti, phản ứng serpentin hóa sinh nhiệt', { s: 11.5, c: '#FFFFFF' });
  s += P(`M ${lx + 100} ${py + 184} L ${lx + 110} ${py + 92} L ${lx + 122} ${py + 80} L ${lx + 136} ${py + 92} L ${lx + 146} ${py + 184} Z`, '#E8E4DA', { f: '#F3F0E8', w: 1.5 });
  s += T(lx + 160, py + 120, 'ống khói carbonate', { s: 12, c: INK });
  for (const dx of [-8, 8]) s += A(lx + 123 + dx, py + 176, lx + 123 + dx, py + 98, '#0F766E', 2);
  s += T(lx + 160, py + 142, 'nước kiềm, 40 tới 75 °C', { s: 12, w: 700, c: '#0F766E' });
  s += T(lx + 160, py + 160, 'pH 9,0 tới 9,8', { s: 12, w: 700, c: '#0F766E' });
  s += lines(lx + 16, py + 240, ['Kelley và cộng sự (2001): Lost City nằm trên vỏ', 'đại dương 1,5 triệu năm tuổi, cách trục gần 15 km.', '', 'Martin và Russell (2007): ở mặt tiếp xúc nước', 'kiềm và nước biển có sẵn chênh lệch proton; carbon', 'đi vào qua phản ứng gần giống con đường acetyl-CoA.'], { s: 12, c: INK }, 17);
  s += R(lx + 10, py + ph - 52, pw - 20, 42, '#FFFFFF', { rx: 8 });
  s += lines(lx + 22, py + ph - 26, ['Dựa vào: chênh lệch proton có sẵn ở miệng phun'], { s: 12, w: 700, c: TEAL }, 16);
  // right panel
  const rx = 388;
  s += R(rx, py, pw, ph, '#FBF1E1', { rx: 12 });
  s += T(rx + 16, py + 28, 'Hồ nước nóng trên đất liền', { s: 15, w: 700, c: AMB });
  const cx = rx + 172, cy = py + 132, r = 64;
  const stages = [['ướt', -90, S1], ['khô', 30, S2], ['ẩm', 150, GRN]];
  stages.forEach(([lab, ang, c]) => {
    const a = (ang * Math.PI) / 180, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    s += C(x, y, 26, c) + T(x, y + 5, lab, { s: 13, w: 700, a: 'middle', c: '#FFFFFF' });
  });
  const arcPt = (deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  for (const [a0, a1] of [[-60, 0], [60, 120], [180, 240]]) { const p0 = arcPt(a0), p1 = arcPt(a1); s += P(`M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A ${r} ${r} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`, SL, { w: 2, m: true }); }
  s += lines(rx + 16, py + 240, ['Damer và Deamer (2020): qua các pha ướt, khô, ẩm,', 'chuỗi phân tử được tổng hợp, bọc vào túi lipid', 'thành tiền tế bào rồi bị chọn lọc.', '', 'Forsythe và cộng sự (2015): khô nóng rồi ướt mát,', 'axit amin cùng axit hydroxy nối thành chuỗi.'], { s: 12, c: INK }, 17);
  s += R(rx + 10, py + ph - 52, pw - 20, 42, '#FFFFFF', { rx: 8 });
  s += lines(rx + 22, py + ph - 26, ['Dựa vào: chu kỳ ướt khô nối phân tử thành chuỗi'], { s: 12, w: 700, c: AMB }, 16);
  s += T(380, py + ph + 30, 'Darwin, 1871: “một vũng nước ấm nhỏ”. Cả hai kịch bản mới được thử ở những bước đầu.', { s: 12.5, a: 'middle', c: SL });
  s += lines(28, H - 34, ['Nguồn: Kelley và cộng sự, Nature 2001; Martin và Russell, Phil Trans R Soc B 2007;', 'Damer và Deamer, Astrobiology 2020; Forsythe và cộng sự, Angew Chem Int Ed 2015; Darwin gửi Hooker, 1/2/1871.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-vent-vs-pond.svg', s + tail);
}

// 3. Early life timeline, 4.5 to 3.4 billion years ago
{
  const W = 760, H = 470;
  let s = head(W, H, 'Trục thời gian từ 4,5 tới 3,4 tỷ năm trước: zircon cổ nhất ở Jack Hills gần 4,4 tỷ năm; LUCA khoảng 4,2 tỷ năm, trong khoảng 4,33 tới 4,09; carbon có thể có nguồn gốc sinh học trong zircon 4,1 tỷ năm; đá cổ nhất 4,0 tỷ năm; dấu vết hóa học còn tranh cãi khoảng 3,8 tỷ năm; hóa thạch vi sinh khoảng 3,5 tỷ năm.');
  s += T(28, 42, 'Sự sống xuất hiện sớm tới đâu', { s: 21, w: 700 });
  s += lines(28, 66, ['Các dấu vết sớm nhất đã biết. Càng về bên trái, càng ít đá còn sót lại để làm chứng.'], { s: 13.2, c: SL }, 18);
  const x0 = 60, x1 = 720, gMax = 4.5, gMin = 3.4, ay = 250;
  const xg = (g) => x0 + ((gMax - g) / (gMax - gMin)) * (x1 - x0);
  s += L(x0, ay, x1, ay, INK, { w: 2.2 });
  for (let k = 0; k <= 11; k++) { const g = +(gMax - k * 0.1).toFixed(1); const x = xg(g); s += L(x, ay - 5, x, ay + 5, INK, { w: 1.5 }); s += T(x, ay + 22, vn(g, 1), { s: 11.5, a: 'middle', c: SL }); }
  s += T(x1, ay + 42, 'tỷ năm trước', { s: 11.5, a: 'end', c: SL });
  // LUCA range bar
  s += R(xg(4.33), ay - 16, xg(4.09) - xg(4.33), 32, 'rgba(37,125,224,0.18)', { rx: 6 });
  s += C(xg(4.2), ay, 6, S1);
  const mark = (g, up, c, txt, dy = 0, end = false) => {
    const x = xg(g);
    s += C(x, ay, 5.5, c);
    const tx = end ? x + 6 : x - 6, o = { s: 12, c: INK, a: end ? 'end' : undefined };
    if (up) { const yb = ay - 44 - dy; s += L(x, ay - 8, x, yb + 6, c, { w: 1.3 }); s += lines(tx, yb - 15, txt, o, 15); }
    else { const yt = ay + 70 + dy; s += L(x, ay + 8, x, yt - 14, c, { w: 1.3 }); s += lines(tx, yt, txt, o, 15); }
  };
  mark(4.38, true, '#64748B', ['gần 4,4: hạt zircon', 'cổ nhất ở Jack Hills'], 70);
  s += lines(xg(4.33), ay - 42, ['LUCA khoảng 4,2', '(4,33 tới 4,09)'], { s: 12, w: 700, c: S1 }, 15);
  mark(4.10, false, RED, ['4,1: carbon có thể do', 'sinh vật tạo, trong zircon'], 0);
  mark(4.0, true, '#64748B', ['4,0: đá cổ nhất', 'còn lại'], 0);
  mark(3.8, false, AMB, ['khoảng 3,8: dấu vết hóa', 'học, còn tranh cãi'], 40);
  mark(3.5, true, GRN, ['khoảng 3,5: hóa thạch', 'vi sinh vật'], 0, true);
  // arrow: origin must precede LUCA
  s += A(xg(4.33) - 4, ay + 34, xg(4.47), ay + 34, '#64748B', 2);
  s += lines(xg(4.47), ay + 54, ['bước chuyển từ hóa học sang', 'sinh học phải xảy ra trước LUCA'], { s: 11.5, c: SL }, 14);
  s += lines(28, H - 26, ['Nguồn: Bell và cộng sự, PNAS 2015 (zircon, đá, dấu vết hóa học, hóa thạch); Moody và cộng sự, Nature Ecology &amp; Evolution 2024 (LUCA).'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-early-life-timeline.svg', s + tail);
}
console.log('ok');
