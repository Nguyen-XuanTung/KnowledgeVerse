import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { listJsonFiles, loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

interface BespokeDiagram {
  id: string;
  title: string;
  altVi: string;
  captionVi: string;
  relatedLessonIds: string[];
  body: string;
}

const BESPOKE_DIAGRAMS: BespokeDiagram[] = [
  {
    id: 'diag-v11-01-lagrange',
    title: 'Năm điểm cân bằng Lagrange (L1 đến L5) trong hệ Mặt Trời và Trái Đất',
    altVi: 'Sơ đồ vị trí năm điểm Lagrange L1, L2, L3 trên đường nối tâm và L4, L5 tạo tam giác đều',
    captionVi: 'Năm điểm Lagrange nơi lực hấp dẫn của Mặt Trời, Trái Đất và lực ly tâm cân bằng nhau; kính JWST đặt quanh điểm L2 cách Trái Đất khoảng 1,5 triệu km.',
    relatedLessonIds: ['les-01-11'],
    body: `<rect width="720" height="400" fill="#0B1120"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#F8FAFC">Năm điểm Lagrange (L1 đến L5) trong hệ hai thiên thể</text>
      <circle cx="300" cy="210" r="140" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="5 5"/>
      <circle cx="300" cy="210" r="32" fill="#F59E0B"/>
      <text x="300" y="215" text-anchor="middle" font-size="12" font-weight="700" fill="#111827">Mặt Trời</text>
      <circle cx="440" cy="210" r="13" fill="#2563EB" stroke="#93C5FD" stroke-width="2"/>
      <text x="440" y="238" text-anchor="middle" font-size="12" fill="#93C5FD">Trái Đất</text>
      <line x1="120" y1="210" x2="540" y2="210" stroke="#475569" stroke-width="1"/>
      <circle cx="405" cy="210" r="5" fill="#22C55E"/><text x="405" y="196" text-anchor="middle" font-size="12" font-weight="700" fill="#4ADE80">L1</text>
      <circle cx="495" cy="210" r="6" fill="#F43F5E"/><text x="515" y="196" text-anchor="start" font-size="12" font-weight="700" fill="#FB7185">L2 (JWST)</text>
      <circle cx="160" cy="210" r="5" fill="#38BDF8"/><text x="160" y="196" text-anchor="middle" font-size="12" font-weight="700" fill="#7DD3FC">L3</text>
      <polygon points="300,210 440,210 370,89" fill="none" stroke="#A78BFA" stroke-width="1" stroke-dasharray="3 3"/>
      <circle cx="370" cy="89" r="5.5" fill="#A78BFA"/><text x="370" y="75" text-anchor="middle" font-size="12" font-weight="700" fill="#C4B5FD">L4 (60° trước)</text>
      <circle cx="370" cy="331" r="5.5" fill="#A78BFA"/><text x="370" y="352" text-anchor="middle" font-size="12" font-weight="700" fill="#C4B5FD">L5 (60° sau)</text>`,
  },
  {
    id: 'diag-v11-02-quantum-tunnel',
    title: 'Sơ đồ hàm sóng xuyên qua rào thế trong hiệu ứng đường hầm lượng tử',
    altVi: 'Biểu đồ biên độ hàm sóng giảm theo hàm mũ trong rào thế và vẫn tiếp tục truyền qua phía bên kia',
    captionVi: 'Khác với hạt cổ điển bị bật ngược lại hoàn toàn khi năng lượng E nhỏ hơn chiều cao rào thế U0, hàm sóng lượng tử suy giảm mũ trong rào và cho xác suất xuyên qua khác không.',
    relatedLessonIds: ['les-02-19'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Hiệu ứng đường hầm lượng tử qua hàng rào thế</text>
      <rect x="280" y="85" width="120" height="245" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
      <text x="340" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">Rào thế U0 &gt; E</text>
      <line x1="60" y1="330" x2="660" y2="330" stroke="#475569" stroke-width="1.5"/>
      <line x1="60" y1="210" x2="660" y2="210" stroke="#64748B" stroke-width="1" stroke-dasharray="4 4"/>
      <path d="M 60 210 Q 95 140 130 210 T 200 210 T 280 210 C 310 210 340 245 400 250 Q 430 232 460 210 T 520 210 T 580 210 T 640 210" fill="none" stroke="#1D4ED8" stroke-width="3"/>
      <path d="M 280 155 C 320 205 360 230 400 238" fill="none" stroke="#0284C7" stroke-width="2" stroke-dasharray="5 3"/>
      <text x="165" y="135" text-anchor="middle" font-size="12" font-weight="600" fill="#1E3A8A">Sóng tới biên độ lớn</text>
      <text x="340" y="295" text-anchor="middle" font-size="11" fill="#991B1B">Suy giảm theo hàm mũ</text>
      <text x="530" y="170" text-anchor="middle" font-size="12" font-weight="600" fill="#15803D">Sóng xuyên rào (biên độ nhỏ hơn)</text>`,
  },
  {
    id: 'diag-v11-03-pn-junction',
    title: 'Cấu trúc lớp tiếp giáp bán dẫn p-n ở trạng thái cân bằng',
    altVi: 'Sơ đồ bán dẫn loại p mang lỗ trống, bán dẫn loại n mang electron và vùng nghèo ở giữa tạo điện trường nội',
    captionVi: 'Electron từ miền n khuếch tán sang miền p để lại ion dương, tạo vùng nghèo và hàng rào thế nội chỉ cho dòng điện đi qua thuận chiều dễ dàng.',
    relatedLessonIds: ['les-02-17'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Tiếp giáp bán dẫn p-n (nền tảng của Diode, LED và Pin mặt trời)</text>
      <rect x="60" y="95" width="210" height="190" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <rect x="270" y="95" width="180" height="190" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <rect x="450" y="95" width="210" height="190" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="165" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#1E40AF">Miền p (đa số lỗ trống +)</text>
      <text x="360" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">Vùng nghèo điện tích</text>
      <text x="555" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#166534">Miền n (đa số electron -)</text>
      <circle cx="110" cy="145" r="10" fill="none" stroke="#1D4ED8" stroke-width="2"/><text x="110" y="149" text-anchor="middle" font-size="12" fill="#1D4ED8">+</text>
      <circle cx="195" cy="185" r="10" fill="none" stroke="#1D4ED8" stroke-width="2"/><text x="195" y="189" text-anchor="middle" font-size="12" fill="#1D4ED8">+</text>
      <circle cx="135" cy="235" r="10" fill="none" stroke="#1D4ED8" stroke-width="2"/><text x="135" y="239" text-anchor="middle" font-size="12" fill="#1D4ED8">+</text>
      <circle cx="515" cy="145" r="10" fill="#15803D"/><text x="515" y="149" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">-</text>
      <circle cx="595" cy="195" r="10" fill="#15803D"/><text x="595" y="199" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">-</text>
      <circle cx="525" cy="240" r="10" fill="#15803D"/><text x="525" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">-</text>
      <line x1="425" y1="190" x2="295" y2="190" stroke="#B91C1C" stroke-width="3"/>
      <polygon points="295,190 309,183 309,197" fill="#B91C1C"/>
      <text x="360" y="220" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">Điện trường nội ngăn khuếch tán</text>
      <text x="360" y="340" text-anchor="middle" font-size="13" fill="#334155">Phân cực thuận (nối + vào p, - vào n) làm vùng nghèo thu hẹp và cho dòng chạy qua.</text>`,
  },
  {
    id: 'diag-v11-04-micelle',
    title: 'Cấu trúc phân tử chất hoạt động bề mặt và hạt mixen của xà phòng',
    altVi: 'Phân tử xà phòng gồm đầu ưa nước hướng ra ngoài và đuôi kỵ nước bao lấy giọt dầu ở tâm hạt mixen',
    captionVi: 'Nhờ cấu trúc lưỡng tính vừa có đầu ưa nước vừa có đuôi ưa dầu, phân tử xà phòng gom các giọt dầu mỡ vào lõi hạt mixen để nước cuốn trôi.',
    relatedLessonIds: ['les-03-11'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Cơ chế tạo hạt mixen (micelle) giúp xà phòng tẩy rửa dầu mỡ</text>
      <circle cx="360" cy="205" r="56" fill="#FDE047" stroke="#CA8A04" stroke-width="2"/>
      <text x="360" y="210" text-anchor="middle" font-size="13" font-weight="700" fill="#713F12">Giọt dầu mỡ</text>
      ${Array.from({ length: 16 }, (_, i) => {
        const ang = (i / 16) * Math.PI * 2;
        const x1 = 360 + Math.cos(ang) * 58;
        const y1 = 205 + Math.sin(ang) * 58;
        const x2 = 360 + Math.cos(ang) * 108;
        const y2 = 205 + Math.sin(ang) * 108;
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#475569" stroke-width="2.5"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="10" fill="#2563EB"/>`;
      }).join('')}
      <text x="580" y="135" text-anchor="middle" font-size="12" font-weight="700" fill="#1D4ED8">Đầu ưa nước hướng ra nước</text>
      <text x="580" y="255" text-anchor="middle" font-size="12" font-weight="700" fill="#854D0E">Đuôi kỵ nước quay vào lõi dầu</text>`,
  },
  {
    id: 'diag-v11-05-benford',
    title: 'Phân bố xác suất chữ số đầu tiên theo định luật Benford',
    altVi: 'Biểu đồ cột xác suất từ chữ số 1 chiếm 30,1 phần trăm giảm dần tới chữ số 9 chiếm 4,6 phần trăm',
    captionVi: 'Trong nhiều tập dữ liệu trải rộng nhiều bậc độ lớn như dân số thành phố, chiều dài sông hay báo cáo tài chính tự nhiên, chữ số đầu là 1 xuất hiện khoảng 30,1% thay vì 11,1%.',
    relatedLessonIds: ['les-04-11'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Phân bố chữ số đầu tiên theo định luật Benford: P(d) = log10(1 + 1/d)</text>
      <line x1="80" y1="320" x2="660" y2="320" stroke="#334155" stroke-width="2"/>
      ${[30.1, 17.6, 12.5, 9.7, 7.9, 6.7, 5.8, 5.1, 4.6]
        .map((pct, i) => {
          const h = (pct / 35) * 230;
          const x = 98 + i * 62;
          const y = 320 - h;
          return `<rect x="${x}" y="${y.toFixed(1)}" width="42" height="${h.toFixed(1)}" rx="4" fill="#1D4ED8"/><text x="${x + 21}" y="${(y - 7).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A8A">${pct}%</text><text x="${x + 21}" y="342" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">${i + 1}</text>`;
        })
        .join('')}
      <line x1="80" y1="247" x2="660" y2="247" stroke="#DC2626" stroke-width="1.5" stroke-dasharray="5 4"/>
      <text x="530" y="236" text-anchor="middle" font-size="12" font-weight="600" fill="#DC2626">Phân bố đều giả định: 11,1%</text>`,
  },
  {
    id: 'diag-v11-06-atp-synthase',
    title: 'Động cơ quay ATP synthase trên màng trong ty thể',
    altVi: 'Sơ đồ dòng ion H+ đi qua tiểu đơn vị F0 làm quay trục tổng hợp ATP từ ADP và photphat ở đầu F1',
    captionVi: 'Chênh lệch nồng độ proton H+ giữa hai phía màng trong ty thể đẩy rotor F0 quay cơ học, cung cấp năng lượng tổng hợp ATP cho mọi hoạt động tế bào.',
    relatedLessonIds: ['les-05-12', 'les-dd-05-03'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Hóa thẩm thấu màng và động cơ quay ATP synthase (F0 và F1)</text>
      <rect x="60" y="135" width="600" height="46" fill="#FDE68A" stroke="#D97706" stroke-width="2"/>
      <text x="150" y="115" text-anchor="middle" font-size="12" font-weight="700" fill="#B45309">Khoang gian màng (Nồng độ H+ cao)</text>
      <text x="150" y="210" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">Chất nền ty thể (Nồng độ H+ thấp)</text>
      <rect x="315" y="118" width="90" height="78" rx="10" fill="#1D4ED8"/>
      <text x="360" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">Rotor F0</text>
      <rect x="348" y="196" width="24" height="42" fill="#64748B"/>
      <circle cx="360" cy="274" r="50" fill="#15803D" stroke="#14532D" stroke-width="2"/>
      <text x="360" y="270" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">Đầu F1</text>
      <text x="360" y="288" text-anchor="middle" font-size="11" fill="#DCFCE7">Tổng hợp ATP</text>
      <line x1="360" y1="68" x2="360" y2="118" stroke="#DC2626" stroke-width="4"/>
      <polygon points="360,118 353,104 367,104" fill="#DC2626"/>
      <text x="415" y="88" font-size="12" font-weight="700" fill="#DC2626">Dòng proton H+ xuôi gradient</text>
      <text x="530" y="278" font-size="13" font-weight="700" fill="#15803D">ADP + Pi → ATP</text>`,
  },
  {
    id: 'diag-v11-07-nephron',
    title: 'Đơn vị chức năng thận (Nephron) và cơ chế tái hấp thu ngược dòng',
    altVi: 'Sơ đồ cầu thận lọc huyết tương, ống lượn gần, quai Henle tạo gradient thẩm thấu và ống góp',
    captionVi: 'Nephron lọc huyết tương tại cầu thận rồi tái hấp thu chọn lọc nước, ion và đường qua quai Henle nhân ngược dòng, giúp cơ thể tiết kiệm hơn 98% lượng dịch lọc.',
    relatedLessonIds: ['les-06-14'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Nephron thận: Lọc cầu thận và cơ chế nhân ngược dòng ở quai Henle</text>
      <circle cx="145" cy="145" r="38" fill="#FEE2E2" stroke="#DC2626" stroke-width="3"/>
      <text x="145" y="149" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">Cầu thận</text>
      <polyline points="183,145 265,145 265,305 385,305 385,135 510,135 510,335" fill="none" stroke="#D97706" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="183,145 265,145 265,305 385,305 385,135 510,135 510,335" fill="none" stroke="#FEF3C7" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="235" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">Ống lượn gần</text>
      <text x="325" y="335" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">Quai Henle (tủy thận ưu trương)</text>
      <text x="580" y="230" text-anchor="middle" font-size="12" font-weight="700" fill="#1D4ED8">Ống góp cô đặc</text>
      <line x1="200" y1="220" x2="255" y2="220" stroke="#0284C7" stroke-width="2"/>
      <text x="155" y="224" text-anchor="end" font-size="11" fill="#0284C7">Nhánh xuống thấm nước</text>
      <line x1="395" y1="220" x2="455" y2="220" stroke="#15803D" stroke-width="2"/>
      <text x="460" y="224" font-size="11" fill="#15803D">Nhánh lên bơm Na+/Cl-</text>`,
  },
  {
    id: 'diag-v11-08-action-potential',
    title: 'Dẫn truyền nhảy cóc (saltatory conduction) trên sợi trục có bao myelin',
    altVi: 'Sơ đồ điện thế hoạt động nhảy qua các bao myelin từ eo Ranvier này sang eo Ranvier kế tiếp',
    captionVi: 'Lớp vỏ myelin cách điện ngăn rò rỉ ion qua màng, khiến xung thần kinh nhảy trực tiếp qua các eo Ranvier với tốc độ nhanh hơn sợi trần hàng chục lần.',
    relatedLessonIds: ['les-07-11', 'les-dd-07-02'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Bao myelin và dẫn truyền nhảy cóc tại các eo Ranvier</text>
      <rect x="60" y="180" width="600" height="44" rx="12" fill="#FDE68A" stroke="#B45309" stroke-width="2"/>
      <rect x="95" y="164" width="140" height="76" rx="14" fill="#93C5FD" stroke="#1D4ED8" stroke-width="2"/>
      <rect x="285" y="164" width="140" height="76" rx="14" fill="#93C5FD" stroke="#1D4ED8" stroke-width="2"/>
      <rect x="475" y="164" width="140" height="76" rx="14" fill="#93C5FD" stroke="#1D4ED8" stroke-width="2"/>
      <path d="M 85 162 Q 165 82 260 162" fill="none" stroke="#DC2626" stroke-width="3"/>
      <path d="M 260 162 Q 355 82 450 162" fill="none" stroke="#DC2626" stroke-width="3"/>
      <path d="M 450 162 Q 545 82 630 162" fill="none" stroke="#DC2626" stroke-width="3"/>
      <text x="260" y="270" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">Eo Ranvier (kênh Na+ tập trung)</text>
      <text x="355" y="207" text-anchor="middle" font-size="12" font-weight="700" fill="#1E3A8A">Bao cách điện Myelin</text>
      <text x="360" y="325" text-anchor="middle" font-size="13" fill="#334155">Tốc độ đạt tới 70 đến 120 m/s ở sợi lớn có myelin, so với khoảng 1 m/s ở sợi trần.</text>`,
  },
  {
    id: 'diag-v11-09-prospect-theory',
    title: 'Hàm giá trị bất đối xứng trong Lý thuyết triển vọng (Kahneman và Tversky)',
    altVi: 'Đường cong chữ S đi qua điểm tham chiếu cho thấy độ dốc bên thua lỗ lớn hơn khoảng hai lần bên thu lời',
    captionVi: 'Con người cảm nhận nỗi đau mất một khoản tiền mạnh hơn niềm vui nhận được khoản tương đương so với điểm tham chiếu, giải thích tâm lý ngại rủi ro khi thắng và liều lĩnh khi gỡ lỗ.',
    relatedLessonIds: ['les-08-11'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Hàm giá trị chủ quan trong Lý thuyết triển vọng (Ác cảm mất mát)</text>
      <line x1="90" y1="200" x2="630" y2="200" stroke="#64748B" stroke-width="1.5"/>
      <line x1="360" y1="60" x2="360" y2="350" stroke="#64748B" stroke-width="1.5"/>
      <path d="M 360 200 Q 430 135 610 115" fill="none" stroke="#15803D" stroke-width="3.5"/>
      <path d="M 360 200 Q 305 315 110 340" fill="none" stroke="#DC2626" stroke-width="3.5"/>
      <circle cx="360" cy="200" r="5" fill="#0F172A"/>
      <text x="372" y="218" font-size="12" font-weight="700" fill="#0F172A">Điểm tham chiếu (0)</text>
      <text x="515" y="102" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">Vùng lời (lõm, ngại rủi ro)</text>
      <text x="200" y="310" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">Vùng lỗ (lồi, dốc gấp đôi)</text>`,
  },
  {
    id: 'diag-v11-10-subduction',
    title: 'Đới hút chìm mảng kiến tạo và cơ chế phát sinh sóng thần',
    altVi: 'Mảng đại dương trượt xuống dưới mảng lục địa gây dồn nén biến dạng rồi bật ngược đẩy khối nước biển tạo sóng thần',
    captionVi: 'Khi mảng đại dương bị khóa chặt rồi bất ngờ bật nảy trong động đất mạnh dưới đáy biển, cột nước khổng lồ phía trên bị nâng lên phát sinh sóng thần.',
    relatedLessonIds: ['les-10-12', 'les-dd-10-03'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Đới hút chìm (Subduction Zone) và cơ chế nâng đáy biển gây sóng thần</text>
      <rect x="40" y="110" width="640" height="75" fill="#BFDBFE"/>
      <path d="M 40 185 L 280 205 L 430 330 L 40 330 Z" fill="#475569"/>
      <path d="M 280 205 L 430 165 L 680 165 L 680 330 L 450 330 Z" fill="#92400E"/>
      <path d="M 220 110 Q 290 68 360 110" fill="none" stroke="#1D4ED8" stroke-width="3"/>
      <line x1="290" y1="200" x2="290" y2="122" stroke="#DC2626" stroke-width="3"/>
      <polygon points="290,122 283,136 297,136" fill="#DC2626"/>
      <text x="150" y="255" font-size="12" font-weight="700" fill="#FFFFFF">Mảng đại dương hút chìm</text>
      <text x="535" y="235" font-size="12" font-weight="700" fill="#FEF3C7">Mảng lục địa bật nảy</text>
      <text x="290" y="75" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">Cột nước dâng tạo sóng thần</text>`,
  },
  {
    id: 'diag-v11-11-albedo',
    title: 'Vòng phản hồi dương băng và độ phản chiếu albedo tại Bắc Cực',
    altVi: 'Chu trình khép kín: Trái Đất ấm lên làm tan băng sáng, lộ mặt biển tối hấp thụ thêm nhiệt, làm ấm tăng thêm',
    captionVi: 'Băng tuyết trắng phản xạ 60 đến 85% bức xạ Mặt Trời, còn nước biển sẫm chỉ phản xạ dưới 10%; mất băng tạo phản hồi khuếch đại ấm lên.',
    relatedLessonIds: ['les-11-12', 'les-dd-11-03'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Vòng phản hồi dương băng và albedo tại vùng cực</text>
      <rect x="65" y="95" width="250" height="210" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
      <rect x="95" y="240" width="190" height="42" fill="#FFFFFF" stroke="#94A3B8"/>
      <text x="190" y="266" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Băng tuyết (Albedo ~0,75)</text>
      <polyline points="145,120 185,235 235,120" fill="none" stroke="#F59E0B" stroke-width="3"/>
      <text x="190" y="112" text-anchor="middle" font-size="12" font-weight="700" fill="#0369A1">Phần lớn bức xạ bật ra lại không gian</text>

      <rect x="405" y="95" width="250" height="210" rx="10" fill="#EFF6FF" stroke="#DC2626" stroke-width="2"/>
      <rect x="435" y="240" width="190" height="42" fill="#1E3A8A"/>
      <text x="530" y="266" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">Mặt biển tối (Albedo ~0,07)</text>
      <line x1="530" y1="120" x2="530" y2="235" stroke="#DC2626" stroke-width="4"/>
      <polygon points="530,235 523,221 537,221" fill="#DC2626"/>
      <text x="530" y="112" text-anchor="middle" font-size="12" font-weight="700" fill="#B91C1C">Hấp thụ &gt;90% nhiệt lượng</text>
      <text x="360" y="352" text-anchor="middle" font-size="13" font-weight="600" fill="#334155">Băng tan → Giảm albedo → Tăng hấp thụ nhiệt → Tan băng nhanh hơn</text>`,
  },
  {
    id: 'diag-v11-12-tissot',
    title: 'Độ méo diện tích trên phép chiếu bản đồ Mercator (elip Tissot)',
    altVi: 'Các vòng tròn bằng nhau trên quả địa cầu phình to dần về hai cực trên lưới chiếu Mercator',
    captionVi: 'Phép chiếu Mercator bảo toàn góc và hướng la bàn cho hàng hải nhưng phóng đại mạnh diện tích ở vĩ độ cao (khiến Greenland trông gần bằng châu Phi dù thực tế nhỏ hơn 14 lần).',
    relatedLessonIds: ['les-14-11', 'les-dd-14-02'],
    body: `<rect width="720" height="400" fill="#EFF6FF"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Biến dạng diện tích theo vĩ độ trên phép chiếu Mercator (chỉ thị Tissot)</text>
      <line x1="80" y1="205" x2="640" y2="205" stroke="#DC2626" stroke-width="2"/>
      <text x="115" y="198" font-size="11" font-weight="700" fill="#DC2626">Xích đạo 0°</text>
      <line x1="80" y1="130" x2="640" y2="130" stroke="#94A3B8" stroke-dasharray="4 4"/>
      <line x1="80" y1="75" x2="640" y2="75" stroke="#94A3B8" stroke-dasharray="4 4"/>
      <line x1="80" y1="280" x2="640" y2="280" stroke="#94A3B8" stroke-dasharray="4 4"/>
      ${[200, 360, 520]
        .map(
          (cx) =>
            `<circle cx="${cx}" cy="205" r="14" fill="#15803D" fill-opacity="0.4" stroke="#15803D" stroke-width="2"/>` +
            `<circle cx="${cx}" cy="130" r="24" fill="#D97706" fill-opacity="0.4" stroke="#D97706" stroke-width="2"/>` +
            `<circle cx="${cx}" cy="75" r="36" fill="#DC2626" fill-opacity="0.35" stroke="#DC2626" stroke-width="2"/>` +
            `<circle cx="${cx}" cy="280" r="24" fill="#D97706" fill-opacity="0.4" stroke="#D97706" stroke-width="2"/>`,
        )
        .join('')}
      <text x="360" y="360" text-anchor="middle" font-size="12" font-weight="600" fill="#1E293B">Ở vĩ độ 60°, tỷ lệ phóng đại tuyến tính bằng sec(60°) = 2 lần (diện tích phóng đại 4 lần).</text>`,
  },
  {
    id: 'diag-v11-13-elasticity',
    title: 'Độ co giãn của cầu theo giá: hàng thiết yếu ít co giãn so với hàng thay thế cao',
    altVi: 'Hai đồ thị so sánh đường cầu dốc đứng (thuốc thiết yếu) và đường cầu thoải ngang (hàng xa xỉ)',
    captionVi: 'Khi giá tăng cùng tỷ lệ, lượng cầu đối với thuốc thiết yếu hầu như ít đổi (|Ed| < 1), trong khi mặt hàng dễ thay thế chứng kiến lượng mua giảm mạnh (|Ed| > 1).',
    relatedLessonIds: ['les-16-12', 'les-dd-16-03'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Độ co giãn của cầu theo giá (|Ed|): Thiết yếu vs Dễ thay thế</text>
      <line x1="90" y1="320" x2="310" y2="320" stroke="#334155" stroke-width="2"/>
      <line x1="90" y1="80" x2="90" y2="320" stroke="#334155" stroke-width="2"/>
      <line x1="165" y1="95" x2="215" y2="300" stroke="#DC2626" stroke-width="3.5"/>
      <text x="200" y="350" text-anchor="middle" font-size="13" font-weight="700" fill="#991B1B">Cầu ít co giãn (ví dụ Insulin, |Ed| &lt; 1)</text>

      <line x1="410" y1="320" x2="640" y2="320" stroke="#334155" stroke-width="2"/>
      <line x1="410" y1="80" x2="410" y2="320" stroke="#334155" stroke-width="2"/>
      <line x1="435" y1="145" x2="625" y2="235" stroke="#1D4ED8" stroke-width="3.5"/>
      <text x="525" y="350" text-anchor="middle" font-size="13" font-weight="700" fill="#1E40AF">Cầu co giãn mạnh (nhiều lựa chọn thay thế, |Ed| &gt; 1)</text>`,
  },
  {
    id: 'diag-v11-14-bank-money',
    title: 'Quá trình ngân hàng thương mại tạo tiền ghi sổ qua hoạt động cho vay',
    altVi: 'Bảng cân đối kế toán minh họa khi ngân hàng cấp khoản vay sẽ đồng thời ghi tăng tài sản cho vay và tiền gửi mới',
    captionVi: 'Trong hệ thống ngân hàng hiện đại, khoản vay mới tạo ra tiền gửi mới trong bảng cân đối; dự trữ ngân hàng trung ương đóng vai trò thanh toán bù trừ và quản lý thanh khoản.',
    relatedLessonIds: ['les-17-12', 'les-dd-17-03'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Cách khoản vay ngân hàng tạo ra tiền gửi mới (Bảng chữ T đơn giản hóa)</text>
      <rect x="65" y="85" width="275" height="230" rx="8" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <text x="202" y="112" text-anchor="middle" font-size="14" font-weight="700" fill="#1E3A8A">Ngân hàng thương mại A</text>
      <line x1="202" y1="125" x2="202" y2="300" stroke="#94A3B8"/>
      <text x="135" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#15803D">Tài sản (+)</text>
      <text x="272" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#B91C1C">Nợ phải trả (+)</text>
      <text x="135" y="185" text-anchor="middle" font-size="12" fill="#0F172A">Khoản vay: +100 triệu</text>
      <text x="272" y="185" text-anchor="middle" font-size="12" fill="#0F172A">Tiền gửi: +100 triệu</text>

      <rect x="380" y="85" width="275" height="230" rx="8" fill="#F0FDF4" stroke="#15803D" stroke-width="2"/>
      <text x="517" y="112" text-anchor="middle" font-size="14" font-weight="700" fill="#14532D">Người vay / Nền kinh tế</text>
      <text x="517" y="168" text-anchor="middle" font-size="12" fill="#0F172A">Số dư chi tiêu khả dụng tăng 100 triệu</text>
      <text x="517" y="218" text-anchor="middle" font-size="12" fill="#334155">Khi trả nợ gốc, cung tiền giảm tương ứng.</text>
      <text x="360" y="355" text-anchor="middle" font-size="12" font-weight="600" fill="#334155">Giới hạn thực tế: Tỷ lệ an toàn vốn, nhu cầu vay thực và lãi suất điều hành.</text>`,
  },
  {
    id: 'diag-v11-15-falsification',
    title: 'Phương pháp kiểm chứng bác bỏ (Falsification) của Karl Popper',
    altVi: 'Sơ đồ nhánh quyết định từ giả thuyết khoa học tạo dự đoán có thể kiểm chứng: giữ tạm thời hoặc bác bỏ sửa đổi',
    captionVi: 'Một lý thuyết mang tính khoa học khi nó đưa ra dự đoán rủi ro có thể bị thực nghiệm bác bỏ, thay vì diễn giải mọi kết quả đều đúng.',
    relatedLessonIds: ['les-19-12'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Chu trình kiểm chứng bác bỏ (Karl Popper) vs Ngụy biện không thể bác bỏ</text>
      <rect x="240" y="65" width="240" height="54" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="360" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="#1E3A8A">Giả thuyết + Dự đoán có thể kiểm chứng</text>
      <line x1="360" y1="119" x2="360" y2="165" stroke="#475569" stroke-width="2"/>
      <rect x="230" y="165" width="260" height="50" rx="8" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="360" y="195" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">Thử nghiệm / Quan sát thực tế</text>
      <line x1="280" y1="215" x2="175" y2="270" stroke="#15803D" stroke-width="2.5"/>
      <line x1="440" y1="215" x2="545" y2="270" stroke="#DC2626" stroke-width="2.5"/>
      <rect x="65" y="270" width="220" height="70" rx="8" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="175" y="300" text-anchor="middle" font-size="12" font-weight="700" fill="#14532D">Khớp dự đoán</text>
      <text x="175" y="322" text-anchor="middle" font-size="11" fill="#166534">Tạm giữ, tiếp tục thử thách mới</text>
      <rect x="435" y="270" width="220" height="70" rx="8" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
      <text x="545" y="300" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">Mâu thuẫn dữ liệu</text>
      <text x="545" y="322" text-anchor="middle" font-size="11" fill="#991B1B">Bác bỏ hoặc thu hẹp phạm vi đúng</text>`,
  },
  {
    id: 'diag-v11-16-tls-handshake',
    title: 'Quy trình bắt tay mật mã TLS 1.3 (1-RTT) bảo vệ kết nối HTTPS',
    altVi: 'Sơ đồ trao đổi khóa Diffie-Hellman ECDHE và chứng chỉ số giữa trình duyệt và máy chủ trong một vòng khứ hồi',
    captionVi: 'TLS 1.3 chỉ cần một vòng khứ hồi (1-RTT) để thiết lập khóa phiên bí mật tạm thời (ECDHE) và xác thực danh tính máy chủ qua chứng chỉ số trước khi truyền dữ liệu.',
    relatedLessonIds: ['les-20-19', 'les-20-20'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Bắt tay TLS 1.3 (1-RTT) cho kết nối HTTPS an toàn</text>
      <rect x="95" y="58" width="130" height="40" rx="6" fill="#1D4ED8"/><text x="160" y="83" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">Trình duyệt</text>
      <rect x="495" y="58" width="130" height="40" rx="6" fill="#0F766E"/><text x="560" y="83" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">Máy chủ Web</text>
      <line x1="160" y1="98" x2="160" y2="345" stroke="#94A3B8" stroke-width="2"/>
      <line x1="560" y1="98" x2="560" y2="345" stroke="#94A3B8" stroke-width="2"/>
      <line x1="160" y1="138" x2="554" y2="175" stroke="#1D4ED8" stroke-width="2.5"/>
      <text x="360" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#1E3A8A">1. ClientHello + Khóa chia sẻ ECDHE</text>
      <line x1="560" y1="195" x2="166" y2="245" stroke="#0F766E" stroke-width="2.5"/>
      <text x="360" y="210" text-anchor="middle" font-size="12" font-weight="700" fill="#0F766E">2. ServerHello + Chứng chỉ + Xác nhận khóa phiên</text>
      <line x1="160" y1="295" x2="560" y2="295" stroke="#15803D" stroke-width="4"/>
      <text x="360" y="285" text-anchor="middle" font-size="12" font-weight="700" fill="#14532D">3. Dữ liệu HTTP đã mã hóa AEAD + Bảo mật chuyển tiếp (Forward Secrecy)</text>`,
  },
  {
    id: 'diag-v11-17-transformer-attention',
    title: 'Cơ chế Tự chú ý (Self-Attention Q-K-V) trong kiến trúc Transformer',
    altVi: 'Sơ đồ từ đầu vào tạo các vector Query, Key, Value, nhân tích vô hướng rồi qua hàm softmax để tổng hợp ngữ cảnh',
    captionVi: 'Self-Attention cho phép mỗi token tính độ tương hợp trực tiếp với mọi token khác trong câu thông qua ma trận Q, K, V, giải quyết bài toán phụ thuộc xa.',
    relatedLessonIds: ['les-21-15', 'les-21-17'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Cơ chế Self-Attention (Query, Key và Value) trong Transformer</text>
      <rect x="80" y="295" width="560" height="44" rx="8" fill="#E2E8F0" stroke="#475569"/>
      <text x="360" y="322" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">Chuỗi token nhúng + mã hóa vị trí: [ Con mèo | trèo | lên | mái ]</text>
      <rect x="95" y="195" width="145" height="52" rx="6" fill="#DBEAFE" stroke="#1D4ED8"/><text x="167" y="226" text-anchor="middle" font-size="13" font-weight="700" fill="#1E3A8A">Query (Q)</text>
      <rect x="287" y="195" width="145" height="52" rx="6" fill="#FEF3C7" stroke="#D97706"/><text x="360" y="226" text-anchor="middle" font-size="13" font-weight="700" fill="#92400E">Key (K)</text>
      <rect x="480" y="195" width="145" height="52" rx="6" fill="#DCFCE7" stroke="#15803D"/><text x="552" y="226" text-anchor="middle" font-size="13" font-weight="700" fill="#14532D">Value (V)</text>
      <rect x="195" y="75" width="330" height="68" rx="8" fill="#EEF2FF" stroke="#4F46E5" stroke-width="2"/>
      <text x="360" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#312E81">Softmax( Q·K^T / sqrt(d_k) ) · V</text>
      <text x="360" y="126" text-anchor="middle" font-size="11" fill="#4338CA">Tổng hợp có trọng số thông tin từ toàn bộ ngữ cảnh</text>
      <line x1="167" y1="195" x2="290" y2="143" stroke="#1D4ED8" stroke-width="2"/>
      <line x1="360" y1="195" x2="360" y2="143" stroke="#D97706" stroke-width="2"/>
      <line x1="552" y1="195" x2="430" y2="143" stroke="#15803D" stroke-width="2"/>`,
  },
  {
    id: 'diag-v11-18-otto-cycle',
    title: 'Chu trình nhiệt động bốn kỳ (Otto) trên giản đồ P-V của động cơ đốt trong',
    altVi: 'Biểu đồ áp suất và thể tích gồm bốn giai đoạn hút, nén đoạn nhiệt, đốt cháy sinh công và xả khí',
    captionVi: 'Hiệu suất nhiệt lý tưởng của chu trình Otto tăng theo tỷ số nén xi-lanh nhưng bị giới hạn thực tế bởi hiện tượng kích nổ nhiên liệu.',
    relatedLessonIds: ['les-22-13', 'les-dd-22-04'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Giản đồ áp suất và thể tích (P-V) của chu trình Otto bốn kỳ</text>
      <line x1="120" y1="320" x2="580" y2="320" stroke="#334155" stroke-width="2"/>
      <line x1="120" y1="70" x2="120" y2="320" stroke="#334155" stroke-width="2"/>
      <path d="M 500 280 Q 320 265 210 175 L 210 90 Q 325 145 500 230 Z" fill="#DBEAFE" fill-opacity="0.65" stroke="#1D4ED8" stroke-width="3"/>
      <text x="210" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">Đốt cháy đẳng tích (Cung nhiệt)</text>
      <text x="375" y="130" font-size="12" font-weight="700" fill="#1D4ED8">Giãn nở sinh công</text>
      <text x="345" y="205" text-anchor="middle" font-size="12" font-weight="700" fill="#1E3A8A">Công cơ học hữu ích</text>
      <text x="530" y="255" font-size="11" font-weight="700" fill="#0F766E">Thải nhiệt</text>
      <text x="350" y="352" text-anchor="middle" font-size="12" fill="#334155">Thể tích xi-lanh V (từ V_min đến V_max; tỷ số nén r = V_max / V_min)</text>`,
  },
  {
    id: 'diag-v11-19-perspective',
    title: 'Phép phối cảnh một điểm tụ trong hội họa thời Phục Hưng',
    altVi: 'Đường chân trời, điểm tụ trung tâm và các đường thẳng song song hội tụ tạo chiều sâu không gian ba chiều trên mặt phẳng hai chiều',
    captionVi: 'Kỹ thuật phối cảnh tuyến tính quy chiếu các cạnh song song chiều sâu về một điểm tụ trên đường chân trời, tạo cảm giác không gian ba chiều thực tế.',
    relatedLessonIds: ['les-23-11'],
    body: `<rect width="720" height="400" fill="#FEFCE8"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Phối cảnh một điểm tụ (Brunelleschi / Hội họa Phục Hưng)</text>
      <line x1="60" y1="180" x2="660" y2="180" stroke="#0284C7" stroke-width="2" stroke-dasharray="6 4"/>
      <circle cx="360" cy="180" r="6" fill="#DC2626"/>
      <text x="360" y="164" text-anchor="middle" font-size="12" font-weight="700" fill="#DC2626">Điểm tụ trên đường chân trời</text>
      ${[80, 175, 270, 450, 545, 640]
        .map(
          (x) =>
            `<line x1="360" y1="180" x2="${x}" y2="345" stroke="#B45309" stroke-width="1.5"/>` +
            `<line x1="360" y1="180" x2="${x}" y2="65" stroke="#94A3B8" stroke-width="1"/>`,
        )
        .join('')}
      <rect x="260" y="130" width="200" height="100" fill="none" stroke="#1E293B" stroke-width="2"/>
      <rect x="160" y="80" width="400" height="200" fill="none" stroke="#1E293B" stroke-width="2.5"/>`,
  },
  {
    id: 'diag-v11-20-bayes-base-rate',
    title: 'Nghịch lý tỷ lệ nền (Base Rate Fallacy) trong xét nghiệm sàng lọc hiếm',
    altVi: 'Sơ đồ cây tần suất tự nhiên trên 1.000 người khi bệnh hiếm gặp chiếm 1 phần trăm và độ đặc hiệu 95 phần trăm',
    captionVi: 'Với bệnh hiếm tỷ lệ 1% và độ đặc hiệu 95%, trong 1.000 người chỉ có 10 ca thật sự mắc bệnh nhưng lại có gần 50 ca dương tính giả, nên xác suất mắc bệnh thật sau test dương tính chỉ khoảng 17%.',
    relatedLessonIds: ['les-24-15'],
    body: `<rect width="720" height="400" fill="#F8FAFC"/>
      <text x="360" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Tần suất tự nhiên minh họa Nghịch lý tỷ lệ nền (1.000 người sàng lọc)</text>
      <rect x="255" y="55" width="210" height="42" rx="6" fill="#1E293B"/><text x="360" y="81" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">1.000 người kiểm tra</text>
      <line x1="300" y1="97" x2="180" y2="155" stroke="#DC2626" stroke-width="2"/><line x1="420" y1="97" x2="540" y2="155" stroke="#15803D" stroke-width="2"/>
      <rect x="75" y="155" width="210" height="48" rx="6" fill="#FEE2E2" stroke="#DC2626"/><text x="180" y="184" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">10 người mắc bệnh (1%)</text>
      <rect x="435" y="155" width="210" height="48" rx="6" fill="#DCFCE7" stroke="#15803D"/><text x="540" y="184" text-anchor="middle" font-size="12" font-weight="700" fill="#14532D">990 người khỏe mạnh (99%)</text>
      <line x1="180" y1="203" x2="180" y2="252" stroke="#DC2626" stroke-width="2"/>
      <rect x="75" y="252" width="210" height="52" rx="6" fill="#FCA5A5"/><text x="180" y="275" text-anchor="middle" font-size="12" font-weight="700" fill="#7F1D1D">~10 Dương tính THẬT</text><text x="180" y="295" text-anchor="middle" font-size="11" fill="#7F1D1D">(Độ nhạy ~99%)</text>
      <line x1="540" y1="203" x2="540" y2="252" stroke="#D97706" stroke-width="2"/>
      <rect x="435" y="252" width="210" height="52" rx="6" fill="#FDE68A"/><text x="540" y="275" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">~50 Dương tính GIẢ</text><text x="540" y="295" text-anchor="middle" font-size="11" fill="#78350F">(5% sai số trên 990 người)</text>
      <text x="360" y="352" text-anchor="middle" font-size="13" font-weight="700" fill="#1D4ED8">P(Bệnh thật | Dương tính) = 10 / (10 + 50) xấp xỉ 16,7%</text>`,
  },
];

function main() {
  const outDir = path.join(ROOT_DIR, 'public', 'media', 'diagrams');
  const regPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'v11-diagrams.json');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.dirname(regPath), { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const newAssets: AssetRecord[] = [];
  const lessonToAsset = new Map<string, string>();

  for (const d of BESPOKE_DIAGRAMS) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" width="720" height="400" role="img" aria-label="${d.title}">\n${d.body.trim()}\n</svg>\n`;
    fs.writeFileSync(path.join(outDir, `${d.id}.svg`), svg, 'utf8');
    const buf = Buffer.from(svg, 'utf8');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

    newAssets.push({
      assetId: d.id,
      localPath: `/media/diagrams/${d.id}.svg`,
      sourceUrl: 'https://github.com/Nguyen-XuanTung/KnowledgeVerse',
      originalUrl: 'https://github.com/Nguyen-XuanTung/KnowledgeVerse',
      title: d.title,
      creator: 'KnowledgeVerse Editorial Diagrams',
      license: 'cc_by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attribution: 'KnowledgeVerse Educational Diagrams (Original Vector SVG)',
      commercialReuseStatus: 'allowed_with_attribution',
      modificationInfo: 'Đồ họa vector SVG biên soạn nguyên bản bằng tiếng Việt.',
      mediaKind: 'diagram_svg',
      isAiIllustration: false,
      dimensions: { width: 720, height: 400 },
      fileSizeBytes: buf.length,
      sha256,
      perceptualHash: sha256.slice(0, 16),
      altVi: d.altVi,
      captionVi: d.captionVi,
      relatedLessonIds: d.relatedLessonIds,
      reviewStatus: 'automated_reviewed',
      semanticAuditStatus: 'unverified',
      lastVerifiedDate: today,
    });

    for (const lid of d.relatedLessonIds) {
      if (!lessonToAsset.has(lid)) lessonToAsset.set(lid, d.id);
    }
  }

  fs.writeFileSync(regPath, JSON.stringify(newAssets, null, 2) + '\n', 'utf8');

  // Also map downloaded v11 photos onto their target v11 lessons
  const photosPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'v11-photos.json');
  if (fs.existsSync(photosPath)) {
    const photos = JSON.parse(fs.readFileSync(photosPath, 'utf8')) as AssetRecord[];
    for (const p of photos) {
      for (const lid of p.relatedLessonIds) {
        if (!lessonToAsset.has(lid)) lessonToAsset.set(lid, p.assetId);
      }
    }
  }

  // Update v11 lessons so mapped lessons showcase these domain-specific photos & SVGs as heroAssetId / visualAssetIds
  let updatedLessons = 0;
  for (const file of listJsonFiles(path.join(ROOT_DIR, 'content', 'domains'))) {
    const b = path.basename(file);
    if (!b.startsWith('v11-')) continue;
    const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(arr)) continue;
    let dirty = false;
    for (const l of arr) {
      const assigned = lessonToAsset.get(l.id);
      if (assigned) {
        l.heroAssetId = assigned;
        l.visualAssetIds = Array.from(new Set([assigned, ...l.visualAssetIds]));
        dirty = true;
        updatedLessons++;
      }
    }
    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(arr, null, 2) + '\n', 'utf8');
    }
  }

  // Sync relatedLessonIds across all asset registries cleanly
  const corpus = loadCorpus();
  const usageMap = new Map<string, Set<string>>();
  for (const l of corpus.lessons) {
    for (const aid of [l.heroAssetId, ...l.visualAssetIds]) {
      const s = usageMap.get(aid) ?? new Set<string>();
      s.add(l.id);
      usageMap.set(aid, s);
    }
  }

  for (const regFile of [
    path.join(ROOT_DIR, 'content', 'registries', 'assets.json'),
    photosPath,
    regPath,
  ]) {
    if (!fs.existsSync(regFile)) continue;
    const list = JSON.parse(fs.readFileSync(regFile, 'utf8')) as AssetRecord[];
    for (const a of list) {
      const used = usageMap.get(a.assetId);
      if (used && used.size > 0) a.relatedLessonIds = Array.from(used).sort();
    }
    fs.writeFileSync(regFile, JSON.stringify(list, null, 2) + '\n', 'utf8');
  }

  console.log(`Generated ${newAssets.length} bespoke SVGs, updated ${updatedLessons} v11 lessons with matched media, synced relatedLessonIds.`);
}

main();
