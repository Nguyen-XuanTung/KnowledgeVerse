// Việt Nam kỳ thú, nhóm 2: Gành Đá Đĩa, bãi cọc Bạch Đằng.
// Run: node scripts/diagram-sources/vietnam/g2-svgs.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, A, TEAL, AMB, INK, SL, MUTE, RED, LRED, LTEAL, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', name); };
const LAVA = '#C2410C', HOT = '#F59E0B', ROCK = '#3F3F46', ROCKL = '#71717A', WATER = '#9CC3D5', MUD = '#A8A091';

// 1. Cột bazan: nguội, co lại, nứt (Lamur và cộng sự 2018; Goehring và cộng sự 2009)
{
  const W = 760, H = 500; let s = head(W, H, 'Vì sao dung nham nguội lại nứt thành cột');
  s += T(24, 36, 'Dung nham nguội đi, co lại và tự chia thành cột', { s: 17, w: 700 });
  s += T(24, 58, 'Ba bước giản lược, không theo tỉ lệ', { s: 12.5, c: SL });
  // panel 1: lava sheet cooling from top
  const p1 = 24; s += R(p1, 76, 228, 290, '#F4F1EA', { rx: 10 });
  s += T(p1 + 12, 100, '1. Lớp dung nham nguội từ mặt', { s: 13, w: 700, c: TEAL });
  s += R(p1 + 20, 170, 188, 130, LAVA, { rx: 4 }) + R(p1 + 20, 170, 188, 36, ROCKL, { rx: 4 });
  for (let i = 0; i < 5; i++) s += A(p1 + 40 + i * 38, 164, p1 + 40 + i * 38, 136, TEAL, 1.6);
  s += T(p1 + 114, 124, 'nhiệt thoát ra không khí, nước', { s: 11, a: 'middle', c: TEAL });
  s += T(p1 + 30, 194, 'lớp ngoài đã rắn', { s: 11, c: '#F4F4F5' });
  s += T(p1 + 30, 254, 'bên trong còn rất nóng', { s: 11, c: '#FFF7ED' });
  s += lines(p1 + 12, 324, ['Dưới khoảng 980 °C bazan đã rắn', 'hẳn, nhưng vẫn tiếp tục nguội', 'và co lại.'], { s: 11.5, c: INK }, 15);
  // panel 2: crack network top view
  const p2 = 266; s += R(p2, 76, 228, 290, '#F4F1EA', { rx: 10 });
  s += T(p2 + 12, 100, '2. Mặt đá nứt thành ô', { s: 13, w: 700, c: TEAL });
  const hex = (cx, cy, r) => { let d = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; d += (k ? ' L ' : 'M ') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); } return d + ' Z'; };
  const r = 22; for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) { const cx = p2 + 52 + col * r * Math.sqrt(3) + (row % 2) * r * Math.sqrt(3) / 2, cy = 140 + row * r * 1.5; s += P(hex(cx, cy, r), '#F4F4F5', { f: ROCKL, w: 2.2 }); }
  s += lines(p2 + 12, 296, ['Khi co lại mà bị kéo căng, đá nứt.', 'Thí nghiệm: vết nứt lớn bắt đầu', 'ở khoảng 890 đến 840 °C, lúc đá', 'đã hoàn toàn rắn.'], { s: 11.5, c: INK }, 15);
  // panel 3: columns grow inward
  const p3 = 508; s += R(p3, 76, 228, 290, '#F4F1EA', { rx: 10 });
  s += T(p3 + 12, 100, '3. Vết nứt tiến dần vào trong', { s: 13, w: 700, c: TEAL });
  for (let i = 0; i < 6; i++) { const x = p3 + 24 + i * 31; s += R(x, 124, 27, 150 - (i % 3) * 18, ROCK, { rx: 2 }); s += R(x, 124 + 150 - (i % 3) * 18, 27, 26 + (i % 3) * 18, LAVA, { rx: 2 }); }
  s += A(p3 + 214, 140, p3 + 214, 258, HOT, 1.8);
  s += lines(p3 + 12, 324, ['Mặt nứt đi theo hướng nguội, nên', 'cột đứng vuông góc với mặt nguội', 'của khối dung nham.'], { s: 11.5, c: INK }, 15);
  // bottom note
  s += R(24, 380, 712, 62, LTEAL, { rx: 10 });
  s += lines(36, 402, ['Bột ngô sệt để khô từ trên xuống cũng nứt thành những cột nhỏ trông rất giống. Năm 2009, Goehring và cộng sự cho thấy cột bột', 'ngô và cột bazan cùng tuân theo một quy luật: khô đi hay nguội đi đều làm vật liệu co lại, và cách nứt giống nhau về toán học.'], { s: 12, c: INK }, 17);
  s += lines(24, 466, ['Nguồn: A. Lamur và cộng sự, Nature Communications 9 (2018) 1432, thí nghiệm với bazan núi lửa Eyjafjallajökull; L. Goehring, L. Mahadevan,', 'S. W. Morris, PNAS 106 (2009) 387-392. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-columnar-cooling.svg', s + tail);
}

// 2. Bãi cọc Bạch Đằng: triều lên, triều xuống (số đo bãi cọc Cao Quỳ 2019)
{
  const W = 760, H = 530; let s = head(W, H, 'Bãi cọc Bạch Đằng: cái bẫy chỉ thủy triều mới mở được');
  s += T(24, 36, 'Cái bẫy chỉ thủy triều mới mở được', { s: 17, w: 700 });
  s += T(24, 58, 'Mặt cắt lòng sông giản lược, không theo tỉ lệ', { s: 12.5, c: SL });
  const panel = (y0, title, water, ship) => {
    let g = R(24, y0, 712, 170, '#F4F1EA', { rx: 10 }) + T(36, y0 + 24, title, { s: 13.5, w: 700, c: TEAL });
    const bed = y0 + 150; g += `<path d="M 40 ${bed} L 720 ${bed} L 720 ${y0 + 166} L 40 ${y0 + 166} Z" fill="${MUD}"/>`;
    g += R(40, water, 680, bed - water, WATER, { rx: 0 });
    for (let i = 0; i < 7; i++) { const x = 300 + i * 46; g += `<path d="M ${x} ${bed + 14} L ${x + 9} ${bed - 64} L ${x + 15} ${bed - 72} L ${x + 15} ${bed + 14} Z" fill="#5B4636"/>`; }
    g += ship; return g;
  };
  // high tide: water above stake tips, ship sails over
  s += panel(72, 'Nước lớn: cọc chìm dưới mặt nước, thuyền đi qua không thấy', 72 + 44, `<path d="M 470 112 L 590 112 L 575 132 L 485 132 Z" fill="${RED}"/>` + L(530, 112, 530, 84, INK, { w: 2 }) + `<path d="M 532 86 L 560 100 L 532 106 Z" fill="#E5E7EB"/>` + A(600, 122, 680, 122, SL, 1.6));
  // low tide: stakes emerge, ships stuck
  s += panel(256, 'Nước ròng: mặt nước hạ xuống, đầu cọc nhô lên giữ chặt thuyền', 256 + 96, `<path d="M 400 330 L 520 330 L 505 352 L 415 352 Z" fill="${RED}"/>` + L(460, 330, 460, 300, INK, { w: 2 }) + `<path d="M 462 302 L 490 316 L 462 322 Z" fill="#E5E7EB"/>` + T(520, 300, 'thuyền mắc cọc, không rút được', { s: 12, w: 700, c: RED }));
  // facts
  s += R(24, 440, 712, 40, LRED, { rx: 10 });
  s += T(36, 465, 'Bãi cọc Cao Quỳ (2019): cọc gỗ lim, đường kính 20 đến 50 cm, cắm sâu 2,5 m, cách nhau 5 đến 7 m, nghiêng 15 đến 20 độ.', { s: 12, c: INK });
  s += lines(24, 496, ['Nguồn: VnExpress International, 20/12/2019, theo Viện Khảo cổ học; Archaeology 62(4), 2009.', 'Hình dáng cọc và thuyền vẽ minh họa. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-bachdang-stake.svg', s + tail);
}
