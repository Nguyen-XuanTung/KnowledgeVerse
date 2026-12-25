import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, vn } from './helpers.mjs';

const DARK2 = '#B8501A', MID2 = '#f47230', PALE2 = '#F9B58F', DOT = '#CBD5E1';

// 1. How many sat, how many passed: 1442 and 1529
{
  const W = 760, H = 590; let s = head(W, H, 'Số người thi và số người đỗ ở khoa thi năm 1442 và khoa thi năm 1529');
  s += T(28, 42, 'Mỗi chấm là một người đi thi', { s: 21, w: 700 });
  s += lines(28, 66, ['Chấm màu là người đỗ. Hai khoa thi có ghi số người dự thi trên văn bia và trong tư liệu trưng bày ở Văn Miếu.'], { s: 13.2, c: SL }, 18);
  // panel A: 450 = 30 x 15, cell 9
  const ax = 28, ay = 128, ac = 9, acols = 30, arows = 15;
  s += `<defs><pattern id="pa" x="${ax}" y="${ay}" width="${ac}" height="${ac}" patternUnits="userSpaceOnUse"><circle cx="${ac / 2}" cy="${ac / 2}" r="3.1" fill="${DOT}"/></pattern>`;
  const bx = 360, by = 128, bc = 4.4, bcols = 80, brows = 50;
  s += `<pattern id="pb" x="${bx}" y="${by}" width="${bc}" height="${bc}" patternUnits="userSpaceOnUse"><circle cx="${bc / 2}" cy="${bc / 2}" r="1.55" fill="${DOT}"/></pattern></defs>`;
  s += T(ax, 106, 'Năm 1442, thời Lê sơ', { s: 15, w: 700 });
  s += `<rect x="${ax}" y="${ay}" width="${ac * acols}" height="${ac * arows}" fill="url(#pa)"/>`;
  for (let i = 0; i < 33; i++) { const c = i < 3 ? DARK2 : i < 10 ? MID2 : PALE2; s += C(ax + (i % acols) * ac + ac / 2, ay + Math.floor(i / acols) * ac + ac / 2, 3.4, c); }
  s += T(ax, ay + ac * arows + 26, '450 người thi Hội, 33 người đỗ', { s: 14, w: 700 });
  s += T(ax, ay + ac * arows + 46, 'khoảng 1 người đỗ trong 14 người thi', { s: 13, c: SL });
  s += T(bx, 106, 'Năm 1529, thời Mạc', { s: 15, w: 700 });
  s += `<rect x="${bx}" y="${by}" width="${bc * bcols}" height="${bc * brows}" fill="url(#pb)"/>`;
  for (let i = 0; i < 27; i++) s += C(bx + (i % bcols) * bc + bc / 2, by + Math.floor(i / bcols) * bc + bc / 2, 1.9, MID2);
  s += T(bx, by + bc * brows + 26, 'khoảng 4.000 người thi, 27 người đỗ', { s: 14, w: 700 });
  s += T(bx, by + bc * brows + 46, 'khoảng 1 người đỗ trong 148 người thi', { s: 13, c: SL });
  // legend for 1442 ranks
  const ly = 424;
  s += R(28, ly, 704, 86, LS2, { rx: 10 });
  s += T(42, ly + 24, 'Thứ bậc của 33 người đỗ năm 1442, sau vòng thi Đình do vua ra đề', { s: 13.5, w: 700 });
  s += C(48, ly + 46, 5, DARK2) + T(60, ly + 50, '3 người đỗ cao nhất: Nguyễn Trực, Nguyễn Như Đổ, Lương Như Hộc', { s: 12.6 });
  s += C(48, ly + 66, 5, MID2) + T(60, ly + 70, '7 người đỗ tiến sĩ', { s: 12.6 });
  s += C(300, ly + 66, 5, PALE2) + T(312, ly + 70, '23 người đỗ phụ bảng, đứng đầu là Ngô Sĩ Liên', { s: 12.6 });
  s += lines(28, 538, ['Năm 1442: văn bia khoa Nhâm Tuất do Thân Nhân Trung soạn (theo Lê Tiên Long, Znews, 2018). Năm 1529: trưng bày Sử đá lưu danh', 'ở Văn Miếu (Tuổi Trẻ, 2026). Tỷ lệ là KnowledgeVerse tính: 450 chia 33 và 4.000 chia 27.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-exam-odds-1442-1529.svg', s);
}

// 2. Anonymous marking in 1442
{
  const W = 760, H = 560; let s = head(W, H, 'Đường đi của một bài thi năm 1442: thu bài, rọc phách, chép lại, đọc soát, rồi mới chấm');
  s += T(28, 42, 'Giám khảo không bao giờ thấy chữ viết của thí sinh', { s: 21, w: 700 });
  s += lines(28, 66, ['Các chức việc ở trường thi khoa 1442, theo văn bia đề danh tiến sĩ khoa Nhâm Tuất.'], { s: 13.2, c: SL }, 18);
  const steps = [
    ['Thu quyển', 'thu bài thi của thí sinh', S1, LS1],
    ['Di phong', 'rọc phách: tách và niêm phong', S1, LS1, 'phần ghi tên người thi'],
    ['Đằng lục', 'người khác chép lại cả bài,', S2, LS2, 'giám khảo không nhận ra nét chữ'],
    ['Đối độc', 'đọc soát bản chép', S1, LS1, 'với bản gốc'],
    ['Chấm bài', 'giám khảo chỉ đọc bản chép', S2, LS2],
  ];
  const x0 = 28, bw = 128, gap = 16, y0 = 104, bh = 128;
  steps.forEach(([t, a, c, bg, b], i) => {
    const x = x0 + i * (bw + gap);
    s += R(x, y0, bw, bh, bg, { rx: 10 });
    s += C(x + 22, y0 + 24, 13, c) + T(x + 22, y0 + 29, `${i + 1}`, { s: 13, w: 700, a: 'middle', c: '#FFFFFF' });
    s += T(x + 42, y0 + 29, t, { s: 14, w: 700, c: INK });
    s += lines(x + 10, y0 + 60, [a, b].filter(Boolean).flatMap((l) => l.length > 18 ? wrap(l, 18) : [l]), { s: 12, c: INK }, 16);
    if (i < steps.length - 1) s += A(x + bw + 2, y0 + bh / 2, x + bw + gap - 2, y0 + bh / 2, SL, 2);
  });
  // paper sketch: original with name strip, copy without name
  const py = 270;
  s += T(28, py, 'Bài gốc và bản chép', { s: 15, w: 700 });
  const paper = (x, y, named, copy) => {
    let o = R(x, y, 150, 170, '#FFFFFF', { rx: 4, st: '#CBD5E1' });
    if (named) o += R(x, y, 150, 30, LS1, { rx: 4 }) + T(x + 75, y + 20, 'họ tên, quê quán', { s: 11.5, a: 'middle', c: S1 });
    for (let k = 0; k < 7; k++) o += P(`M ${x + 14} ${y + 48 + k * 16} q 20 ${copy ? -2 : -5} 40 0 t 40 0 t 40 0`, copy ? '#475569' : '#1E293B', { w: copy ? 1.4 : 1.8 });
    return o;
  };
  s += paper(40, py + 18, true, false) + T(115, py + 208, 'bài do thí sinh tự viết', { s: 12, a: 'middle', c: SL });
  s += L(40, py + 50, 190, py + 50, S1, { w: 1.6, d: '5 4' }) + T(196, py + 54, 'rọc ở đây', { s: 11.5, c: S1 });
  s += A(270, py + 100, 330, py + 100, S2, 2.4) + T(300, py + 90, 'chép lại', { s: 12, a: 'middle', c: S2, w: 700 });
  s += paper(340, py + 18, false, true) + T(415, py + 208, 'bản chép, không có tên', { s: 12, a: 'middle', c: SL });
  s += box(518, py + 18, 214, 170, '#F3F7FB', 'Giám khảo vòng thi Đình', INK, ['Bốn người chấm năm 1442:', 'Nguyễn Trãi, Nguyễn Mộng Tuân,', 'Trình Thuấn Du, Nguyễn Tử Tấn.', 'Kết quả dâng lên để vua', 'xét thứ bậc cao thấp.', 'Ngoài ra có quan tuần xước', 'canh gác trong, ngoài trường thi.'], { bs: 12, dy: 18, ts: 13 });
  s += lines(28, 516, ['Hình bài gốc và bản chép là minh họa. Nguồn: văn bia khoa Nhâm Tuất 1442, theo Lê Tiên Long, "Khoa thi đầu tiên được dựng bia tiến sĩ', 'diễn ra như thế nào?", Znews, 1/5/2018; trưng bày Sử đá lưu danh, Văn Miếu (Tuổi Trẻ, 2026).'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-1442-anonymous-marking.svg', s);
}
function wrap(t, n) { const w = t.split(' '); const out = []; let cur = ''; for (const x of w) { if ((cur + ' ' + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); } if (cur) out.push(cur); return out; }

// 3. Timeline 1070-2011
{
  const rows = [
    ['1070', 'Vua Lý Thánh Tông cho dựng Văn Miếu', S1],
    ['1075', 'Khoa thi Nho học đầu tiên', S1],
    ['1076', 'Vua Lý Nhân Tông cho lập Quốc Tử Giám', S1],
    ['1434', 'Vua Lê Thái Tông định lệ ba năm mở một khoa thi', S2],
    ['1442', 'Khoa thi tiến sĩ: 450 người thi, 33 người đỗ', S2],
    ['1484', 'Vua Lê Thánh Tông cho dựng 10 tấm bia đầu tiên, ghi các khoa từ 1442', S2],
    ['1529', 'Khoa thi thời Mạc: khoảng 4.000 người thi, 27 người đỗ', S2],
    ['1717', 'Dựng một lúc 21 tấm bia cho 21 khoa thi từ năm 1656', S2],
    ['1780', 'Tấm bia cuối cùng, ghi khoa thi năm 1779', S2],
    ['1802', 'Vua Gia Long dời Quốc Tử Giám vào Huế', GREY],
    ['1840', 'Nhà Nguyễn ra lệnh đục bỏ những chữ tôn vinh họ Trịnh trên bia, biển', GREY],
    ['1915', 'Khoa thi Hương cuối cùng ở Bắc Kỳ', GREY],
    ['1919', 'Khoa thi Hội và thi Đình cuối cùng, ở Huế', GREY],
    ['2011', 'UNESCO đưa 82 bia vào danh mục Ký ức Thế giới', '#3F6212'],
  ];
  const W = 760, top = 104, rh = 31, H = top + rows.length * rh + 92;
  let s = head(W, H, 'Dòng thời gian Văn Miếu, khoa cử và bia tiến sĩ, 1070 đến 2011');
  s += T(28, 42, 'Gần chín thế kỷ thi cử, ba thế kỷ khắc bia', { s: 21, w: 700 });
  s += lines(28, 66, ['Khoảng cách giữa các mốc không theo tỷ lệ thời gian.'], { s: 13.2, c: SL }, 18);
  const lx = 112;
  s += L(lx, top - 6, lx, top + (rows.length - 1) * rh + 6, LGREY, { w: 3 });
  rows.forEach(([y, t, c], i) => {
    const yy = top + i * rh;
    s += T(lx - 18, yy + 5, y, { s: 14, w: 700, a: 'end', c });
    s += C(lx, yy, 6.5, c);
    s += T(lx + 20, yy + 5, t, { s: 13.2, c: INK });
  });
  const ly = top + rows.length * rh + 4;
  const leg = [['Lý', S1], ['Lê sơ, Mạc, Lê trung hưng', S2], ['Nguyễn và thời Pháp thuộc', GREY], ['Ngày nay', '#3F6212']];
  let lxp = 28; for (const [n, c] of leg) { s += C(lxp + 6, ly + 6, 6, c) + T(lxp + 18, ly + 11, n, { s: 12.5 }); lxp += 30 + n.length * 7.2; }
  s += lines(28, ly + 40, ['Nguồn: Trung tâm Hoạt động Văn hóa Khoa học Văn Miếu Quốc Tử Giám; hồ sơ đề cử Ký ức Thế giới (2010); Znews (2018);', 'Tuổi Trẻ (2012, 2026); UNESCO, năm ghi danh 2011.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-van-mieu-exam-timeline.svg', s);
}
console.log('ok');
