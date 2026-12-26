// Việt Nam kỳ thú, nhóm 1: Sơn Đoòng, Hạ Long, sao la, rùa Hồ Gươm, gió Lào.
// Run: node scripts/diagram-sources/vietnam/g1-svgs.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, TEAL, AMB, INK, SL, LAMB, GR, MUTE, SUN, RED, LRED, LTEAL, GRN, LGRN, BLUE, LBLUE, SRC, vn, LGREY } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', name); };
const ROCK = '#D6D0C4', ROCKD = '#A8A091', WATER = '#9CC3D5', LWATER = '#D7E8F0', FOREST = '#5E8C4A';

// 1. Sơn Đoòng: kích thước đường hầm (Limbert và cộng sự 2016)
{
  const W = 760, H = 520; let s = head(W, H, 'Hang Sơn Đoòng: những con số của đường hầm chính');
  s += T(24, 36, 'Đo bằng chính hang: những con số của Sơn Đoòng', { s: 17, w: 700 });
  s += T(24, 58, 'Mặt cắt đường hầm ở đoạn rộng nhất, vẽ cùng tỉ lệ (1 ô lưới = 25 m)', { s: 12.5, c: SL });
  const k = 1.75, x0 = 70, yb = 440; // px per metre
  for (let m = 0; m <= 200; m += 25) s += L(x0 - 10, yb - m * k, x0 + 290, yb - m * k, '#E7E3DA', { w: 1 }) + T(x0 - 14, yb - m * k + 4, String(m), { s: 10.5, a: 'end', c: MUTE });
  s += T(x0 - 14, yb - 200 * k - 14, 'mét', { s: 10.5, a: 'end', c: MUTE });
  // passage outline 135 wide x 175 high
  const w = 135 * k, h = 175 * k, cx = x0 + 20 + w / 2;
  s += `<path d="M ${x0 + 20} ${yb} L ${x0 + 20} ${yb - h * 0.55} Q ${x0 + 24} ${yb - h} ${cx} ${yb - h} Q ${x0 + 16 + w} ${yb - h} ${x0 + 20 + w} ${yb - h * 0.6} L ${x0 + 20 + w} ${yb} Z" fill="#3B3A36"/>`;
  s += A(x0 + 26, yb - h - 12, x0 + 14 + w, yb - h - 12, TEAL, 1.6) + A(x0 + 14 + w, yb - h - 12, x0 + 26, yb - h - 12, TEAL, 1.6);
  s += T(cx, yb - h - 20, 'rộng 135 m', { s: 12, a: 'middle', w: 700, c: TEAL });
  s += A(x0 + 32 + w, yb - 4, x0 + 32 + w, yb - h + 4, TEAL, 1.6) + A(x0 + 32 + w, yb - h + 4, x0 + 32 + w, yb - 4, TEAL, 1.6);
  s += T(x0 + 40 + w, yb - h / 2, 'cao', { s: 12, w: 700, c: TEAL }) + T(x0 + 40 + w, yb - h / 2 + 16, '175 m', { s: 12, w: 700, c: TEAL });
  // stalagmite 75 m
  const sx = x0 + 70, sh = 75 * k; s += `<path d="M ${sx - 16} ${yb} Q ${sx - 8} ${yb - sh * 0.6} ${sx} ${yb - sh} Q ${sx + 8} ${yb - sh * 0.6} ${sx + 16} ${yb} Z" fill="#C9B79A"/>`;
  s += T(sx + 20, yb - sh + 6, 'măng đá hơn 75 m', { s: 11.5, c: '#F4EFE4' });
  // person 1.7 m
  const px = x0 + 140; s += R(px, yb - 1.7 * k - 3, 3, 1.7 * k + 3, '#F59E0B', { rx: 1 }) + L(px + 1, yb - 8, px + 1, yb - 40, '#F59E0B', { w: 1 }) + T(px - 4, yb - 46, 'người cao 1,7 m', { s: 11, c: '#FCD9A0' });
  s += L(x0 - 6, yb, x0 + 300, yb, INK, { w: 1.5 });
  // right column facts
  const fx = 440; let y = 96;
  const fact = (big, small) => { s += T(fx, y, big, { s: 22, w: 700, c: TEAL }); s += lines(fx, y + 20, small, { s: 12.5, c: INK }); y += 26 + small.length * 17 + 14; };
  fact('8.950 m', ['tổng chiều dài các đoạn hầm đã đo vẽ;', 'kích thước khổng lồ kéo dài hơn 3 km']);
  fact('30 m × 10 m', ['cửa hang, nhỏ so với lòng hang;', 'từ cửa phải xuống một vách dốc 80 m']);
  fact('hơn 200 m', ['chiều cao giếng trời ở hố sụt thứ nhất,', 'miệng giếng rộng khoảng 100 m × 50 m']);
  fact('163 m', ['bề ngang đáy hố sụt thứ hai, có rừng', 'cây cao khoảng 30 m mọc bên trong']);
  fact('90 m', ['độ cao "Bức tường Việt Nam" mà nhóm', 'thám hiểm phải leo năm 2010']);
  s += lines(24, 492, ['Nguồn: H. Limbert và cộng sự, Boletín Geológico y Minero 127 (2016) 165-176. Mặt cắt vẽ giản lược theo chiều cao và bề rộng nhóm thám hiểm', 'công bố, không phải bản đo vẽ chi tiết. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-sondoong-scale.svg', s + tail);
}

// 2. Sơn Đoòng: đọc lũ từ vết gợn trên vách
{
  const W = 760, H = 470; let s = head(W, H, 'Đọc trận lũ trong hang Sơn Đoòng từ những vết gợn trên vách');
  s += T(24, 36, 'Lũ trong hang nhanh cỡ nào? Đọc từ những vết gợn trên vách', { s: 17, w: 700 });
  // scallop wall drawing
  const x = 40, y = 70, w = 300; s += R(x, y, w, 150, '#EDE8DD', { rx: 8 });
  let d = `M ${x + 10} ${y + 120}`; for (let i = 0; i < 7; i++) { const a = x + 10 + i * 40; d += ` Q ${a + 6} ${y + 60} ${a + 40} ${y + 120}`; }
  s += P(d, '#8B7E68', { w: 2.2 });
  s += A(x + 30, y + 140, x + 270, y + 140, BLUE, 2.2) + T(x + 150, y + 135, 'hướng nước chảy', { s: 11.5, a: 'middle', c: BLUE });
  s += A(x + 50, y + 42, x + 90, y + 42, AMB, 1.4) + A(x + 90, y + 42, x + 50, y + 42, AMB, 1.4) + T(x + 96, y + 46, 'chiều dài một vết gợn', { s: 11.5, c: AMB });
  s += lines(x + 10, y + 22, ['Mặt cắt vách đá có vết gợn (vẽ minh họa)'], { s: 11.5, c: SL });
  s += lines(40, 250, ['Nước chảy càng nhanh, đá vôi bị hòa tan thành', 'những vết lõm càng ngắn. Đo chiều dài vết gợn', 'là suy ra được tốc độ dòng nước đã tạc ra chúng.'], { s: 12.5, c: INK });
  // chain of numbers
  const bx = 380; let yy = 72;
  const step = (title, body, col, bg) => { s += R(bx, yy, 350, 22 + body.length * 17 + 10, bg); s += T(bx + 12, yy + 20, title, { s: 13.5, w: 700, c: col }); s += lines(bx + 12, yy + 40, body, { s: 12.3, c: INK }); yy += 22 + body.length * 17 + 10; s += A(bx + 175, yy + 2, bx + 175, yy + 14, SL, 1.6); yy += 18; };
  step('Đo 20 vết gợn ở chỗ lội qua sông lần thứ nhất', ['10 điểm trên sàn, 10 điểm trên vách;', 'trung bình theo trọng số khoảng 35 mm'], TEAL, LTEAL);
  step('Tốc độ dòng chảy khi lũ', ['khoảng 1,2 m/s, tức chừng 4,4 km/h,', 'nhanh bằng một người đi bộ'], TEAL, LTEAL);
  step('Lưu lượng đỉnh lũ', ['giả định đoạn hầm ngập rộng 35 m, cao 10 m:', 'khoảng 400 đến 450 m³ nước mỗi giây'], RED, LRED);
  s = s.replace(/<line[^>]*\/><path[^>]*\/>(?![\s\S]*<line[^>]*\/><path[^>]*\/>)/, ''); // drop last arrow
  s += R(40, 320, 690, 92, LAMB); s += T(52, 342, 'Dấu vết khác của lũ', { s: 13.5, w: 700, c: AMB });
  s += lines(52, 362, ['Lúc cạn, lưu lượng ước chừng 10 m³/s. Khi lũ, đống đá sụp ở hố sụt thứ nhất chặn dòng, nước dềnh lên sâu khoảng 100 m.', 'Lớp cát trên các bậc đá vẫn bị dòng nước xáo trộn mỗi năm: dấu chân để lại năm 2009 đến năm 2010 đã biến mất.', 'Ở phía bắc, những đoạn hang khô không còn dấu nước chảy trong quá khứ địa chất gần đây.'], { s: 12.2, c: INK });
  s += lines(24, 440, ['Nguồn: H. Limbert và cộng sự, Boletín Geológico y Minero 127 (2016) 165-176, bảng 1 và phần thủy văn; phương pháp đọc vết gợn của Curl (1974).', 'Hình vết gợn là minh họa. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-sondoong-flood.svg', s + tail);
}

// 3. Hạ Long: ba giai đoạn
{
  const W = 760, H = 650; let s = head(W, H, 'Vịnh Hạ Long qua ba giai đoạn: núi đá trên đồng bằng, biển dâng, đảo có ngấn biển');
  s += T(24, 36, 'Từ núi trên đồng bằng đến đảo giữa biển', { s: 17, w: 700 });
  s += T(24, 58, 'Ba lát cắt giản lược cùng một dải núi đá vôi, không theo tỉ lệ', { s: 12.5, c: SL });
  const panel = (y, title, sea, txt, opts = {}) => {
    s += T(24, y + 18, title, { s: 14, w: 700, c: TEAL });
    const x0 = 24, w = 420, base = y + 140;
    // ground
    s += R(x0, base, w, 14, '#CDBF9F', { rx: 0 });
    // towers
    const tw = [[40, 90], [95, 110], [150, 70], [215, 120], [280, 85], [340, 100]];
    for (const [tx, th] of tw) { const xx = x0 + tx; s += `<path d="M ${xx} ${base} L ${xx + 4} ${base - th + 14} Q ${xx + 18} ${base - th - 6} ${xx + 34} ${base - th + 10} L ${xx + 40} ${base} Z" fill="${ROCK}" stroke="${ROCKD}" stroke-width="1"/>`; }
    if (sea !== null) { s += `<rect x="${x0}" y="${base - sea}" width="${w}" height="${sea}" fill="${WATER}" opacity="0.75"/>`; }
    if (opts.notch) for (const [tx] of tw) { const xx = x0 + tx; s += `<path d="M ${xx + 3} ${base - sea - 6} Q ${xx + 10} ${base - sea} ${xx + 3} ${base - sea + 5}" fill="none" stroke="#5B5348" stroke-width="2"/><path d="M ${xx + 37} ${base - sea - 6} Q ${xx + 30} ${base - sea} ${xx + 37} ${base - sea + 5}" fill="none" stroke="#5B5348" stroke-width="2"/>`; }
    if (opts.cave) { s += `<ellipse cx="${x0 + 235}" cy="${base - 70}" rx="7" ry="5" fill="#4A4339"/>`; s += L(x0 + 240, base - 74, x0 + 262, base - 118, INK, { w: 1 }); s += T(x0 + 264, base - 120, opts.cave, { s: 11, c: INK }); }
    s += lines(470, y + 44, txt, { s: 12.3, c: INK });
  };
  panel(70, '1. Khoảng 21.000 năm trước', null, ['Mực nước biển toàn cầu thấp hơn hôm nay', 'khoảng 134 m. Vùng vịnh là đất liền: các', 'cụm núi và tháp đá vôi đứng trên đồng', 'bằng, thung lũng chạy dọc theo đứt gãy.', 'Người văn hóa Soi Nhụ (khoảng 18.000 đến', '7.000 năm trước) sống trong vùng này.'], { cave: 'hang khô' });
  panel(248, '2. Biển dâng sau băng hà', 55, ['Từ khoảng 16.500 đến 8.200 năm trước, biển', 'dâng trung bình 12 m mỗi nghìn năm, có lúc', 'nhanh hơn 40 mm mỗi năm. Nước tràn vào', 'thung lũng thành luồng lạch; lòng chảo', 'giữa núi thành hồ kín, gọi là áng.']);
  panel(426, '3. Hôm nay', 75, ['Cụm núi và tháp đá thành đảo. Sóng và', 'nước biển khoét ngấn lõm ngay ở mặt', 'nước; nhiều đảo có vài ngấn ở độ cao', 'khác nhau do biển từng lên xuống. Hang', 'tạo từ thời trên cạn nay nằm cao và khô.'], { notch: true, cave: 'hang khô nằm cao' });
  s += lines(24, 620, ['Nguồn: IUGS, Ha Long Bay-Cat Ba Archipelago (danh sách di sản địa chất); IUCN World Heritage Outlook; K. Lambeck và cộng sự, PNAS 111 (2014)', '15296-15303 (mực biển toàn cầu). Thời điểm biển tràn vào từng phần vịnh phụ thuộc độ sâu đáy, không vẽ ở đây. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-halong-stages.svg', s + tail);
}

// 4. Sao la: dòng thời gian
{
  const W = 760, H = 540; let s = head(W, H, 'Sao la: từ chiếc sọ trong nhà thợ săn đến hệ gen năm 2025');
  s += T(24, 36, 'Sao la: ba mươi năm biết đến một loài gần như chưa ai thấy', { s: 17, w: 700 });
  const x = 70; s += L(x, 70, x, 410, MUTE, { w: 2 });
  const ev = [
    ['1992', 'Tháng 5: đợt khảo sát của Bộ Lâm nghiệp và WWF ở Vũ Quang thấy sọ có cặp sừng lạ trong nhà thợ săn.', TEAL],
    ['1993', 'Tạp chí Nature công bố loài và chi mới: Pseudoryx nghetinhensis, thú lớn đầu tiên được phát hiện sau hơn nửa thế kỷ.', TEAL],
    ['2013', 'Ngày 7/9: bẫy ảnh của WWF và Kiểm lâm Việt Nam chụp được một con sao la ở vùng Trung Trường Sơn. Đến nay đó vẫn là bằng chứng cuối cùng.', AMB],
    ['2025', 'Hệ gen của 26 cá thể, lấy từ mẫu xương trong nhà thợ săn: hai quần thể khác biệt, tách nhau 5.000 đến 20.000 năm trước.', RED],
    ['Nay', 'Theo IUCN, có lẽ còn chưa tới 100 cá thể, và cũng có thể loài đã tuyệt chủng.', RED],
  ];
  let y = 92;
  for (const [yr, txt, c] of ev) { s += C(x, y - 5, 8, c); s += T(x + 20, y, yr, { s: 15, w: 700, c }); const words = txt.split(' '); let line = '', ls = []; for (const w of words) { if ((line + ' ' + w).length > 78) { ls.push(line); line = w; } else line = line ? line + ' ' + w : w; } ls.push(line); s += lines(x + 80, y, ls, { s: 12.5, c: INK }); y += 20 + ls.length * 17 + 12; }
  s += R(24, 432, 712, 48, LTEAL); s += lines(36, 452, ['Theo nhóm nghiên cứu hệ gen, sao la nằm trên một nhánh tách ra từ 12 đến 15 triệu năm trước. Mô hình của họ cho thấy', 'ghép hai quần thể trong một chương trình nhân nuôi sẽ cho loài cơ hội sống sót cao nhất, nếu tìm được cá thể còn sống.'], { s: 12.2, c: INK });
  s += lines(24, 506, ['Nguồn: Vũ Văn Dũng và cộng sự, Nature 363 (1993) 443-445; WWF (khảo sát 1992, bẫy ảnh 2013); G. Garcia-Erill và cộng sự, Cell 188 (2025)', '3102-3116; Đại học Copenhagen, tin ngày 5/5/2025. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-saola-timeline.svg', s + tail);
}

// 5. Rùa: những cá thể cuối cùng
{
  const W = 760, H = 470; let s = head(W, H, 'Những cá thể cuối cùng được biết của loài rùa Hồ Gươm, 2016 đến 2025');
  s += T(24, 36, 'Đếm ngược những cá thể được biết', { s: 17, w: 700 });
  s += T(24, 58, 'Loài Rafetus swinhoei, từng sống ở lưu vực sông Hồng và hạ lưu sông Dương Tử', { s: 12.5, c: SL });
  const ev = [
    ['2016', 'Cá thể cuối cùng ở hồ Hoàn Kiếm chết.', MUTE],
    ['13/4/2019', 'Con cái cuối cùng được biết ở vườn thú Tô Châu chết sau lần thụ tinh nhân tạo thứ năm. Còn ba cá thể được biết: con đực ở Tô Châu, một con ở hồ Đồng Mô, một con ở hồ Xuân Khanh.', MUTE],
    ['22/10/2020', 'Bắt được con rùa ở Đồng Mô để khám: nặng 86 kg, dài 1 m. Tháng 12, phân tích gen xác nhận đó là một con cái.', TEAL],
    ['21/4/2023', 'Người dân thấy xác một con rùa nặng 93 kg nổi trên hồ Đồng Mô: con cái cuối cùng được biết của loài.', RED],
    ['Sau 2023', 'Còn hai cá thể được biết: con đực ở Tô Châu và một con ở hồ Xuân Khanh. Mongabay (2023) gọi con ở Xuân Khanh là con đực, WCS (1/2025) ghi chưa rõ giới tính. Có thể còn một con ở Đồng Mô, chưa được xác nhận.', RED],
  ];
  let y = 98; const x = 40;
  for (const [d, txt, c] of ev) { s += R(x, y - 18, 110, 26, c, { rx: 13 }); s += T(x + 55, y, d, { s: 12.5, w: 700, a: 'middle', c: '#FFFFFF' }); const words = txt.split(' '); let line = '', ls = []; for (const w of words) { if ((line + ' ' + w).length > 82) { ls.push(line); line = w; } else line = line ? line + ' ' + w : w; } ls.push(line); s += lines(x + 126, y, ls, { s: 12.5, c: INK }); y += 20 + ls.length * 17 + 14; }
  s += lines(24, 436, ['Nguồn: WCS Việt Nam, thông cáo 18/12/2020 và 15/1/2025; WCS, bài ngày 18/1/2021; Mongabay, 16/4/2019 và 9/5/2023. Cá thể ở', 'Xuân Khanh được nhận ra nhờ ADN môi trường trong nước hồ. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-rafetus-count.svg', s + tail);
}

// 6. Gió Lào: hiệu ứng phơn qua Trường Sơn
{
  const W = 760, H = 520; let s = head(W, H, 'Gió Lào: không khí vượt dãy Trường Sơn rồi đổ xuống Bắc Trung Bộ khô và nóng');
  s += T(24, 36, 'Gió tây nam vượt Trường Sơn: ướt bên này, khô nóng bên kia', { s: 17, w: 700 });
  s += T(24, 58, 'Lát cắt giản lược từ phía Lào sang đồng bằng Nghệ An, Hà Tĩnh, không theo tỉ lệ', { s: 12.5, c: SL });
  const base = 360;
  s += `<path d="M 24 ${base} L 200 ${base - 30} L 300 ${base - 120} L 370 ${base - 200} L 410 ${base - 185} L 470 ${base - 110} L 560 ${base - 30} L 736 ${base} L 736 ${base + 30} L 24 ${base + 30} Z" fill="#7C9A6B"/>`;
  s += T(385, base - 120, 'dãy Trường Sơn', { s: 13, a: 'middle', w: 700, c: '#FFFFFF' });
  s += T(80, base + 22, 'phía Lào', { s: 12.5, w: 700, c: '#FFFFFF' }) + T(600, base + 22, 'Nghệ An, Hà Tĩnh', { s: 12.5, w: 700, c: '#FFFFFF' });
  // clouds & rain on windward
  for (const [cx, cy] of [[250, 165], [298, 140], [338, 128]]) s += `<ellipse cx="${cx}" cy="${cy}" rx="34" ry="16" fill="#CBD5E1"/>`;
  for (let i = 0; i < 9; i++) s += L(232 + i * 13, 186, 226 + i * 13, 212, BLUE, { w: 1.4 });
  // flow arrows
  s += P(`M 40 ${base - 60} Q 200 ${base - 80} 330 ${base - 200} Q 380 ${base - 250} 430 ${base - 215}`, BLUE, { w: 3 });
  s += P(`M 430 ${base - 215} Q 520 ${base - 140} 700 ${base - 50}`, RED, { w: 3 });
  s += A(690, base - 54, 712, base - 44, RED, 3);
  // labels
  s += lines(40, 200, ['1. Gió mùa tây nam', 'ẩm, bị ép lên dốc,', 'lạnh dần'], { s: 12.3, c: BLUE });
  s += lines(110, 84, ['2. Hơi nước ngưng thành mây,', 'mưa rơi ở sườn đón gió; nhiệt tỏa ra', 'khi ngưng tụ nên không khí lạnh chậm hơn'], { s: 12.3, c: INK });
  s += lines(478, 104, ['3. Đổ xuống sườn khuất gió, không khí', 'đã mất hơi nước bị nén lại và nóng lên,', 'nhanh hơn lúc nó lạnh đi khi leo dốc'], { s: 12.3, c: RED });
  s += lines(590, 222, ['4. Đến đồng bằng: nóng hơn,', 'khô hơn lúc khởi hành'], { s: 12.3, w: 700, c: RED });
  s += R(24, 404, 712, 52, LAMB); s += lines(36, 424, ['Hình trên chỉ vẽ cơ chế quen thuộc nhất. Met Office kể thêm ba cơ chế: kéo không khí ấm từ tầng cao xuống, xáo trộn rối khi gió', 'đổ dốc, và nắng đốt nóng mặt đất khi trời quang mây. Tùy từng đợt gió, cơ chế nào cũng có thể chiếm phần lớn sức nóng.'], { s: 12.2, c: INK });
  s += lines(24, 476, ['Nguồn: Met Office, Foehn effect; A. Elvidge, I. Renfrew, BAMS 97 (2016) 455-466; Nguyễn Đức Vũ, Nguyễn Hữu Xuân,', 'Tạp chí Nghiên cứu và Phát triển 4(63) (2007). KnowledgeVerse.'], SRC, 14);
  out('vn-diag-foehn-truongson.svg', s + tail);
}
