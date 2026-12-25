import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, bar, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, vn, GRN, LGRN } from './helpers.mjs';

const MUD = '#8B6B4A', LMUD = '#E9DFD3', SEA = '#BFD9F2', BARK = '#6B4F3A', LEAF = '#4D7C0F', LLEAF = '#D9E8C4';

// 1. Wave height falling with distance into the forest (Bao 2011, Fig. 2 and Fig. 3)
{
  const W = 760, H = 620; let s = head(W, H, 'Chiều cao sóng giảm dần theo khoảng cách vào rừng ngập mặn, bốn ô đo của Trần Quang Bao');
  s += T(28, 42, 'Mỗi 20 m rừng lại bớt đi một phần sóng', { s: 21, w: 700 });
  s += lines(28, 66, ['Cách đo: người đứng thành hàng trong ô rừng rộng 20 m, dài 200 m, cùng đọc chiều cao một con sóng.'], { s: 13.2, c: SL }, 18);
  // schematic transect
  const gx0 = 60, gx1 = 700, gy = 196;
  s += R(28, 92, 704, 136, '#F3F7FB', { rx: 10 });
  s += `<rect x="40" y="${gy - 6}" width="${gx0 + 60 - 40}" height="30" fill="${SEA}"/>`;
  s += P(`M 40 ${gy - 6} q 10 -10 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 20 0`, S1, { w: 2.4 });
  s += T(48, 120, 'Biển', { s: 13, w: 700, c: S1 });
  s += A(70, 136, 116, 136, S1, 2.2);
  s += `<rect x="${gx0 + 60}" y="${gy + 8}" width="${gx1 - gx0 - 60 + 20}" height="16" fill="${LMUD}"/>`;
  const sx = (m) => gx0 + 60 + (m / 120) * (gx1 - gx0 - 80);
  // trees (simple prop-rooted trunks)
  for (let m = 6; m <= 124; m += 9) {
    const x = sx(m) + ((m * 7) % 5) - 2; const h = 62 + ((m * 13) % 14);
    s += L(x, gy + 8, x, gy + 8 - h, BARK, { w: 2.2 });
    s += P(`M ${x} ${gy - 18} q -9 6 -11 26 M ${x} ${gy - 12} q 8 5 10 20`, BARK, { w: 1.3 });
    s += C(x, gy + 8 - h - 6, 9, LLEAF);
  }
  [0, 20, 40, 60, 100, 120].forEach((m, i) => {
    const x = sx(m);
    s += C(x, gy - 30, 5, S2) + L(x, gy - 25, x, gy - 4, S2, { w: 2.4 }) + L(x, gy - 4, x - 4, gy + 8, S2, { w: 2 }) + L(x, gy - 4, x + 4, gy + 8, S2, { w: 2 });
    s += T(x, 108 + (i % 2 ? 0 : 0), `${m} m`, { s: 12, a: 'middle', w: 700, c: S2 });
  });
  s += T(sx(0), gy + 40, 'mép rừng', { s: 12, a: 'middle', c: SL });
  s += T(sx(120), gy + 40, 'vào sâu 120 m', { s: 12, a: 'middle', c: SL });
  s += A(sx(20), gy + 36, sx(100) - 10, gy + 36, GREY, 1.6);
  // chart
  const X0 = 96, X1 = 540, Y0 = 520, Y1 = 280, ymax = 60, xmax = 100;
  const px = (m) => X0 + (m / xmax) * (X1 - X0), py = (cm) => Y0 - (cm / ymax) * (Y0 - Y1);
  for (let v = 0; v <= 60; v += 10) { s += L(X0, py(v), X1, py(v), LGREY, { w: 1 }); s += T(X0 - 8, py(v) + 4, `${v}`, { s: 12, a: 'end', c: SL }); }
  for (let m = 0; m <= 100; m += 20) s += T(px(m), Y0 + 18, `${m} m`, { s: 12, a: 'middle', c: SL });
  s += T(X0 - 8, Y1 - 14, 'sóng cao (cm)', { s: 12, a: 'end', c: SL });
  s += T((X0 + X1) / 2, Y0 + 38, 'khoảng cách từ mép rừng vào trong', { s: 12, a: 'middle', c: SL });
  const curves = [
    ['Cần Giờ', 54.801, 0.0168, S2, 3],
    ['Tiên Lãng', 27.154, 0.0055, S1, 2.2],
    ['Cát Bà', 24.941, 0.01, '#64748B', 2.2],
    ['Hoàng Tân', 14.289, 0.0067, GREY, 2.2],
  ];
  const labY = { 'Cần Giờ': 0, 'Tiên Lãng': 0, 'Cát Bà': 0, 'Hoàng Tân': 0 };
  for (const [name, a, b, c, w] of curves) {
    let d = ''; for (let m = 0; m <= 100; m += 2) d += `${m ? 'L' : 'M'} ${px(m).toFixed(1)} ${py(a * Math.exp(-b * m)).toFixed(1)} `;
    s += P(d, c, { w });
    const end = a * Math.exp(-b * 100), keep = Math.round(100 * Math.exp(-b * 100));
    labY[name] = py(end);
    s += C(px(0), py(a), 4, c) + C(px(100), py(end), 4, c);
  }
  // end labels, spaced by hand to avoid overlap
  const lab = [['Cần Giờ', S2, 'từ 55 còn 10 cm, mất 81%'], ['Cát Bà', '#64748B', 'từ 25 còn 9 cm, mất 63%'], ['Hoàng Tân', GREY, 'từ 14 còn 7 cm, mất 49%'], ['Tiên Lãng', S1, 'từ 27 còn 16 cm, mất 42%']];
  s += T(566, 290, 'Sau 100 m rừng', { s: 12.5, w: 700, c: SL });
  lab.forEach(([n, c, t], i) => { const y = 314 + i * 44; s += L(566, y - 4, 586, y - 4, c, { w: 3 }); s += T(592, y, n, { s: 13, w: 700, c }); s += T(566, y + 18, t, { s: 11.8, c: INK }); });
  s += T(px(0) + 10, py(54.8) + 4, '55 cm ở mép rừng Cần Giờ', { s: 12, c: S2, w: 700 });
  s += lines(28, 586, ['Đường cong là hàm mũ tác giả khớp cho tuyến đo đầu tiên ở mỗi nơi (R² từ 0,97 đến 0,998). Phần trăm là tính từ chính các hàm đó.', 'Nguồn: Trần Quang Bao (2011), Oceanologia 53(3): 807-818, Hình 2 và Hình 3.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-mangrove-wave-decay-bao-2011.svg', s);
}

// 2. Minimum band width by forest type (Bao 2011, Tables 2 and 3)
{
  const W = 760, H = 630; let s = head(W, H, 'Bề rộng dải rừng ngập mặn tối thiểu để sóng cao 3 m còn 30 cm, theo kiểu rừng');
  s += T(28, 42, 'Cùng một con sóng, rừng thấp phải rộng gấp nhiều lần rừng cao', { s: 21, w: 700 });
  s += lines(28, 66, ['Bề rộng dải rừng tối thiểu để một con sóng cao 3 m chỉ còn 30 cm sau dải rừng, theo kết quả đo ở 32 ô.'], { s: 13.2, c: SL }, 18);
  const X0 = 270, X1 = 690, mmax = 600; const sx = (m) => X0 + (m / mmax) * (X1 - X0);
  const rows = [
    ['Cần Giờ', 'đước bộp', 'IV', 40, 80, S2],
    ['Cần Giờ', 'mắm biển', 'III', 80, 120, S2],
    ['Cần Giờ', 'bần chua', 'III', 80, 120, S2],
    ['Tiên Lãng', 'bần chua', 'II', 120, 240, S1],
    ['Hoàng Tân', 'bần chua', 'II', 120, 240, S1],
    ['Thái Bình', 'trang', 'II', 120, 240, S1],
    ['Hoàng Tân', 'mắm biển', 'I', 240, 600, S1],
    ['Cát Bà', 'sú', 'I', 240, 600, S1],
    ['Hoàng Tân', 'sú', 'I', 240, 600, S1],
    ['Thái Bình', 'sú', 'I', 240, 600, S1],
  ];
  const top = 104, rh = 34;
  for (let m = 0; m <= 600; m += 100) { const x = sx(m); s += L(x, top - 6, x, top + rows.length * rh, LGREY, { w: 1 }); s += T(x, top + rows.length * rh + 18, `${m} m`, { s: 12, a: 'middle', c: SL }); }
  rows.forEach(([loc, sp, lv, a, b, c], i) => {
    const y = top + i * rh;
    s += T(28, y + 18, loc, { s: 13.5, w: 700 }) + T(118, y + 18, sp, { s: 13, c: INK });
    s += T(226, y + 18, `mức ${lv}`, { s: 12, c: SL });
    if (b < 600) {
      s += R(sx(a), y + 5, sx(b) - sx(a), 20, c, { rx: 5 });
      s += T(sx(b) + 8, y + 20, `${a}-${b} m`, { s: 12.5, w: 700 });
    } else {
      s += `<defs><linearGradient id="fade${i}" x1="0" x2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0.15"/></linearGradient></defs>`;
      s += R(sx(a), y + 5, sx(b) - sx(a), 20, `url(#fade${i})`, { rx: 5 });
      s += T(sx(a) + 8, y + 20, 'hơn 240 m', { s: 12.5, w: 700, c: '#FFFFFF' });
    }
  });
  const ly = top + rows.length * rh + 40;
  s += R(28, ly, 14, 14, S2, { rx: 3 }) + T(48, ly + 12, 'Cần Giờ (miền Nam): thân cây to và cao hơn', { s: 12.5 });
  s += R(300, ly, 14, 14, S1, { rx: 3 }) + T(320, ly + 12, 'bốn điểm ở miền Bắc: cây thấp hơn', { s: 12.5 });
  s += box(28, ly + 28, 704, 58, LS1, '', INK, ['Mức I là chắn sóng rất yếu: rừng càng thưa, thấp, bề rộng cần thiết càng tăng nhanh, tới khoảng 600 m.', 'Mức V là rất mạnh, cần dưới 40 m. Không kiểu rừng nào trong bảng đạt mức V.'], { bs: 12.5 });
  s += lines(28, ly + 110, ['Bề rộng cho mỗi mức lấy từ Bảng 2, mức của từng kiểu rừng lấy từ Bảng 3. Sóng 3 m chọn theo sóng lớn nhất đo ven biển 2004-2005.', 'Nguồn: Trần Quang Bao (2011), Oceanologia 53(3): 807-818.'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-chart-mangrove-band-width-vietnam.svg', s);
}

// 3. Three adaptations: prop roots that filter salt, breathing roots and leaf salt glands, propagules
{
  const W = 760, H = 560; let s = head(W, H, 'Ba cách cây ngập mặn sống được trong bùn mặn: rễ lọc muối, rễ thở và lá tiết muối, trái mầm');
  s += T(28, 42, 'Ba mẹo để sống trong bùn mặn thiếu khí', { s: 21, w: 700 });
  s += lines(28, 66, ['Đất ngập nước mặn theo con nước triều, lớp bùn bên dưới thiếu ô-xy. Phần lớn cây trên cạn không sống nổi ở đây.'], { s: 13.2, c: SL }, 18);
  const cols = [28, 270, 512], cw = 220, gy = 330;
  cols.forEach((x) => { s += R(x, 88, cw, 300, '#F3F7FB', { rx: 10 }); s += `<rect x="${x}" y="${gy}" width="${cw}" height="58" fill="${LMUD}"/>`; s += `<rect x="${x}" y="${gy - 34}" width="${cw}" height="34" fill="${SEA}" opacity="0.55"/>`; });
  // (a) prop roots
  {
    const x = cols[0] + 110;
    s += L(x, gy - 10, x, 150, BARK, { w: 7 });
    s += C(x, 140, 34, LLEAF) + C(x - 26, 156, 22, LLEAF) + C(x + 26, 156, 22, LLEAF);
    for (const [dx, dy] of [[-70, 0], [-46, 0], [-22, 0], [70, 0], [46, 0], [22, 0]]) s += P(`M ${x} ${gy - 70 + Math.abs(dx) / 4} Q ${x + dx * 0.55} ${gy - 86} ${x + dx} ${gy + 8}`, BARK, { w: 2.6 });
    s += C(x + 70, gy + 8, 9, 'none', { st: S2, sw: 2.2 });
    s += T(cols[0] + 12, 112, 'Rễ chống của đước', { s: 14, w: 700, c: GRN });
    s += T(cols[0] + 12, gy - 40, 'triều lên', { s: 11.5, c: S1 });
  }
  // (b) pneumatophores + leaf glands
  {
    const x0 = cols[1] + 110;
    s += L(x0, gy + 20, x0, 150, BARK, { w: 7 });
    s += C(x0, 140, 34, LLEAF) + C(x0 - 26, 158, 22, LLEAF) + C(x0 + 26, 158, 22, LLEAF);
    s += P(`M ${cols[1] + 12} ${gy + 30} H ${cols[1] + cw - 12}`, BARK, { w: 3 });
    for (let xx = cols[1] + 22; xx < cols[1] + cw - 12; xx += 16) if (Math.abs(xx - x0) > 12) s += L(xx, gy + 30, xx, gy - 22 - ((xx * 7) % 9), BARK, { w: 2.4 });
    for (const [dx, dy] of [[-20, 128], [8, 120], [24, 146], [-34, 150]]) s += C(x0 + dx, dy, 2.2, '#FFFFFF', { st: SL, sw: 1 });
    s += T(cols[1] + 12, 112, 'Rễ thở của mắm', { s: 14, w: 700, c: GRN });
    s += A(cols[1] + 170, 196, x0 + 30, 150, SL, 1.6);
    s += T(cols[1] + 150, 212, 'hạt muối', { s: 11.5, c: SL });
  }
  // (c) propagules
  {
    const x = cols[2] + 80;
    s += L(x, gy - 10, x, 150, BARK, { w: 7 });
    s += C(x, 140, 34, LLEAF) + C(x + 30, 156, 22, LLEAF);
    for (const dx of [-12, 2, 16, 30]) s += L(x + dx, 166, x + dx, 222 + (dx % 3) * 4, LEAF, { w: 4 });
    s += A(x + 30, 232, x + 30, gy - 30, GREY, 1.6);
    s += L(cols[2] + 140, gy - 18, cols[2] + 190, gy - 24, LEAF, { w: 4 });
    s += A(cols[2] + 150, gy - 8, cols[2] + 205, gy - 8, S1, 1.8);
    s += L(x + 44, gy + 18, x + 44, gy - 26, LEAF, { w: 4 }) + P(`M ${x + 44} ${gy + 18} q -6 8 -10 14 M ${x + 44} ${gy + 18} q 6 8 10 14`, BARK, { w: 1.4 });
    s += T(cols[2] + 12, 112, 'Trái mầm', { s: 14, w: 700, c: GRN });
    s += T(cols[2] + 140, gy - 40, 'trôi theo triều', { s: 11.5, c: S1 });
  }
  const notes = [
    ['Rễ cong cắm xuống bùn ở nhiều điểm', 'giữ thân đứng vững khi triều lên.', 'Lớp ngoài cùng của rễ lọc muối: ở', 'đước vòi, phần lớn ion natri bị giữ', 'lại trong lớp mỏng chừng 97 micromet', '(1 micromet bằng 1/1.000 mm).'],
    ['Rễ mọc ngược từ bùn lên như đũa.', 'Lúc triều rút, không khí đi vào qua', 'các lỗ thông trên rễ rồi xuống tới', 'phần rễ trong bùn thiếu khí.', 'Mắm không chặn hết muối ở rễ: lá có', 'tuyến đẩy muối thừa ra ngoài.'],
    ['Hạt nảy mầm ngay trên cây mẹ thành', 'trái dài như chiếc đũa rồi mới rụng.', 'Trái cắm xuống bùn gần gốc, hoặc', 'trôi đi. Trái đước ở Florida có thể', 'trôi tới một năm trước khi bén rễ.', ''],
  ];
  notes.forEach((arr, i) => { s += lines(cols[i] + 4, 412, arr.filter(Boolean), { s: 12.3, c: INK }, 17); });
  s += lines(28, 524, ['Hình vẽ minh họa, không theo tỷ lệ. Nguồn: Kim và cộng sự (2016), Scientific Reports 6:20426; Bảo tàng Lịch sử Tự nhiên Florida;', 'Cục Công viên Quốc gia Hoa Kỳ (Vườn quốc gia Biscayne).'], SRC, 15);
  s += tail; writeFileSync(OUT + 'kv-diag-mangrove-root-toolkit.svg', s);
}
console.log('ok');
