// st-159: ba bước hình thành một đường hầm dung nham (NPS, Lava Caves/Tubes; NPS Hawaiʻi Volcanoes, Lava Tubes; VnExpress International 27/3/2019)
// Run: node scripts/diagram-sources/vietnam/st-159-lava-tube.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, A, TEAL, AMB, INK, SL, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', OUT + name); };
const ROCK = '#5B5F66', OLD = '#8C8577', LAVA = '#E8590C', LAVA2 = '#F59F00', AIR = '#E9F2F7';

const W = 760, H = 482;
let s = head(W, H, 'Ba bước hình thành một đường hầm dung nham');
s += T(24, 36, 'Đường hầm dung nham hình thành thế nào?', { s: 17, w: 700 });
s += T(24, 58, 'Mặt cắt ngang một dòng dung nham. Sơ đồ giản lược, không theo tỉ lệ', { s: 12.5, c: SL });

const pw = 228, ph = 250, py = 76;
const panels = [
  { x: 24, n: '1', t: 'Mặt trên nguội trước' },
  { x: 266, n: '2', t: 'Mái đá khép kín' },
  { x: 508, n: '3', t: 'Dung nham rút đi' },
];
for (const p of panels) {
  s += R(p.x, py, pw, ph, '#F4F1EA', { rx: 10 });
  s += T(p.x + 12, py + 24, `${p.n}. ${p.t}`, { s: 13.5, w: 700, c: TEAL });
  // sky band
  s += R(p.x + 10, py + 36, pw - 20, 70, AIR, { rx: 6 });
  // old ground on both sides of a channel
  const gx = p.x + 10, gw = pw - 20, top = py + 106, bot = py + 220;
  const cx = p.x + pw / 2;
  s += P(`M ${gx} ${top} L ${cx - 62} ${top} Q ${cx - 70} ${bot - 20} ${cx} ${bot - 14} Q ${cx + 70} ${bot - 20} ${cx + 62} ${top} L ${gx + gw} ${top} L ${gx + gw} ${bot} L ${gx} ${bot} Z`, OLD, { f: OLD, w: 1 });
  p.cx = cx; p.top = top; p.bot = bot;
}
// panel 1: open channel of lava, thin dark crust forming at the surface edges
{
  const { cx, top, bot } = panels[0];
  s += P(`M ${cx - 62} ${top} Q ${cx - 70} ${bot - 20} ${cx} ${bot - 14} Q ${cx + 70} ${bot - 20} ${cx + 62} ${top} Z`, LAVA, { f: LAVA, w: 1 });
  s += P(`M ${cx - 62} ${top} L ${cx - 30} ${top - 2} L ${cx - 30} ${top + 6} L ${cx - 60} ${top + 7} Z`, ROCK, { f: ROCK, w: 1 });
  s += P(`M ${cx + 62} ${top} L ${cx + 30} ${top - 2} L ${cx + 30} ${top + 6} L ${cx + 60} ${top + 7} Z`, ROCK, { f: ROCK, w: 1 });
  s += A(cx, top - 44, cx, top - 10, SL, 2);
  s += T(cx, top - 50, 'không khí làm nguội mặt trên', { s: 11, a: 'middle', c: SL });
  s += T(cx, top + 48, 'dung nham lỏng', { s: 11.5, a: 'middle', c: '#FFFFFF', w: 700 });
}
// panel 2: crust bridges over, lava flows inside
{
  const { cx, top, bot } = panels[1];
  s += P(`M ${cx - 62} ${top} Q ${cx - 70} ${bot - 20} ${cx} ${bot - 14} Q ${cx + 70} ${bot - 20} ${cx + 62} ${top} Z`, LAVA, { f: LAVA, w: 1 });
  s += P(`M ${cx - 66} ${top - 4} Q ${cx} ${top - 26} ${cx + 66} ${top - 4} L ${cx + 62} ${top + 12} Q ${cx} ${top - 6} ${cx - 62} ${top + 12} Z`, ROCK, { f: ROCK, w: 1 });
  s += T(cx, top - 34, 'mái đá dày dần', { s: 11, a: 'middle', c: INK, w: 700 });
  s += lines(cx, top + 40, ['dung nham hơn', '1.000 °C vẫn chảy'], { s: 11.5, a: 'middle', c: '#FFFFFF', w: 700 }, 15);
}
// panel 3: tube drained, empty tunnel
{
  const { cx, top, bot } = panels[2];
  s += P(`M ${cx - 62} ${top} Q ${cx - 70} ${bot - 20} ${cx} ${bot - 14} Q ${cx + 70} ${bot - 20} ${cx + 62} ${top} Z`, '#2B2B2B', { f: '#2B2B2B', w: 1 });
  s += P(`M ${cx - 66} ${top - 4} Q ${cx} ${top - 26} ${cx + 66} ${top - 4} L ${cx + 62} ${top + 12} Q ${cx} ${top - 6} ${cx - 62} ${top + 12} Z`, ROCK, { f: ROCK, w: 1 });
  s += T(cx, top + 46, 'đường hầm rỗng', { s: 11.5, a: 'middle', c: '#FFFFFF', w: 700 });
  s += T(cx, top - 34, 'đợt phun kết thúc', { s: 11, a: 'middle', c: INK, w: 700 });
}
// arrows between panels
s += A(254, 200, 264, 200, AMB, 2.4);
s += A(496, 200, 506, 200, AMB, 2.4);
// legend under panels
const ly = py + ph + 22;
s += R(24, ly - 12, 14, 14, LAVA, { rx: 3 }) + T(44, ly, 'dung nham đang chảy', { s: 11.5, c: INK });
s += R(190, ly - 12, 14, 14, ROCK, { rx: 3 }) + T(210, ly, 'dung nham đã nguội thành đá', { s: 11.5, c: INK });
s += R(410, ly - 12, 14, 14, OLD, { rx: 3 }) + T(430, ly, 'nền đất đá có từ trước', { s: 11.5, c: INK });
// Krông Nô box
s += R(24, ly + 16, 712, 62, LAMB, { rx: 10 });
s += T(36, ly + 40, 'Ở Krông Nô (Đắk Nông cũ)', { s: 13, w: 700, c: AMB });
s += T(36, ly + 62, 'Hang C7 dài 1.066,5 m, cỡ mười sân bóng đá nối nhau; theo Bảo tàng Địa chất Việt Nam và Hội Hang động núi lửa Nhật Bản.', { s: 11.8, c: INK });
s += lines(24, H - 28, ['Nguồn: U.S. National Park Service, Lava Caves/Tubes và Lava Tubes (Hawaiʻi Volcanoes National Park);', 'VnExpress International, 27/3/2019. KnowledgeVerse.'], SRC, 14);
out('vn-diag-lava-tube.svg', s + tail);
