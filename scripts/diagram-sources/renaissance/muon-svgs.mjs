import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, GREY, LGREY, INK, SL, SRC, RED, TEAL, LTEAL, AMB, LAMB, vn } from './helpers.mjs';

const STONE = '#E9DFC9', STONE_ST = '#B9A57E', VOID = '#FFFFFF';
const deg = (d) => (d * Math.PI) / 180;

// 1. Principle: count muons by direction, compare with a solid-rock expectation
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ nguyên lý chụp ảnh bằng hạt muon. Bên trái: mặt cắt một khối đá hình kim tự tháp, có một khoảng trống ở phía trên bên phải và một đầu dò đặt ở đáy. Muon từ trên trời rơi xuống theo nhiều hướng, xuyên qua đá rồi tới đầu dò; đá chặn bớt một phần. Hướng đi qua khoảng trống phải xuyên ít đá hơn nên có nhiều muon tới hơn. Bên phải: biểu đồ minh họa số muon đếm được theo từng hướng, so với số dự tính nếu khối đá đặc hoàn toàn; ở hướng có khoảng trống, số đếm vượt lên trên đường dự tính. Hình minh họa nguyên lý, không theo tỉ lệ, không phải số đo thật.');
  s += T(28, 42, 'Đá chặn bớt muon, chỗ rỗng cho nhiều muon lọt qua hơn', { s: 21, w: 700 });
  s += T(28, 66, 'Hình minh họa nguyên lý, không vẽ theo tỉ lệ và không phải số đo thật.', { s: 13.2, c: SL });

  // left panel
  s += R(28, 88, 440, 444, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  const ax = 248, ay = 170, bl = 62, br = 434, by = 486;
  s += P(`M ${bl} ${by} L ${ax} ${ay} L ${br} ${by} Z`, STONE_ST, { f: STONE, w: 1.5 });
  // void
  const vx = 258, vy = 272, vw = 90, vh = 24;
  // detector chamber
  const dx = 236, dy = 470;
  s += R(dx - 20, dy - 12, 40, 20, '#FFFFFF', { rx: 3, st: STONE_ST });
  s += R(dx - 11, dy - 6, 22, 10, INK, { rx: 2 });
  // rays to detector
  const hitsVoid = (th) => { // does the ray from detector at angle th (deg from vertical, + = right) cross the void box?
    for (let t = 0; t < 400; t += 2) { const x = dx + t * Math.sin(deg(th)), y = dy - t * Math.cos(deg(th)); if (x > vx && x < vx + vw && y > vy && y < vy + vh) return true; }
    return false;
  };
  const angles = [-36, -27, -18, -9, 0, 9, 21.5, 34];
  for (const th of angles) {
    const len = 330, x0 = dx + len * Math.sin(deg(th)), y0 = dy - len * Math.cos(deg(th));
    const x1 = dx + 26 * Math.sin(deg(th)), y1 = dy - 26 * Math.cos(deg(th));
    const v = hitsVoid(th);
    s += A(x0.toFixed(1), y0.toFixed(1), x1.toFixed(1), y1.toFixed(1), v ? TEAL : '#94A3B8', v ? 3.2 : 1.8);
  }
  s += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="3" fill="#FFFFFF" fill-opacity="0.88" stroke="${TEAL}" stroke-width="1.5"/>`;
  s += T(vx + vw / 2, vy + 16.5, 'khoảng trống', { s: 11.5, w: 700, a: 'middle', c: TEAL });
  s += T(248, 116, 'muon từ tia vũ trụ rơi xuống', { s: 12.2, a: 'middle', c: SL });
  // labels
  s += lines(358, 322, ['hướng qua', 'khoảng trống:', 'ít đá hơn,', 'nhiều muon hơn'], { s: 11.4, c: TEAL, w: 700 }, 14);
  s += L(dx + 22, dy - 2, 300, 500, SL, { w: 1 }) + T(304, 504, 'đầu dò đặt bên dưới', { s: 12, c: INK });
  s += lines(46, 318, ['đá dày:', 'nhiều muon', 'bị chặn lại'], { s: 11.4, c: SL }, 14);

  // right panel: chart
  const cx0 = 484, cw = 248;
  s += R(cx0, 88, cw, 444, '#F8FAFC', { rx: 10, st: '#E2E8F0' });
  s += lines(cx0 + 14, 114, ['Số muon đếm được', 'theo từng hướng'], { s: 14, w: 700, c: INK }, 18);
  const gx = cx0 + 30, gw = cw - 50, gy0 = 380, gh = 200; // plot box: x from gx to gx+gw, y from gy0-gh to gy0
  s += L(gx, gy0, gx + gw, gy0, SL, { w: 1.2 }) + L(gx, gy0, gx, gy0 - gh, SL, { w: 1.2 });
  const X = (th) => gx + ((th + 45) / 90) * gw;
  const expected = (th) => 150 * Math.pow(Math.cos(deg(th)), 2.2) + 10;
  const bump = (th) => 26 * Math.exp(-Math.pow((th - 21.5) / 5.5, 2));
  let pe = '', pm = '';
  for (let th = -45; th <= 45; th += 1) {
    const ye = gy0 - expected(th), ym = gy0 - expected(th) - bump(th);
    pe += `${th === -45 ? 'M' : 'L'} ${X(th).toFixed(1)} ${ye.toFixed(1)} `;
    pm += `${th === -45 ? 'M' : 'L'} ${X(th).toFixed(1)} ${ym.toFixed(1)} `;
  }
  s += P(pe, '#64748B', { w: 2, d: '6 4' });
  s += P(pm, TEAL, { w: 2.6 });
  s += T(gx + gw / 2, gy0 + 20, 'hướng tới', { s: 11.4, a: 'middle', c: SL });
  s += T(gx, gy0 + 20, 'trái', { s: 10.8, a: 'start', c: SL }) + T(gx + gw, gy0 + 20, 'phải', { s: 10.8, a: 'end', c: SL });
  s += `<text x="${gx - 10}" y="${gy0 - gh / 2}" transform="rotate(-90 ${gx - 10} ${gy0 - gh / 2})" text-anchor="middle" font-size="11.4" fill="${SL}">số muon</text>`;
  const bxp = X(21.5), byp = gy0 - expected(21.5) - bump(21.5);
  s += L(bxp + 4, byp - 4, bxp + 18, byp - 36, TEAL, { w: 1.2 });
  s += lines(cx0 + 120, byp - 52, ['phần dư ra:', 'có khoảng trống'], { s: 11.6, w: 700, c: TEAL }, 14);
  // legend
  const ly = 432;
  s += L(cx0 + 16, ly, cx0 + 44, ly, '#64748B', { w: 2, d: '6 4' }) + lines(cx0 + 52, ly + 4, ['dự tính nếu khối đá', 'đặc hoàn toàn'], { s: 11.6, c: INK }, 15);
  s += L(cx0 + 16, ly + 44, cx0 + 44, ly + 44, TEAL, { w: 2.6 }) + T(cx0 + 52, ly + 48, 'số đếm thực tế', { s: 11.6, c: INK });
  s += T(28, 550, 'Sơ đồ: KnowledgeVerse, theo mô tả phương pháp trong Procureur và cộng sự, Nature Communications 2023.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-muon-principle.svg', s);
}

// 2. Alvarez in Khafre's pyramid: the probed cone, to scale
{
  const W = 760, H = 566;
  let s = head(W, H, 'Mặt cắt kim tự tháp Khafre vẽ theo tỉ lệ, cạnh đáy 215,5 m, cao ban đầu khoảng 145 m. Máy dò của nhóm Luis Alvarez đặt trong phòng Belzoni, gần tâm đáy. Vùng đá máy nhìn được là một hình nón có đỉnh ở phòng Belzoni, lệch tối đa 35 độ so với phương thẳng đứng, chiếm 19% thể tích kim tự tháp; trong vùng ấy không có phòng nào cỡ các phòng đã biết. Bên phải là bài thử trước đó: nhìn từ trên xuống, kim tự tháp có bốn đường gờ chéo; muon đi qua một điểm cách đường gờ 10 m xuyên ít hơn 2,3 m đá nên tới nhiều hơn 5%, còn một phòng cao 5 m sẽ cho mức dư khoảng 10%. Nhóm đã đo hướng của hơn một triệu muon, mỗi hạt xuyên trung bình khoảng 100 m đá vôi.');
  s += T(28, 42, 'Máy dò dưới kim tự tháp Khafre nhìn được 19% khối đá', { s: 21, w: 700 });
  s += T(28, 66, 'Theo Alvarez và cộng sự, Science, 1970. Mặt cắt vẽ theo tỉ lệ: cạnh đáy 215,5 m, cao ban đầu khoảng 145 m.', { s: 13.2, c: SL });

  const k = 2, bx0 = 36, byB = 500, base = 215.5 * k, hgt = 145 * k;
  const apx = bx0 + base / 2, apy = byB - hgt;
  s += P(`M ${bx0} ${byB} L ${apx} ${apy} L ${bx0 + base} ${byB} Z`, STONE_ST, { f: STONE, w: 1.5 });
  // cone (half-angle 35 deg) inside pyramid
  const slope = hgt / (base / 2);
  const t = (base / 2) * slope / (Math.cos(deg(35)) + slope * Math.sin(deg(35)));
  const lx = apx - t * Math.sin(deg(35)), ly = byB - t * Math.cos(deg(35)), rx = apx + t * Math.sin(deg(35));
  s += P(`M ${apx} ${byB} L ${lx.toFixed(1)} ${ly.toFixed(1)} L ${apx} ${apy} L ${rx.toFixed(1)} ${ly.toFixed(1)} Z`, TEAL, { f: LTEAL, w: 1.6 });
  // dashed continuation of cone edges outside
  const ext = 360;
  s += L(lx.toFixed(1), ly.toFixed(1), (apx - ext * Math.sin(deg(35))).toFixed(1), (byB - ext * Math.cos(deg(35))).toFixed(1), TEAL, { w: 1.2, d: '5 4' });
  s += L(rx.toFixed(1), ly.toFixed(1), (apx + ext * Math.sin(deg(35))).toFixed(1), (byB - ext * Math.cos(deg(35))).toFixed(1), TEAL, { w: 1.2, d: '5 4' });
  // vertical axis and angle arc
  s += L(apx, byB, apx, byB - 120, SL, { w: 1, d: '3 3' });
  const ar = 70; const a0 = -90, a1 = -90 + 35;
  s += `<path d="M ${apx} ${byB - ar} A ${ar} ${ar} 0 0 1 ${(apx + ar * Math.sin(deg(35))).toFixed(1)} ${(byB - ar * Math.cos(deg(35))).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
  s += T(apx + 26, byB - 78, '35°', { s: 13, w: 700, c: INK });
  // Belzoni chamber
  s += R(apx - 14, byB - 2, 28, 12, INK, { rx: 2 });
  s += L(apx + 16, byB + 6, apx + 60, byB + 30, SL, { w: 1 }) + T(apx + 64, byB + 36, 'phòng Belzoni: đặt máy dò', { s: 12.2, c: INK });
  s += T(bx0, byB + 36, '215,5 m', { s: 12, c: SL });
  s += L(bx0, byB + 14, bx0 + base, byB + 14, SL, { w: 1 }) + L(bx0, byB + 9, bx0, byB + 19, SL, { w: 1 }) + L(bx0 + base, byB + 9, bx0 + base, byB + 19, SL, { w: 1 });
  // labels for cone
  s += lines(apx - 60, 354, ['vùng dò được:', '19% thể tích'], { s: 12.6, w: 700, c: TEAL }, 16);
  s += lines(46, 112, ['Trong vùng tô màu không có phòng nào', 'cỡ các phòng đã biết trong các kim tự tháp lớn.'], { s: 12.4, c: INK, w: 700 }, 17);
  s += lines(46, 150, ['Phần còn lại, 81% thể tích, chưa được dò.'], { s: 12.4, c: SL }, 17);

  // right panel: the corner test
  const px = 494, py = 92, pw = 238;
  s += R(px, py, pw, 446, '#FFFFFF', { rx: 10, st: '#E2E8F0' });
  s += lines(px + 14, py + 26, ['Bài thử trước:', 'thấy được bốn đường gờ'], { s: 14, w: 700, c: AMB }, 18);
  const qx = px + 44, qy = py + 70, qs = 150;
  s += R(qx, qy, qs, qs, STONE, { rx: 0, st: STONE_ST });
  s += L(qx, qy, qx + qs, qy + qs, AMB, { w: 2.2 }) + L(qx + qs, qy, qx, qy + qs, AMB, { w: 2.2 });
  s += C(qx + qs / 2, qy + qs / 2, 5, INK);
  s += T(qx + qs / 2, qy + qs + 18, 'nhìn từ trên xuống', { s: 11.2, a: 'middle', c: SL });
  s += lines(px + 14, py + 278, ['Đi qua chỗ cách gờ 10 m, muon', 'xuyên ít hơn 2,3 m đá nên tới', 'nhiều hơn 5%.'], { s: 12.2, c: INK }, 17);
  s += lines(px + 14, py + 340, ['Một phòng cao 5 m sẽ cho', 'mức dư khoảng 10%, rõ gấp đôi.'], { s: 12.2, c: INK }, 17);
  s += lines(px + 14, py + 392, ['Từ đầu năm 1968: hơn 1 triệu', 'muon, mỗi hạt xuyên trung bình', 'khoảng 100 m đá vôi.'], { s: 12.2, c: SL }, 17);
  s += T(28, 554, 'Sơ đồ: KnowledgeVerse, theo Alvarez và cộng sự, Science 167 (1970): 832-839. Mặt cắt hình nón vẽ trên một mặt phẳng; 19% là tỉ lệ thể tích.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-muon-alvarez-cone.svg', s);
}

// 3. Sizes to scale: Grand Gallery, Big Void, North Face Corridor
{
  const W = 760, H = 540;
  let s = head(W, H, 'Ba khoảng rỗng trong kim tự tháp Khufu vẽ cùng một tỉ lệ, nhìn từ bên cạnh, chưa tính độ dốc. Trên cùng: Đại Hành lang, dài 46,7 m, cao 8,6 m. Giữa: khoảng trống lớn tìm thấy năm 2017, vẽ bằng nét đứt vì hình dạng thật chưa rõ; nó dài ít nhất 30 m, mặt cắt có lẽ cỡ Đại Hành lang. Dưới cùng: hành lang sau cụm đá chữ V, đo năm 2023, dài khoảng 9 m, mặt cắt khoảng 2 m nhân 2 m. Một người cao 1,7 m đứng cạnh để so sánh, và một thước tỉ lệ 10 m.');
  s += T(28, 42, 'Ba khoảng rỗng trong kim tự tháp Khufu, vẽ cùng tỉ lệ', { s: 21, w: 700 });
  s += T(28, 66, 'Nhìn từ bên cạnh; chưa tính độ dốc của Đại Hành lang. Người đứng cạnh cao 1,7 m.', { s: 13.2, c: SL });
  const k = 11, x0 = 40;
  const person = (x, yb) => { const h = 1.7 * k; return C(x, yb - h + 2.2, 2.2, INK) + L(x, yb - h + 4.4, x, yb - h * 0.42, INK, { w: 1.6 }) + L(x, yb - h * 0.42, x - 2.6, yb, INK, { w: 1.4 }) + L(x, yb - h * 0.42, x + 2.6, yb, INK, { w: 1.4 }) + L(x - 3.4, yb - h * 0.7, x + 3.4, yb - h * 0.7, INK, { w: 1.4 }); };

  // Grand Gallery
  const gy = 96, gl = 46.7 * k, gh = 8.6 * k;
  s += R(x0, gy, gl, gh, LTEAL, { rx: 2, st: TEAL });
  s += person(x0 + gl + 16, gy + gh);
  s += T(x0, gy + gh + 22, 'Đại Hành lang: dài 46,7 m, cao 8,6 m, rộng từ 2,1 m ở dưới tới 1,0 m ở trên', { s: 12.6, w: 700, c: TEAL });

  // Big Void (dashed, shape unknown)
  const vy = 246, vl = 30 * k, vh = 8.6 * k;
  s += `<rect x="${x0}" y="${vy}" width="${vl}" height="${vh}" rx="2" fill="#F8FAFC" stroke="${AMB}" stroke-width="2" stroke-dasharray="7 5"/>`;
  s += A(x0 + vl + 6, vy + vh / 2, x0 + vl + 56, vy + vh / 2, AMB, 2);
  s += T(x0 + vl / 2, vy + vh / 2 + 5, '?', { s: 26, w: 700, a: 'middle', c: AMB });
  s += lines(x0 + vl + 72, vy + 40, ['dài ít nhất 30 m, có thể dài hơn.', 'Mặt cắt có lẽ cỡ Đại Hành lang;', 'hình dạng thật chưa rõ.'], { s: 12.6, c: INK }, 18);
  s += T(x0 + vl + 72, vy + 22, 'Khoảng trống lớn (2017):', { s: 12.6, w: 700, c: AMB });

  // North Face Corridor
  const ny = 400, nl = 9 * k, nh = 2 * k;
  s += R(x0, ny, nl, nh, LAMB, { rx: 2, st: '#92400E' });
  s += person(x0 + nl + 14, ny + nh);
  s += lines(x0 + 150, ny + 20, ['dài khoảng 9 m, mặt cắt khoảng 2 × 2 m.', 'Đã nhìn thấy qua ống nội soi.'], { s: 12.6, c: INK }, 18);
  s += T(x0 + 150, ny + 2, 'Hành lang sau cụm đá chữ V (2023):', { s: 12.6, w: 700, c: '#92400E' });

  // scale bar
  const sy = 476;
  s += R(x0, sy, 10 * k, 6, INK, { rx: 1 }) + R(x0 + 10 * k, sy, 10 * k, 6, '#FFFFFF', { rx: 1, st: INK });
  s += T(x0, sy + 24, '0', { s: 11.4, c: SL }) + T(x0 + 10 * k, sy + 24, '10 m', { s: 11.4, a: 'middle', c: SL }) + T(x0 + 20 * k, sy + 24, '20 m', { s: 11.4, a: 'middle', c: SL });
  s += T(28, 526, 'Sơ đồ: KnowledgeVerse, theo Morishima và cộng sự, Nature 2017, và Procureur và cộng sự, Nature Communications 2023.', SRC);
  s += tail;
  writeFileSync(OUT + 'kv-diag-muon-void-scale.svg', s);
}
console.log('ok');
