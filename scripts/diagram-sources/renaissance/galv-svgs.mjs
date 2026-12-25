import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

const IRON = '#475569', BRASS = '#B8860B', FROG = '#9CB37A', FROG_ST = '#5B7340', ZINC = '#94A3B8', SILVER = '#E2E8F0', WET = '#C9A66B';

// a simple frog-leg preparation: spinal stump at top, two legs hanging down
const frog = (x, y, s = 1) => {
  let g = '';
  g += `<ellipse cx="${x}" cy="${y + 10 * s}" rx="${9 * s}" ry="${12 * s}" fill="${FROG}" stroke="${FROG_ST}" stroke-width="1.2"/>`;
  g += P(`M ${x - 5 * s} ${y + 20 * s} Q ${x - 16 * s} ${y + 48 * s} ${x - 10 * s} ${y + 78 * s} L ${x - 18 * s} ${y + 92 * s}`, FROG_ST, { w: 5 * s });
  g += P(`M ${x + 5 * s} ${y + 20 * s} Q ${x + 16 * s} ${y + 48 * s} ${x + 10 * s} ${y + 78 * s} L ${x + 18 * s} ${y + 92 * s}`, FROG_ST, { w: 5 * s });
  return g;
};

// 1. The railing observation and two readings of it
{
  const W = 760, H = 640;
  let s = head(W, H, 'Sơ đồ ba phần. Phần trên: một đoạn lan can sắt; một chân ếch đã mổ treo trên lan can bằng một chiếc móc đồng thau cắm vào tủy sống. Khi Galvani ấn chiếc móc đồng thau chạm vào thanh sắt, chân ếch co giật, cả khi trời quang. Phần giữa trái: cách hiểu của Galvani, điện nằm sẵn trong con vật như trong một chai Leyden nhỏ, kim loại chỉ dẫn nó ra. Phần giữa phải: cách hiểu của Volta, điện sinh ra ở chỗ hai kim loại khác nhau gặp nhau qua chỗ ẩm, chân ếch chỉ là một cái máy đo rất nhạy. Phần dưới: ngày nay biết cả hai đều đúng một phần, dây thần kinh truyền tín hiệu bằng điện, còn hai kim loại khác nhau trong nước muối tạo ra dòng điện.');
  s += T(28, 42, 'Một cái móc đồng thau chạm vào lan can sắt', { s: 21, w: 700 });
  s += T(28, 66, 'Theo phần thứ ba cuốn sách năm 1791 của Galvani. Hình minh họa, không theo tỉ lệ.', { s: 13.2, c: SL });

  // top scene
  s += R(28, 84, 704, 220, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  const ry = 132;
  s += R(60, ry - 6, 640, 10, IRON, { rx: 3 });
  for (let x = 80; x <= 690; x += 44) s += R(x, ry, 6, 112, IRON, { rx: 2 });
  s += R(60, ry + 108, 640, 8, IRON, { rx: 3 });
  s += T(64, ry - 14, 'lan can sắt quanh khu vườn trên cao của nhà Galvani', { s: 12, c: SL });
  // frog A: hanging, hook not pressed
  const fx1 = 250, fy1 = ry + 34;
  s += P(`M ${fx1} ${ry + 4} L ${fx1} ${ry + 18} Q ${fx1} ${ry + 30} ${fx1 - 8} ${ry + 28}`, BRASS, { w: 3 });
  s += P(`M ${fx1} ${ry + 4} Q ${fx1 + 6} ${ry - 8} ${fx1 + 12} ${ry + 2}`, BRASS, { w: 3 });
  s += frog(fx1, fy1, 1);
  s += R(fx1 + 30, ry + 28, 130, 56, '#FFFFFF', { rx: 6, st: '#E2E8F0' }) + lines(fx1 + 38, ry + 46, ['móc đồng thau cắm', 'vào tủy sống, treo', 'lên lan can'], { s: 12, c: INK }, 15);
  s += T(fx1, ry + 146, 'chờ nhiều ngày: gần như nằm yên', { s: 12.4, w: 700, a: 'middle', c: SL });
  // frog B: hook pressed against the iron bar, legs kicked out
  const fx2 = 560, fy2 = ry + 34;
  s += P(`M ${fx2} ${ry + 4} L ${fx2} ${ry + 18} Q ${fx2} ${ry + 30} ${fx2 - 8} ${ry + 28}`, BRASS, { w: 3 });
  s += P(`M ${fx2} ${ry + 4} Q ${fx2 + 6} ${ry - 8} ${fx2 + 12} ${ry + 2}`, BRASS, { w: 3 });
  s += `<ellipse cx="${fx2}" cy="${fy2 + 10}" rx="9" ry="12" fill="${FROG}" stroke="${FROG_ST}" stroke-width="1.2"/>`;
  s += P(`M ${fx2 - 5} ${fy2 + 20} Q ${fx2 - 28} ${fy2 + 36} ${fx2 - 56} ${fy2 + 30} L ${fx2 - 70} ${fy2 + 38}`, FROG_ST, { w: 5 });
  s += P(`M ${fx2 + 5} ${fy2 + 20} Q ${fx2 + 28} ${fy2 + 36} ${fx2 + 56} ${fy2 + 30} L ${fx2 + 70} ${fy2 + 38}`, FROG_ST, { w: 5 });
  s += C(fx2 + 12, ry + 2, 7, 'none', { st: RED, sw: 2 });
  s += A(fx2 + 60, ry - 26, fx2 + 18, ry - 4, RED, 2);
  s += T(fx2 + 64, ry - 28, 'ấn móc chạm vào sắt', { s: 12, w: 700, c: RED });
  s += T(fx2, ry + 146, 'chân ếch co giật, cả khi trời quang', { s: 12.4, w: 700, a: 'middle', c: RED });

  // two readings
  const by = 322, bh = 196;
  s += R(28, by, 344, bh, LAMB, { rx: 10 });
  s += T(44, by + 28, 'Galvani: điện có sẵn trong con vật', { s: 14.5, w: 700, c: AMB });
  s += lines(44, by + 54, ['Cơ và dây thần kinh giữ điện như một chiếc', 'chai Leyden nhỏ. Kim loại chỉ là đường dẫn', 'cho dòng điện ấy thoát ra, và khi nó chạy', 'qua, cơ co lại.', '', 'Ông gọi đó là "điện động vật".'], { s: 12.6, c: INK }, 18);
  s += R(388, by, 344, bh, LTEAL, { rx: 10 });
  s += T(404, by + 28, 'Volta: điện sinh ra ở hai kim loại', { s: 14.5, w: 700, c: TEAL });
  s += lines(404, by + 54, ['Đồng thau và sắt là hai kim loại khác nhau,', 'gặp nhau qua phần thịt ẩm của con ếch. Chính', 'chỗ tiếp xúc ấy tạo ra điện. Chân ếch chỉ là', 'một cái máy đo điện rất nhạy.', '', 'Từ ý ấy, năm 1800 ông xếp chồng ra chiếc pin.'], { s: 12.6, c: INK }, 18);

  // verdict
  const vy = 536;
  s += R(28, vy, 704, 72, '#F1F5F9', { rx: 10, st: '#CBD5E1' });
  s += T(44, vy + 26, 'Ngày nay: cả hai đều đúng một phần', { s: 14, w: 700, c: INK });
  s += lines(44, vy + 48, ['Dây thần kinh và cơ đúng là dùng tín hiệu điện. Còn hai kim loại khác nhau trong chất lỏng có muối thì tạo ra dòng điện.'], { s: 12.4, c: INK }, 17);
  s += T(28, 628, 'Sơ đồ: KnowledgeVerse, theo L. Galvani, De viribus electricitatis in motu musculari (1791), và lá thư của A. Volta năm 1800.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-galvani-railing.svg', s);
}

// 2. Volta's pile, built the way his letter describes
{
  const W = 760, H = 620;
  let s = head(W, H, 'Sơ đồ chiếc pin xếp chồng theo đúng cách Volta tả trong lá thư năm 1800. Bên trái là một cột cao gồm nhiều tầng lặp lại, mỗi tầng có một đĩa bạc, một đĩa kẽm đặt ngay lên trên và một đĩa giấy bồi thấm nước muối, nhỏ hơn đĩa kim loại một chút. Một tầng được vẽ tách ra và phóng to bên cạnh. Bên phải ghi những điều Volta kể: các đĩa kim loại cỡ một inch, có thể dùng đồng xu; đồng hoặc đồng thau dùng được thay bạc, thiếc thay kẽm nhưng kém hơn; nước muối tốt hơn nước thường. Với khoảng 20 cặp, chạm hai tay ướt vào hai đầu cột thì bị giật, lan tới cổ tay, thậm chí tới khuỷu tay. Ghép nhiều cột lại, sức giật có thể bằng rồi hơn cá đuối điện. Ô dưới cùng: theo bảng thế khử chuẩn ngày nay, kẽm âm 0,76 vôn, đồng dương 0,34 vôn, bạc dương 0,80 vôn, nghĩa là kẽm dễ nhường electron hơn đồng và bạc nhiều.');
  s += T(28, 42, 'Chiếc pin đầu tiên: bạc, kẽm, giấy bồi thấm nước muối', { s: 21, w: 700 });
  s += T(28, 66, 'Theo lá thư Volta gửi Hội Hoàng gia Anh, viết ở Como ngày 20/3/1800.', { s: 13.2, c: SL });

  // stack
  const sx = 70, sw = 120, top = 100, layer = 26;
  const n = 12;
  for (let i = 0; i < n; i++) {
    const y = top + i * layer;
    s += R(sx + 6, y, sw - 12, 8, WET, { rx: 2 });
    s += R(sx, y + 8, sw, 8, ZINC, { rx: 2, st: '#64748B' });
    s += R(sx, y + 16, sw, 8, SILVER, { rx: 2, st: '#94A3B8' });
  }
  const base = top + n * layer;
  s += R(sx - 14, base + 2, sw + 28, 12, '#8D7A58', { rx: 3 });
  s += T(sx + sw / 2, base + 34, 'cột cao bao nhiêu tùy nó', { s: 11.6, a: 'middle', c: SL });
  s += T(sx + sw / 2, base + 50, 'còn đứng vững', { s: 11.6, a: 'middle', c: SL });
  // exploded single layer
  const ex = 250, ey = 150, ew = 150;
  s += P(`M ${sx + sw + 6} ${top + 4 * layer} L ${ex - 10} ${ey - 10}`, GREY, { w: 1, d: '3 3' });
  s += P(`M ${sx + sw + 6} ${top + 5 * layer} L ${ex - 10} ${ey + 140}`, GREY, { w: 1, d: '3 3' });
  s += R(ex + 8, ey, ew - 16, 16, WET, { rx: 3 });
  s += R(ex, ey + 50, ew, 16, ZINC, { rx: 3, st: '#64748B' });
  s += R(ex, ey + 100, ew, 16, SILVER, { rx: 3, st: '#94A3B8' });
  s += lines(ex + ew + 14, ey + 6, ['đĩa giấy bồi hoặc da', 'thấm nước muối'], { s: 12, c: INK }, 14);
  s += lines(ex + ew + 14, ey + 56, ['đĩa kẽm', '(thiếc cũng được, kém hơn)'], { s: 12, c: INK }, 14);
  s += lines(ex + ew + 14, ey + 106, ['đĩa bạc, cỡ một inch', '(đồng, đồng thau, đồng xu)'], { s: 12, c: INK }, 14);
  s += T(ex, ey - 18, 'một tầng, vẽ tách ra:', { s: 12.4, w: 700, c: INK });
  s += T(ex, ey + 150, 'lặp lại, luôn cùng một thứ tự', { s: 12, c: SL });

  // what Volta reports
  const qx = 250, qy = 340, qw = 482;
  s += R(qx, qy, qw, 128, LAMB, { rx: 10 });
  s += T(qx + 14, qy + 26, 'Volta kể trong thư', { s: 14, w: 700, c: AMB });
  s += lines(qx + 14, qy + 50, ['Khoảng 20 cặp: chạm hai ngón tay ướt vào hai đầu cột thì bị giật nhẹ;', 'nhúng cả bàn tay vào chậu nước nối với đáy cột, cơn giật lan tới', 'cổ tay, thậm chí tới khuỷu tay. Ghép nhiều cột lại, sức giật có thể', 'bằng rồi hơn cá đuối điện.'], { s: 12.4, c: INK }, 17);
  // modern ranking
  const my = 484;
  s += R(28, my, 704, 98, LTEAL, { rx: 10 });
  s += T(44, my + 26, 'Ngày nay giải thích thế nào', { s: 14, w: 700, c: TEAL });
  s += lines(44, my + 48, ['Kẽm dễ nhường electron hơn bạc và đồng nhiều. Thế khử chuẩn: kẽm −0,76 V, đồng +0,34 V, bạc +0,80 V.', 'Đặt hai kim loại ấy trong nước muối, phản ứng hóa học đẩy electron chạy qua dây nối bên ngoài.', 'Mỗi cặp chỉ đẩy một chút; xếp chồng nhiều cặp nối tiếp thì sức đẩy cộng dồn.'], { s: 12.4, c: INK }, 17);
  s += T(28, 606, 'Sơ đồ: KnowledgeVerse, theo A. Volta, Philosophical Transactions 90 (1800): 403-431; thế khử chuẩn theo bảng của LibreTexts (D. Harvey).', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-volta-pile-recipe.svg', s);
}

// 3. Timeline
{
  const W = 760, H = 640;
  const ev = [
    ['Đầu thập niên 1780', 'Galvani nghiên cứu chân ếch', 'Kích thích dây thần kinh bằng điện từ chai Leyden thì cơ co.', SL],
    ['1791', 'Cuốn De viribus', 'Kể chuyện tia lửa, chuyện bão và chuyện lan can sắt; gọi đó là điện động vật.', AMB],
    ['Sau 1791', 'Volta phản bác', 'Cho rằng điện sinh ra ở chỗ hai kim loại khác nhau tiếp xúc.', TEAL],
    ['1794', 'Chuyên luận về cung dẫn điện', 'Galvani in tiếp ở Bologna, rồi tìm cách làm cơ co mà không cần kim loại.', AMB],
    ['4/12/1798', 'Galvani mất ở Bologna', 'Ông không kịp thấy chiếc pin ra đời.', SL],
    ['20/3/1800', 'Volta viết thư ở Como', 'Tả cột đĩa bạc, kẽm, giấy bồi thấm nước muối và vòng cốc.', TEAL],
    ['26/6/1800', 'Thư được đọc ở Hội Hoàng gia Anh', 'Rồi in trên Philosophical Transactions năm ấy.', TEAL],
    ['1842', 'Carlo Matteucci', 'Xếp chồng cơ ếch như một cột pin: dòng điện tăng theo số cơ, dù chỉ có hai chỗ chạm kim loại.', AMB],
  ];
  let s = head(W, H, 'Dòng thời gian từ thí nghiệm của Galvani tới chiếc pin của Volta. ' + ev.map((e) => `${e[0]}: ${e[1]}. ${e[2]}`).join(' '));
  s += T(28, 42, 'Từ chân ếch tới chiếc pin, rồi trở lại chân ếch', { s: 21, w: 700 });
  s += T(28, 66, 'Màu cam: phía Galvani và điện động vật. Màu xanh: phía Volta và điện từ kim loại.', { s: 13.2, c: SL });
  const lx = 190, y0 = 108, dy = 64;
  s += L(lx, y0 - 10, lx, y0 + (ev.length - 1) * dy + 10, '#CBD5E1', { w: 3 });
  ev.forEach(([d, t, b, c], i) => {
    const y = y0 + i * dy;
    s += T(lx - 18, y + 5, d, { s: 13, w: 700, a: 'end', c: INK });
    s += C(lx, y, 8, c);
    s += T(lx + 20, y + 5, t, { s: 14, w: 700, c });
    s += T(lx + 20, y + 25, b, { s: 12.4, c: INK });
  });
  s += T(28, 626, 'Nguồn: Galvani 1791; Opere, Bologna 1841; Volta 1800; Catacuzzeno và cộng sự, Biomolecules 2024.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-galvani-volta-timeline.svg', s);
}
console.log('ok');
