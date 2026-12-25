import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, bar, vn } from './helpers.mjs';

const GRN = '#3F7D20', LGRN = '#E7F2DC';

// 1. Six actions of a sponge city (State Council General Office, 2015) + EPA runoff comparison
{
  const W = 760, H = 690; let s = head(W, H, 'Sáu động tác của thành phố bọt biển theo văn bản năm 2015 của Văn phòng Quốc vụ viện Trung Quốc, kèm so sánh nước chảy tràn của khu rừng và khối phố theo EPA');
  s += T(28, 42, 'Sáu động tác của một thành phố bọt biển', { s: 21, w: 700 });
  s += lines(28, 66, ['Mặt đất phủ bê tông không cho mưa ngấm xuống, nên nước dồn hết vào cống. Thành phố bọt biển tìm cách', 'giữ lại phần lớn cơn mưa ngay nơi nó rơi, rồi mới xả phần còn thừa.'], { s: 13.2, c: SL }, 18);
  // EPA strip
  const y0 = 110; s += R(28, y0, 704, 96, '#F1F5F9', { rx: 10 });
  s += T(44, y0 + 26, 'Cùng một cơn mưa, cùng một diện tích', { s: 14, w: 700 });
  s += T(44, y0 + 54, 'Khu rừng', { s: 12.8, w: 700, c: GRN }) + bar(150, y0 + 41, 60, 18, GRN) + T(218, y0 + 55, '1 phần nước chảy tràn', { s: 12.3, c: SL });
  s += T(44, y0 + 82, 'Khối phố', { s: 12.8, w: 700, c: S2 }) + bar(150, y0 + 69, 300, 18, S2) + T(458, y0 + 83, 'hơn 5 phần', { s: 12.3, w: 700, c: S2 });
  s += lines(560, y0 + 50, ['Vì mặt đường và mái nhà', 'không thấm nước, theo Cơ quan', 'Bảo vệ Môi trường Mỹ (EPA).'], { s: 11.8, c: SL }, 15);
  // six cards
  const cards = [
    ['渗', 'Thấm', ['gạch lát có khe, đất trồng cây', 'cho mưa ngấm xuống đất'], S1, LS1],
    ['滞', 'Giữ chậm', ['mái phủ cây, rãnh trồng cỏ', 'làm dòng nước chảy chậm lại'], S1, LS1],
    ['蓄', 'Trữ', ['hồ, quảng trường trũng,', 'bể ngầm chứa tạm'], S1, LS1],
    ['净', 'Làm sạch', ['đất và rễ cây giữ lại', 'bùn, dầu mỡ, rác trôi theo'], GRN, LGRN],
    ['用', 'Dùng lại', ['tưới cây, rửa đường,', 'cho nước ngấm bù vào đất'], GRN, LGRN],
    ['排', 'Xả', ['phần vượt sức chứa mới', 'đổ vào cống và ra sông'], S2, LS2],
  ];
  const cw = 224, ch = 108, gx = 16, cy0 = 236;
  s += T(28, cy0 - 10, 'Sáu chữ trong văn bản, diễn giải bằng ví dụ', { s: 14, w: 700 });
  cards.forEach(([han, vi, body, c, bg], i) => {
    const x = 28 + (i % 3) * (cw + gx), y = cy0 + Math.floor(i / 3) * (ch + 14);
    s += R(x, y, cw, ch, bg, { rx: 10 });
    s += T(x + 16, y + 44, han, { s: 34, w: 700, c });
    s += T(x + 66, y + 26, `${i + 1}. ${vi}`, { s: 14.5, w: 700, c });
    s += lines(x + 66, y + 52, body, { s: 12, c: INK }, 16);
  });
  // flow arrow under cards
  const fy = cy0 + 2 * (ch + 14) + 6;
  s += A(40, fy, 720, fy, SL, 2) + T(380, fy + 20, 'thứ tự ưu tiên: giữ nước lại trước, xả ra sau cùng', { s: 12, a: 'middle', c: SL });
  // targets
  const ty = fy + 46; s += T(28, ty, 'Mục tiêu: giữ và dùng tại chỗ 70% lượng mưa', { s: 14, w: 700 });
  const tx0 = 28, tx1 = 732, tsc = (p) => tx0 + (p / 100) * (tx1 - tx0);
  s += R(tx0, ty + 14, tx1 - tx0, 22, LGREY, { rx: 4 }) + R(tx0, ty + 14, tsc(20) - tx0, 22, S1, { rx: 4 });
  s += T(tsc(20) + 8, ty + 30, 'Năm 2020: ít nhất 20% diện tích đô thị đạt mục tiêu', { s: 12.3, w: 700, c: S1 });
  s += R(tx0, ty + 44, tx1 - tx0, 22, LGREY, { rx: 4 }) + R(tx0, ty + 44, tsc(80) - tx0, 22, S2, { rx: 4 });
  s += T(tsc(80) - 8, ty + 60, 'Năm 2030: ít nhất 80%', { s: 12.3, w: 700, a: 'end', c: '#FFFFFF' });
  s += lines(28, H - 34, ['Nguồn: Văn phòng Quốc vụ viện Trung Quốc, Ý kiến chỉ đạo về thúc đẩy xây dựng thành phố bọt biển (Quốc biện phát [2015] số 75);', 'EPA, Protecting Water Quality from Urban Runoff (EPA 841-F-03-003). Ví dụ trong từng ô là diễn giải của KnowledgeVerse.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-sponge-city-six-actions.svg', s);
}

// 2. Copenhagen after the 2011 cloudburst: pipes only vs combined plan
{
  const W = 760, H = 600; let s = head(W, H, 'Kế hoạch mưa lớn của Copenhagen năm 2012: so sánh chi phí và lợi ích của phương án chỉ mở rộng cống với phương án kết hợp, và diện tích ngập dự tính');
  s += T(28, 42, 'Copenhagen tính lại bài toán sau trận mưa năm 2011', { s: 21, w: 700 });
  s += lines(28, 66, ['Ngày 2/7/2011, trạm ở Vườn Bách thảo Copenhagen đo được 135,4 mm mưa trong 24 giờ, gấp đôi lượng mưa bình', 'thường của cả tháng 7 (67 mm). Thiệt hại vượt 6 tỷ krone Đan Mạch. Năm 2012, thành phố so sánh hai cách đối phó.'], { s: 13.2, c: SL }, 18);
  // left: cost-benefit bars
  const x0 = 28, y0 = 118, sc = (v) => (v / 20) * 300; // 20 bn -> 300px
  s += T(x0, y0, 'Chi phí xã hội và thiệt hại tránh được (tỷ krone)', { s: 14, w: 700 });
  const opts = [
    ['Chỉ mở rộng cống ngầm', 20, 16, -4],
    ['Cống, cộng khoảng 300 dự án trên mặt đất', 13, 16, 3],
  ];
  const bx = 28;
  opts.forEach(([lab, cost, avoid, net], i) => {
    const y = y0 + 30 + i * 128;
    s += T(bx, y, lab, { s: 13, w: 700 });
    s += bar(bx, y + 12, sc(cost), 24, S2) + T(bx + sc(cost) + 8, y + 29, `chi phí ${cost}`, { s: 12.3, w: 700, c: S2 });
    s += bar(bx, y + 44, sc(avoid), 24, S1) + T(bx + sc(avoid) + 8, y + 61, `thiệt hại tránh được ${avoid}`, { s: 12.3, w: 700, c: S1 });
    const good = net > 0;
    s += R(bx, y + 78, 196, 28, good ? '#E7F2DC' : '#FBE4E4', { rx: 6 }) + T(bx + 10, y + 97, good ? `Lợi ròng: ${net} tỷ krone` : `Lỗ ròng: ${-net} tỷ krone`, { s: 12.8, w: 700, c: good ? GRN : RED });
  });
  // right: flooded area squares (sqrt scale)
  const rx = 450; s += T(rx, y0, 'Diện tích ngập khi có trận mưa', { s: 14, w: 700 });
  s += T(rx, y0 + 18, '100 năm mới gặp một lần, kịch bản năm 2110', { s: 12, c: SL });
  const side = (ha) => Math.sqrt(ha) * 6.2;
  const a1 = side(742), a2 = side(235);
  const sy = y0 + 40;
  s += R(rx, sy, a1, a1, '#FBE4E4', { rx: 4, st: RED }) + T(rx + a1 / 2, sy + a1 / 2 - 4, '742 ha', { s: 15, w: 700, a: 'middle', c: RED }) + T(rx + a1 / 2, sy + a1 / 2 + 14, 'nếu không làm gì', { s: 11.8, a: 'middle', c: RED });
  s += R(rx + a1 + 14, sy + a1 - a2, a2, a2, LS1, { rx: 4, st: S1 }) + T(rx + a1 + 14 + a2 / 2, sy + a1 - a2 / 2 + 5, '235 ha', { s: 13, w: 700, a: 'middle', c: S1 });
  s += lines(rx + a1 + 14, sy + a1 - a2 - 26, ['nếu thực hiện', 'kế hoạch'], { s: 11.8, c: S1 }, 14);
  s += lines(rx, sy + a1 + 26, ['Diện tích hình vuông tỷ lệ với diện tích ngập.'], { s: 11.8, c: SL }, 15);
  // bottom note
  const ny = 420;
  s += R(28, ny, 704, 104, '#F1F5F9', { rx: 10 });
  s += lines(44, ny + 26, ['Cả hai cách đều giảm được khoảng 16 tỷ krone thiệt hại trong 100 năm. Khác nhau ở chỗ cách thứ hai rẻ hơn:', 'một phần nước mưa được dẫn đi trên mặt đất, qua những con đường có bó vỉa cao, suối được mở lại, kênh mới,', 'hồ và thêm mảng xanh, thay vì phải đào toàn bộ đường ống lớn hơn dưới lòng đất. Chi phí tính theo giá trị hiện tại, gồm cả', 'thuế phí, theo phân tích kinh tế xã hội của thành phố.'], { s: 12.5, c: INK }, 18);
  s += lines(28, H - 34, ['Nguồn: Climate-ADAPT (Cơ quan Môi trường châu Âu), nghiên cứu điển hình về Kế hoạch quản lý mưa lớn của Copenhagen năm 2012;', 'Viện Khí tượng Đan Mạch (DMI), Báo cáo kỹ thuật 12-03 và bản tóm tắt thời tiết tháng 7/2011.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-copenhagen-cloudburst-plan.svg', s);
}

// 3. Rainfall comparison: Copenhagen 2011 vs Zhengzhou 2021
{
  const W = 760, H = 500; let s = head(W, H, 'So sánh lượng mưa: tháng 7 bình thường ở Copenhagen, trận mưa Copenhagen ngày 2/7/2011 và trận mưa Trịnh Châu ngày 20/7/2021');
  s += T(28, 42, 'Bốn con số mưa, đặt trên cùng một thước', { s: 21, w: 700 });
  s += lines(28, 66, ['Lượng mưa đo bằng milimét: chiều cao lớp nước nếu nước mưa đọng lại trên mặt phẳng, không thấm, không chảy đi.'], { s: 13.2, c: SL }, 18);
  const x0 = 250, x1 = 700, mx = 720, sc = (v) => ((x1 - x0) * v) / mx;
  const rows = [
    ['Copenhagen, lượng mưa', 'bình thường của cả tháng 7', 67, GREY, '67 mm'],
    ['Copenhagen, 2/7/2011', '24 giờ, Vườn Bách thảo', 135.4, S1, '135,4 mm'],
    ['Trịnh Châu, 20/7/2021', 'chỉ trong một giờ, 16 tới 17 giờ', 201.9, S2, '201,9 mm'],
    ['Houzhai, Trịnh Châu', '24 giờ, từ 3 giờ sáng 20/7', 702, RED, '702 mm'],
  ];
  for (const g of [0, 200, 400, 600]) { const gx = x0 + sc(g); s += L(gx, 100, gx, 390, LGREY, { w: 1, d: '3 3' }) + T(gx, 404, `${g}`, { s: 11.5, a: 'middle', c: SL }); }
  rows.forEach(([a, b, v, c, lab], i) => {
    const y = 110 + i * 70;
    s += T(28, y + 14, a, { s: 13, w: 700 }) + T(28, y + 31, b, { s: 12, c: SL });
    s += bar(x0, y, sc(v), 30, c);
    const w = sc(v);
    s += w > 120 ? T(x0 + w - 10, y + 20, lab, { s: 13, w: 700, a: 'end', c: '#FFFFFF' }) : T(x0 + w + 8, y + 20, lab, { s: 13, w: 700, c: c === GREY ? SL : c });
  });
  // gridlines
  s += R(28, 420, 704, 40, LS2, { rx: 8 });
  s += T(44, 445, '702 mm trong một ngày còn nhiều hơn lượng mưa trung bình của Trịnh Châu trong cả một năm.', { s: 12.8, w: 700, c: '#9A3412' });
  s += lines(28, H - 18, ['Nguồn: DMI, Báo cáo kỹ thuật 12-03 và tóm tắt tháng 7/2011; Tao và Han, Int. J. Environ. Res. Public Health 19(1): 488 (2022).'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-rainfall-copenhagen-zhengzhou.svg', s);
}

// 4. Mekong delta elevation (Minderhoud et al., 2019)
{
  const W = 760, H = 560; let s = head(W, H, 'Độ cao trung bình của đồng bằng sông Cửu Long theo hai mô hình vệ tinh và theo bản đồ địa hình mặt đất, Minderhoud và cộng sự 2019');
  s += T(28, 42, 'Đồng bằng sông Cửu Long thấp hơn nhiều so với từng nghĩ', { s: 21, w: 700 });
  s += lines(28, 66, ['Độ cao trung bình so với mực nước biển. Mô hình vệ tinh tính từ một mốc 0 toàn cầu, lệch với mực nước biển ở Việt Nam,', 'cùng những sai số khác; bản đồ địa hình đo trên mặt đất tính từ mốc thủy triều Hòn Dấu.'], { s: 13.2, c: SL }, 18);
  const base = 400, sc = 78; // px per metre
  s += L(40, base, 470, base, '#0E7490', { w: 2.5 }) + T(40, base + 20, 'mực nước biển (mốc Hòn Dấu)', { s: 12, c: '#0E7490' });
  const cols = [['Mô hình vệ tinh', 'MERIT', 3.3, GREY, '3,3 m'], ['Mô hình vệ tinh', 'SRTM', 2.6, GREY, '2,6 m'], ['Bản đồ địa hình', 'đo mặt đất', 0.82, S2, '0,82 m']];
  cols.forEach(([a, b, v, c, lab], i) => {
    const x = 70 + i * 135, h = v * sc;
    s += `<rect x="${x}" y="${(base - h).toFixed(1)}" width="90" height="${h.toFixed(1)}" rx="5" fill="${c}"/>`;
    s += T(x + 45, base - h - 10, lab, { s: 15, w: 700, a: 'middle', c: c === GREY ? SL : c });
    s += T(x + 45, base + 42, a, { s: 12, a: 'middle', c: SL }) + T(x + 45, base + 58, b, { s: 12.5, w: 700, a: 'middle' });
  });
  // right notes
  const rx = 500;
  s += R(rx, 118, 232, 118, LS2, { rx: 10 });
  s += lines(rx + 14, 144, ['Mặt đất đang lún', 'trung bình hơn 1,1 cm', 'mỗi năm trên toàn đồng', 'bằng, do khai thác nước', 'ngầm quá mức.'], { s: 12.5, c: '#9A3412' }, 18);
  s += R(rx, 250, 232, 170, LS1, { rx: 10 });
  s += T(rx + 14, 274, 'Nếu nước biển dâng', { s: 13, w: 700, c: S1 });
  s += lines(rx + 14, 298, ['50 cm: vùng có khoảng 4,7 triệu', 'người (27% dân số đồng bằng)', 'nằm thấp hơn mực nước biển.', '', '1 m: hơn 12 triệu người,', 'tức hơn 70% dân số.'], { s: 12.3, c: INK }, 17);
  s += lines(28, H - 50, ['Thấp hơn mực nước biển chưa có nghĩa là chắc chắn ngập. Các tác giả lưu ý rất khó đoán nơi nào, lúc nào mặt đất', 'sẽ xuống dưới mực nước biển, vì còn tùy tốc độ lún và tốc độ nước biển dâng.'], { s: 11.8, c: SL }, 15);
  s += lines(28, H - 16, ['Nguồn: Minderhoud và cộng sự, "Mekong delta much lower than previously assumed...", Nature Communications 10: 3847 (2019).'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-mekong-delta-elevation.svg', s);
}
console.log('ok');
