import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';
const sci = (m, e) => `${m} × 10<tspan dy="-6" font-size="0.72em">−${e}</tspan><tspan dy="6"> </tspan>`;

// 1. Galaxy rotation curve (schematic) with Solar System inset
{
  const W = 760, H = 520;
  let s = head(W, H, 'Hình minh họa tốc độ quay theo khoảng cách tới tâm thiên hà. Đường đứt nét là dự đoán nếu khối lượng chỉ nằm ở phần phát sáng: tăng nhanh rồi giảm dần ra rìa. Đường liền là kiểu đường cong phẳng mà Rubin và Ford đo được: tăng rồi giữ gần như không đổi. Ô nhỏ: tốc độ quỹ đạo các hành tinh giảm dần theo khoảng cách tới Mặt Trời.');
  s += T(28, 42, 'Rìa thiên hà quay quá nhanh', { s: 21, w: 700 });
  s += lines(28, 66, ['Hình minh họa, không phải số đo của một thiên hà cụ thể.'], { s: 13.2, c: SL }, 18);
  const x0 = 84, x1 = 470, y0 = 400, y1 = 120;
  s += R(x0, y1 - 10, 120, y0 - y1 + 10, '#FDF6E3', { rx: 0 });
  s += T(x0 + 68, y0 - 28, 'phần sáng', { s: 11.5, a: 'middle', c: AMB }) + T(x0 + 68, y0 - 13, 'của thiên hà', { s: 11.5, a: 'middle', c: AMB });
  s += L(x0, y0, x1, y0, INK, { w: 1.8 }) + L(x0, y0, x0, y1 - 14, INK, { w: 1.8 });
  s += T((x0 + x1) / 2, y0 + 32, 'khoảng cách tới tâm thiên hà', { s: 12.5, a: 'middle', c: SL });
  s += `<text x="${x0 - 22}" y="${(y0 + y1) / 2}" font-size="12.5" fill="${SL}" text-anchor="middle" transform="rotate(-90 ${x0 - 22} ${(y0 + y1) / 2})">tốc độ quay</text>`;
  // curves
  const N = 60, pts = (f) => Array.from({ length: N + 1 }, (_, i) => { const r = i / N; return [x0 + r * (x1 - x0), y0 - f(r) * (y0 - y1)]; });
  const kep = (r) => { const rc = 0.28; return r < rc ? 0.95 * Math.sqrt(r / rc) * (1.5 - 0.5 * (r / rc)) / 1.0 : 0.95 * Math.sqrt(rc / r); };
  const flat = (r) => 0.88 * (1 - Math.exp(-r / 0.11));
  const path = (arr) => 'M ' + arr.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ');
  s += P(path(pts(kep)), GREY, { w: 2.6, d: '7 5' });
  s += P(path(pts(flat)), S1, { w: 3.2 });
  s += lines(250, 118, ['quan sát: rìa ngoài quay nhanh', 'ngang vùng gần tâm'], { s: 12.5, w: 700, c: S1 }, 16);
  s += lines(330, 318, ['dự đoán nếu khối lượng', 'chỉ nằm ở phần phát sáng'], { s: 12.5, c: SL }, 16);
    // inset: solar system
  const ix = 506, iy = 110, iw = 226, ih = 290;
  s += R(ix, iy, iw, ih, '#F1F5F9', { rx: 10 });
  s += T(ix + 14, iy + 26, 'Hệ Mặt Trời', { s: 14, w: 700 });
  s += lines(ix + 14, iy + 46, ['khối lượng dồn ở Mặt Trời,', 'càng xa càng chạy chậm'], { s: 11.8, c: SL }, 15);
  const pl = [['Sao Thủy', 57.9, 47.4], ['Trái Đất', 149.6, 29.8], ['Sao Mộc', 778.5, 13.1], ['Sao Hải Vương', 4515, 5.4]];
  pl.forEach(([n, d, v], i) => {
    const y = iy + 96 + i * 46, bw = (v / 47.4) * 120;
    s += T(ix + 14, y, n, { s: 12, w: 700, c: INK });
    s += R(ix + 14, y + 6, bw, 14, AMB, { rx: 3 });
    s += T(ix + 20 + bw, y + 18, vn(v, 1) + ' km/s', { s: 11.5, c: INK });
    s += T(ix + iw - 12, y, vn(d, d < 1000 ? 1 : 0) + ' triệu km', { s: 10.5, a: 'end', c: SL });
  });
  s += lines(28, H - 44, ['Nguồn: Đài quan sát Vera C. Rubin (rìa ngoài hơn 60 thiên hà quay nhanh ngang vùng gần tâm); NASA, Planetary Fact Sheet', '(khoảng cách và tốc độ quỹ đạo trung bình). Hình dạng hai đường cong là minh họa của KnowledgeVerse.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-galaxy-rotation-curve.svg', s + tail);
}

// 2. Planck 2018 budget
{
  const W = 760, H = 440;
  let s = head(W, H, 'Hai thanh ngang. Thanh trên: thành phần của vũ trụ theo Planck 2018, năng lượng tối khoảng 68,5%, vật chất tối khoảng 26,4%, vật chất thường khoảng 4,9%. Thanh dưới: riêng phần vật chất, vật chất tối khoảng 84%, vật chất thường khoảng 16%, tức vật chất tối gấp khoảng 5,4 lần vật chất thường.');
  s += T(28, 42, 'Cân vũ trụ bằng bức xạ nền', { s: 21, w: 700 });
  s += lines(28, 66, ['Tính từ tham số của Planck 2018: Ωc h² = 0,120; Ωb h² = 0,0224; H0 = 67,4 km/s/Mpc; Ωm = 0,315.'], { s: 13, c: SL }, 18);
  const x0 = 28, bw = 704;
  // bar 1
  s += T(x0, 112, 'Toàn bộ vũ trụ', { s: 14.5, w: 700 });
  const b1 = [['năng lượng tối', 68.5, '#94A3B8'], ['vật chất tối', 26.4, S1], ['vật chất thường', 4.9, S2]];
  let x = x0;
  b1.forEach(([n, p, c]) => { const w = (p / 100) * bw; s += R(x, 124, w - 2, 54, c, { rx: 4 }); x += w; });
  s += T(x0 + 12, 157, 'năng lượng tối ≈ 68,5%', { s: 13.5, w: 700, c: '#FFFFFF' });
  s += T(x0 + (68.5 / 100) * bw + 10, 157, 'vật chất tối ≈ 26,4%', { s: 13.5, w: 700, c: '#FFFFFF' });
  s += A(x0 + (94.9 / 100) * bw + 16, 202, x0 + (97.4 / 100) * bw, 182, S2, 1.6);
  s += T(x0 + bw, 216, 'vật chất thường ≈ 4,9%', { s: 12.5, w: 700, a: 'end', c: S2 });
  // bracket matter part
  const mx0 = x0 + (68.5 / 100) * bw, mx1 = x0 + bw;
  s += P(`M ${mx0} 232 L ${mx0} 242 L ${mx1} 242 L ${mx1} 232`, SL, { w: 1.4 });
  s += A((mx0 + mx1) / 2, 244, (mx0 + mx1) / 2 - 120, 276, SL, 1.6);
  // bar 2
  s += T(x0, 278, 'Riêng phần vật chất', { s: 14.5, w: 700 });
  const dm = 84.3;
  s += R(x0, 290, (dm / 100) * bw - 2, 54, S1, { rx: 4 }) + R(x0 + (dm / 100) * bw, 290, ((100 - dm) / 100) * bw, 54, S2, { rx: 4 });
  s += T(x0 + 12, 323, 'vật chất tối ≈ 84%', { s: 14, w: 700, c: '#FFFFFF' });
  s += T(x0 + (dm / 100) * bw + 10, 323, 'thường ≈ 16%', { s: 13, w: 700, c: '#FFFFFF' });
  s += T(x0, 370, 'Vật chất tối nhiều gấp khoảng 5,4 lần vật chất thường (0,120 ÷ 0,0224).', { s: 13.2, w: 700, c: INK });
  s += lines(28, H - 40, ['Nguồn: Planck Collaboration, Planck 2018 results VI, A&amp;A 641, A6 (2020), phần tóm tắt.', 'Phần trăm là phép tính của KnowledgeVerse; tổng không đúng 100% do làm tròn.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-planck-matter-budget.svg', s + tail);
}

// 3. Two-phase xenon TPC
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ buồng xenon hai pha của LZ. Một hình trụ chứa 7 tấn xenon lỏng, phía trên là lớp hơi xenon mỏng; mảng ống nhân quang điện ở trên và ở dưới. Một va chạm trong chất lỏng tạo chớp sáng S1; electron bị điện trường kéo lên lớp hơi tạo chớp sáng S2. Bên phải là tín hiệu theo thời gian: xung S1 nhỏ, sau một khoảng trễ là xung S2 lớn. Độ trễ cho biết độ sâu; tỉ lệ năng lượng S1 và S2 cho biết cú giật là của hạt nhân hay electron.');
  s += T(28, 42, 'Chiếc bẫy xenon ghi một cú va chạm thế nào', { s: 20, w: 700 });
  s += lines(28, 66, ['Buồng chiếu thời gian hai pha của LZ, đơn giản hóa, không theo tỷ lệ.'], { s: 13, c: SL }, 18);
  const cx = 60, cy = 96, cw = 300, ch = 400;
  // PMT arrays
  for (let i = 0; i < 9; i++) { s += C(cx + 22 + i * 32, cy + 12, 11, '#334155'); s += C(cx + 22 + i * 32, cy + ch - 12, 11, '#334155'); }
  s += T(cx + cw + 12, cy + 16, 'mảng ống nhân quang điện trên', { s: 11.5, c: SL });
  s += T(cx + cw + 12, cy + ch - 8, 'mảng ống nhân quang điện dưới', { s: 11.5, c: SL });
  // gas layer
  s += R(cx, cy + 28, cw, 40, '#E2E8F0', { rx: 0 });
  s += T(cx + 10, cy + 53, 'hơi xenon (thực tế dày 8 mm)', { s: 11.5, c: SL });
  // liquid
  s += R(cx, cy + 68, cw, ch - 96, '#DCEBFA', { rx: 0 });
  s += L(cx, cy + 68, cx + cw, cy + 68, S1, { w: 2 });
  s += T(cx + 10, cy + 92, 'xenon lỏng, 7 tấn hoạt động', { s: 12, w: 700, c: '#1E3A8A' });
  s += T(cx + 10, cy + 108, 'cao và rộng khoảng 1,5 m', { s: 11.5, c: SL });
  s += R(cx - 3, cy + 24, 3, ch - 48, INK, { rx: 0 }) + R(cx + cw, cy + 24, 3, ch - 48, INK, { rx: 0 });
  // interaction
  const ex = cx + 170, ey = cy + 280;
  s += `<path d="M ${ex} ${ey - 14} L ${ex + 4} ${ey - 4} L ${ex + 14} ${ey} L ${ex + 4} ${ey + 4} L ${ex} ${ey + 14} L ${ex - 4} ${ey + 4} L ${ex - 14} ${ey} L ${ex - 4} ${ey - 4} Z" fill="${S2}"/>`;
  s += T(ex + 18, ey + 4, 'va chạm', { s: 12, w: 700, c: S2 });
  s += A(ex - 70, ey + 70, ex - 14, ey + 10, '#64748B', 1.6);
  s += T(ex - 150, ey + 86, 'hạt bay vào', { s: 11.5, c: SL });
  // S1 light
  for (const [dx, dy] of [[-40, -70], [40, -90], [-50, 60], [30, 70]]) s += L(ex, ey, ex + dx, ey + dy, '#F59E0B', { w: 1.6, d: '4 3' });
  s += T(ex - 120, ey - 40, 'S1: chớp sáng tức thì', { s: 12, w: 700, c: '#B45309' });
  // electron drift
  s += P(`M ${ex + 60} ${ey - 6} L ${ex + 60} ${cy + 76}`, TEAL, { w: 2, d: '6 4', m: true });
  s += lines(ex + 68, ey - 70, ['electron bị', 'điện trường', 'kéo lên'], { s: 11.5, c: TEAL }, 14);
  // S2
  s += C(ex + 60, cy + 48, 10, '#F59E0B');
  s += T(ex + 76, cy + 52, 'S2', { s: 13, w: 700, c: '#B45309' });
  // timing trace
  const tx = 440, ty = 300, tw = 290;
  s += R(tx - 10, ty - 130, tw + 20, 220, '#F8FAFC', { rx: 10 });
  s += T(tx, ty - 106, 'Tín hiệu ống nhân quang điện', { s: 13, w: 700 });
  s += L(tx, ty, tx + tw, ty, INK, { w: 1.4 });
  s += T(tx + tw, ty + 18, 'thời gian', { s: 11, a: 'end', c: SL });
  s += P(`M ${tx} ${ty} L ${tx + 40} ${ty} L ${tx + 44} ${ty - 22} L ${tx + 48} ${ty} L ${tx + 190} ${ty} L ${tx + 196} ${ty - 70} L ${tx + 210} ${ty - 76} L ${tx + 222} ${ty} L ${tx + tw} ${ty}`, S1, { w: 2.2 });
  s += T(tx + 44, ty - 30, 'S1', { s: 12, w: 700, a: 'middle', c: S1 });
  s += T(tx + 208, ty - 84, 'S2', { s: 12, w: 700, a: 'middle', c: S1 });
  s += L(tx + 44, ty + 34, tx + 200, ty + 34, SL, { w: 1.2 }) + L(tx + 44, ty + 28, tx + 44, ty + 40, SL, { w: 1.2 }) + L(tx + 200, ty + 28, tx + 200, ty + 40, SL, { w: 1.2 });
  s += T(tx + 122, ty + 54, 'độ trễ cho biết độ sâu', { s: 11.5, a: 'middle', c: SL });
  s += lines(tx - 10, ty + 112, ['Tỉ lệ năng lượng giữa S1 và S2 cho biết thứ bị', 'đẩy là hạt nhân (dấu hiệu mong đợi của vật chất', 'tối) hay electron (phần lớn phóng xạ nền).'], { s: 12, c: INK }, 16);
  s += lines(28, H - 26, ['Nguồn: LZ Collaboration, The LUX-ZEPLIN (LZ) Experiment, Nucl. Instrum. Meth. A 953 (2020) 163047, phần tổng quan và mục 2.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-xenon-tpc.svg', s + tail);
}

// 4. WIMP limits 2016-2024 (log scale)
{
  const W = 760, H = 500;
  let s = head(W, H, 'Biểu đồ thang logarit giới hạn trên của tiết diện tương tác WIMP với hạt nhân. LUX 2016: 1,1 nhân 10 mũ âm 46 centimét vuông ở 50 GeV. XENON1T 2018: 4,1 nhân 10 mũ âm 47 ở 30 GeV. LZ 2022: 9,2 nhân 10 mũ âm 48 ở 36 GeV. LZ 2024: 2,2 nhân 10 mũ âm 48 ở 40 GeV. Một đường đứt nét đánh dấu mục tiêu thiết kế của LZ, 1,5 nhân 10 mũ âm 48 ở 40 GeV. Vùng phía trên các điểm đã bị loại trừ.');
  s += T(28, 42, 'Cái bẫy chặt dần, chưa bắt được gì', { s: 21, w: 700 });
  s += lines(28, 66, ['Giới hạn trên của tiết diện va chạm WIMP với hạt nhân (cm²), thang logarit. Càng thấp càng chặt.'], { s: 13, c: SL }, 18);
  const x0 = 120, x1 = 700, yTop = 110, yBot = 390; // log10 from -45.5 to -48.5
  const lt = -45.5, lb = -48.5, yv = (lg) => yTop + ((lt - lg) / (lt - lb)) * (yBot - yTop);
  for (const e of [46, 47, 48]) { const y = yv(-e); s += L(x0, y, x1, y, LGREY, { w: 1 }); s += T(x0 - 10, y + 4, `10<tspan dy="-6" font-size="0.72em">−${e}</tspan>`, { s: 13, a: 'end', c: SL }); }
  s += L(x0, yTop - 6, x0, yBot + 4, INK, { w: 1.4 });
  const pts = [[2016, 'LUX', 1.1, 46, 50], [2018, 'XENON1T', 4.1, 47, 30], [2022, 'LZ', 9.2, 48, 36], [2024, 'LZ', 2.2, 48, 40]];
  const xv = (yr) => x0 + 40 + ((yr - 2016) / 8) * (x1 - x0 - 120);
  const P2 = pts.map(([yr, n, m, e]) => [xv(yr), yv(Math.log10(m) - e)]);
  s += `<path d="M ${x0} ${yTop - 6} L ${x0} ${P2[0][1].toFixed(1)} L ${P2.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} L ${x1} ${P2[3][1].toFixed(1)} L ${x1} ${yTop - 6} Z" fill="${LRED}" opacity="0.6"/>`;
  s += T(x1 - 12, yTop + 18, 'vùng đã bị loại trừ', { s: 12.5, w: 700, a: 'end', c: RED });
  s += P('M ' + P2.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L '), S1, { w: 2.4 });
  pts.forEach(([yr, n, m, e, gev], i) => {
    const [x, y] = P2[i];
    s += C(x, y, 6.5, S1);
    s += T(x, yBot + 26, String(yr), { s: 12.5, w: 700, a: 'middle', c: INK });
    s += T(x, yBot + 42, n, { s: 12, a: 'middle', c: SL });
    if (i < 3) { s += T(x + 10, y - 14, sci(vn(m, 1), e), { s: 12.5, w: 700, c: S1 }); s += T(x + 10, y - 30, `ở ${gev} GeV`, { s: 11, c: SL }); }
    else { s += T(x + 12, y + 5, sci(vn(m, 1), e), { s: 12.5, w: 700, c: S1 }); s += T(x + 12, y - 11, `ở ${gev} GeV`, { s: 11, c: SL }); }
  });
  const yt = yv(Math.log10(1.5) - 48);
  s += L(x0, yt, x1, yt, TEAL, { w: 1.6, d: '6 4' });
  s += T(x0 + 8, yt + 16, 'mục tiêu thiết kế của LZ: ' + sci('1,5', 48) + 'ở 40 GeV', { s: 11.5, c: TEAL });
  s += lines(28, H - 44, ['Mỗi giới hạn lấy ở khối lượng WIMP mà tóm tắt bài báo nêu (30 tới 50 GeV), nên so sánh chỉ gần đúng. Nguồn: LUX, PRL 118 (2017); XENON1T,', 'PRL 121 (2018); LZ, PRL 131 (2023); LZ, PRL 135 (2025); mục tiêu thiết kế theo LZ Collaboration, NIM A 953 (2020).'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-wimp-limits-2016-2024.svg', s + tail);
}

// 5. Suspects board
{
  const W = 760, H = 640;
  let s = head(W, H, 'Bảng ba nghi phạm. Cột WIMP: hạt nặng tương tác yếu, tìm bằng máy dò xenon dưới lòng đất, chưa thấy tín hiệu, giới hạn 2,2 nhân 10 mũ âm 48 centimét vuông; máy dò đã thấy neutrino Mặt Trời. Cột axion: hạt nhẹ giả định, ADMX loại trừ các mô hình hợp lý trong dải 2,66 tới 2,81 micro electronvolt. Cột sửa hấp dẫn MOND: lực hấp dẫn mạnh hơn ở gia tốc cực nhỏ; Cụm Viên Đạn là thách thức; sao đôi rộng cho hai kết luận ngược nhau. Dải dưới: sự kiện LZ230616 tháng 9/2026, một sự kiện 248 keV, 2,6 sigma toàn cục, chưa phải phát hiện.');
  s += T(28, 42, 'Bảng nghi phạm, tháng 12/2026', { s: 21, w: 700 });
  s += lines(28, 66, ['Những manh mối hấp dẫn (Coma, đường cong quay, Cụm Viên Đạn, Planck) đã rõ. Thủ phạm thì chưa.'], { s: 13, c: SL }, 18);
  const cols = [
    ['WIMP', 'hạt nặng tương tác yếu', S1, LS1, [
      ['Cách tìm', ['chờ một cú giật hạt nhân', 'trong xenon lỏng dưới', 'lòng đất (LUX, XENON1T, LZ)']],
      ['Kết quả', ['chưa thấy tín hiệu; giới hạn', 'chặt nhất ' + sci('2,2', 48) + 'cm²', 'ở 40 GeV (LZ, 2024)']],
      ['Vướng mắc', ['máy dò bắt đầu thấy neutrino', 'Mặt Trời: "sương mù"', 'neutrino (2024)']],
    ]],
    ['Axion', 'hạt giả định rất nhẹ', GRN, LGRN, [
      ['Cách tìm', ['kính dò quầng (haloscope)', 'làm lạnh dưới 1 kelvin', '(ADMX)']],
      ['Kết quả', ['loại trừ các mô hình hợp lý', 'nhưng chỉ ở 2,66 tới 2,81', 'micro electronvolt (2018)']],
      ['Vướng mắc', ['dải khối lượng còn phải', 'quét rất rộng', '']],
    ]],
    ['Sửa hấp dẫn', 'MOND, không cần hạt mới', AMB, LAMB, [
      ['Ý tưởng', ['ở gia tốc cực nhỏ, lực hấp', 'dẫn mạnh hơn mức Newton', 'dự đoán (Milgrom, 1983)']],
      ['Thách thức', ['Cụm Viên Đạn: khối lượng', 'lệch khỏi khí nóng 8 sigma', '(Clowe và cộng sự, 2006)']],
      ['Tranh cãi', ['sao đôi rộng Gaia: Banik', '(2024) bác MOND 16 sigma;', 'Chae (2023) thấy lệch 5 sigma']],
    ]],
  ];
  const cw = 224, gx = 16, y0 = 90, ch = 410;
  cols.forEach(([name, sub, c, bg, rows], i) => {
    const x = 28 + i * (cw + gx);
    s += R(x, y0, cw, ch, bg, { rx: 12 });
    s += T(x + 16, y0 + 32, name, { s: 17, w: 700, c });
    s += T(x + 16, y0 + 52, sub, { s: 12, c: SL });
    rows.forEach(([lab, txt], k) => {
      const yy = y0 + 76 + k * 112;
      s += R(x + 10, yy, cw - 20, 100, '#FFFFFF', { rx: 8 });
      s += T(x + 22, yy + 22, lab, { s: 12.5, w: 700, c });
      s += lines(x + 22, yy + 42, txt.filter(Boolean), { s: 12, c: INK }, 16);
    });
  });
  s += R(28, y0 + ch + 14, 704, 84, LRED, { rx: 10 });
  s += T(44, y0 + ch + 40, 'Dấu vết mới: sự kiện LZ230616 (bản thảo ngày 2/9/2026)', { s: 13.5, w: 700, c: RED });
  s += lines(44, y0 + ch + 62, ['Một cú giật hạt nhân khoảng 248 keV; 2,6 sigma toàn cục, 3,4 sigma cục bộ. Không phải phát hiện. Hàng chục bản thảo', 'giải thích, kèm phản bác: Higgsino bị số liệu Super-Kamiokande, IceCube làm khó; năng lượng có thể chỉ khoảng 230 keV.'], { s: 12, c: INK }, 16);
  s += lines(28, H - 22, ['Nguồn: các bài của LUX, XENON1T, LZ, XENONnT, PandaX-4T, ADMX, Milgrom, Clowe, Banik, Chae, Bose, Newstead và Dent dẫn trong bài.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-dark-matter-suspects.svg', s + tail);
}
console.log('ok');
