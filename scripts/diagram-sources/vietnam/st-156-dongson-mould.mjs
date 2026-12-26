// st-156: khuôn đúc trống đồng theo các mảnh khuôn Luy Lâu (Trương Đắc Chiến, Vietnam Social Sciences 3/2022)
// Run: node scripts/diagram-sources/vietnam/st-156-dongson-mould.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, C, TEAL, AMB, INK, SL, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';

const EARTH = '#B08D57', FINE = '#E7D7B8', CORE = '#CDBFA6', BRONZE = '#B45309', SPACER = '#6B4F2A';
const W = 760, H = 560;
let s = head(W, H, 'Khuôn đúc trống đồng theo các mảnh khuôn tìm thấy ở Luy Lâu');
s += T(24, 36, 'Chiếc khuôn trống mà các mảnh vỡ ở Luy Lâu cho thấy', { s: 17, w: 700 });
s += T(24, 58, 'Mặt cắt giản lược, không theo tỉ lệ. Theo mô tả các mảnh khuôn khai quật năm 2014 và 2015', { s: 12.5, c: SL });

// drawing panel
s += R(24, 74, 440, 410, '#F4F1EA', { rx: 10 });
const ax = 244;
// drum outer profile, right half from top edge down to foot
const right = [[120, 170], [127, 186], [129, 210], [119, 236], [101, 256], [101, 340], [113, 380], [131, 420]];
const pt = (p, sgn) => `${ax + sgn * p[0]} ${p[1]}`;
const left = [...right].reverse();
const D = `M ${pt(left[0], -1)} ` + left.slice(1).map((p) => `L ${pt(p, -1)}`).join(' ') + ' ' + right.map((p) => `L ${pt(p, 1)}`).join(' ');
// 1. outer mould block (coarse layer) with husk dots
s += `<rect x="${ax - 172}" y="132" width="344" height="294" rx="18" fill="${EARTH}"/>`;
for (let i = 0; i < 70; i++) {
  const x = ax - 164 + ((i * 53) % 328), y = 140 + ((i * 37) % 278);
  s += `<rect x="${x}" y="${y}" width="5" height="1.6" rx="0.8" fill="#8A6A3B" transform="rotate(${(i * 29) % 180} ${x} ${y})"/>`;
}
// 2. fine clay inner layer along the drum surface
s += P(D, FINE, { w: 26 });
// 3. core fills the inside of the drum
s += `<path d="${D} Z" fill="${CORE}"/>`;
// 4. bronze wall
s += P(D, BRONZE, { w: 6 });
// seams between outer mould pieces (tympanum / mantle / barrel / foot)
s += L(ax - 172, 162, ax + 172, 162, '#FAF9F6', { w: 1.6, d: '6 4' });
s += L(ax - 172, 248, ax - 112, 248, '#FAF9F6', { w: 1.6, d: '6 4' }) + L(ax + 112, 248, ax + 172, 248, '#FAF9F6', { w: 1.6, d: '6 4' });
s += L(ax - 172, 350, ax - 112, 350, '#FAF9F6', { w: 1.6, d: '6 4' }) + L(ax + 112, 350, ax + 172, 350, '#FAF9F6', { w: 1.6, d: '6 4' });
// 5. ceramic spacers across the bronze gap
for (const [x, y] of [[ax + 101, 298], [ax - 101, 298], [ax + 125, 214], [ax - 125, 214], [ax + 120, 392], [ax - 120, 392]]) s += `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="1.5" fill="${SPACER}"/>`;
// 6. sprue at the centre of the tympanum
s += `<path d="M ${ax - 18} 96 L ${ax - 5} 170 L ${ax + 5} 170 L ${ax + 18} 96 Z" fill="${BRONZE}"/>`;
s += `<path d="M ${ax - 8} 168 L ${ax + 8} 168 L ${ax} 178 Z" fill="${BRONZE}"/>`;
// labels with leader lines
const lab = (x1, y1, x2, y2, tx, ty, arr, o = {}) => L(x1, y1, x2, y2, INK, { w: 1 }) + lines(tx, ty, arr, { s: 11.5, c: INK, a: o.a }, 14);
s += lab(ax + 14, 102, ax + 28, 96, ax + 32, 92, ['Miệng rót ở tâm ngôi sao', '(nhận định của nhóm nghiên cứu)']);
const sw = (x, y, c, txt) => `<rect x="${x}" y="${y - 10}" width="14" height="12" rx="2" fill="${c}"/>` + T(x + 20, y, txt, { s: 11.5, c: INK });
s += sw(40, 450, BRONZE, 'đồng rót vào khe') + sw(180, 450, FINE, 'lớp mịn, mang hoa văn khắc hoặc in');
s += sw(40, 472, EARTH, 'lớp thô trộn trấu') + sw(180, 472, CORE, 'lõi đất') + sw(262, 472, SPACER, 'miếng chêm đất nung');
s += lines(40, 102, ['Nét đứt: chỗ ghép', 'các mảnh khuôn ngoài'], { s: 11, c: SL }, 13);

// right panel: what the fragments show
const bx = 478, bw = 258;
s += R(bx, 74, bw, 92, LAMB, { rx: 10 });
s += T(bx + 12, 96, '923 mảnh khuôn', { s: 13.5, w: 700, c: AMB });
s += lines(bx + 12, 116, ['83 mảnh khuôn ngoài, 230 mảnh lõi,', '610 mảnh chưa rõ thuộc phần nào.', 'Có cả mặt, tang, thân và chân trống.'], { s: 12, c: INK }, 16);
s += R(bx, 176, bw, 108, LTEAL, { rx: 10 });
s += T(bx + 12, 198, 'Khuôn hai lớp', { s: 13.5, w: 700, c: TEAL });
s += lines(bx + 12, 218, ['Trong: đất sét mịn. Ngoài: đất trộn', 'trấu hoặc bã thực vật, phủ lớp láng.', 'Sấy hay nung tối đa khoảng 500 °C', '(ước đoán bằng mắt thường).'], { s: 12, c: INK }, 16);
s += R(bx, 294, bw, 92, LTEAL, { rx: 10 });
s += T(bx + 12, 316, 'Hoa văn nằm trên khuôn', { s: 13.5, w: 700, c: TEAL });
s += lines(bx + 12, 336, ['Khắc hoặc in thẳng vào mặt trong', 'khuôn ngoài, không làm trên mẫu sáp.', 'Hình người lông chim được in.'], { s: 12, c: INK }, 16);
s += R(bx, 396, bw, 88, LAMB, { rx: 10 });
s += T(bx + 12, 418, 'Niên đại', { s: 13.5, w: 700, c: AMB });
s += lines(bx + 12, 438, ['Thế kỷ III đến VI, theo gạch ngói', 'và gốm cùng lớp đất. Hai mẫu', 'carbon phóng xạ cho kết quả lệch nhau.'], { s: 12, c: INK }, 16);

s += R(24, 494, 712, 30, '#EEF1F4', { rx: 8 });
s += T(36, 514, 'Hướng đặt khuôn khi rót không được mô tả trong nguồn; hình vẽ đặt mặt trống lên trên để thấy miệng rót.', { s: 11.8, c: INK });
s += T(24, 545, 'Nguồn: Trương Đắc Chiến, Vietnam Social Sciences số 3 (209), 2022, tr. 31-50. KnowledgeVerse.', SRC);
writeFileSync(OUT + 'vn-diag-dongson-mould.svg', s + tail);
console.log('wrote vn-diag-dongson-mould.svg');
