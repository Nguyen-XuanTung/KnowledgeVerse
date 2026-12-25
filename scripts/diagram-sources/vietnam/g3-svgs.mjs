// Việt Nam kỳ thú, nhóm 3: thành Cổ Loa, đường sắt răng cưa Tháp Chàm - Đà Lạt.
// Run: node scripts/diagram-sources/vietnam/g3-svgs.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, A, C, TEAL, AMB, INK, SL, MUTE, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', name); };
const EARTH = '#B08D57', EARTH2 = '#C9A86A', RAM = '#8A6A3B', LATE = '#D8C3A0', TILE = '#9A3412', WATER = '#9CC3D5';

// 1. Cổ Loa: ba vòng thành và mặt cắt thành giữa (Hilgers, Archaeology 7-8/2016; Kim, Lại Văn Tới, Trịnh Hoàng Hiệp, Antiquity 2010)
{
  const W = 760, H = 540; let s = head(W, H, 'Cổ Loa: ba vòng thành và các lớp đất của thành giữa');
  s += T(24, 36, 'Ba vòng thành đất và ba giai đoạn đắp', { s: 17, w: 700 });
  s += T(24, 58, 'Hình giản lược, không theo tỉ lệ. Số đo theo bài của Lauren Hilgers về nghiên cứu của Nam C. Kim', { s: 12.5, c: SL });
  // left: three circuits, top view
  s += R(24, 74, 300, 380, '#F4F1EA', { rx: 10 });
  s += T(36, 98, 'Nhìn từ trên xuống', { s: 13, w: 700, c: TEAL });
  const cx = 174, cy = 262;
  s += P(`M ${cx - 128} ${cy - 40} C ${cx - 140} ${cy - 130}, ${cx + 40} ${cy - 160}, ${cx + 120} ${cy - 110} C ${cx + 160} ${cy - 60}, ${cx + 150} ${cy + 90}, ${cx + 70} ${cy + 130} C ${cx - 10} ${cy + 165}, ${cx - 130} ${cy + 120}, ${cx - 128} ${cy - 40} Z`, EARTH2, { w: 7 });
  s += P(`M ${cx - 80} ${cy - 30} C ${cx - 90} ${cy - 95}, ${cx + 20} ${cy - 110}, ${cx + 78} ${cy - 70} C ${cx + 105} ${cy - 30}, ${cx + 96} ${cy + 55}, ${cx + 40} ${cy + 80} C ${cx - 20} ${cy + 104}, ${cx - 84} ${cy + 60}, ${cx - 80} ${cy - 30} Z`, RAM, { w: 9 });
  s += `<rect x="${cx - 34}" y="${cy - 32}" width="68" height="58" rx="3" fill="none" stroke="${EARTH}" stroke-width="6"/>`;
  s += T(cx, cy + 4, 'thành nội', { s: 11, a: 'middle', c: INK });
  s += T(cx, cy - 62, 'thành giữa', { s: 11, a: 'middle', c: RAM, w: 700 });
  s += T(cx, cy + 122, 'thành ngoài', { s: 11, a: 'middle', c: EARTH, w: 700 });
  s += lines(36, 420, ['Diện tích trong thành ngoài: khoảng', '500 đến 600 ha, tùy cách ước tính.'], { s: 11.5, c: INK }, 15);
  // middle: numbers
  s += R(336, 74, 400, 120, LAMB, { rx: 10 });
  s += T(348, 98, 'Ba vòng thành hôm nay', { s: 13, w: 700, c: AMB });
  s += lines(348, 120, [
    'Thành nội: gần hình chữ nhật, dài hơn 1,6 km một chút.',
    'Thành giữa: dài khoảng 6,4 km, cao khoảng 9 m.',
    'Thành ngoài: chu vi khoảng 8 km, nay chỉ cao 3 đến 3,7 m.',
    'Đổi từ dặm và foot trong bài gốc, làm tròn.'], { s: 12, c: INK }, 17);
  // right: cross-section of the middle wall
  s += R(336, 206, 400, 248, '#F4F1EA', { rx: 10 });
  s += T(348, 230, 'Mặt cắt thành giữa, gần cổng bắc', { s: 13, w: 700, c: TEAL });
  const base = 420, x0 = 370;
  s += P(`M ${x0} ${base} L ${x0 + 40} ${base - 56} L ${x0 + 150} ${base - 56} L ${x0 + 190} ${base} Z`, EARTH, { f: EARTH, w: 1 });
  s += P(`M ${x0 + 40} ${base - 56} L ${x0 + 58} ${base - 96} L ${x0 + 132} ${base - 96} L ${x0 + 150} ${base - 56} Z`, RAM, { f: RAM, w: 1 });
  s += P(`M ${x0 + 58} ${base - 96} L ${x0 + 70} ${base - 120} L ${x0 + 120} ${base - 120} L ${x0 + 132} ${base - 96} Z`, LATE, { f: LATE, w: 1 });
  for (let i = 0; i < 6; i++) s += R(x0 + 66 + i * 11, base - 106, 7, 4, TILE, { rx: 1 });
  // V ditch
  s += P(`M ${x0 + 196} ${base} L ${x0 + 214} ${base + 22} L ${x0 + 232} ${base} Z`, SL, { f: WATER, w: 1.2 });
  s += L(x0 - 14, base, x0 + 250, base, SL, { w: 1.2 });
  s += T(x0 + 214, base + 32, 'hào chữ V', { s: 10.5, a: 'middle', c: SL });
  const lab = (y, t1, t2) => lines(x0 + 200, y, [t1, t2], { s: 11, c: INK }, 14);
  s += L(x0 + 128, base - 112, x0 + 196, base - 150, SL, { w: 1 }) + lab(base - 156, 'Muộn: thế kỷ 15 đến 16,', 'có lẽ là lần tu bổ sau này');
  s += L(x0 + 120, base - 76, x0 + 196, base - 100, SL, { w: 1 }) + lab(base - 106, 'Giữa: 300 đến 100 TCN, có', 'đất nện; lớp trên chứa ngói');
  s += L(x0 + 140, base - 26, x0 + 196, base - 48, SL, { w: 1 }) + lab(base - 54, 'Sớm: thế kỷ 4 TCN, đất', 'đắp, lẫn đất mặt ruộng lúa');
  s += R(24, 466, 712, 34, LTEAL, { rx: 8 });
  s += T(36, 488, 'Lớp sớm nhất đắp vào thế kỷ 4 TCN, sớm hơn cuộc chinh phục của nhà Hán năm 111 TCN gần hai thế kỷ trở lên (carbon phóng xạ).', { s: 12, c: INK });
  s += lines(24, 518, ['Nguồn: L. Hilgers, "Vietnam\'s First City", Archaeology, tháng 7-8/2016, tr. 48-53;', 'N. C. Kim, Lại Văn Tới, Trịnh Hoàng Hiệp, Antiquity 84 (2010) 1011-1027. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-coloa-walls.svg', s + tail);
}

// 2. Đường sắt răng cưa Tháp Chàm - Đà Lạt (Tim Doling, Historic Vietnam 2013; swissinfo 2010)
{
  const W = 760, H = 520; let s = head(W, H, 'Đường sắt Tháp Chàm - Đà Lạt leo dốc bằng thanh răng');
  s += T(24, 36, '84 km, leo từ 186 m lên 1.550 m trên đoạn cuối', { s: 17, w: 700 });
  s += T(24, 58, 'Hình giản lược. Nguồn chỉ cho độ cao hai đầu đoạn cuối, nên đường dốc vẽ thẳng', { s: 12.5, c: SL });
  // profile
  const gx = 70, gy = 100, gw = 420, gh = 250; // x: 0..84 km, y: 0..1700 m
  const X = (km) => gx + (km / 84) * gw, Y = (m) => gy + gh - (m / 1700) * gh;
  s += R(24, 74, 490, 320, '#F4F1EA', { rx: 10 });
  for (const m of [0, 500, 1000, 1500]) { s += L(gx, Y(m), gx + gw, Y(m), '#E2E0D8', { w: 1 }); s += T(gx - 8, Y(m) + 4, m.toLocaleString('vi-VN') + ' m', { s: 10.5, a: 'end', c: SL }); }
  s += L(gx, gy + gh, gx + gw, gy + gh, SL, { w: 1.4 });
  for (const km of [0, 40, 84]) s += T(X(km), gy + gh + 18, km + ' km', { s: 10.5, a: 'middle', c: SL });
  s += P(`M ${X(0)} ${Y(60)} L ${X(40)} ${Y(186)}`, MUTE, { w: 3, d: '6 5' });
  s += P(`M ${X(40)} ${Y(186)} L ${X(84)} ${Y(1550)}`, AMB, { w: 4 });
  s += C(X(40), Y(186), 5, AMB) + C(X(84), Y(1550), 5, AMB);
  s += T(X(0) + 4, Y(60) - 16, 'Tháp Chàm', { s: 12, w: 700, c: INK });
  s += T(X(40) + 8, Y(186) + 22, 'Krông Pha, 186 m', { s: 12, w: 700, c: INK });
  s += T(X(84) - 6, Y(1550) - 12, 'Đà Lạt, 1.550 m', { s: 12, w: 700, c: INK, a: 'end' });
  s += lines(X(2), Y(560), ['40 km đầu: khởi công 1903,', 'khánh thành 1919.', 'Độ cao Tháp Chàm không', 'có trong nguồn.'], { s: 11, c: SL }, 14);
  s += lines(X(26), Y(1520), ['44 km cuối: khởi công', '20/3/1923, xong 1932.', 'Dốc nhất 120 m trên 1 km.'], { s: 11, c: AMB, w: 700 }, 14);
  // rack inset
  s += R(526, 74, 210, 320, LTEAL, { rx: 10 });
  s += T(538, 98, 'Thanh răng làm gì?', { s: 13, w: 700, c: TEAL });
  const rx0 = 546, ry = 232;
  s += R(rx0, ry, 170, 10, '#475569', { rx: 2 });
  for (let i = 0; i < 12; i++) s += P(`M ${rx0 + 4 + i * 14} ${ry} L ${rx0 + 8 + i * 14} ${ry - 10} L ${rx0 + 14 + i * 14} ${ry - 10} L ${rx0 + 18 + i * 14} ${ry} Z`, '#475569', { f: '#475569', w: 1 });
  const gcx = 631, gcy = ry - 38, gr = 28;
  let d = ''; for (let k = 0; k < 16; k++) { const a0 = (k / 16) * Math.PI * 2, a1 = a0 + Math.PI / 16; const r1 = k % 1 === 0 ? gr + 6 : gr; d += `${k ? 'L' : 'M'} ${(gcx + gr * Math.cos(a0)).toFixed(1)} ${(gcy + gr * Math.sin(a0)).toFixed(1)} L ${(gcx + r1 * Math.cos(a0 + 0.05)).toFixed(1)} ${(gcy + r1 * Math.sin(a0 + 0.05)).toFixed(1)} L ${(gcx + r1 * Math.cos(a1 - 0.05)).toFixed(1)} ${(gcy + r1 * Math.sin(a1 - 0.05)).toFixed(1)} L ${(gcx + gr * Math.cos(a1)).toFixed(1)} ${(gcy + gr * Math.sin(a1)).toFixed(1)} `; }
  s += P(d + 'Z', TEAL, { f: '#FFFFFF', w: 2 }) + C(gcx, gcy, 6, TEAL);
  s += T(gcx, ry + 28, 'thanh răng giữa hai ray', { s: 11, a: 'middle', c: SL });
  s += T(gcx, gcy - 40, 'bánh răng của đầu máy', { s: 11, a: 'middle', c: TEAL });
  s += lines(538, 290, ['Bánh xe thép trên ray thép', 'dễ trượt khi dốc gắt. Bánh', 'răng ăn vào thanh răng nên', 'đầu máy kéo được đoàn tàu', 'lên dốc 12 phần trăm.'], { s: 11.5, c: INK }, 15);
  // compare bar
  s += R(24, 406, 712, 64, LAMB, { rx: 10 });
  s += lines(36, 428, ['Dốc 120 m trên 1 km nghĩa là cứ đi 100 m lại lên cao 12 m. Tuyến Furka ở Thụy Sĩ, nơi hai đầu máy 704 và 708 chạy', 'ngày nay, có đoạn dốc 118 m trên 1 km, gần như ngang với đoạn cuối lên Đà Lạt.'], { s: 12, c: INK }, 17);
  s += lines(24, 494, ['Nguồn: T. Doling, "The Langbian Cog Railway", Historic Vietnam, 11/12/2013; "Furka steam railway line reopens to fanfare", swissinfo.ch, 12/8/2010.', 'KnowledgeVerse.'], SRC, 14);
  out('vn-diag-dalat-rack.svg', s + tail);
}
