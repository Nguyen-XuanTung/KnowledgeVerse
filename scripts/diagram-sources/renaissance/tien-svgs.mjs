import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED } from './helpers.mjs';

const WOOD = '#E8C994', WOODD = '#B98B4E', WOODL = '#F3E2C2';

// 1. Barter deadlock vs a running account
{
  const W = 760, H = 560; let s = head(W, H, 'Đổi hàng trực tiếp phải khớp đúng người, đúng lúc; ghi nợ ở cửa hàng làng thì không cần');
  s += T(28, 42, 'Đổi hàng phải khớp đúng lúc, ghi nợ thì không', { s: 21, w: 700 });
  s += lines(28, 66, ['Bên trái là ví dụ Adam Smith đưa ra năm 1776. Bên phải là cách Mitchell Innes giải thích năm 1913 về chính ngôi làng', 'Scotland mà Smith nhắc tới, nơi thợ rèn đinh được cho là dùng đinh thay tiền.'], { s: 13.2, c: SL }, 18);
  // left panel
  const lx = 28, ly = 112, lw = 340, lh = 300;
  s += R(lx, ly, lw, lh, '#FFFFFF', { rx: 12, st: '#E2E8F0' });
  s += T(lx + 16, ly + 28, 'Câu chuyện đổi hàng của Smith', { s: 14.5, w: 700, c: S2 });
  const node = (x, y, t, sub, c, bg, w = 124) => R(x - w / 2, y - 24, w, 50, bg, { rx: 10 }) + T(x, y - 4, t, { s: 13.5, w: 700, a: 'middle', c }) + T(x, y + 14, sub, { s: 11.5, a: 'middle', c: SL });
  const bx = lx + lw / 2;
  s += node(bx, ly + 80, 'Người bán thịt', 'thừa thịt', S2, LS2);
  s += node(lx + 80, ly + 200, 'Người nấu bia', 'có bia, muốn thịt', S1, LS1);
  s += node(lx + lw - 80, ly + 200, 'Người làm bánh', 'có bánh, muốn thịt', S1, LS1);
  s += A(lx + 96, ly + 172, bx - 34, ly + 110, S1, 2) + A(lx + lw - 96, ly + 172, bx + 34, ly + 110, S1, 2);
  const X = (x, y) => L(x - 8, y - 8, x + 8, y + 8, RED, { w: 3 }) + L(x - 8, y + 8, x + 8, y - 8, RED, { w: 3 });
  s += X(lx + 118, ly + 138) + X(lx + lw - 118, ly + 138);
  s += lines(lx + 16, ly + 252, ['Người bán thịt đã đủ bánh và bia, nên', 'không muốn đổi. Hai người kia có hàng', 'nhưng không có thứ ông ta cần lúc này.'], { s: 12.3, c: INK }, 16);
  // right panel
  const rx = 392, ry = 112, rw = 340, rh = 300;
  s += R(rx, ry, rw, rh, '#FFFFFF', { rx: 12, st: '#E2E8F0' });
  s += T(rx + 16, ry + 28, 'Cách Innes kể về làng làm đinh', { s: 14.5, w: 700, c: S1 });
  s += node(rx + 68, ry + 80, 'Thợ làm đinh', 'cần sắt, thức ăn', S2, LS2, 112);
  s += node(rx + rw - 68, ry + 80, 'Người buôn', 'bán sắt, mua đinh', S1, LS1, 112);
  s += A(rx + rw - 128, ry + 72, rx + 128, ry + 72, S1, 2) + T(rx + rw / 2, ry + 64, 'sắt, thức ăn', { s: 11, a: 'middle', c: S1 });
  s += A(rx + 128, ry + 92, rx + rw - 128, ry + 92, S2, 2) + T(rx + rw / 2, ry + 108, 'đinh', { s: 11, a: 'middle', c: S2 });
  // ledger
  const gx = rx + 22, gy = ry + 134, gw = rw - 44;
  s += R(gx, gy, gw, 112, '#FBF7EE', { rx: 6, st: '#E6DCC3' });
  s += T(gx + 12, gy + 20, 'Sổ của người buôn, trang của một thợ làm đinh', { s: 11.5, w: 700, c: SL });
  const rows = [['bán sắt, thức ăn', 'ghi nợ', '+ 12'], ['nhận đinh', 'trừ nợ', '− 9'], ['còn nợ', '', '3']];
  rows.forEach(([a, b, c], i) => {
    const y = gy + 44 + i * 22;
    s += T(gx + 12, y, a, { s: 12.3, w: i === 2 ? 700 : 400 }) + T(gx + 170, y, b, { s: 12, c: SL }) + T(gx + gw - 14, y, c, { s: 12.5, a: 'end', w: 700, c: i === 1 ? S2 : INK });
    if (i === 1) s += L(gx + 10, y + 8, gx + gw - 10, y + 8, '#CBD5E1', { w: 1 });
  });
  s += lines(rx + 16, ry + 268, ['Không ai phải mang đinh đi mua bánh: hai', 'bên chỉ cần một cuốn sổ và lòng tin.'], { s: 12.3, c: INK }, 16);
  s += lines(28, 452, ['Con số trong sổ là minh họa, không phải số liệu lịch sử. Innes viết rằng ở làng Scotland đó, người buôn bán sắt và thức ăn', 'cho thợ làm đinh rồi mua lại đinh thành phẩm, và giá trị số đinh được trừ vào khoản nợ.'], { s: 12.3, c: SL }, 17);
  s += lines(28, 508, ['Nguồn: Adam Smith, The Wealth of Nations, quyển I, chương 4 (1776); A. Mitchell Innes, "What is Money?",', 'The Banking Law Journal, tháng 5/1913.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-barter-vs-credit-ledger.svg', s);
}

// 2. How a split tally works
{
  const W = 760, H = 600; let s = head(W, H, 'Que kiểm đếm hoạt động thế nào: khắc khấc, chẻ dọc thành hai nửa, mỗi bên giữ một nửa, ghép lại để đối chiếu');
  s += T(28, 42, 'Một cái que chẻ đôi làm giấy nợ', { s: 21, w: 700 });
  s += lines(28, 66, ['Cách làm que kiểm đếm theo mô tả của Mitchell Innes (1913). Ở Anh, Bộ Tài chính (Exchequer) dùng loại que này', 'để ghi các khoản thu, chi và vay của nhà nước cho tới năm 1826.'], { s: 13.2, c: SL }, 18);
  const step = (n, y, t) => C(40, y, 13, S1) + T(40, y + 5, String(n), { s: 13, w: 700, a: 'middle', c: '#FFFFFF' }) + T(62, y + 5, t, { s: 15, w: 700 });
  // notches: big & small V-cuts on the top edge
  const notches = (x0, y, list) => list.map(([dx, d, w]) => `<path d="M ${x0 + dx - w / 2} ${y} L ${x0 + dx} ${y + d} L ${x0 + dx + w / 2} ${y} Z" fill="#FAF9F6"/>`).join('');
  const NL = [[150, 16, 22], [190, 16, 22], [236, 9, 12], [258, 9, 12], [280, 9, 12], [312, 5, 7], [326, 5, 7]];
  // step 1: whole stick
  let y1 = 118; s += step(1, y1, 'Khắc khấc lên một thanh gỗ');
  const sx = 70, sw = 420, sh = 44, sy = y1 + 22;
  s += R(sx, sy, sw, sh, WOOD, { rx: 4, st: WOODD }) + notches(sx, sy, NL);
  s += P(`M ${sx} ${sy} H ${sx + sw}`, WOODD, { w: 1.2 });
  s += T(sx + 18, sy + 30, 'tên người nợ, ngày', { s: 11.5, c: '#6B4F2A', i: true });
  s += lines(520, sy + 6, ['Kiểu khấc cho biết số tiền.', 'Tên người nợ và ngày ghi ở', 'hai mặt đối diện của que.'], { s: 12.3, c: INK }, 16);
  // step 2: split
  let y2 = 236; s += step(2, y2, 'Chẻ dọc thân que, dừng lại cách đầu que chừng 2,5 cm');
  const tx = 70, ty = y2 + 26;
  // both halves carry the notches; the stock keeps the handle
  s += R(tx, ty, sw, 22, WOOD, { rx: 3, st: WOODD }) + notches(tx, ty, NL.map(([dx, d, w]) => [dx, Math.min(d, 12), w]));
  s += T(tx + 10, ty + 16, 'cán', { s: 11, c: '#6B4F2A', i: true });
  const by = ty + 40;
  s += R(tx + 64, by, sw - 64, 22, WOODL, { rx: 3, st: WOODD }) + notches(tx, by, NL.map(([dx, d, w]) => [dx, Math.min(d, 12), w]));
  s += L(tx + 60, ty - 4, tx + 60, ty + 26, RED, { w: 1.8, d: '4 3' }) + T(tx + 60, by + 38, 'vết cắt ngang chặn đường chẻ', { s: 11, c: RED, a: 'middle' });
  s += T(tx + sw + 8, ty + 16, 'stock', { s: 11.5, w: 700, c: S1 }) + T(tx + sw + 8, by + 16, 'stub', { s: 11.5, w: 700, c: S2 });
  s += lines(548, ty + 8, ['Nửa dài giữ phần cán, gọi là', 'stock. Nửa ngắn gọi là stub.', 'Đường chẻ đi xuyên qua các khấc,', 'nên nửa nào cũng mang đủ khấc.'], { s: 12.3, c: INK }, 16);
  // step 3: each keeps half
  let y3 = 360; s += step(3, y3, 'Mỗi bên giữ một nửa');
  s += box(70, y3 + 20, 300, 74, LS1, 'Người cho nợ giữ nửa dài', S1, ['Đem que này đi đòi nợ, hoặc', 'trả cho một người thứ ba.'], { bs: 12.3 });
  s += box(390, y3 + 20, 342, 74, LS2, 'Người nợ giữ nửa ngắn', S2, ['Là bằng chứng mình nợ bao nhiêu, không', 'ai thêm khấc vào nửa kia mà không lộ.'], { bs: 12.3 });
  // step 4: match
  let y4 = 486; s += step(4, y4, 'Khi thanh toán: ghép hai nửa lại, khấc phải khớp');
  const mx = 70, my = y4 + 16, mw = 300, NL2 = [[110, 10, 16], [138, 10, 16], [172, 7, 10], [188, 7, 10], [204, 7, 10], [226, 4, 6], [236, 4, 6]];
  s += R(mx, my, mw, 14, WOOD, { rx: 2, st: WOODD }) + notches(mx, my, NL2);
  s += R(mx + 44, my + 18, mw - 44, 14, WOODL, { rx: 2, st: WOODD }) + notches(mx, my + 18, NL2);
  s += NL2.map(([dx]) => L(mx + dx, my - 4, mx + dx, my + 36, S1, { w: 1, d: '2 2' })).join('');
  s += lines(mx + mw + 22, my + 12, ['Đặt hai nửa cạnh nhau: khấc phải trùng từng cái,', 'vân gỗ ở chỗ chẻ cũng phải khớp.'], { s: 12.3, c: INK }, 16);
  s += lines(28, 556, ['Hình là minh họa, không theo tỷ lệ; kích cỡ khấc chỉ để dễ nhìn. Nguồn: A. Mitchell Innes, "What is Money?", The Banking Law', 'Journal, tháng 5/1913; năm Exchequer thôi dùng que: Charles Dickens, diễn văn tại Nhà hát Drury Lane, 27/6/1855.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-tally-stick-split.svg', s);
}

// 3. Timeline
{
  const rows = [
    ['khoảng 2000 TCN', 'Ở thương điếm Kültepe, Anatolia, người ta ghi các khoản vay bạc lên bảng đất sét', S1, 'Bảo tàng Metropolitan, hiện vật 66.245.14a'],
    ['khoảng 560 TCN', 'Lydia đúc đồng stater vàng; Herodotus coi người Lydia là người đầu tiên đúc tiền', S2, 'Bảo tàng Metropolitan, 26.59.2; Herodotus, Sử ký, quyển I, 94'],
    ['1776', 'Adam Smith in Của cải của các dân tộc, kể rằng con người đổi hàng trước khi có tiền', S2, 'The Wealth of Nations, quyển I, chương 4'],
    ['1826', 'Bộ Tài chính Anh thôi dùng que kiểm đếm', S1, 'Dickens, diễn văn 27/6/1855'],
    ['16/10/1834', 'Đốt đống que cũ trong lò dưới Thượng viện; cả Nghị viện Anh cháy', RED, 'A. C. Ewald, qua The Victorian Web'],
    ['1903', 'William Furness sống hai tháng trên đảo Yap, ghi lại chuyện đá tiền', S1, 'The Island of Stone Money, 1910'],
    ['1913', 'Mitchell Innes viết "What is Money?": tiền là tín dụng', S1, 'The Banking Law Journal, tháng 5/1913'],
    ['2014', 'Ngân hàng Trung ương Anh: tiền là một loại giấy nợ đặc biệt mà ai cũng tin', S1, 'Quarterly Bulletin 2014 Q1'],
  ];
  const W = 760, top = 112, rh = 54, H = top + rows.length * rh + 74;
  let s = head(W, H, 'Trục thời gian: giấy nợ bằng đất sét, đồng xu, chuyện đổi hàng của Adam Smith, que kiểm đếm và vụ cháy Nghị viện Anh, đá tiền Yap');
  s += T(28, 42, 'Giấy nợ có trước đồng xu', { s: 21, w: 700 });
  s += lines(28, 66, ['Những mốc được nhắc trong bài. Khoảng cách giữa các dòng không theo tỷ lệ thời gian: từ bảng đất sét', 'tới đồng xu Lydia là hơn một nghìn năm.'], { s: 13.2, c: SL }, 18);
  const lx = 168;
  s += L(lx, top - 6, lx, top + rows.length * rh - 24, LGREY, { w: 3 });
  rows.forEach(([d, t, c, src], i) => {
    const y = top + i * rh;
    s += T(lx - 18, y + 14, d, { s: 13, w: 700, a: 'end', c: c === RED ? RED : INK });
    s += C(lx, y + 9, 7, c, { st: '#FFFFFF', sw: 2 });
    s += T(lx + 20, y + 14, t, { s: 13.2, c: INK });
    s += T(lx + 20, y + 32, src, { s: 11.2, c: SL });
  });
  s += lines(28, H - 44, ['Nguồn ghi dưới từng mốc. Niên đại hiện vật theo hồ sơ của Bảo tàng Metropolitan: bảng đất sét khoảng 2000 tới 1800 TCN,', 'đồng stater vàng khoảng 560 tới 546 TCN.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-money-credit-timeline.svg', s);
}
console.log('ok');
