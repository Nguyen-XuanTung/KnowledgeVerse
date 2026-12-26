// Việt Nam kỳ thú, st-157: muối quyết định ai làm việc trong thùng chượp (Mesnard và Rosé, Annales de l'Institut Pasteur 34, 1920).
// Run: node scripts/diagram-sources/vietnam/st-157-nuocmam-salt.mjs  (writes into public/media/diagrams/)
import { writeFileSync, OUT, head, tail, T, lines, R, L, bar, TEAL, AMB, INK, SL, MUTE, LTEAL, LAMB, SRC, RED, LRED } from '../renaissance/helpers.mjs';
const out = (name, svg) => { writeFileSync(OUT + name, svg); console.log('wrote', name); };

{
  const W = 760, H = 500; let s = head(W, H, 'Ít muối thì vi khuẩn làm thối, đủ muối thì ruột cá làm ra nước mắm');
  s += T(24, 36, 'Muối quyết định ai làm việc trong thùng chượp', { s: 17, w: 700 });
  s += T(24, 58, 'Thí nghiệm của J. Mesnard và E. Rosé năm 1920: đạm trong nước ngâm cá sau một tháng nằm ở dạng nào', { s: 12.5, c: SL });

  // chart panel
  s += R(24, 74, 468, 330, '#F4F1EA', { rx: 10 });
  const gx = 150, gw = 230; // 0..60 percent
  const X = (p) => gx + (p / 60) * gw;
  s += T(36, 98, 'Phần trăm nitơ tổng số', { s: 13, w: 700, c: TEAL });
  for (const p of [0, 20, 40, 60]) { s += L(X(p), 112, X(p), 284, '#E2E0D8', { w: 1 }); s += T(X(p), 300, p + '%', { s: 10.5, a: 'middle', c: SL }); }
  // group 1: low salt
  s += lines(36, 140, ['Nước muối nhạt', '10 đến 16,9%'], { s: 12, w: 700, c: RED }, 16);
  s += T(36, 176, 'vi khuẩn sinh sôi', { s: 11, c: SL });
  s += bar(gx, 128, X(40) - gx, 18, RED) + `<rect x="${X(40)}" y="128" width="${(X(50) - X(40)).toFixed(1)}" height="18" fill="${LRED}" stroke="${RED}" stroke-width="1" stroke-dasharray="3 2"/>`;
  s += T(X(50) + 6, 142, 'amoniac 40 đến 50%', { s: 11.5, c: RED, w: 700 });
  s += bar(gx, 152, X(14) - gx, 18, TEAL) + `<rect x="${X(14)}" y="152" width="${(X(22) - X(14)).toFixed(1)}" height="18" fill="${LTEAL}" stroke="${TEAL}" stroke-width="1" stroke-dasharray="3 2"/>`;
  s += T(X(22) + 6, 166, 'amino acid 14 đến 22%', { s: 11.5, c: TEAL, w: 700 });
  // group 2: normal nuoc mam
  s += lines(36, 236, ['Nước mắm thường', 'ít nhất 24% muối'], { s: 12, w: 700, c: TEAL }, 16);
  s += T(36, 272, 'vi khuẩn rất ít', { s: 11, c: SL });
  s += bar(gx, 224, X(11) - gx, 18, RED);
  s += T(X(11) + 6, 238, 'amoniac 11%', { s: 11.5, c: RED, w: 700 });
  s += bar(gx, 248, X(40) - gx, 18, TEAL);
  s += T(X(40) + 6, 262, 'amino acid 40%', { s: 11.5, c: TEAL, w: 700 });
  s += lines(36, 330, ['Phần sọc nhạt: khoảng dao động giữa các mẫu.', 'Amoniac là dấu vết của vi khuẩn phân hủy đạm; amino acid là', 'sản phẩm của men tiêu hóa trong ruột cá, cho vị ngọt đạm.'], { s: 11.5, c: INK }, 16);

  // right column: the rule
  s += R(504, 74, 232, 160, LAMB, { rx: 10 });
  s += T(516, 98, 'Quy tắc họ rút ra', { s: 13, w: 700, c: AMB });
  s += lines(516, 120, ['Muối vừa đủ để men của cá', 'làm được nhiều việc nhất,', 'mà vẫn chặn được vi khuẩn.', 'Nước chượp không dưới 20%', 'muối, tốt nhất 20 đến 25%.', 'Mặn quá, men cá cũng ngừng.'], { s: 12, c: INK }, 17);
  s += R(504, 246, 232, 158, LTEAL, { rx: 10 });
  s += T(516, 270, 'Điều năm 1920 chưa thấy', { s: 13, w: 700, c: TEAL });
  s += lines(516, 292, ['Một số vi khuẩn chịu được độ', 'mặn ấy. Giải trình tự ADN năm', '2026 ở Phú Quốc: Tetragenococcus', 'halophilus chiếm tới 66% cộng', 'đồng vi khuẩn sau 6 tháng ủ, và', 'góp enzyme cắt đạm, tạo hương.'], { s: 12, c: INK }, 17);

  s += R(24, 414, 712, 30, '#EEF1F4', { rx: 8 });
  s += T(36, 434, 'Mẫu so sánh: nước mắm ủ đúng cách sau một tháng, so với cá ngâm trong nước muối 10%, 13,5% và 16,9%.', { s: 12, c: INK });
  s += lines(24, 466, ['Nguồn: J. Mesnard, E. Rosé, "Recherches complémentaires sur la fabrication du nuoc-mam", Annales de l\'Institut Pasteur 34 (1920)', '622-649; T. T. T. Vu và cộng sự, Applied Food Research 6 (2026) 102125. Sơ đồ của KnowledgeVerse.'], SRC, 14);
  out('vn-diag-nuocmam-salt.svg', s + tail);
}
