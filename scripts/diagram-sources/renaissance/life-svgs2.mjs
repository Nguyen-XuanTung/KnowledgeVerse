import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN } from './helpers.mjs';

// Nucleotide: the expected route vs the 2009 bypass (Powner, Gerland, Sutherland)
{
  const W = 760, H = 640;
  let s = head(W, H, 'Hai đường tạo nucleotide pyrimidine. Lối thông thường ghép đường ribose với bazơ nitơ rồi gắn phosphat, nhưng ribose khó tạo chọn lọc và bazơ pyrimidine không tự gắn vào ribose. Đường vòng năm 2009 đi từ năm nguyên liệu đơn giản qua hai chất trung gian, arabinose amino-oxazoline và anhydronucleoside, tới nucleotide pyrimidine hoạt hóa; phosphat có mặt từ đầu, điều khiển ba phản ứng ở các bước trước và chỉ gắn vào ở bước cuối.');
  s += T(28, 42, 'Làm ra một mắt xích RNA: lối thông thường và đường vòng', { s: 20, w: 700 });
  s += lines(28, 66, ['Nucleotide gồm đường ribose, một bazơ nitơ và một nhóm phosphat. Nhóm Sutherland (2009) tìm cách', 'tạo nucleotide pyrimidine mà không cần ghép ribose với bazơ.'], { s: 13, c: SL }, 18);
  // Row 1: expected route
  const y1 = 112;
  s += R(28, y1, 704, 168, '#F4F4F2', { rx: 12 });
  s += T(44, y1 + 26, 'Lối thông thường', { s: 14.5, w: 700, c: SL });
  const node = (x, y, w, txt, bg, c, sub) => { let o = R(x, y, w, 46, bg, { rx: 8 }) + T(x + w / 2, y + (sub ? 20 : 28), txt, { s: 13, w: 700, a: 'middle', c }); if (sub) o += T(x + w / 2, y + 37, sub, { s: 11, a: 'middle', c: SL }); return o; };
  s += node(44, y1 + 44, 120, 'đường ribose', '#FFFFFF', INK) + node(44, y1 + 96, 120, 'bazơ nitơ', '#FFFFFF', INK);
  s += A(168, y1 + 67, 236, y1 + 90, GREY, 2) + A(168, y1 + 119, 236, y1 + 98, GREY, 2);
  s += node(240, y1 + 70, 150, 'nucleoside', '#FFFFFF', '#94A3B8', 'ribose gắn với bazơ');
  s += A(394, y1 + 93, 470, y1 + 93, GREY, 2) + T(432, y1 + 84, '+ phosphat', { s: 11, a: 'middle', c: SL });
  s += node(474, y1 + 70, 150, 'nucleotide', '#FFFFFF', '#94A3B8');
  // crosses
  const X = (x, y) => L(x - 7, y - 7, x + 7, y + 7, RED, { w: 3 }) + L(x - 7, y + 7, x + 7, y - 7, RED, { w: 3 });
  s += X(202, y1 + 93);
  s += lines(636, y1 + 50, ['ribose khó tạo', 'một cách chọn lọc'], { s: 11.5, c: RED }, 14);
  s += lines(636, y1 + 94, ['bazơ pyrimidine', 'không tự gắn vào', 'ribose; purine', 'gắn kém hiệu quả'], { s: 11.5, c: RED }, 14);
  // Row 2: bypass
  const y2 = 300;
  s += R(28, y2, 704, 238, LTEAL, { rx: 12 });
  s += T(44, y2 + 26, 'Đường vòng năm 2009', { s: 14.5, w: 700, c: TEAL });
  s += R(44, y2 + 44, 158, 112, '#FFFFFF', { rx: 8 });
  s += T(56, y2 + 64, 'Năm nguyên liệu', { s: 12.5, w: 700, c: TEAL });
  s += lines(56, y2 + 84, ['cyanamide', 'cyanoacetylene', 'glycolaldehyde', 'glyceraldehyde'], { s: 12, c: INK }, 16);
  s += T(56, y2 + 150, '+ phosphat vô cơ', { s: 12, w: 700, c: AMB });
  s += A(206, y2 + 100, 236, y2 + 100, TEAL, 2.2);
  s += node(240, y2 + 66, 150, 'arabinose', '#FFFFFF', TEAL, 'amino-oxazoline');
  s += A(394, y2 + 89, 418, y2 + 89, TEAL, 2.2);
  s += node(422, y2 + 66, 140, 'anhydro-', '#FFFFFF', TEAL, 'nucleoside');
  s += A(566, y2 + 89, 590, y2 + 89, TEAL, 2.2);
  s += R(594, y2 + 56, 126, 66, TEAL, { rx: 8 });
  s += lines(657, y2 + 80, ['nucleotide', 'pyrimidine', 'hoạt hóa'], { s: 12.5, w: 700, a: 'middle', c: '#FFFFFF' }, 16);
  s += T(320, y2 + 136, 'không đi qua ribose tự do hay bazơ rời', { s: 12, w: 700, c: TEAL, a: 'middle' });
  // phosphate role
  s += R(44, y2 + 166, 676, 60, LAMB, { rx: 8 });
  s += T(56, y2 + 188, 'Vai trò của phosphat', { s: 12.5, w: 700, c: AMB });
  s += lines(56, y2 + 208, ['Có mặt từ đầu, điều khiển ba phản ứng ở các bước trước: làm xúc tác acid và base, xúc tác ái nhân, đệm pH và đệm hóa học.', 'Chỉ gắn vào nucleotide ở giai đoạn cuối.'], { s: 11.8, c: INK }, 15);
  s += lines(28, H - 62, ['Theo tóm tắt của bài báo, nucleotide hoạt hóa đã phần nào nối được thành RNA; cái khó là làm ra chính nucleotide.', 'Sơ đồ không ghi nguyên liệu nào vào ở bước nào.'], { s: 12, c: SL }, 16);
  s += lines(28, H - 22, ['Nguồn: Powner, Gerland và Sutherland, Nature 459: 239-242 (2009), phần tóm tắt.'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-nucleotide-bypass.svg', s + tail);
}
console.log('ok');
