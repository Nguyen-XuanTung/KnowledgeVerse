// st-164: mười chín nhịp dầm hẫng của cầu Long Biên (cầu Paul Doumer).
// Run: node scripts/diagram-sources/vietnam/st-164-longbien-spans.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, P, A, TEAL, AMB, INK, SL, LTEAL, LAMB, SRC } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', OUT + name); };
const WATER = '#9CC3D5', STONE = '#9A938A', STEEL = '#3F5563';

{
  const W = 760, H = 610; let s = head(W, H, 'Cầu Long Biên: 19 nhịp, trong đó 8 nhịp ghép từ hai cánh hẫng và một dầm treo');
  s += T(24, 36, 'Mười chín nhịp, nhưng chỉ có ba loại nhịp', { s: 17, w: 700 });
  s += T(24, 58, 'Sơ đồ giản lược: chiều ngang theo tỉ lệ, chiều cao phóng đại. Số đo theo Tim Doling và VTC News.', { s: 12.5, c: SL });

  // full elevation
  const spans = [78.7]; for (let i = 0; i < 17; i++) spans.push(i % 2 === 0 ? 75 : 106.2); spans.push(78.7);
  const total = spans.reduce((a, b) => a + b, 0); // 1682.0
  const x0 = 30, k = 700 / total, deck = 168;
  s += R(24, 72, 712, 150, '#F4F1EA', { rx: 10 });
  s += P(`M ${x0 + 60} ${deck + 22} Q ${x0 + 350} ${deck + 34} ${x0 + 640} ${deck + 22} L ${x0 + 640} ${deck + 40} L ${x0 + 60} ${deck + 40} Z`, WATER, { f: WATER, w: 0 });
  let x = x0; const piers = [x0];
  spans.forEach((len) => { x += len * k; piers.push(x); });
  // truss outline: high over piers, low over the suspended spans
  let top = `M ${x0} ${deck - 10}`; let xx = x0;
  spans.forEach((len, i) => {
    const a = xx, b = xx + len * k;
    if (len === 75) top += ` L ${a} ${deck - 40} L ${(a + b) / 2} ${deck - 24} L ${b} ${deck - 40}`;
    else if (len > 100) { const arm = 27.5 * k; top += ` L ${a + arm} ${deck - 14} L ${b - arm} ${deck - 14} L ${b} ${deck - 40}`; }
    else top += i === 0 ? ` L ${b} ${deck - 14}` : ` L ${a} ${deck - 14} L ${b} ${deck - 10}`;
    xx = b;
  });
  s += P(top + ` L ${x0 + 700} ${deck} L ${x0} ${deck} Z`, STEEL, { f: '#DCE3E8', w: 1.6 });
  s += L(x0, deck, x0 + 700, deck, STEEL, { w: 2.4 });
  piers.forEach((px) => { s += R(px - 2.5, deck, 5, 30, STONE, { rx: 1 }); });
  s += T(x0, 92, 'Toàn cầu: 2 nhịp đầu 78,7 m, 9 nhịp 75 m và 8 nhịp 106,2 m xen kẽ; 20 trụ đá', { s: 12, c: INK, w: 700 });
  s += T(x0, 110, 'Cộng lại khoảng 1.682 m, gần đúng con số 1.680 m mà Alfred Cunningham ghi năm 1902', { s: 12, c: SL });
  s += T(x0 + 350, 214, 'sông Hồng', { s: 11, c: '#2B6A84', a: 'middle', i: true });
  s += T(x0, 214, 'phía Hà Nội', { s: 11, c: SL }) + T(x0 + 700, 214, 'phía Gia Lâm', { s: 11, c: SL, a: 'end' });

  // zoom on one module
  s += R(24, 234, 712, 262, LTEAL, { rx: 10 });
  s += T(36, 258, 'Phóng to một đoạn: nhịp 75 m mọc thêm hai cánh hẫng', { s: 13.5, w: 700, c: TEAL });
  const zy = 404, z0 = 60, zk = 640 / (27.5 + 75 + 27.5 + 51.2 + 27.5 + 75 * 0.25);
  const X = (m) => z0 + m * zk;
  // pier A at 27.5, pier B at 102.5; arm right to 130; suspended to 181.2; arm of next to 208.7 with pier C at 208.7
  const pA = X(27.5), pB = X(102.5), armEnd = X(130), susEnd = X(181.2), pC = X(208.7);
  s += P(`M ${X(0)} ${zy - 22} L ${pA} ${zy - 70} L ${(pA + pB) / 2} ${zy - 44} L ${pB} ${zy - 70} L ${armEnd} ${zy - 22} L ${armEnd} ${zy} L ${X(0)} ${zy} Z`, TEAL, { f: '#BFDCE0', w: 2 });
  s += P(`M ${armEnd + 3} ${zy - 20} L ${susEnd - 3} ${zy - 20} L ${susEnd - 3} ${zy} L ${armEnd + 3} ${zy} Z`, AMB, { f: '#F7D9B0', w: 2 });
  s += P(`M ${susEnd} ${zy - 22} L ${pC} ${zy - 70} L ${X(208.7 + 75 * 0.25)} ${zy - 58} L ${X(208.7 + 75 * 0.25)} ${zy} L ${susEnd} ${zy} Z`, TEAL, { f: '#BFDCE0', w: 2 });
  [pA, pB, pC].forEach((px) => { s += R(px - 7, zy, 14, 44, STONE, { rx: 2 }); });
  const tick = (a, b, y, c) => L(a, y, b, y, c, { w: 1.3 }) + L(a, y - 5, a, y + 5, c, { w: 1.3 }) + L(b, y - 5, b, y + 5, c, { w: 1.3 });
  const dim = (a, b, y, label, c) => tick(a, b, y, c) + T((a + b) / 2, y - 6, label, { s: 11.5, a: 'middle', c, w: 700 });
  const dim2 = (a, b, y, l1, l2, c) => tick(a, b, y, c) + T((a + b) / 2, y + 16, l1, { s: 11, a: 'middle', c, w: 700 }) + T((a + b) / 2, y + 30, l2, { s: 11, a: 'middle', c, w: 700 });
  s += dim(pA, pB, zy - 84, 'nhịp neo 75 m', TEAL);
  s += dim2(pB, armEnd, zy + 14, 'cánh hẫng', '27,5 m', TEAL);
  s += dim2(armEnd, susEnd, zy + 14, 'dầm treo', '51,2 m', AMB);
  s += dim2(susEnd, pC, zy + 14, 'cánh hẫng', '27,5 m', TEAL);
  s += dim(pB, pC, zy + 76, '27,5 + 51,2 + 27,5 = 106,2 m giữa hai trụ', INK);
  s += lines(36, 280, ['Như hai người đứng hai bên một con mương cùng chìa tay ra, rồi gác một tấm ván ngắn lên hai bàn tay:', 'tấm ván là dầm treo, hai cánh tay là cánh hẫng, còn phần thân người neo xuống đất là nhịp neo.'], { s: 12, c: INK }, 16);

  // foundations note
  s += R(24, 506, 712, 56, LAMB, { rx: 10 });
  s += lines(36, 528, ['Theo Cunningham (1902): trụ bằng đá vôi xám của Bắc Kỳ, cao 14 m, đặt trên cọc ống kim loại sâu 30 m đổ đầy xi măng;', 'toàn cầu dùng 5.000 tấn thép. Phần đường đắp dẫn lên cầu đã lún ba lần, tổng cộng 3 m.'], { s: 12, c: INK }, 17);
  s += lines(24, 582, ['Nguồn: T. Doling, Historic Vietnam, 2014; VTC News (đăng lại trên CafeF); A. Cunningham, The French in Tonkin and South China,', '1902, tr. 111-112. KnowledgeVerse.'], SRC, 14);
  out('vn-diag-longbien-spans.svg', s + tail);
}
