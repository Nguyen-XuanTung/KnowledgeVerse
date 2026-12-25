import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, BLUE, LBLUE, vn } from './helpers.mjs';

// 1. Easy problems vs the hard problem
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ vấn đề dễ và vấn đề khó của ý thức. Hàng trên là chuỗi xử lý khi nhìn quả cà chua: ánh sáng chạm võng mạc, vỏ não thị giác phân biệt màu, não gom thông tin và chú ý, rồi bạn nói nó màu đỏ. Bên trái là bảy vấn đề dễ theo Chalmers: phân biệt và phản ứng với kích thích, tích hợp thông tin, báo cáo trạng thái tinh thần, tiếp cận trạng thái của chính mình, chú ý, kiểm soát hành vi có chủ đích, khác biệt giữa thức và ngủ. Bên phải là vấn đề khó: vì sao các quá trình ấy lại đi kèm cảm nhận chủ quan.');
  s += T(28, 42, 'Vấn đề dễ và vấn đề khó', { s: 21, w: 700 });
  s += lines(28, 66, ['Theo cách David Chalmers chia câu hỏi năm 1995. "Dễ" nghĩa là biết phải tìm gì, không phải đã xong.'], { s: 13.2, c: SL }, 18);
  const steps = ['ánh sáng đỏ', 'võng mạc', 'vỏ não thị giác', 'chú ý, gom tin', 'nói "màu đỏ"'];
  const bw = 124, gap = 22, y = 96;
  steps.forEach((t, i) => {
    const x = 28 + i * (bw + gap);
    s += R(x, y, bw, 46, LTEAL, { rx: 8 });
    s += T(x + bw / 2, y + 28, t, { s: 13, w: 700, a: 'middle', c: TEAL });
    if (i < steps.length - 1) s += A(x + bw + 3, y + 23, x + bw + gap - 3, y + 23, TEAL, 2);
  });
  s += P(`M 28 154 L 28 162 L 732 162 L 732 154`, SL, { w: 1.4 });
  s += T(380, 182, 'mỗi bước đều có thể đo bằng điện cực, máy chụp não hay bài kiểm tra hành vi', { s: 12.5, a: 'middle', c: SL });
  // left panel
  s += R(28, 204, 400, 300, LTEAL, { rx: 12 });
  s += T(44, 232, 'Vấn đề dễ: giải thích chức năng', { s: 15, w: 700, c: TEAL });
  const easy = ['phân biệt, phân loại và phản ứng với kích thích', 'tích hợp thông tin trong một hệ nhận thức', 'báo cáo được trạng thái tinh thần', 'tiếp cận trạng thái bên trong của chính mình', 'tập trung chú ý', 'kiểm soát hành vi có chủ đích', 'khác biệt giữa thức và ngủ'];
  easy.forEach((t, i) => { s += C(52, 262 + i * 30, 4, TEAL) + T(64, 266 + i * 30, t, { s: 13, c: INK }); });
  s += T(44, 490, 'Danh sách của Chalmers (1995)', { s: 11.5, i: 1, c: SL });
  // right panel
  s += R(444, 204, 288, 300, LAMB, { rx: 12 });
  s += T(460, 232, 'Vấn đề khó: trải nghiệm', { s: 15, w: 700, c: AMB });
  s += T(588, 318, '?', { s: 72, w: 700, a: 'middle', c: AMB });
  s += lines(460, 360, ['Vì sao khi não làm xong mọi việc', 'bên trái, lại có thêm cảm giác', 'màu đỏ trông như thế nào', 'đối với chính bạn?'], { s: 13.2, c: INK }, 18);
  s += lines(460, 446, ['"Vì sao tất cả việc xử lý thông tin', 'này không diễn ra trong bóng tối?"'], { s: 12.2, i: 1, c: SL }, 16);
  s += lines(28, H - 30, ['Nguồn: D. J. Chalmers, "Facing Up to the Problem of Consciousness", Journal of Consciousness Studies 2(3), 1995. Lời dịch của KnowledgeVerse.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-easy-vs-hard-problem.svg', s + tail);
}

// 2. Neurons: cortex vs cerebellum
{
  const W = 760, H = 470;
  let s = head(W, H, 'Biểu đồ so sánh vỏ não và tiểu não ở người trưởng thành. Vỏ não nặng khoảng 1.233 gam nhưng chỉ có khoảng 16 tỷ nơ-ron, tức 19% số nơ-ron của não. Tiểu não nặng khoảng 154 gam nhưng có khoảng 69 tỷ nơ-ron, khoảng 80%. Phần còn lại của não có khoảng 1 tỷ nơ-ron. Tổng cộng khoảng 86 tỷ.');
  s += T(28, 42, 'Nơ-ron nhiều nhất lại nằm ở tiểu não', { s: 21, w: 700 });
  s += lines(28, 66, ['Não người trưởng thành có khoảng 86 tỷ nơ-ron. Hai cấu trúc lớn nhất được so theo khối lượng và số nơ-ron.'], { s: 13.2, c: SL }, 18);
  const x0 = 170, maxW = 470;
  s += T(28, 116, 'Khối lượng', { s: 15, w: 700 });
  const mass = [['vỏ não', 1233, S2], ['tiểu não', 154, S1]];
  mass.forEach(([n, v, c], i) => {
    const y = 132 + i * 44, w = (v / 1233) * maxW;
    s += T(x0 - 14, y + 22, n, { s: 13.5, a: 'end', c: INK });
    s += R(x0, y, w, 30, c, { rx: 5 });
    s += T(x0 + w + 10, y + 21, vn(v) + ' g', { s: 13.5, w: 700, c: INK });
  });
  s += T(28, 262, 'Số nơ-ron', { s: 15, w: 700 });
  const neu = [['vỏ não', 16, S2, '16 tỷ (19%)'], ['tiểu não', 69, S1, '69 tỷ (khoảng 80%)'], ['phần còn lại', 1, GREY, 'khoảng 1 tỷ']];
  neu.forEach(([n, v, c, lab], i) => {
    const y = 278 + i * 44, w = Math.max(4, (v / 69) * maxW);
    s += T(x0 - 14, y + 22, n, { s: 13.5, a: 'end', c: INK });
    s += R(x0, y, w, 30, c, { rx: 5 });
    const inside = w > 300;
    s += T(inside ? x0 + w - 12 : x0 + w + 10, y + 21, lab, { s: 13.5, w: 700, a: inside ? 'end' : 'start', c: inside ? '#FFFFFF' : INK });
  });
  s += lines(28, H - 46, ['Nguồn: S. Herculano-Houzel, Frontiers in Human Neuroscience 3:31 (2009), bảng 2; F. A. C. Azevedo và cộng sự, Journal of Comparative', 'Neurology 513 (2009). Số "phần còn lại" do KnowledgeVerse tính bằng phép trừ 86 trừ 16 trừ 69.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-neurons-cortex-cerebellum.svg', s + tail);
}

// 3. Hidden awareness in unresponsive patients
{
  const W = 760, H = 500;
  let s = head(W, H, 'Biểu đồ ba nghiên cứu về bệnh nhân không làm theo lệnh nhưng não vẫn đáp ứng khi được yêu cầu. Monti và cộng sự 2010, chụp cộng hưởng từ chức năng: 5 trên 54 bệnh nhân, khoảng 9%. Claassen và cộng sự 2019, điện não đồ trong phòng hồi sức: 16 trên 104, khoảng 15%. Bodien và cộng sự 2024, cộng hưởng từ chức năng hoặc điện não đồ: 60 trên 241, khoảng 25%.');
  s += T(28, 42, 'Im lặng bên ngoài, vẫn nghe lệnh bên trong', { s: 21, w: 700 });
  s += lines(28, 66, ['Bệnh nhân không đáp ứng lệnh khi khám tại giường, nhưng não vẫn "làm theo" khi được bảo tưởng tượng', 'hoặc cử động. Mỗi nghiên cứu một nhóm bệnh nhân và một cách đo, nên không gộp các con số lại với nhau.'], { s: 13.2, c: SL }, 18);
  const rows = [
    ['Monti và cộng sự, 2010', 'fMRI, 54 bệnh nhân rối loạn ý thức (Cambridge, Liège)', 5, 54],
    ['Claassen và cộng sự, 2019', 'EEG, 104 bệnh nhân tổn thương não cấp, đo khoảng ngày thứ 4 sau tổn thương', 16, 104],
    ['Bodien và cộng sự, 2024', 'fMRI hoặc EEG, 241 người không đáp ứng lệnh, 6 trung tâm', 60, 241],
  ];
  const x0 = 28, bw = 520;
  rows.forEach(([t, d, k, n], i) => {
    const y = 124 + i * 100;
    s += T(x0, y, t, { s: 15, w: 700 });
    s += T(x0, y + 20, d, { s: 12.5, c: SL });
    s += R(x0, y + 32, bw, 30, LGREY, { rx: 5 });
    const w = (k / n) * bw;
    s += R(x0, y + 32, w, 30, S1, { rx: 5 });
    s += T(x0 + bw + 14, y + 54, `${k}/${n} ≈ ${vn((k / n) * 100, 0)}%`, { s: 16, w: 700, c: S1 });
  });
  s += lines(28, 434, ['Trong nghiên cứu năm 2010, một bệnh nhân còn trả lời được câu hỏi có hoặc không bằng cách tưởng tượng.'], { s: 12.5, c: INK }, 16);
  s += lines(28, H - 30, ['Nguồn: Monti và cộng sự, NEJM 362 (2010); Claassen và cộng sự, NEJM 380 (2019); Bodien và cộng sự, NEJM 391 (2024), phần tóm tắt.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-hidden-awareness-studies.svg', s + tail);
}

// 4. PCI: zap and zip
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ minh họa chỉ số phức tạp nhiễu loạn PCI. Một xung từ trường từ cuộn dây TMS kích thích một điểm trên vỏ não. Khi tỉnh hoặc khi mơ, phản hồi điện lan ra nhiều vùng, mỗi vùng một nhịp khác nhau, khó nén, PCI cao. Khi ngủ sâu không mơ hoặc khi gây mê, phản hồi mạnh nhưng chỉ ở gần chỗ kích thích và giống nhau, dễ nén, PCI thấp. Bên dưới là trục PCI với ngưỡng 0,31 tách người có ý thức và không có ý thức trong nhóm đối chứng 150 người.');
  s += T(28, 42, 'Gõ vào não rồi nghe tiếng vang', { s: 21, w: 700 });
  s += lines(28, 66, ['Chỉ số phức tạp nhiễu loạn (PCI): kích thích một điểm vỏ não bằng xung từ (TMS), ghi phản hồi bằng EEG,', 'rồi đo xem phản hồi ấy phức tạp đến đâu, giống như nén một tệp tin. Đường cong là hình minh họa.'], { s: 13.2, c: SL }, 18);
  const panel = (px, title, sub, complex, col, lc, verdict) => {
    let g = R(px, 112, 344, 300, lc, { rx: 12 });
    g += T(px + 16, 140, title, { s: 15, w: 700, c: col });
    g += T(px + 16, 160, sub, { s: 12.3, c: SL });
    // TMS pulse marker
    g += `<path d="M ${px + 30} 186 l 8 10 l -6 0 l 8 12" fill="none" stroke="${AMB}" stroke-width="2.4" stroke-linejoin="round"/>`;
    g += T(px + 48, 200, 'xung TMS', { s: 11.5, w: 700, c: AMB });
    const names = ['vùng bị kích thích', 'vùng lân cận', 'vùng xa phía trước', 'vùng xa phía sau'];
    names.forEach((n, i) => {
      const y = 236 + i * 40, x0 = px + 130, x1 = px + 330;
      g += T(px + 16, y + 4, n, { s: 11.5, c: INK });
      g += L(x0, y, x1, y, LGREY, { w: 1 });
      let d = `M ${x0} ${y}`;
      for (let k = 0; k <= 100; k++) {
        const t = k / 100, x = x0 + t * (x1 - x0);
        let v = 0;
        if (complex) {
          const delay = [0, 0.08, 0.18, 0.26][i], f = [3, 5, 4, 6][i], ph = [0, 1.2, 2.1, 0.6][i];
          v = t > delay ? (1 - Math.exp(-(t - delay) * 60)) * Math.exp(-(t - delay) * 2.2) * Math.sin((t - delay) * f * 6.28 + ph) * 13 * (i === 0 ? 1 : 0.8) : 0;
        } else {
          const amp = [26, 7, 1.5, 1][i];
          v = Math.exp(-t * 3.5) * Math.sin(t * 1.6 * 6.28) * amp;
        }
        d += ` L ${x.toFixed(1)} ${(y - v).toFixed(1)}`;
      }
      g += P(d, col, { w: 2 });
    });
    g += T(px + 16, 398, verdict, { s: 13.5, w: 700, c: col });
    return g;
  };
  s += panel(28, 'Tỉnh táo, hoặc đang mơ', 'phản hồi lan rộng, mỗi vùng một nhịp riêng', true, S1, LS1, 'khó nén → PCI cao');
  s += panel(388, 'Ngủ sâu không mơ, gây mê', 'phản hồi mạnh nhưng tắt nhanh tại chỗ', false, S2, LS2, 'dễ nén → PCI thấp');
  // axis
  const ax0 = 60, ax1 = 700, ay = 462, thr = ax0 + 0.31 / 0.7 * (ax1 - ax0);
  s += A(ax0, ay, ax1, ay, INK, 1.8);
  s += T(ax0, ay + 22, '0', { s: 12, a: 'middle', c: SL });
  s += T(ax1 - 4, ay + 22, 'PCI cao hơn', { s: 12, a: 'end', c: SL });
  s += L(thr, ay - 18, thr, ay + 8, RED, { w: 2.4 });
  s += T(thr, ay - 24, 'ngưỡng 0,31', { s: 13, w: 700, a: 'middle', c: RED });
  s += T(thr - 14, ay + 22, 'không có ý thức', { s: 12, a: 'end', c: S2 });
  s += T(thr + 14, ay + 22, 'có ý thức', { s: 12, c: S1 });
  s += lines(28, H - 46, ['Nguồn: Casali và cộng sự, Science Translational Medicine 5:198ra105 (2013); Casarotto và cộng sự, Annals of Neurology 80 (2016):', 'ngưỡng 0,31 tách đúng 100% hai trạng thái trong nhóm đối chứng 150 người có thể kể lại trải nghiệm.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-pci-zap-zip.svg', s + tail);
}

// 5. Cogitate design
{
  const W = 760, H = 500;
  let s = head(W, H, 'Sơ đồ thiết kế thí nghiệm Cogitate. Bốn loại hình: khuôn mặt, đồ vật, chữ cái và ký tự giả, mỗi loại 20 mẫu, ba hướng nhìn trái, phải, chính diện, hiện trong 0,5 giây, 1 giây hoặc 1,5 giây. 256 người tham gia làm cùng một nhiệm vụ: 120 người chụp cộng hưởng từ chức năng, 102 người đo từ não đồ, 34 bệnh nhân động kinh đã được đặt điện cực trong sọ để điều trị.');
  s += T(28, 42, 'Một thí nghiệm, ba cách nhìn vào não', { s: 21, w: 700 });
  s += lines(28, 66, ['Liên minh Cogitate: các nhóm ủng hộ hai giả thuyết cùng các nhà nghiên cứu trung lập đăng ký trước thiết kế,', 'dự đoán và tiêu chí đạt hay trượt, rồi mới thu dữ liệu.'], { s: 13.2, c: SL }, 18);
  const cats = ['khuôn mặt', 'đồ vật', 'chữ cái', 'ký tự giả'];
  cats.forEach((c, i) => {
    const x = 28 + i * 178, y = 106;
    s += R(x, y, 164, 120, LTEAL, { rx: 10 });
    const cx = x + 82, cy = y + 50;
    if (i === 0) s += C(cx, cy, 26, '#FFFFFF', { st: TEAL, sw: 2 }) + C(cx - 9, cy - 6, 3, TEAL) + C(cx + 9, cy - 6, 3, TEAL) + P(`M ${cx - 10} ${cy + 10} Q ${cx} ${cy + 18} ${cx + 10} ${cy + 10}`, TEAL, { w: 2 });
    if (i === 1) s += R(cx - 22, cy - 18, 44, 30, '#FFFFFF', { rx: 4, st: TEAL }) + L(cx - 14, cy + 12, cx - 14, cy + 26, TEAL, { w: 2 }) + L(cx + 14, cy + 12, cx + 14, cy + 26, TEAL, { w: 2 });
    if (i === 2) s += T(cx, cy + 16, 'A', { s: 46, w: 700, a: 'middle', c: TEAL });
    if (i === 3) s += P(`M ${cx - 16} ${cy + 18} L ${cx - 6} ${cy - 20} L ${cx + 4} ${cy + 4} M ${cx + 2} ${cy - 16} Q ${cx + 22} ${cy - 10} ${cx + 8} ${cy + 18}`, TEAL, { w: 4 });
    s += T(cx, y + 104, c, { s: 13.5, w: 700, a: 'middle', c: TEAL });
  });
  s += lines(28, 254, ['Mỗi loại 20 mẫu, ba hướng (trái, phải, chính diện), hiện trên màn hình 0,5 giây, 1 giây hoặc 1,5 giây.', 'Người xem chỉ phải bấm nút khi thấy hai hình mục tiêu hiếm, nên phần lớn hình không liên quan tới nhiệm vụ.'], { s: 13, c: INK }, 18);
  const mods = [['fMRI', 120, 'chụp cộng hưởng từ chức năng: thấy rõ vùng nào, nhưng chậm', S1, LS1], ['MEG', 102, 'từ não đồ: bắt nhịp từng phần nghìn giây, kém rõ về vị trí', GRN, LGRN], ['iEEG', 34, 'điện cực trong sọ ở bệnh nhân động kinh kháng thuốc, đặt sẵn để điều trị', AMB, LAMB]];
  mods.forEach(([m, n, d, c, lc], i) => {
    const y = 300 + i * 48, w = (n / 120) * 260;
    s += R(28, y, 704, 40, lc, { rx: 8 });
    s += T(44, y + 26, m, { s: 15, w: 700, c });
    s += R(104, y + 10, w, 20, c, { rx: 4 });
    s += T(110 + w, y + 25, `${n} người`, { s: 13, w: 700, c: INK });
    s += lines(456, y + 17, splitTwo(d), { s: 11.5, c: INK }, 14);
  });
  s += T(28, 462, 'Tổng cộng 256 người.', { s: 13, w: 700, c: INK });
  s += lines(28, H - 16, ['Nguồn: Cogitate Consortium, Nature 642 (2025): 133-142, hình 1 và phần phương pháp.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-cogitate-design.svg', s + tail);
}
function splitTwo(t) { const w = t.split(' '); let a = '', i = 0; while (i < w.length && (a + ' ' + w[i]).trim().length <= 40) { a = (a + ' ' + w[i]).trim(); i++; } return [a, w.slice(i).join(' ')]; }

// 6. GNWT vs IIT: predictions and results
{
  const W = 760, H = 650;
  let s = head(W, H, 'Sơ đồ hai giả thuyết về ý thức và kết quả Cogitate. Bên trái là não nhìn nghiêng: vùng trước trán tô cam ứng với thuyết không gian làm việc toàn cục, vùng phía sau tô xanh ứng với thuyết thông tin tích hợp. Ở giữa là hai đường dự đoán: thuyết không gian làm việc dự đoán vùng trước trán bùng lên khi hình xuất hiện và khi hình biến mất; thuyết thông tin tích hợp dự đoán vùng sau hoạt động liên tục suốt thời gian hình còn trên màn hình. Bên dưới là kết quả: không thấy bùng lên lúc hình biến mất, vùng trước trán không giải mã được hướng khuôn mặt; vùng sau không đồng bộ kéo dài.');
  s += T(28, 42, 'Hai giả thuyết, hai lời tiên đoán', { s: 21, w: 700 });
  s += lines(28, 66, ['Dự đoán được hai phe viết ra từ trước; kết quả là những gì thí nghiệm Cogitate thấy.'], { s: 13.2, c: SL }, 18);
  // brain side view
  const bx = 52, by = 100;
  const bp = `M ${bx + 24} ${by + 126} C ${bx} ${by + 70}, ${bx + 40} ${by + 6}, ${bx + 130} ${by + 4} C ${bx + 220} ${by + 2}, ${bx + 268} ${by + 60}, ${bx + 258} ${by + 118} C ${bx + 252} ${by + 146}, ${bx + 226} ${by + 152}, ${bx + 200} ${by + 148} C ${bx + 170} ${by + 160}, ${bx + 120} ${by + 166}, ${bx + 84} ${by + 156} C ${bx + 56} ${by + 152}, ${bx + 34} ${by + 146}, ${bx + 24} ${by + 126} Z`;
  s += `<clipPath id="bclip"><path d="${bp}"/></clipPath>`;
  s += `<path d="${bp}" fill="#FFFFFF"/>`;
  s += `<g clip-path="url(#bclip)"><rect x="${bx}" y="${by}" width="92" height="170" fill="${LAMB}"/><rect x="${bx + 158}" y="${by}" width="110" height="170" fill="${LS1}"/></g>`;
  s += `<path d="${bp}" fill="none" stroke="${INK}" stroke-width="2"/>`;
  s += `<ellipse cx="${bx + 204}" cy="${by + 168}" rx="36" ry="17" fill="#F1F5F9" stroke="${INK}" stroke-width="1.6"/>`;
  s += T(bx + 52, by + 80, 'trước trán', { s: 12.5, w: 700, a: 'middle', c: AMB });
  s += T(bx + 212, by + 80, 'vùng sau', { s: 12.5, w: 700, a: 'middle', c: S1 });
  s += T(bx + 204, by + 172, 'tiểu não', { s: 10.5, a: 'middle', c: SL });
  s += T(bx + 10, by + 206, '← phía trán', { s: 11.5, c: SL });
  s += T(bx + 262, by + 206, 'phía gáy →', { s: 11.5, a: 'end', c: SL });
  // theory boxes
  s += box(360, 92, 372, 72, LAMB, 'Không gian làm việc toàn cục (GNWT)', AMB, ['Ý thức là lúc thông tin được "phát sóng" khắp não,', 'nhất là qua vùng trước trán.'], { bs: 12.3, dy: 16 });
  s += box(360, 174, 372, 72, LS1, 'Thông tin tích hợp (IIT)', S1, ['Ý thức gắn với mức thông tin được tích hợp,', 'chủ yếu ở "vùng nóng" phía sau vỏ não.'], { bs: 12.3, dy: 16 });
  // timeline predictions
  const tx0 = 170, tx1 = 700, ty = 336;
  s += T(28, ty, 'Hình trên màn hình', { s: 12.5, w: 700, c: INK });
  const on = tx0 + 40, off = tx0 + 40 + 300;
  s += R(on, ty - 14, off - on, 18, LGREY, { rx: 4 });
  s += T((on + off) / 2, ty, 'hình hiện 0,5 đến 1,5 giây', { s: 11.5, a: 'middle', c: SL });
  // GNWT trace
  const g0 = ty + 64;
  s += T(28, g0 - 4, 'GNWT dự đoán', { s: 12.5, w: 700, c: AMB }) + T(28, g0 + 12, '(trước trán)', { s: 11.5, c: SL });
  const spike = (x) => `L ${x} ${g0} L ${x + 8} ${g0 - 34} L ${x + 18} ${g0 - 36} L ${x + 30} ${g0} `;
  s += P(`M ${tx0} ${g0} ${spike(on + 10)} L ${off + 10} ${g0} ${spike(off + 10)} L ${tx1} ${g0}`, AMB, { w: 2.6 });
  s += T(on + 22, g0 - 42, 'bùng lên', { s: 11.5, a: 'middle', c: AMB }) + T(off + 22, g0 - 42, 'bùng lên lần nữa', { s: 11.5, a: 'middle', c: AMB });
  // IIT trace
  const i0 = ty + 124;
  s += T(28, i0 - 4, 'IIT dự đoán', { s: 12.5, w: 700, c: S1 }) + T(28, i0 + 12, '(vùng sau)', { s: 11.5, c: SL });
  s += P(`M ${tx0} ${i0} L ${on + 6} ${i0} L ${on + 20} ${i0 - 30} L ${off} ${i0 - 30} L ${off + 14} ${i0} L ${tx1} ${i0}`, S1, { w: 2.6 });
  s += T((on + off) / 2, i0 - 38, 'giữ suốt lúc hình còn', { s: 11.5, a: 'middle', c: S1 });
  s += L(on, ty + 8, on, i0 + 10, GREY, { d: '4 4', w: 1 }) + L(off, ty + 8, off, i0 + 10, GREY, { d: '4 4', w: 1 });
  // results
  s += box(28, 488, 344, 120, LAMB, 'Kết quả, phía GNWT', AMB, ['Nhìn chung không thấy vùng trước trán', 'bùng lên khi hình biến mất. Vùng này cũng', 'không giải mã được khuôn mặt đang nhìn', 'sang trái, phải hay chính diện.'], { bs: 12.3, dy: 16 });
  s += box(388, 488, 344, 120, LS1, 'Kết quả, phía IIT', S1, ['Vùng sau giữ thông tin suốt thời gian', 'hình hiện, đúng dự đoán. Nhưng không thấy', 'các vùng phía sau đồng bộ với nhau kéo dài,', 'trái với điều IIT coi là cốt lõi.'], { bs: 12.3, dy: 16 });
  s += lines(28, H - 18, ['Nguồn: Cogitate Consortium, Nature 642 (2025): 133-142. Đường dự đoán là hình minh họa theo hình 1 của bài báo.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-gnwt-vs-iit-predictions.svg', s + tail);
}
console.log('ok');
