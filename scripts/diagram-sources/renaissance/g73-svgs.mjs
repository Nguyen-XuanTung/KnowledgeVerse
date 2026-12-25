import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

const WATER = '#DCEBF2', WATER_ST = '#7FA9BC', EEL = '#6B5B2E';

// ---------- Eel 1: why leaping sends the current into the target ----------
{
  const W = 760, H = 600;
  let s = head(W, H, 'Sơ đồ hai trường hợp, theo thí nghiệm của Kenneth Catania năm 2016. Bên trái: lươn điện nằm dưới nước chạm vào một vật dẫn chìm một phần; dòng điện từ đầu lươn tỏa ra khắp nước rồi về đuôi, chỉ một phần nhỏ đi qua vật. Bên phải: lươn trườn lên khỏi mặt nước, áp cằm vào phần vật nhô trên mặt nước; dòng điện phải đi qua vật rồi mới xuống nước về đuôi, nên điện áp và dòng điện qua vật tăng dần khi lươn càng lên cao. Ô bên dưới: trong thí nghiệm năm 2017, một con lươn nhỏ tấn công cánh tay một người, dòng điện đạt đỉnh khoảng 40 tới 50 mA, điện trở cánh tay khoảng 2.100 ôm.');
  s += T(28, 42, 'Vì sao lươn điện nhảy lên khỏi mặt nước để chích', { s: 21, w: 700 });
  s += T(28, 66, 'Hình minh họa nguyên lý, không theo tỉ lệ. Mũi tên đỏ là đường đi của dòng điện.', { s: 13.2, c: SL });
  const panel = (ox, title, sub) => {
    let g = R(ox, 84, 344, 330, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
    g += T(ox + 14, 108, title, { s: 14.5, w: 700, c: INK });
    g += T(ox + 14, 128, sub, { s: 12, c: SL });
    g += R(ox + 10, 250, 324, 152, WATER, { rx: 4 }) + L(ox + 10, 250, ox + 334, 250, WATER_ST, { w: 2 });
    g += T(ox + 20, 396, 'nước', { s: 11.4, c: WATER_ST });
    return g;
  };
  // left: submerged
  s += panel(28, 'Nằm dưới nước', 'dòng điện tỏa khắp nước');
  s += R(250, 170, 26, 232, '#9CA3AF', { rx: 4 }) + T(242, 162, 'vật đe dọa', { s: 11.6, a: 'middle', c: INK });
  s += P('M 70 340 C 120 330 170 345 236 330', EEL, { w: 14 });
  s += C(238, 330, 8, EEL);
  for (const [x2, y2] of [[150, 270], [110, 390], [200, 395], [90, 300]]) s += A(232, 330, x2, y2, RED, 1.6);
  s += A(236, 326, 252, 300, RED, 2.4);
  s += lines(44, 196, ['chỉ một phần nhỏ', 'dòng điện đi qua vật'], { s: 12, c: RED, w: 700 }, 15);
  // right: leaping
  s += panel(388, 'Nhảy lên, áp cằm vào vật', 'dòng điện phải đi qua vật');
  s += R(610, 150, 26, 252, '#9CA3AF', { rx: 4 }) + T(602, 142, 'vật đe dọa', { s: 11.6, a: 'middle', c: INK });
  s += P('M 440 370 C 500 360 560 340 580 290 C 590 260 598 220 604 196', EEL, { w: 14 });
  s += C(606, 194, 8, EEL);
  s += A(612, 196, 622, 236, RED, 2.6) + A(622, 236, 624, 300, RED, 2.6) + A(624, 300, 600, 380, RED, 2.6) + A(600, 380, 470, 380, RED, 2.6);
  s += lines(404, 170, ['càng lên cao, điện áp và', 'dòng điện qua vật càng lớn'], { s: 12, c: RED, w: 700 }, 15);
  // numbers
  const ny = 432;
  s += R(28, ny, 704, 128, LAMB, { rx: 10 });
  s += T(44, ny + 28, 'Đo trên một cánh tay người, năm 2017', { s: 14.5, w: 700, c: AMB });
  s += lines(44, ny + 54, ['Một con lươn nhỏ tấn công cánh tay của một người, bàn tay đặt trong một hộp nước có dán lá nhôm.', 'Dòng điện qua cánh tay đạt đỉnh khoảng 40 tới 50 mA; điện trở của cánh tay khoảng 2.100 ôm.', 'Cảm giác đau chỉ ở cánh tay bị chạm, không bị co cứng toàn thân.'], { s: 12.6, c: INK }, 19);
  s += T(28, 584, 'Nguồn: K. C. Catania, PNAS 2016; Current Biology 2017; Frontiers in Integrative Neuroscience 2019. Sơ đồ của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-eel-leap-circuit.svg', s);
}

// ---------- Eel 2: from Humboldt's horses to a measured arm ----------
{
  const W = 760, H = 560;
  const ev = [
    ['19/3/1800', 'Humboldt ở Rastro de Abaxo', 'Ngư dân lùa khoảng 30 ngựa và la xuống một ao bùn có lươn điện.', AMB],
    ['1807', 'Humboldt công bố câu chuyện', 'Kể lại trên tạp chí Annalen der Physik; về sau in trong bộ nhật ký du hành.', AMB],
    ['1838', 'Faraday đo lươn điện', 'Nhà khoa học châu Âu vẫn tìm cách đo thứ điện ấy trong phòng thí nghiệm.', SL],
    ['Hơn 200 năm', 'Không ai thấy lại', 'Có người gọi chuyện ngựa là "chuyện bịa", "chuyện được thi vị hóa".', SL],
    ['2016', 'Catania thấy lươn nhảy', 'Lươn lớn hơn 60 cm nhảy lên áp cằm vào vật đe dọa và phóng điện.', TEAL],
    ['2017', 'Đo trên cánh tay người', 'Dòng điện đỉnh khoảng 40 tới 50 mA từ một con lươn nhỏ.', TEAL],
  ];
  let s = head(W, H, 'Dòng thời gian: ' + ev.map((e) => `${e[0]}: ${e[1]}. ${e[2]}`).join(' '));
  s += T(28, 42, 'Hơn hai trăm năm để tin Humboldt', { s: 21, w: 700 });
  s += T(28, 66, 'Màu cam: câu chuyện của Humboldt. Màu xanh: thí nghiệm của Kenneth Catania.', { s: 13.2, c: SL });
  const lx = 170, y0 = 110, dy = 70;
  s += L(lx, y0 - 10, lx, y0 + (ev.length - 1) * dy + 10, '#CBD5E1', { w: 3 });
  ev.forEach(([d, t, b, c], i) => {
    const y = y0 + i * dy;
    s += T(lx - 18, y + 5, d, { s: 13, w: 700, a: 'end', c: INK });
    s += C(lx, y, 8, c);
    s += T(lx + 20, y + 5, t, { s: 14, w: 700, c });
    s += T(lx + 20, y + 25, b, { s: 12.4, c: INK });
  });
  s += T(28, 544, 'Nguồn: A. von Humboldt, Personal Narrative, tập 4 (Longman, 1825); K. C. Catania, PNAS 2016, Current Biology 2017.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-eel-humboldt-timeline.svg', s);
}

// ---------- H.M. 1: what was lost and what stayed ----------
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ ba ô về trí nhớ của bệnh nhân H.M. sau ca mổ năm 1953. Ô thứ nhất, đã mất: tạo ký ức mới về sự việc và kiến thức, loại trí nhớ có thể kể lại được; ông quên người vừa gặp, quên việc vừa làm khi bị phân tâm. Ô thứ hai, còn nguyên: giữ tạm thông tin khi còn chú ý; ông lặp lại được một dãy sáu bảy chữ số và giữ một số có ba chữ số suốt 15 phút bằng cách nhẩm liên tục. Ô thứ ba, còn nguyên: học kỹ năng; ông vẽ theo gương ngày càng giỏi qua ba ngày dù không nhớ đã từng làm. Ô dưới: ký ức từ trước ca mổ khá lâu, như thời đi học, vẫn còn.');
  s += T(28, 42, 'H.M. mất gì, còn gì', { s: 21, w: 700 });
  s += T(28, 66, 'Theo các nghiên cứu của Brenda Milner và cộng sự, tóm tắt trong bài tổng quan của Larry Squire năm 2009.', { s: 13.2, c: SL });
  const boxes = [
    [28, LAMB, RED, 'Mất: tạo ký ức mới', ['Sự việc và kiến thức mới, loại', 'trí nhớ có thể kể lại được.', '', 'Quên tên người vừa gặp. Khi bị', 'phân tâm, quên cả việc vừa làm.', '', 'Ông tả: "mỗi ngày tách riêng', 'một mình".']],
    [270, LTEAL, TEAL, 'Còn: giữ tạm khi còn chú ý', ['Lặp lại được dãy sáu, bảy chữ', 'số, trò chuyện bình thường.', '', 'Giữ một số có ba chữ số suốt', '15 phút bằng cách nhẩm liên tục.', 'Bị chuyển sang chuyện khác là', 'quên sạch.']],
    [512, LGRN, GRN, 'Còn: học kỹ năng', ['Vẽ theo hình trong gương ngày', 'càng giỏi, giữ được qua ba ngày.', '', 'Cuối buổi, ông vẫn nói chưa từng', 'làm việc ấy bao giờ.', '', 'Hé lộ: trí nhớ không phải một', 'khả năng duy nhất.']],
  ];
  for (const [x, bg, c, t, body] of boxes) {
    s += R(x, 90, 220, 300, bg, { rx: 10 });
    s += T(x + 14, 116, t, { s: 14, w: 700, c });
    s += lines(x + 14, 144, body, { s: 12.4, c: INK }, 18);
  }
  s += R(28, 408, 704, 90, '#F1F5F9', { rx: 10, st: '#CBD5E1' });
  s += T(44, 434, 'Ký ức cũ', { s: 14, w: 700, c: INK });
  s += lines(44, 456, ['Ông mất một phần ký ức của khoảng ba năm ngay trước ca mổ, nhưng những chuyện xa hơn, như thời đi học,', 'có vẻ vẫn bình thường. Điều đó gợi ý ký ức lâu năm không chỉ nằm ở vùng đã bị cắt bỏ.'], { s: 12.4, c: INK }, 18);
  s += T(28, 540, 'Nguồn: W. B. Scoville và B. Milner, J. Neurol. Neurosurg. Psychiatry 20 (1957): 11-21; L. R. Squire, Neuron 61 (2009): 6-9.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-hm-memory-kinds.svg', s);
}

// ---------- H.M. 2: the mirror-drawing task ----------
{
  const W = 760, H = 520;
  let s = head(W, H, 'Sơ đồ bài vẽ theo gương của Brenda Milner năm 1962. Một ngôi sao năm cánh có hai đường viền nằm trên bàn; một tấm chắn che không cho người làm nhìn thẳng tay mình; người làm chỉ nhìn được bàn tay và ngôi sao qua một tấm gương dựng đứng, nên mọi hướng đều bị lật ngược. Nhiệm vụ là tô đường viền ngôi sao bằng bút chì, giữa hai nét viền. Bên phải là ba bước: H.M. học kỹ năng này qua mười lần thử; giữ được kỹ năng qua ba ngày; cuối buổi, ông không nhớ đã từng làm bài này.');
  s += T(28, 42, 'Bài vẽ theo gương', { s: 21, w: 700 });
  s += T(28, 66, 'Hình minh họa, không theo tỉ lệ.', { s: 13.2, c: SL });
  s += R(28, 84, 420, 370, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  // table
  s += P('M 60 380 L 420 380 L 380 300 L 100 300 Z', '#C9B48A', { f: '#EFE3C8', w: 1.5 });
  // star (double outline) on table, drawn in perspective-ish
  const star = (cx, cy, r1, r2, sy) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? r2 : r1; d += `${i ? 'L' : 'M'} ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a) * sy).toFixed(1)} `; } return d + 'Z'; };
  s += P(star(240, 342, 46, 19, 0.45), INK, { w: 1.6 }) + P(star(240, 342, 38, 14, 0.45), INK, { w: 1.2 });
  // mirror
  s += R(160, 120, 160, 150, '#E3EEF6', { rx: 3, st: '#94A3B8' });
  s += T(240, 112, 'gương', { s: 12, a: 'middle', c: SL });
  s += P(star(240, 200, 46, 19, -0.45), '#64748B', { w: 1.3 }) + P(star(240, 200, 38, 14, -0.45), '#64748B', { w: 1 });
  // shield
  s += R(110, 276, 260, 10, '#475569', { rx: 2 }) + T(380, 284, 'tấm chắn', { s: 11.6, c: SL });
  // eye and sight line
  s += C(70, 170, 9, '#FFFFFF', { st: INK }) + C(73, 170, 3.5, INK);
  s += L(80, 172, 164, 196, AMB, { w: 1.4, d: '5 4' });
  s += lines(44, 140, ['người làm chỉ', 'nhìn qua gương'], { s: 11.6, c: AMB, w: 700 }, 14);
  s += lines(60, 420, ['Tô đường viền ngôi sao, giữa hai nét viền.', 'Qua gương, mọi hướng đều bị lật ngược.'], { s: 12.2, c: INK }, 16);
  // steps
  const steps = [['1', 'Học qua mười lần thử', 'Nét vẽ ngày càng ít lệch khỏi đường viền.', TEAL], ['2', 'Giữ được qua ba ngày', 'Kỹ năng không mất đi giữa các buổi.', TEAL], ['3', 'Không nhớ đã từng làm', 'Cuối buổi, ông vẫn không nhớ mình đã làm bài này trước đó.', RED]];
  steps.forEach(([n, t, b, c], i) => {
    const y = 104 + i * 116;
    s += R(468, y, 264, 100, i === 2 ? '#FBE4E4' : LTEAL, { rx: 10 });
    s += C(490, y + 26, 12, c) + T(490, y + 31, n, { s: 13, w: 700, a: 'middle', c: '#FFFFFF' });
    s += T(512, y + 31, t, { s: 13.6, w: 700, c });
    s += lines(482, y + 58, b.length > 38 ? [b.slice(0, b.lastIndexOf(' ', 38)), b.slice(b.lastIndexOf(' ', 38) + 1)] : [b], { s: 12, c: INK }, 16);
  });
  s += T(28, 500, 'Nguồn: B. Milner (1962), tóm tắt trong L. R. Squire, Neuron 61 (2009): 6-9. Sơ đồ của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-hm-mirror-task.svg', s);
}

// ---------- 1816 1: how much of the cold was weather, how much the volcano ----------
{
  const W = 760, H = 500;
  let s = head(W, H, 'Biểu đồ thanh về mùa hè năm 1816 ở Trung Âu, theo nghiên cứu của Schurer và cộng sự năm 2019. Thanh thứ nhất: nhiệt độ mùa hè năm 1816 thấp hơn bình thường 1,7 độ C. Thanh thứ hai: những mùa hè khác có kiểu khí áp giống năm 1816 chỉ lạnh hơn bình thường trung bình 0,4 độ C, tức khoảng một phần tư mức lạnh. Ô bên phải: trong các mô hình khí hậu, thêm vụ phun trào Tambora làm một mùa hè lạnh như thế dễ xảy ra hơn khoảng 100 lần trong mô hình HadCM3 và khoảng 30 lần trong mô hình MPI-ESM; mưa nhiều thì dễ xảy ra hơn 1,5 tới 3 lần, và kiểu thời tiết tự nó đã đủ giải thích lượng mưa.');
  s += T(28, 42, 'Mùa hè 1816 lạnh vì thời tiết, hay vì núi lửa?', { s: 21, w: 700 });
  s += T(28, 66, 'Trung Âu, nhiệt độ mùa hè so với bình thường. Theo Schurer và cộng sự, Environmental Research Letters 2019.', { s: 13.2, c: SL });
  const gx = 60, gy = 110, gw = 380, k = 160; // px per °C below zero
  s += L(gx, gy - 10, gx, gy + 240, INK, { w: 1.4 });
  s += T(gx, gy - 18, '0 °C (bình thường)', { s: 11.6, c: SL });
  const bar = (y, v, label, c, note) => {
    s += R(gx, y, v * k, 40, c, { rx: 4 });
    s += T(gx + v * k + 10, y + 26, `−${vn(v, 1)} °C`, { s: 15, w: 700, c });
    s += T(gx, y - 8, label, { s: 12.8, w: 700, c: INK });
    if (note) s += T(gx, y + 62, note, { s: 12, c: SL });
  };
  bar(140, 1.7, 'Mùa hè năm 1816', '#1D4ED8', '');
  bar(250, 0.4, 'Những mùa hè có kiểu khí áp giống năm 1816', '#93C5FD', 'chỉ giải thích được khoảng một phần tư mức lạnh');
  for (const t of [0.5, 1, 1.5]) s += L(gx + t * k, gy + 236, gx + t * k, gy + 242, SL, { w: 1 }) + T(gx + t * k, gy + 256, `−${vn(t, 1)}`, { s: 11, a: 'middle', c: SL });
  // right box
  const bx = 470, by = 100;
  s += R(bx, by, 262, 250, LAMB, { rx: 10 });
  s += T(bx + 14, by + 28, 'Thêm Tambora vào mô hình', { s: 14, w: 700, c: AMB });
  s += lines(bx + 14, by + 54, ['Một mùa hè lạnh như năm 1816', 'trở nên dễ xảy ra hơn:', '', 'khoảng 100 lần (HadCM3)', 'khoảng 30 lần (MPI-ESM)', '', 'Mưa nhiều chỉ dễ xảy ra hơn', '1,5 tới 3 lần; kiểu thời tiết', 'tự nó đã đủ giải thích lượng mưa.'], { s: 12.6, c: INK }, 19);
  s += lines(28, 408, ['Mùa hè 1816 là mùa hè lạnh nhất trong chuỗi số liệu nhiệt độ châu Âu 235 năm (1766-2000).', 'Mưa nhiều nhưng không kỷ lục: trong cùng thời gian có 19 mùa hè ẩm ướt hơn.'], { s: 12.6, c: INK, w: 700 }, 19);
  s += T(28, 482, 'Nguồn: A. Schurer và cộng sự, Disentangling the causes of the 1816 European year without a summer, Environ. Res. Lett. 14 (2019) 094019.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-1816-cold-attribution.svg', s);
}

// ---------- 1816 2: timeline ----------
{
  const W = 760, H = 560;
  const ev = [
    ['Tháng 4/1815', 'Tambora phun trào', 'Đảo Sumbawa bị tàn phá; lượng lớn khí lưu huỳnh bắn lên tầng bình lưu.', RED],
    ['1815-1816', 'Lớp sương sulfate lan khắp nơi', 'Lõi băng Greenland còn giữ dấu vết của nó ngay trên lớp năm 1815.', SL],
    ['Mùa hè 1816', 'Trung Âu lạnh và mưa', 'Mùa hè lạnh nhất trong chuỗi số liệu 235 năm; mất mùa ở nhiều nơi.', '#1D4ED8'],
    ['Mùa hè 1816', 'Mary Shelley ở gần Geneva', '"Một mùa hè ẩm ướt, khó chịu": nhóm bạn thi viết truyện ma, và Frankenstein ra đời.', AMB],
    ['1816-1817', 'Đói kém', 'Nạn đói ở một số vùng của châu Âu, Ấn Độ và Trung Quốc.', SL],
    ['1817', '"Năm đói" ở một số nước', 'Hậu quả kéo dài sang năm thứ hai sau vụ phun trào.', SL],
  ];
  let s = head(W, H, 'Dòng thời gian từ vụ phun trào Tambora tới năm đói 1817. ' + ev.map((e) => `${e[0]}: ${e[1]}. ${e[2]}`).join(' '));
  s += T(28, 42, 'Từ một ngọn núi ở Indonesia tới một mùa hè không có hè', { s: 21, w: 700 });
  s += T(28, 66, 'Khoảng cách giữa các mốc không theo tỉ lệ thời gian.', { s: 13.2, c: SL });
  const lx = 180, y0 = 110, dy = 70;
  s += L(lx, y0 - 10, lx, y0 + (ev.length - 1) * dy + 10, '#CBD5E1', { w: 3 });
  ev.forEach(([d, t, b, c], i) => {
    const y = y0 + i * dy;
    s += T(lx - 18, y + 5, d, { s: 13, w: 700, a: 'end', c: INK });
    s += C(lx, y, 8, c);
    s += T(lx + 20, y + 5, t, { s: 14, w: 700, c });
    s += T(lx + 20, y + 25, b, { s: 12.2, c: INK });
  });
  s += T(28, 544, 'Nguồn: Schurer và cộng sự 2019; Wilson và cộng sự, Scientific Reports 13 (2023) 3649; Dai và cộng sự 1991; M. Shelley, Frankenstein, bản 1831.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-1816-timeline.svg', s);
}
console.log('ok');
