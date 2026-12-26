// Việt Nam kỳ thú, st-158: chiếc phin chiết cà phê bằng trọng lực (Tuổi Trẻ / Phụ Nữ 12/3/2023; Moroney và cộng sự, PLOS ONE 2019).
// Run: node scripts/diagram-sources/vietnam/st-158-phin.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, A, C, TEAL, AMB, INK, SL, MUTE, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', name); };
const STEEL = '#9AA5B1', STEEL2 = '#C7CED6', COFFEE = '#5B3A24', COFFEE2 = '#7A5236', WATER = '#CFE6F0', MILK = '#F3E7CF', BREW = '#3B2416';

{
  const W = 760, H = 560; let s = head(W, H, 'Chiếc phin: trọng lực đẩy nước qua lớp bột nén chặt');
  s += T(24, 36, 'Chiếc phin chỉ có trọng lực', { s: 17, w: 700 });
  s += T(24, 58, 'Mặt cắt giản lược, không theo tỉ lệ. Lượng bột và nước theo cách pha cà phê kiểu Ban Mê', { s: 12.5, c: SL });

  // left panel: cross-section
  s += R(24, 74, 352, 400, '#F4F1EA', { rx: 10 });
  const cx = 170; // centre line of phin
  // lid
  s += P(`M ${cx - 62} 118 Q ${cx} 96 ${cx + 62} 118 Z`, STEEL, { f: STEEL2, w: 1.5 });
  s += R(cx - 8, 92, 16, 8, STEEL, { rx: 3 });
  s += T(cx + 72, 112, 'nắp', { s: 11.5, c: SL });
  // chamber walls
  const top = 124, bot = 296, wl = cx - 56, wr = cx + 56;
  s += L(wl, top, wl + 4, bot, STEEL, { w: 4 }) + L(wr, top, wr - 4, bot, STEEL, { w: 4 });
  // water
  s += P(`M ${wl + 3} 150 L ${wr - 3} 150 L ${wr - 4} 236 L ${wl + 4} 236 Z`, WATER, { f: WATER, w: 0.5 });
  s += lines(cx, 190, ['nước', '95 đến 98 °C'], { s: 11.5, a: 'middle', c: INK }, 15);
  s += L(wr + 2, 170, wr + 30, 160, SL, { w: 1 }) + lines(wr + 34, 150, ['rót 40 ml,', 'chờ 2 đến 3 phút,', 'rồi thêm', '60 đến 70 ml'], { s: 10.5, c: INK }, 13);
  // press disc
  s += R(wl + 6, 236, wr - wl - 12, 6, '#6B7280', { rx: 2 });
  for (let i = 0; i < 7; i++) s += C(wl + 18 + i * 13, 239, 1.6, '#F4F1EA');
  s += R(cx - 3, 216, 6, 20, '#6B7280', { rx: 2 });
  // coffee bed
  s += P(`M ${wl + 4} 242 L ${wr - 4} 242 L ${wr - 4} 292 L ${wl + 4} 292 Z`, COFFEE, { f: COFFEE, w: 0.5 });
  for (let i = 0; i < 60; i++) { const x = wl + 10 + ((i * 37) % 92), y = 248 + ((i * 17) % 40); s += C(x, y, (i % 3) + 1, COFFEE2); }
  // perforated bottom + flange
  s += R(wl, 292, wr - wl, 6, STEEL, { rx: 2 });
  for (let i = 0; i < 9; i++) s += C(wl + 10 + i * 11.5, 295, 1.4, '#F4F1EA');
  s += R(cx - 84, 298, 168, 7, STEEL, { rx: 3 });
  // labels for parts (right side of drawing)
  const lab = (y1, y2, t1, t2) => L(wr + 2, y1, wr + 30, y2, SL, { w: 1 }) + lines(wr + 34, y2 + 4, [t1, t2].filter(Boolean), { s: 11, c: INK }, 14);
  s += lab(238, 232, 'tấm nén', 'giữ lớp bột');
  s += lab(268, 268, '20 đến 25 g bột,', 'nén thật chặt');
  s += lab(295, 302, 'đáy đục lỗ', '');
  // gravity arrow on the left
  s += A(wl - 26, 150, wl - 26, 288, TEAL, 2.6);
  s += lines(36, 206, ['trọng', 'lực'], { s: 11.5, c: TEAL, w: 700 }, 15);
  // glass
  s += P(`M ${cx - 60} 312 L ${cx + 60} 312 L ${cx + 48} 452 L ${cx - 48} 452 Z`, '#94A3B8', { f: '#FFFFFF', w: 1.5 });
  s += P(`M ${cx - 50} 430 L ${cx + 50} 430 L ${cx + 48} 452 L ${cx - 48} 452 Z`, MILK, { f: MILK, w: 0.5 });
  s += P(`M ${cx - 52} 404 L ${cx + 52} 404 L ${cx + 50} 430 L ${cx - 50} 430 Z`, BREW, { f: BREW, w: 0.5 });
  for (const y of [322, 342, 364, 386]) s += C(cx, y, 3, BREW);
  s += lines(cx + 66, 420, ['cà phê nhỏ', 'từng giọt'], { s: 11, c: INK }, 14);
  s += lines(cx + 66, 448, ['sữa đặc (tùy', 'cách uống)'], { s: 11, c: SL }, 14);

  // right column
  s += R(388, 74, 348, 118, LTEAL, { rx: 10 });
  s += T(400, 98, '1. Không bơm, không hơi nén', { s: 13, w: 700, c: TEAL });
  s += lines(400, 120, ['Thứ duy nhất đẩy nước xuống là sức nặng', 'của cột nước nhỏ trong phin. Áp lực ấy', 'nhỏ và gần như cố định.'], { s: 12, c: INK }, 17);

  s += R(388, 202, 348, 128, LAMB, { rx: 10 });
  s += T(400, 226, '2. Bột mịn, nén chặt thì chảy chậm', { s: 13, w: 700, c: AMB });
  s += lines(400, 248, ['Hạt mịn xếp khít, tăng bề mặt cản nước,', 'lối đi hẹp và quanh co. Muốn chảy nhanh', 'như cũ phải có áp lực lớn hơn; phin không', 'có, nên nước đành chảy chậm lại.'], { s: 12, c: INK }, 17);

  s += R(388, 340, 348, 134, '#EEF1F4', { rx: 10 });
  s += T(400, 364, '3. Chậm thì chiết được sâu hơn', { s: 13, w: 700, c: INK });
  // grain inset
  const gx = 430, gy = 420;
  s += P(`M ${gx - 26} ${gy} L ${gx - 14} ${gy - 24} L ${gx + 16} ${gy - 26} L ${gx + 28} ${gy - 4} L ${gx + 12} ${gy + 22} L ${gx - 16} ${gy + 20} Z`, COFFEE, { f: COFFEE2, w: 1.5 });
  s += C(gx + 1, gy - 1, 9, BREW);
  s += C(gx - 34, gy + 22, 3, COFFEE2) + C(gx + 34, gy + 26, 2.5, COFFEE2);
  s += lines(472, 388, ['Chất tan dễ lấy: ở hạt mịn và mặt', 'vỡ của hạt to. Khó lấy: trong tế bào', 'còn nguyên ở lõi hạt. Nước nằm lâu', 'trong lớp bột thì kéo được thêm', 'phần khó lấy.'], { s: 11.5, c: INK }, 15);

  s += R(24, 484, 712, 32, LTEAL, { rx: 8 });
  s += T(36, 505, 'Tỷ lệ kiểu Ban Mê: 20 đến 25 g bột cho 100 đến 110 ml nước, tức khoảng 1 phần bột cho 4 đến 5 phần nước.', { s: 12, c: INK });
  s += lines(24, 536, ['Nguồn: "Cách pha ly cà phê Ban Mê đúng điệu", Phụ Nữ (Tuổi Trẻ Online), 12/3/2023; K. M. Moroney và cộng sự, "Analysing extraction', 'uniformity from porous coffee beds...", PLOS ONE 14(7) (2019) e0219906. Sơ đồ của KnowledgeVerse.'], SRC, 14);
  out('vn-diag-phin.svg', s + tail);
}
