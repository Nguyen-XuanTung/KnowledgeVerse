// node jev-svgs.mjs data/coal-series.json (from the repo root: scripts/diagram-sources/renaissance/data/coal-series.json)
import fs from 'node:fs';
import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

const ser = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

// 1. UK coal: actual vs Jevons's hypothetical 3.5% a year
{
  const W = 760, H = 560;
  const gx = 84, gy = 96, gw = 628, gh = 340, x0 = 1850, x1 = 2030, ymax = 350;
  const X = (y) => gx + ((y - x0) / (x1 - x0)) * gw;
  const Y = (v) => gy + gh - (v / ymax) * gh;
  const pts = [...ser.dec.map((r) => [r[0], r[1]]), ...ser.ann.map((r) => [r[0], r[1]])];
  const peak = ser.ann.reduce((m, r) => (r[1] > m[1] ? r : m), [0, 0]);
  const last = ser.ann[ser.ann.length - 1];
  let s = head(W, H, `Biểu đồ đường: lượng than nước Anh dùng trong nước cộng xuất khẩu, từ năm 1853 tới năm 2025, theo số liệu của Bộ An ninh Năng lượng Anh; trước năm 1913 là trung bình từng thập niên. Đường tăng từ khoảng 72 triệu tấn mỗi năm thập niên 1850 lên đỉnh ${vn(peak[1], 0)} triệu tấn năm ${peak[0]}, dao động quanh 200 tới 230 triệu tấn tới cuối thập niên 1950, rồi giảm dần, còn ${vn(last[1], 1)} triệu tấn năm ${last[0]}. Một đường nét đứt màu đỏ là phép tính giả định của Jevons năm 1865: bắt đầu từ 83,6 triệu tấn năm 1861 và tăng 3,5% mỗi năm, nó vượt khỏi khung biểu đồ trước năm 1900, lên 467 triệu tấn năm 1911 và 2.607 triệu tấn năm 1961. Jevons dùng con số ấy để cho thấy tốc độ tăng như thế không thể kéo dài.`);
  s += T(28, 42, 'Jevons tính thử, nước Anh thì đi đường khác', { s: 21, w: 700 });
  s += T(28, 66, 'Than tiêu thụ trong nước cộng xuất khẩu, triệu tấn mỗi năm. Trước 1913: trung bình từng thập niên.', { s: 13.2, c: SL });
  s += R(gx, gy, gw, gh, '#FFFFFF', { rx: 4, st: '#E2E8F0' });
  for (const v of [0, 50, 100, 150, 200, 250, 300, 350]) s += L(gx, Y(v), gx + gw, Y(v), '#EEF1F4', { w: 1 }) + T(gx - 8, Y(v) + 4, vn(v), { s: 11.4, a: 'end', c: SL });
  for (const y of [1850, 1875, 1900, 1925, 1950, 1975, 2000, 2025]) s += L(X(y), gy + gh, X(y), gy + gh + 5, SL, { w: 1 }) + T(X(y), gy + gh + 20, String(y), { s: 11.4, a: 'middle', c: SL });
  // Jevons curve, clipped at top
  let d = '';
  for (let y = 1861; y <= 1961; y += 0.5) { const v = 83.6 * Math.pow(1.035, y - 1861); if (v > ymax) break; d += `${d ? 'L' : 'M'} ${X(y).toFixed(1)} ${Y(v).toFixed(1)} `; }
  s += P(d, RED, { w: 2.2, d: '7 5' });
  const yTop = 1861 + Math.log(ymax / 83.6) / Math.log(1.035);
  s += A(X(yTop).toFixed(1), (gy + 6).toFixed(1), (X(yTop) + 2).toFixed(1), (gy - 4).toFixed(1), RED, 2);
  s += L(X(yTop) + 6, gy + 4, X(1974) - 6, gy + 30, RED, { w: 1, d: '2 3' });
  s += lines(X(1974), gy + 34, ['Phép tính giả định của Jevons:', 'cứ tăng 3,5% mỗi năm thì', '467 triệu tấn năm 1911,', '2.607 triệu tấn năm 1961'], { s: 12, c: RED, w: 700 }, 16);
  // actual
  let da = '';
  pts.forEach(([y, v], i) => { da += `${i ? 'L' : 'M'} ${X(y).toFixed(1)} ${Y(v).toFixed(1)} `; });
  s += P(da, TEAL, { w: 2.4 });
  for (const [y, v] of ser.dec) s += C(X(y).toFixed(1), Y(v).toFixed(1), 3.2, TEAL);
  // markers
  s += L(X(1865), gy, X(1865), gy + gh, GREY, { w: 1, d: '3 3' }) + T(X(1865) + 4, gy + gh - 8, '1865: sách ra đời', { s: 11.2, c: SL });
  s += C(X(peak[0]).toFixed(1), Y(peak[1]).toFixed(1), 5, TEAL);
  s += T(X(peak[0]) + 8, Y(peak[1]) - 8, `đỉnh: ${vn(peak[1], 0)} triệu tấn năm ${peak[0]}`, { s: 12, w: 700, c: TEAL });
  s += T(X(last[0]) - 4, Y(last[1]) - 12, `${last[0]}: ${vn(last[1], 1)}`, { s: 12, w: 700, a: 'end', c: TEAL });
  s += L(gx + 16, gy + gh + 44, gx + 46, gy + gh + 44, TEAL, { w: 2.4 }) + T(gx + 54, gy + gh + 48, 'thực tế', { s: 12, c: INK });
  s += L(gx + 140, gy + gh + 44, gx + 170, gy + gh + 44, RED, { w: 2.2, d: '7 5' }) + T(gx + 178, gy + gh + 48, 'phép tính của Jevons, để cho thấy tốc độ ấy không thể kéo dài', { s: 12, c: INK });
  s += T(28, 520, 'Số liệu: Department for Energy Security and Net Zero, Historical coal data 1853 to 2025 (cột tổng tiêu thụ và xuất khẩu).', SRC);
  s += T(28, 538, 'Phép tính giả định: W. S. Jevons, The Coal Question (1865), chương XII. Biểu đồ của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-chart-uk-coal-jevons.svg', s);
}

// 2. Jevons's mechanism, in his own examples
{
  const W = 760, H = 600;
  let s = head(W, H, 'Sơ đồ dòng chảy bốn bước theo lập luận của Jevons: máy tốn ít than hơn cho cùng một việc; sức máy rẻ đi, làm ăn có lãi hơn; vốn đổ vào, có thêm lò, thêm xưởng, thêm việc trước đây không đáng làm bằng máy; tổng lượng than đốt tăng lên. Hai ô ví dụ bên dưới: máy hơi nước, trong khoảng một trăm năm hiệu suất tăng mười tới mười lăm lần, và than ngày càng được dùng nhiều hơn; lò luyện gang ở Scotland, than cho mỗi tấn gang giảm còn chưa tới một phần ba, nhưng tổng lượng than tăng gấp mười.');
  s += T(28, 42, 'Vì sao tiết kiệm than lại làm đốt nhiều than hơn', { s: 21, w: 700 });
  s += T(28, 66, 'Lập luận của Jevons trong chương VII cuốn The Coal Question, năm 1865.', { s: 13.2, c: SL });
  const steps = [
    ['1', 'Máy tốn ít than hơn', 'cho cùng một việc'],
    ['2', 'Sức máy rẻ đi', 'làm ăn có lãi hơn'],
    ['3', 'Thêm lò, thêm xưởng', 'thêm việc mới dùng máy'],
    ['4', 'Tổng lượng than', 'đốt ra tăng lên'],
  ];
  const bw = 156, bh = 104, by = 96, gap = 20;
  steps.forEach(([n, t1, t2], i) => {
    const x = 28 + i * (bw + gap);
    const last = i === steps.length - 1;
    s += R(x, by, bw, bh, last ? LAMB : LTEAL, { rx: 10 });
    s += C(x + 22, by + 24, 12, last ? AMB : TEAL) + T(x + 22, by + 29, n, { s: 13, w: 700, a: 'middle', c: '#FFFFFF' });
    s += T(x + 14, by + 64, t1, { s: 13.6, w: 700, c: last ? AMB : TEAL });
    s += T(x + 14, by + 84, t2, { s: 12.4, c: INK });
    if (!last) s += A(x + bw + 2, by + bh / 2, x + bw + gap - 2, by + bh / 2, SL, 2);
  });
  s += lines(28, 232, ['Jevons viết: "Thật là lẫn lộn hoàn toàn khi cho rằng dùng nhiên liệu tiết kiệm đồng nghĩa với tiêu thụ ít đi.', 'Sự thật hoàn toàn ngược lại."'], { s: 13, c: INK, w: 700 }, 19);
  // examples
  const ey = 290, eh = 230;
  s += R(28, ey, 344, eh, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  s += T(44, ey + 28, 'Máy hơi nước', { s: 15, w: 700, c: TEAL });
  s += lines(44, ey + 54, ['Savery, Newcomen, Smeaton, Watt: mỗi bước', 'là một cách tiết kiệm nhiệt. Trong khoảng', 'một trăm năm, hiệu suất của máy tăng mười', 'tới mười lăm lần.', '', 'Máy rẻ hơn thì đem dùng được cho bơm nước', 'mỏ, nhà máy, đầu máy xe lửa, và cả nước', 'đốt nhiều than hơn trước.'], { s: 12.4, c: INK }, 18);
  s += R(388, ey, 344, eh, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  s += T(404, ey + 28, 'Lò luyện gang ở Scotland', { s: 15, w: 700, c: AMB });
  // two bars: coal per ton of iron and total coal
  const bx = 404, bwid = 300;
  s += T(bx, ey + 60, 'Than cho mỗi tấn gang', { s: 12.4, c: INK });
  s += R(bx, ey + 68, bwid, 16, '#CBD5E1', { rx: 3 }) + T(bx + bwid + 6, ey + 81, 'trước', { s: 11, c: SL });
  s += R(bx, ey + 90, bwid * 0.3, 16, TEAL, { rx: 3 }) + T(bx + bwid * 0.3 + 6, ey + 103, 'sau: chưa tới 1/3', { s: 11.4, w: 700, c: TEAL });
  s += T(bx, ey + 136, 'Tổng lượng than đốt', { s: 12.4, c: INK });
  s += R(bx, ey + 144, bwid * 0.1, 16, '#CBD5E1', { rx: 3 }) + T(bx + bwid * 0.1 + 6, ey + 157, 'trước', { s: 11, c: SL });
  s += R(bx, ey + 166, bwid, 16, AMB, { rx: 3 });
  s += T(bx + bwid - 6, ey + 179, 'sau: gấp 10', { s: 11.4, w: 700, a: 'end', c: '#FFFFFF' });
  s += lines(bx, ey + 206, ['Gang rẻ đi, được dùng vào những việc', 'trước đây chưa ai nghĩ tới.'], { s: 12, c: SL }, 16);
  s += T(28, 548, 'Thanh trong ô bên phải chỉ minh họa tỉ lệ Jevons nêu, không phải số đo theo năm.', { s: 11.6, c: SL });
  s += T(28, 584, 'Nguồn: W. S. Jevons, The Coal Question (1865), chương VII "Of the Economy of Fuel". Sơ đồ của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-jevons-mechanism.svg', s);
}

// 3. How big is the rebound? (UKERC 2007)
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ ba trường hợp, theo báo cáo năm 2007 của Trung tâm Nghiên cứu Năng lượng Anh. Mỗi trường hợp bắt đầu từ 100 phần năng lượng tiết kiệm theo tính toán kỹ thuật. Trường hợp một, sưởi ấm, làm mát nhà và đi ô tô ở các nước phát triển: phần hồi lại trực tiếp có lẽ dưới 30%, với ô tô gần 10%, nên vẫn tiết kiệm được từ 70% trở lên. Trường hợp hai, toàn bộ nền kinh tế: phần hồi lại ít nhất 10% và thường cao hơn. Trường hợp ba, phản tác dụng: phần hồi lại vượt 100%, tiêu thụ tăng; có bằng chứng điều này từng xảy ra với những công nghệ dùng khắp nơi như máy hơi nước và động cơ điện, nhưng bằng chứng không cho thấy nó là chuyện thường gặp.');
  s += T(28, 42, 'Tiết kiệm được bao nhiêu, và bao nhiêu bị hồi lại', { s: 21, w: 700 });
  s += T(28, 66, 'Bắt đầu từ 100 phần năng lượng tiết kiệm theo tính toán kỹ thuật. Theo báo cáo của UKERC năm 2007.', { s: 13.2, c: SL });
  const sx = 280, sw = 420; // scale from -40 to 100 saved
  const X = (v) => sx + ((v + 40) / 140) * sw;
  const rows = [
    { y: 130, t1: 'Sưởi, làm mát nhà, đi ô tô', t2: 'ở nước phát triển', lo: 70, hi: 100, c: TEAL, note: 'hồi lại dưới 30% (ô tô gần 10%): vẫn tiết kiệm từ 70% trở lên' },
    { y: 250, t1: 'Toàn bộ nền kinh tế', t2: '', lo: 0, hi: 90, c: '#CBD5E1', note: 'hồi lại ít nhất 10%, thường cao hơn: tiết kiệm đâu đó dưới 90%, khó đo chính xác' },
    { y: 370, t1: 'Phản tác dụng', t2: '(backfire)', lo: -40, hi: 0, c: RED, note: 'hồi lại vượt 100%: tiêu thụ tăng; từng xảy ra với máy hơi nước, động cơ điện' },
  ];
  // axis
  s += L(X(0), 100, X(0), 440, INK, { w: 1.4 });
  s += L(X(100), 100, X(100), 440, GREY, { w: 1, d: '3 3' });
  s += T(X(100), 456, 'tiết kiệm đủ 100', { s: 11.4, a: 'middle', c: SL });
  s += T(X(0), 456, '0: không tiết kiệm gì', { s: 11.4, a: 'middle', c: SL });
  s += T(X(-25), 476, '← dùng nhiều hơn trước', { s: 11.4, a: 'middle', c: RED });
  for (const r of rows) {
    s += T(28, r.y + 14, r.t1, { s: 13.4, w: 700, c: r.c === '#CBD5E1' ? '#475569' : r.c });
    if (r.t2) s += T(28, r.y + 32, r.t2, { s: 12.4, c: INK });
    s += R(X(r.lo), r.y, X(r.hi) - X(r.lo), 22, r.c, { rx: 4 });
    s += R(sx - 4, r.y + 33, r.note.length * 6.3, 19, '#FAF9F6', { rx: 3 }) + T(sx, r.y + 46, r.note, { s: 12, c: INK });
  }
  s += lines(28, 506, ['Báo cáo kết luận: hiệu ứng hồi lại cần được tính vào chính sách, nhưng bằng chứng không cho thấy cải thiện hiệu suất', 'thường xuyên làm tăng tổng năng lượng tiêu thụ. Khoảng màu chỉ là minh họa theo các ngưỡng báo cáo nêu.'], { s: 12, c: SL }, 16);
  s += T(28, 546, 'Nguồn: S. Sorrell, The Rebound Effect, UK Energy Research Centre, 2007, phần tóm tắt. Sơ đồ của KnowledgeVerse.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-rebound-sizes.svg', s);
}
console.log('ok');
