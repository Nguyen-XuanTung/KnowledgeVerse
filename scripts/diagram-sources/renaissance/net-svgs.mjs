import { writeFileSync, OUT, head, tail, T, lines, R, L, C, P, A, box, S1, S2, LS1, LS2, GREY, LGREY, INK, SL, SRC, RED, LRED, TEAL, LTEAL, AMB, LAMB, GRN, LGRN, vn } from './helpers.mjs';

// 1. Tonga, 15 January 2022: how a nation went offline
{
  const W = 760, H = 560;
  let s = head(W, H, 'Sơ đồ dòng thời gian ngày 15/1/2022 ở Tonga, giờ UTC. 04:15 vụ nổ lớn ở núi lửa Hunga. 04:30 cáp trong nước bị đứt. 05:44 cáp quốc tế bị đứt cách núi lửa khoảng 70 km, Tonga mất toàn bộ Internet quốc tế. Bên dưới là ba ô: hơn 89 km cáp quốc tế đứt hoặc bị vùi, 105 km cáp trong nước bị ảnh hưởng; tàu sửa cáp gần nhất ở Papua New Guinea cách 2.500 km, cần hơn 100 km cáp thay thế; cáp quốc tế sửa xong sau 5 tuần, cáp trong nước sau 18 tháng.');
  s += T(28, 42, 'Một buổi chiều, cả một quốc gia rời mạng', { s: 21, w: 700 });
  s += lines(28, 66, ['Tonga, ngày 15/1/2022. Giờ UTC; giờ địa phương sớm hơn 13 tiếng (04:15 UTC là 17:15 ở Tonga).'], { s: 13.2, c: SL }, 18);
  const x0 = 70, x1 = 700, y = 150;
  s += A(x0 - 20, y, x1 + 20, y, INK, 1.8);
  const ev = [
    [0, '03:47', 'cột tro thấp', 'xuất hiện', GREY],
    [28, '04:15', 'vụ nổ lớn', 'ở núi lửa Hunga', RED],
    [43, '04:30', 'đứt cáp', 'trong nước', S2],
    [117, '05:44', 'đứt cáp quốc tế:', 'mất Internet ra thế giới', RED],
  ];
  const sx = (m) => x0 + (m / 130) * (x1 - x0);
  ev.forEach(([m, t, a, b, c], i) => {
    const x = sx(m), up = i % 2 === 0;
    s += C(x, y, 8, c);
    s += T(x, up ? y - 44 : y + 32, t, { s: 14, w: 700, a: 'middle', c });
    s += T(x, up ? y - 26 : y + 50, a, { s: 12.3, a: 'middle', c: INK }) + T(x, up ? y - 12 : y + 64, b, { s: 12.3, a: 'middle', c: INK });
  });
  s += T(sx(80), y + 104, 'dòng chảy đáy biển tới 122 km/giờ, chạy xa hơn 100 km', { s: 12.5, a: 'middle', i: 1, c: SL });
  s += P(`M ${sx(28)} ${y + 84} L ${sx(117)} ${y + 84}`, SL, { w: 1.2, d: '4 4' });
  const bx = [[28, 'Thiệt hại', S2, LS2, ['hơn 89 km cáp quốc tế đứt', 'hoặc bị vùi quá sâu để vớt;', '105 km cáp trong nước bị', 'ảnh hưởng; một đoạn bị đẩy', 'lệch 5 km về phía núi lửa']], [276, 'Sửa chữa', TEAL, LTEAL, ['tàu sửa cáp gần nhất ở', 'Papua New Guinea, cách', '2.500 km; cần hơn 100 km', 'cáp thay thế']], [524, 'Bao lâu', RED, LRED, ['cáp quốc tế: 5 tuần', 'cáp trong nước: 18 tháng,', 'liên lạc trong nước bị hạn', 'chế suốt thời gian ấy']]];
  bx.forEach(([x, t, c, lc, body]) => { s += box(x, 300, 208, 168, lc, t, c, body, { bs: 12.5, dy: 18, ts: 15 }); });
  s += lines(28, H - 46, ['Nguồn: Clare và cộng sự, "Fast and destructive density currents created by ocean-entering volcanic eruptions", Science 381 (2023):', '1085-1092, tóm tắt và bản thảo được chấp nhận của tác giả (NERC Open Research Archive).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-tonga-cable-break-2022.svg', s + tail);
}

// 2. DNS and BGP: the phone book and the road map (Facebook 2021)
{
  const W = 760, H = 610;
  let s = head(W, H, 'Sơ đồ hai bước để mở một trang web. Bước 1, DNS như danh bạ: điện thoại hỏi máy phân giải DNS facebook.com ở địa chỉ nào, máy phân giải hỏi máy chủ DNS của Facebook rồi trả về địa chỉ IP. Bước 2, BGP như bản đồ đường: các mạng tự trị quảng bá cho nhau đường tới từng dải địa chỉ, gói tin theo đó mà đi. Ngày 4/10/2021, mạng xương sống của Facebook bị ngắt, các máy chủ DNS của Facebook tự rút quảng bá BGP; không ai tìm được đường tới chúng, máy phân giải trả lỗi SERVFAIL, và lượng truy vấn tới máy phân giải của Cloudflare tăng gấp 30 lần.');
  s += T(28, 42, 'Danh bạ và bản đồ đường của Internet', { s: 21, w: 700 });
  s += lines(28, 66, ['Mở một trang web cần hai bước. Nếu bước nào mất, trang không mở được dù máy chủ vẫn chạy.'], { s: 13.2, c: SL }, 18);
  // DNS row
  s += R(28, 90, 704, 150, LTEAL, { rx: 12 });
  s += T(44, 116, 'Bước 1. DNS, cuốn danh bạ: tên miền → địa chỉ', { s: 15, w: 700, c: TEAL });
  const nodes = [[60, 'điện thoại', 'của bạn'], [290, 'máy phân giải DNS', '(ví dụ 1.1.1.1)'], [530, 'máy chủ DNS', 'của Facebook']];
  nodes.forEach(([x, a, b]) => { s += R(x, 140, 170, 56, '#FFFFFF', { rx: 8, st: TEAL }) + T(x + 85, 164, a, { s: 13, w: 700, a: 'middle', c: TEAL }) + T(x + 85, 182, b, { s: 11.5, a: 'middle', c: SL }); });
  s += A(232, 160, 288, 160, TEAL, 2) + A(462, 160, 528, 160, TEAL, 2);
  s += A(528, 180, 462, 180, TEAL, 2) + A(288, 180, 232, 180, TEAL, 2);
  s += T(260, 218, '"facebook.com ở đâu?"', { s: 11.5, a: 'middle', i: 1, c: INK }) + T(495, 218, 'trả về địa chỉ IP', { s: 11.5, a: 'middle', i: 1, c: INK });
  // BGP row
  s += R(28, 256, 704, 150, LS1, { rx: 12 });
  s += T(44, 282, 'Bước 2. BGP, bản đồ đường: địa chỉ → đường đi qua các mạng', { s: 15, w: 700, c: S1 });
  const as = [[80, 'mạng A'], [250, 'mạng B'], [420, 'mạng C'], [590, 'mạng của Facebook']];
  as.forEach(([x, n], i) => { s += C(x + 50, 350, 30, '#FFFFFF', { st: S1, sw: 2 }) + T(x + 50, 396, n, { s: 12, a: 'middle', c: INK }); if (i < 3) s += L(x + 82, 350, x + 218, 350, S1, { w: 2 }); });
  s += T(390, 312, 'mỗi mạng báo cho mạng bên cạnh: "đường tới dải địa chỉ này đi qua tôi"', { s: 11.5, a: 'middle', i: 1, c: INK });
    // What happened
  s += R(28, 422, 704, 128, LRED, { rx: 12 });
  s += T(44, 448, 'Ngày 4/10/2021 đã xảy ra gì', { s: 15, w: 700, c: RED });
  s += lines(44, 472, ['1. Một lệnh bảo trì vô tình ngắt toàn bộ mạng xương sống nối các trung tâm dữ liệu của Facebook.', '2. Máy chủ DNS của Facebook không liên lạc được với trung tâm dữ liệu nên tự rút quảng bá BGP.', '3. Không mạng nào còn đường tới máy chủ DNS ấy, nên máy phân giải trả lỗi SERVFAIL.', '4. Người dùng và ứng dụng thử lại liên tục; máy phân giải của Cloudflare nhận gấp 30 lần lượng truy vấn.'], { s: 12.3, c: INK }, 18);
  s += lines(28, H - 38, ['Nguồn: Meta Engineering, "More details about the October 4 outage" (5/10/2021); Cloudflare, "Understanding how Facebook', 'disappeared from the Internet" (4/10/2021).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-dns-bgp-facebook-2021.svg', s + tail);
}

// 3. Facebook outage timeline (UTC)
{
  const W = 760, H = 380;
  let s = head(W, H, 'Dòng thời gian sự cố Facebook ngày 4/10/2021 theo giờ UTC, do Cloudflare ghi nhận. 15:40 thay đổi định tuyến từ Facebook tăng vọt. Khoảng 15:50 facebook.com không còn phân giải được qua 1.1.1.1. 15:58 Facebook ngừng quảng bá đường tới các dải địa chỉ DNS. Khoảng 21:00 hoạt động BGP trở lại, cao nhất lúc 21:17. 21:20 facebook.com phân giải lại được. 21:28 Facebook nối lại với Internet. Khoảng thời gian không truy cập được là chừng 5 tiếng rưỡi.');
  s += T(28, 42, 'Năm tiếng rưỡi biến mất khỏi Internet', { s: 21, w: 700 });
  s += lines(28, 66, ['Sự cố Facebook ngày 4/10/2021, giờ UTC, theo ghi nhận của Cloudflare.'], { s: 13.2, c: SL }, 18);
  const x0 = 60, x1 = 700, y = 196;
  const t0 = 15.5, t1 = 21.6, sx = (h) => x0 + ((h - t0) / (t1 - t0)) * (x1 - x0);
  s += R(sx(15 + 50 / 60), y - 14, sx(21 + 20 / 60) - sx(15 + 50 / 60), 28, LRED, { rx: 6 });
  s += T((sx(15 + 50 / 60) + sx(21 + 20 / 60)) / 2, y + 5, 'facebook.com không phân giải được qua 1.1.1.1', { s: 12.5, w: 700, a: 'middle', c: RED });
  s += L(x0, y + 26, x1, y + 26, INK, { w: 1.5 });
  for (let h = 16; h <= 21; h++) { s += L(sx(h), y + 22, sx(h), y + 30, INK, { w: 1.2 }) + T(sx(h), y + 46, `${h}:00`, { s: 11.5, a: 'middle', c: SL }); }
  const ev = [[15 + 40 / 60, '15:40', ['thay đổi định tuyến', 'tăng vọt'], -1], [15 + 58 / 60, '15:58', ['rút đường tới', 'dải địa chỉ DNS'], 1], [21 + 17 / 60, '21:17', ['hoạt động BGP', 'trở lại, cao nhất'], -1], [21 + 28 / 60, '21:28', ['nối lại với', 'Internet'], 1]];
  ev.forEach(([h, t, txt, dir]) => {
    const x = sx(h);
    const yy = dir < 0 ? y - 64 : y + 78;
    s += L(x, dir < 0 ? y - 16 : y + 30, x, dir < 0 ? yy + 22 : yy - 14, GREY, { w: 1.2, d: '3 3' });
    s += T(x, yy - (dir < 0 ? 20 : 0), t, { s: 13, w: 700, a: 'middle', c: INK });
    s += lines(x, yy + (dir < 0 ? -4 : 16), txt, { s: 11.5, a: 'middle', c: SL }, 14);
  });
  s += lines(28, H - 38, ['Nguồn: Cloudflare, "Understanding how Facebook disappeared from the Internet" (4/10/2021).', 'Khoảng 5 tiếng rưỡi (15:50 tới 21:20) là phép tính của KnowledgeVerse.'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-facebook-outage-2021-timeline.svg', s + tail);
}

// 4. The Internet in numbers
{
  const W = 760, H = 520;
  let s = head(W, H, 'Bảng số liệu về hạ tầng Internet. Hơn 80 nghìn mạng tự trị trong bảng định tuyến ngày 25/12/2026, khoảng 1,09 triệu dải địa chỉ IPv4. 13 tên máy chủ gốc DNS do 12 tổ chức vận hành, gồm 2.060 bản sao đang chạy. Hơn 600 tuyến cáp biển đang chạy hoặc dự kiến, hơn 1,5 triệu km cáp đang hoạt động. Khoảng 200 sự cố cáp mỗi năm, hai phần ba do tàu đánh cá và neo tàu. Vệ tinh chỉ chiếm 0,37% dung lượng quốc tế của Mỹ theo số liệu FCC năm 2013.');
  s += T(28, 42, 'Không có một công tắc chung', { s: 21, w: 700 });
  s += lines(28, 66, ['Internet là hàng chục nghìn mạng độc lập tự thỏa thuận đường đi với nhau, chạy trên cáp có thật dưới đáy biển.'], { s: 13.2, c: SL }, 18);
  const cards = [
    [28, 96, LS1, S1, '80.251', 'mạng tự trị (AS) đang quảng bá đường đi', 'trong bảng định tuyến ngày 25/12/2026'],
    [392, 96, LS1, S1, '1,09 triệu', 'dải địa chỉ IPv4 trong bảng định tuyến', 'toàn cầu, tháng 12/2026'],
    [28, 214, LTEAL, TEAL, '13 tên, 2.060 bản sao', 'máy chủ gốc DNS, do 12 tổ chức độc lập', 'vận hành (25/12/2026)'],
    [392, 214, LTEAL, TEAL, 'hơn 1,5 triệu km', 'cáp biển đang hoạt động đầu năm 2026,', 'trên hơn 600 tuyến đang chạy hoặc dự kiến'],
    [28, 332, LAMB, AMB, 'khoảng 200', 'sự cố cáp biển mỗi năm; hai phần ba do', 'tàu đánh cá và neo tàu kéo lê'],
    [392, 332, LAMB, AMB, '0,37%', 'dung lượng quốc tế của Mỹ đi qua vệ tinh', '(số liệu FCC năm 2013); còn lại là cáp'],
  ];
  cards.forEach(([x, y, bg, c, big, a, b]) => {
    s += R(x, y, 340, 104, bg, { rx: 12 });
    s += T(x + 18, y + 42, big, { s: 26, w: 700, c });
    s += T(x + 18, y + 70, a, { s: 12.5, c: INK }) + T(x + 18, y + 88, b, { s: 12.5, c: INK });
  });
  s += lines(28, H - 60, ['Nguồn: CIDR Report ngày 25/12/2026; Root Server Technical Operations, root-servers.org (25/12/2026);', 'TeleGeography, Submarine Cable Frequently Asked Questions (2026), dẫn dữ liệu của Ủy ban Bảo vệ Cáp Quốc tế (ICPC) và Ủy ban', 'Truyền thông Liên bang Mỹ (FCC).'], SRC, 15);
  writeFileSync(OUT + 'kv-chart-internet-by-numbers.svg', s + tail);
}

// 5. What stops and what keeps working: it depends on where the server is
{
  const W = 760, H = 590;
  let s = head(W, H, 'Sơ đồ ba vòng tròn đồng tâm. Vòng trong cùng: dịch vụ có máy chủ trong cùng tòa nhà hoặc cùng mạng nội bộ, vẫn chạy khi mất kết nối liên mạng. Vòng giữa: dịch vụ có máy chủ trong nước, chạy được nếu mạng trong nước còn nối với nhau, như mạng thông tin quốc gia của Iran năm 2019. Vòng ngoài: dịch vụ có máy chủ ở nước khác hoặc trên đám mây, dừng hẳn. Bên phải là ba ví dụ có thật: Iran 11/2019, phần lớn người dân chỉ dùng được mạng nội địa; Interac 7/2022, thẻ ghi nợ và chuyển tiền dừng khi mạng Rogers sập; Facebook 10/2021, kỹ sư phải tới tận trung tâm dữ liệu vì công cụ truy cập từ xa chạy trên chính mạng bị sập.');
  s += T(28, 42, 'Thứ gì dừng, thứ gì còn chạy?', { s: 21, w: 700 });
  s += lines(28, 66, ['Câu trả lời phụ thuộc máy chủ của dịch vụ nằm ở đâu so với bạn. Cách chia ba vòng là của KnowledgeVerse.'], { s: 13.2, c: SL }, 18);
  const cx = 200, cy = 300;
  s += C(cx, cy, 170, LRED) + C(cx, cy, 112, LAMB) + C(cx, cy, 56, LGRN);
  s += T(cx, cy - 4, 'cùng tòa nhà,', { s: 12, w: 700, a: 'middle', c: GRN }) + T(cx, cy + 12, 'mạng nội bộ', { s: 12, w: 700, a: 'middle', c: GRN });
  s += T(cx, cy - 78, 'trong nước', { s: 12.5, w: 700, a: 'middle', c: AMB });
  s += T(cx, cy - 136, 'nước ngoài, đám mây', { s: 12.5, w: 700, a: 'middle', c: RED });
  s += T(cx, cy + 92, 'có thể còn, nếu mạng', { s: 11.5, a: 'middle', c: INK }) + T(cx, cy + 106, 'trong nước vẫn nối nhau', { s: 11.5, a: 'middle', c: INK });
  s += T(cx, cy + 148, 'dừng hẳn', { s: 12, w: 700, a: 'middle', c: RED });
  const ex = [
    [400, 104, LAMB, AMB, 'Iran, 11/2019', ['Mất kết nối quốc tế khoảng một tuần. Phần', 'lớn người dân chỉ dùng được mạng nội địa,', 'nơi đặt các trang và dịch vụ của Iran; một', 'số ngân hàng, doanh nghiệp vẫn ra được.']],
    [400, 250, LRED, RED, 'Interac, 7/2022', ['Mạng Rogers ở Canada sập: thẻ ghi nợ', 'Interac và chuyển tiền e-Transfer ngừng.', 'Các mạng dự phòng không cứu được; sau', 'đó Interac thêm nhà mạng thứ hai.']],
    [400, 396, LS1, S1, 'Facebook, 10/2021', ['Mất cả mạng chính lẫn mạng truy cập dự', 'phòng: kỹ sư phải tới tận trung tâm dữ', 'liệu, nơi vốn được thiết kế để khó vào', 'và khó can thiệp.']],
  ];
  ex.forEach(([x, y, bg, c, t, body]) => { s += box(x, y, 332, 134, bg, t, c, body, { bs: 12.3, dy: 17, ts: 14.5 }); });
  s += lines(28, H - 30, ['Nguồn: OONI, IODA/CAIDA và Kandoo (23/11/2019); Interac, Statement on Rogers outage (2022, cập nhật 2023); Meta Engineering (5/10/2021).'], SRC, 15);
  writeFileSync(OUT + 'kv-diag-what-stops-what-stays.svg', s + tail);
}
console.log('ok');
