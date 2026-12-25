import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED } from './helpers.mjs';

// 1. Dream recall after REM vs NREM awakenings, and real-time prediction (Siclari 2017)
{
  const W = 760, H = 560; let s = head(W, H, 'Tỷ lệ nhớ giấc mơ khi bị đánh thức ở giấc ngủ REM và NREM, và kết quả đoán trước giấc mơ bằng điện não của Siclari và cộng sự năm 2017');
  s += T(28, 42, 'Đánh thức giữa chừng để hỏi: "Bạn vừa mơ gì?"', { s: 21, w: 700 });
  s += lines(28, 66, ['Bên trái: kết quả những năm đầu sau khi tìm ra giấc ngủ REM, và kết quả về sau. Bên phải: đoán trước khi đánh thức,', 'chỉ dựa vào sóng não ở vùng vỏ não phía sau đầu.'], { s: 13.2, c: SL }, 18);
  // left panel bars (percent ranges)
  const x0 = 200, x1 = 360, y0 = 120; const sc = (v) => x0 + (v / 100) * (x1 - x0);
  s += T(28, y0 - 4, 'Tỷ lệ lần đánh thức có kể lại giấc mơ', { s: 14, w: 700 });
  const rows = [['Ngủ REM, thập niên 1950', 74, 80, S1, '74 tới 80%'], ['Ngủ NREM, thập niên 1950', 7, 9, GREY, '7 tới 9%'], ['Ngủ NREM, các nghiên cứu sau', 0, 70, S2, 'tới 70%']];
  rows.forEach(([lab, a, b, c, txt], i) => {
    const y = y0 + 28 + i * 62;
    s += lines(28, y + 12, lab.length > 22 ? [lab.slice(0, lab.lastIndexOf(' ', 22)), lab.slice(lab.lastIndexOf(' ', 22) + 1)] : [lab], { s: 12.5 }, 15);
    s += R(x0, y, x1 - x0, 22, '#EEF1F4', { rx: 4 });
    if (i === 2) s += `<rect x="${x0}" y="${y}" width="${(sc(b) - x0).toFixed(1)}" height="22" rx="4" fill="${c}" opacity="0.35"/>` + L(sc(b), y - 3, sc(b), y + 25, c, { w: 2.5 });
    else s += R(x0, y, sc(b) - x0, 22, c, { rx: 4 }) + (b - a > 1 ? `<rect x="${sc(a).toFixed(1)}" y="${y}" width="${(sc(b) - sc(a)).toFixed(1)}" height="22" fill="#FFFFFF" opacity="0.35"/>` : '');
    s += T(x1 + 8, y + 16, txt, { s: 12.5, w: 700, c: c === GREY ? SL : c });
  });
  s += lines(28, y0 + 224, ['Thanh cam là mức cao nhất được ghi nhận,', 'không phải mức trung bình.'], { s: 11.8, c: SL }, 15);
  // right panel: prediction
  const rx = 440; s += T(rx, y0 - 4, 'Đoán trước, rồi mới đánh thức (7 người)', { s: 14, w: 700 });
  const grid = (x, y, n, ok, c, label, sub) => {
    let o = T(x, y, label, { s: 12.8, w: 700, c }) + T(x, y + 17, sub, { s: 11.8, c: SL });
    for (let i = 0; i < n; i++) { const cx = x + 8 + (i % 12) * 22, cy = y + 40 + Math.floor(i / 12) * 22; o += i < ok ? C(cx, cy, 8, c) : C(cx, cy, 7, '#FFFFFF', { st: c, sw: 1.6 }); }
    return o;
  };
  s += grid(rx, y0 + 26, 36, 33, S1, 'Máy đoán "có mơ": 36 lần', 'người được đánh thức kể có mơ ở 33 lần');
  s += grid(rx, y0 + 168, 26, 21, S2, 'Máy đoán "không mơ": 26 lần', 'người được đánh thức nói không trải qua gì ở 21 lần');
  s += R(rx, y0 + 296, 292, 40, LS1, { rx: 8 }) + T(rx + 12, y0 + 321, 'Tính chung, đoán đúng 87% số lần', { s: 13.5, w: 700, c: S1 });
  s += C(rx + 8, y0 + 360, 7, S1) + T(rx + 22, y0 + 364, 'đoán đúng', { s: 11.8, c: SL }) + C(rx + 110, y0 + 360, 6, '#FFFFFF', { st: S1, sw: 1.6 }) + T(rx + 124, y0 + 364, 'đoán sai', { s: 11.8, c: SL });
  s += lines(28, 508, ['Nguồn: số liệu thập niên 1950 theo tổng quan của Nir và Tononi, Trends in Cognitive Sciences (2010); mức 70% và thí nghiệm đoán', 'trước: Siclari và cộng sự, Nature Neuroscience 20: 872-878 (2017), thí nghiệm thứ ba, 7 người, các lần đánh thức sau khi loại nhiễu.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-dream-recall-rem-nrem.svg', s);
}

// 2. Two-way communication with a lucid dreamer (Konkoly 2021)
{
  const W = 760, H = 600; let s = head(W, H, 'Hỏi một phép tính trong giấc mơ: quy trình và kết quả của thí nghiệm Konkoly và cộng sự năm 2021');
  s += T(28, 42, 'Hỏi "8 trừ 6" khi người ấy đang mơ', { s: 21, w: 700 });
  s += lines(28, 66, ['Một chàng trai Mỹ 19 tuổi ngủ trưa 90 phút trong phòng thí nghiệm. Hai bên đã hẹn trước một mật mã: liếc mắt', 'sang trái rồi sang phải, thật mạnh, để báo "tôi biết mình đang mơ" và để trả lời.'], { s: 13.2, c: SL }, 18);
  const steps = [
    ['1', 'Ngủ vào REM', 'máy đo xác nhận', 'giấc ngủ REM', S1, LS1],
    ['2', 'Báo hiệu', 'liếc trái phải 3 lần:', 'tôi đang mơ tỉnh', S1, LS1],
    ['3', 'Câu hỏi', 'giọng nói nhỏ đọc:', '"8 trừ 6"', S2, LS2],
    ['4', 'Trả lời', 'trong vòng 3 giây,', 'liếc trái phải 2 lần', S2, LS2],
  ];
  const bw = 160, gap = 21, y0 = 106;
  steps.forEach(([n, t, a, b, c, bg], i) => {
    const x = 28 + i * (bw + gap);
    s += R(x, y0, bw, 104, bg, { rx: 10 });
    s += C(x + 22, y0 + 24, 13, c) + T(x + 22, y0 + 29, n, { s: 13, w: 700, a: 'middle', c: '#FFFFFF' }) + T(x + 42, y0 + 29, t, { s: 14, w: 700 });
    s += lines(x + 12, y0 + 62, [a, b], { s: 12.3 }, 17);
    if (i < 3) s += A(x + bw + 2, y0 + 52, x + bw + gap - 2, y0 + 52, SL, 2);
  });
  // eye trace sketch
  const ty = 258; s += T(28, ty, 'Kênh ghi cử động mắt (minh họa)', { s: 14, w: 700 });
  let d = `M 28 ${ty + 50}`; const seg = (x, amp, n) => { let p = ''; for (let k = 0; k < n; k++) p += ` L ${x + k * 26 + 6} ${ty + 50 - amp} L ${x + k * 26 + 19} ${ty + 50 + amp}`; return p; };
  d += ` L 70 ${ty + 50} L 76 ${ty + 47} L 84 ${ty + 53} L 92 ${ty + 50} L 120 ${ty + 50}` + seg(120, 26, 3) + ` L 210 ${ty + 50} L 400 ${ty + 50}` + seg(400, 26, 2) + ` L 460 ${ty + 50} L 732 ${ty + 50}`;
  s += P(d, INK, { w: 1.8 });
  s += L(120, ty + 86, 196, ty + 86, S1, { w: 2 }) + T(158, ty + 104, 'trái, phải x 3: tôi đang mơ', { s: 11.8, a: 'middle', c: S1 });
  s += R(250, ty + 30, 120, 40, LS2, { rx: 6 }) + T(310, ty + 55, '"8 trừ 6"', { s: 13, w: 700, a: 'middle', c: S2 });
  s += L(400, ty + 86, 450, ty + 86, S2, { w: 2 }) + T(425, ty + 104, 'x 2: đáp số là 2', { s: 11.8, a: 'middle', c: S2 });
  s += T(520, ty + 46, 'Câu hỏi được lặp lại,', { s: 12.3 }) + T(520, ty + 63, 'lần thứ hai cũng đáp đúng 2.', { s: 12.3 });
  // results box
  const by = 396; s += R(28, by, 704, 130, '#F3F7FB', { rx: 10 });
  s += T(44, by + 26, 'Kết quả chung của bốn nhóm nghiên cứu ở Pháp, Đức, Hà Lan và Mỹ', { s: 14, w: 700 });
  const stat = (x, big, l1, l2, c) => T(x, by + 70, big, { s: 24, w: 700, c }) + T(x, by + 92, l1, { s: 12, c: INK }) + T(x, by + 108, l2, { s: 12, c: SL });
  s += stat(44, '36', 'người tham gia,', '57 buổi ngủ', INK);
  s += stat(200, '26%', 'số buổi có tín hiệu', '"tôi đang mơ tỉnh"', S1);
  s += stat(370, '47%', 'trong số đó, có ít nhất', 'một câu trả lời đúng', S1);
  s += stat(550, '29', 'câu trả lời đúng, từ 6 người,', 'trên 158 lần hỏi', S2);
  s += lines(28, 552, ['Đường ghi cử động mắt là hình minh họa, không phải dữ liệu gốc. Nguồn: Konkoly và cộng sự, "Real-time dialogue between', 'experimenters and dreamers during REM sleep", Current Biology 31: 1417-1427 (2021), hình 2 và bảng 1.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-lucid-dream-two-way-dialogue.svg', s);
}

// 3. Frigatebird sleep on land vs in flight (Rattenborg 2016)
{
  const W = 760, H = 430; let s = head(W, H, 'Chim cốc biển lớn ngủ 53,3% thời gian khi ở trên cạn nhưng chỉ 2,9% thời gian khi bay trên biển');
  s += T(28, 42, 'Bay liền mười ngày, ngủ chưa tới 45 phút mỗi ngày', { s: 21, w: 700 });
  s += lines(28, 66, ['Phần trăm thời gian ngủ của chim cốc biển lớn đeo máy ghi điện não, theo Rattenborg và cộng sự (2016).'], { s: 13.2, c: SL }, 18);
  const x0 = 210, x1 = 712, sc = (v) => x0 + (v / 60) * (x1 - x0);
  [0, 10, 20, 30, 40, 50, 60].forEach((v) => { s += L(sc(v), 104, sc(v), 260, '#E2E8F0', { w: 1 }) + T(sc(v), 278, v + '%', { s: 11.5, a: 'middle', c: SL }); });
  s += lines(28, 136, ['Trên cạn, ở tổ', 'trên đảo'], { s: 13.5, w: 700 }, 17) + R(x0, 118, sc(53.28) - x0, 40, S1, { rx: 6 }) + T(sc(53.28) + 10, 144, '53,3%', { s: 15, w: 700, c: S1 });
  s += lines(28, 210, ['Khi bay trên biển,', 'tới 10 ngày liền'], { s: 13.5, w: 700 }, 17) + R(x0, 192, Math.max(6, sc(2.89) - x0), 40, S2, { rx: 4 }) + T(sc(2.89) + 12, 210, '2,9%, tức khoảng 0,69 giờ mỗi ngày', { s: 14, w: 700, c: S2 }) + T(sc(2.89) + 12, 228, 'gần như chỉ vào ban đêm, mỗi lần trung bình chừng 11 giây', { s: 12, c: SL });
  s += box(28, 298, 704, 70, LS1, '', INK, ['Khi bay, chim có thể ngủ bằng một nửa não trong khi nửa kia canh hướng bay, hoặc cả hai nửa cùng lúc.', 'Nhưng giấc ngủ trên không ngắn và nông hơn hẳn; về tới tổ, giấc ngủ đầu sâu hơn rồi nhạt dần, như đang trả nợ ngủ.'], { bs: 12.6, dy: 20 });
  s += lines(28, 396, ['Nguồn: Rattenborg và cộng sự, "Evidence that birds sleep in mid-flight", Nature Communications 7: 12468 (2016). Phần trăm', 'là trung bình các con chim được ghi; khi bay: 2,89%; trên cạn: 53,28%.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-frigatebird-sleep-flight-land.svg', s);
}

// 4. Rats kept awake: survival ranges (Rechtschaffen series, Sleep 1989)
{
  const W = 760, H = 440; let s = head(W, H, 'Chuột bị ngăn ngủ hoàn toàn chết trong 11 tới 32 ngày; bị ngăn riêng giấc ngủ REM chết trong 16 tới 54 ngày');
  s += T(28, 42, 'Chuột bị ngăn ngủ sống được bao lâu?', { s: 21, w: 700 });
  s += lines(28, 66, ['Loạt thí nghiệm của Allan Rechtschaffen và cộng sự, công bố năm 1989. Chuột đối chứng đứng cùng', 'bàn xoay, chịu cùng lượng xoay nhưng được ngủ, vẫn khỏe.'], { s: 13.2, c: SL }, 18);
  const x0 = 250, x1 = 712, sc = (v) => x0 + (v / 70) * (x1 - x0);
  [0, 10, 20, 30, 40, 50, 60, 70].forEach((v) => { s += L(sc(v), 112, sc(v), 300, '#E2E8F0', { w: 1 }) + T(sc(v), 318, v, { s: 11.5, a: 'middle', c: SL }); });
  s += T((x0 + x1) / 2, 338, 'số ngày bị ngăn ngủ cho tới khi chết hoặc phải cho chết vì sắp chết', { s: 11.8, a: 'middle', c: SL });
  const rows = [['Ngăn ngủ hoàn toàn', '10 con', 11, 32, RED], ['Ngăn riêng giấc ngủ REM', '12 con', 16, 54, S2], ['Ngăn phần ngủ sâu', 'sóng não biên độ cao, 6 con', 23, 66, S1]];
  rows.forEach(([a, b, lo, hi, c], i) => {
    const y = 128 + i * 58;
    s += T(28, y + 14, a, { s: 13.5, w: 700 }) + T(28, y + 31, b, { s: 12, c: SL });
    s += L(sc(0), y + 14, sc(lo), y + 14, '#CBD5E1', { w: 2, d: '3 3' });
    s += R(sc(lo), y + 2, sc(hi) - sc(lo), 24, c, { rx: 12 }) + T(sc(lo) + 10, y + 19, `${lo} tới ${hi} ngày`, { s: 12.5, w: 700, c: '#FFFFFF' });
  });
  s += lines(28, 368, ['Không tìm thấy nguyên nhân giải phẫu nào gây chết. Chuột ăn nhiều hơn mà vẫn sụt cân, năng lượng tiêu hao tăng lên', 'hơn gấp đôi, thân nhiệt tụt ở giai đoạn cuối.'], { s: 12.5 }, 17);
  s += lines(28, 410, ['Nguồn: Rechtschaffen, Bergmann, Everson và cộng sự, "Sleep deprivation in the rat", phần III, IV và VIII, Sleep 12(1), 1989.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-rat-sleep-deprivation-survival.svg', s);
}

// 5. What-if ledger
{
  const W = 760, H = 540; let s = head(W, H, 'Bảng cân đối của giả định con người không cần ngủ: được gì, mất gì, điều gì giữ nguyên');
  s += T(28, 42, 'Nếu thêm 8 giờ thức mỗi ngày', { s: 21, w: 700 });
  s += lines(28, 66, ['Phép tính cho một người ngủ 8 tiếng mỗi đêm và sống 75 năm. Giả định: cơ thể làm được mọi việc của giấc ngủ', 'ngay khi đang thức. Không giả định: đồng hồ sinh học, ngày đêm và nhu cầu năng lượng biến mất.'], { s: 13.2, c: SL }, 18);
  const big = (x, y, n, l1, l2, c) => T(x, y, n, { s: 28, w: 700, c }) + T(x, y + 22, l1, { s: 12.5 }) + T(x, y + 39, l2, { s: 12, c: SL });
  s += R(28, 104, 340, 246, LS1, { rx: 12 }) + T(44, 132, 'Được thêm', { s: 15, w: 700, c: S1 });
  s += big(44, 176, '2.920 giờ', 'mỗi năm', '8 giờ x 365 ngày', S1);
  s += big(44, 270, '25 năm', 'trên một đời 75 năm', 'một phần ba đời người', S1);
  s += big(210, 176, '+50%', 'thời gian thức', 'từ 16 lên 24 giờ', S1);
  s += R(392, 104, 340, 246, LS2, { rx: 12 }) + T(408, 132, 'Cái giá nếu chỉ thức mà không đổi gì', { s: 15, w: 700, c: S2 });
  s += big(408, 176, '+7%', 'năng lượng tiêu hao', 'trong 24 giờ đầu thức trắng', S2);
  s += big(408, 270, 'tới 2 đêm', 'thức trắng: mức suy giảm', 'sau 14 đêm chỉ ngủ 6 giờ', S2);
  s += lines(560, 168, ['Số +7% đo trên 7', 'người trẻ (Jung và', 'cộng sự, 2011).'], { s: 11.5, c: SL }, 15);
  s += lines(560, 262, ['Người ngủ 6 giờ phần', 'lớn không tự nhận ra', 'mình kém đi.'], { s: 11.5, c: SL }, 15);
  s += box(28, 368, 704, 92, '#F3F7FB', 'Vẫn giữ nguyên trong giả định', INK, ['Trái Đất vẫn quay 24 giờ, đêm vẫn tối; đồng hồ sinh học vẫn làm ta tỉnh táo lên xuống theo giờ.', 'Ăn, uống, điện thắp sáng ban đêm và luật lao động vẫn là của thế giới hôm nay.'], { bs: 12.6, dy: 19 });
  s += lines(28, 494, ['Nguồn: phép tính của KnowledgeVerse; Jung và cộng sự, Journal of Physiology 589: 235-244 (2011); Van Dongen và cộng sự,', 'Sleep 26(2): 117-126 (2003), nhóm ngủ 6 giờ trong 14 ngày so với nhóm thức trắng 3 đêm.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-what-if-no-sleep-ledger.svg', s);
}
console.log('ok');
