// st-163: hai bước sinh ra sáu thanh tiếng Việt theo Haudricourt (1954).
// Run: node scripts/diagram-sources/vietnam/st-163-tonogenesis.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, A, TEAL, AMB, INK, SL, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', OUT + name); };

{
  const W = 760, H = 640; let s = head(W, H, 'Sáu thanh tiếng Việt sinh ra trong hai bước, theo Haudricourt');
  s += T(24, 36, 'Ba âm cuối thành ba thanh, rồi mỗi thanh tách đôi', { s: 17, w: 700 });
  s += T(24, 58, 'Sơ đồ giản lược theo Haudricourt (1954). Các mốc thế kỷ là ước đoán của ông, không phải số đo.', { s: 12.5, c: SL });

  // column headers
  const c1 = 24, c2 = 236, c3 = 486;
  s += R(c1, 72, 176, 46, '#F4F1EA', { rx: 8 }) + lines(c1 + 10, 90, ['Đầu Công nguyên', 'chưa có thanh'], { s: 12, c: INK, w: 700 }, 16);
  s += R(c2, 72, 214, 46, '#F4F1EA', { rx: 8 }) + lines(c2 + 10, 90, ['Bước 1, khoảng thế kỷ 6', 'âm cuối rụng, để lại 3 thanh'], { s: 12, c: INK, w: 700 }, 16);
  s += R(c3, 72, 250, 46, '#F4F1EA', { rx: 8 }) + lines(c3 + 10, 90, ['Bước 2, khoảng thế kỷ 12', 'phụ âm đầu tách mỗi thanh làm đôi'], { s: 12, c: INK, w: 700 }, 16);

  const groups = [
    { y: 134, hi: '*pa', lo: '*ba', name: 'A: thanh ngang bằng', note: 'âm tiết mở', o1: ['ba', 'ngang'], o2: ['bà', 'huyền'] },
    { y: 232, hi: '*paʔ', lo: '*baʔ', name: 'B: thanh đi lên', note: 'từ âm tắc họng -ʔ', o1: ['bá', 'sắc'], o2: ['bạ', 'nặng'] },
    { y: 330, hi: '*pas > *pah', lo: '*bas > *bah', name: 'C: thanh đi xuống', note: 'từ âm cuối -s, rồi -h', o1: ['bả', 'hỏi'], o2: ['bã', 'ngã'] },
  ];
  for (const g of groups) {
    const y = g.y;
    // column 1: two proto forms
    s += R(c1, y, 176, 34, LTEAL, { rx: 8 }) + T(c1 + 12, y + 22, g.hi, { s: 14, w: 700, c: TEAL });
    s += R(c1, y + 46, 176, 34, LAMB, { rx: 8 }) + T(c1 + 12, y + 68, g.lo, { s: 14, w: 700, c: AMB });
    // column 2: tone category
    s += R(c2, y + 12, 214, 56, '#EEF1F4', { rx: 8, st: '#CBD5E1' });
    s += T(c2 + 12, y + 35, g.name, { s: 13, w: 700, c: INK }) + T(c2 + 12, y + 55, g.note, { s: 12, c: SL });
    s += A(c1 + 180, y + 17, c2 - 6, y + 34, SL, 1.6) + A(c1 + 180, y + 63, c2 - 6, y + 46, SL, 1.6);
    // column 3: split
    s += R(c3, y, 250, 34, LTEAL, { rx: 8 }) + T(c3 + 14, y + 23, g.o1[0], { s: 16, w: 700, c: TEAL }) + T(c3 + 64, y + 22, 'thanh ' + g.o1[1], { s: 13, c: INK });
    s += R(c3, y + 46, 250, 34, LAMB, { rx: 8 }) + T(c3 + 14, y + 69, g.o2[0], { s: 16, w: 700, c: AMB }) + T(c3 + 64, y + 68, 'thanh ' + g.o2[1], { s: 13, c: INK });
    s += A(c2 + 218, y + 34, c3 - 6, y + 17, TEAL, 1.8) + A(c2 + 218, y + 46, c3 - 6, y + 63, AMB, 1.8);
  }

  // legend
  s += R(24, 424, 712, 50, '#F4F1EA', { rx: 8 });
  s += R(36, 436, 14, 12, LTEAL, { rx: 2, st: TEAL }) + T(58, 447, 'Phụ âm đầu vô thanh (p, t, k...): giọng cao hơn, thành ngang, sắc, hỏi.', { s: 12, c: INK });
  s += R(36, 455, 14, 12, LAMB, { rx: 2, st: AMB }) + T(58, 466, 'Phụ âm đầu hữu thanh (b, d, g...): giọng trầm hơn, thành huyền, nặng, ngã.', { s: 12, c: INK });

  // evidence box
  s += R(24, 486, 712, 108, LTEAL, { rx: 10 });
  s += T(36, 508, 'Dấu vết còn thấy khi đặt cạnh các tiếng họ Môn-Khmer (ghi theo từ điển của Shorto)', { s: 13, w: 700, c: TEAL });
  const ev = [
    ['mía (sắc)', 'Lawa ramiʔ, Khmu kəlmèʔ', 'tận cùng bằng -ʔ'],
    ['gạo (nặng)', 'Lawa rakoʔ, Khmu rəŋkóʔ', 'tận cùng bằng -ʔ'],
    ['mũi (ngã)', 'Môn mùh, Bahnar muːh, Khmu muh', 'tận cùng bằng -h'],
    ['rễ (ngã)', 'Môn rɜh, Sre rias, Khmer rɯ̀h, chữ Khmer viết ṛs', 'tận cùng bằng -h, -s'],
  ];
  ev.forEach(([v, mk, f], i) => {
    const y = 530 + i * 17;
    s += T(36, y, v, { s: 12, w: 700, c: INK }) + T(130, y, mk, { s: 12, c: INK }) + T(724, y, f, { s: 12, c: SL, a: 'end' });
  });

  s += lines(24, 614, ['Nguồn: A.-G. Haudricourt, Journal Asiatique 242 (1954), theo bảng của M. Brunelle và J. Kirby, Language and Linguistics', 'Compass 10/4 (2016); H. L. Shorto, A Mon-Khmer Comparative Dictionary, Pacific Linguistics 579 (2006). KnowledgeVerse.'], SRC, 14);
  out('vn-diag-tonogenesis.svg', s + tail);
}
