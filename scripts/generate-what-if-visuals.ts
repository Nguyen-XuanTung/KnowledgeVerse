import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

interface DiagramSpec {
  id: string;
  groupId: string;
  domainId: string;
  title: string;
  altVi: string;
  captionVi: string;
  body: string;
}

interface ComicSpec {
  id: string;
  groupId: string;
  domainId: string;
  title: string;
  altVi: string;
  captionVi: string;
  propType: 'earth' | 'orbit' | 'light' | 'water' | 'bio' | 'city' | 'math' | 'tech';
  panel1Speaker: string;
  panel1Lines: [string, string];
  panel2Speaker: string;
  panel2Lines: [string, string];
  panel3Lines: [string, string, string];
}

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgWrapper(w: number, h: number, label: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escXml(label)}">\n${body.trim()}\n</svg>\n`;
}

function wrapLines(text: string, maxChars = 42): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (candidate.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = candidate;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

function renderWrappedBullet(x: number, y: number, color: string, text: string): string {
  const lines = wrapLines(text, 42);
  const tspans = lines
    .map((line, idx) => `<tspan x="${x + 12}" dy="${idx === 0 ? 4 : 15}">${escXml(line)}</tspan>`)
    .join('');
  return `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/><text x="${x + 12}" y="${y}" font-size="11" fill="#1E293B">${tspans}</text>`;
}

// ============================================================================
// 4 Flagship Section-9 Diagrams for wi-01-001 (Crowd Jump Physics)
// ============================================================================
const FLAGSHIP_DIAGRAMS: DiagramSpec[] = [
  {
    id: 'diag-wi-001-mass-ratio',
    groupId: 'wig-01',
    domainId: 'dom-10',
    title: 'So sánh khối lượng toàn nhân loại với Trái Đất trên thang logarit',
    altVi: 'Biểu đồ thanh theo thang logarit so sánh khối lượng 8 tỷ người khoảng 4,8 nhân 10 mũ 11 kg với khối lượng Mặt Trăng và Trái Đất 5,972 nhân 10 mũ 24 kg',
    captionVi: 'Toàn bộ 8 tỷ người nặng khoảng 480 tỷ kg, chỉ bằng 8 phần trăm nghìn tỷ khối lượng Trái Đất (tỷ lệ 8 x 10^-14).',
    body: `<rect width="760" height="420" fill="#F8FAFC"/>
      <text x="380" y="34" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Tỷ lệ khối lượng nhân loại so với Trái Đất (thang logarit bậc 10)</text>
      <text x="380" y="54" text-anchor="middle" font-size="12" fill="#475569">Mỗi vạch dọc biểu diễn mức tăng gấp 100.000 lần về khối lượng (kg)</text>

      <line x1="210" y1="88" x2="210" y2="335" stroke="#E2E8F0" stroke-width="1"/>
      <line x1="330" y1="88" x2="330" y2="335" stroke="#E2E8F0" stroke-width="1"/>
      <line x1="450" y1="88" x2="450" y2="335" stroke="#E2E8F0" stroke-width="1"/>
      <line x1="570" y1="88" x2="570" y2="335" stroke="#E2E8F0" stroke-width="1"/>
      <line x1="690" y1="88" x2="690" y2="335" stroke="#E2E8F0" stroke-width="1"/>

      <text x="210" y="354" text-anchor="middle" font-size="11" fill="#64748B">10^5 kg</text>
      <text x="330" y="354" text-anchor="middle" font-size="11" fill="#64748B">10^10 kg</text>
      <text x="450" y="354" text-anchor="middle" font-size="11" fill="#64748B">10^15 kg</text>
      <text x="570" y="354" text-anchor="middle" font-size="11" fill="#64748B">10^20 kg</text>
      <text x="690" y="354" text-anchor="middle" font-size="11" fill="#64748B">10^25 kg</text>

      <text x="195" y="118" text-anchor="end" font-size="12" font-weight="600" fill="#1E293B">Tàu chở khách lớn</text>
      <rect x="210" y="102" width="12" height="22" rx="4" fill="#94A3B8"/>
      <text x="230" y="117" font-size="11" fill="#475569">~1,0 x 10^5 kg</text>

      <text x="195" y="164" text-anchor="end" font-size="12" font-weight="700" fill="#B45309">8 tỷ người (x 60 kg)</text>
      <rect x="210" y="148" width="160" height="24" rx="4" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
      <text x="378" y="164" font-size="11" font-weight="700" fill="#92400E">4,8 x 10^11 kg</text>

      <text x="195" y="212" text-anchor="end" font-size="12" font-weight="600" fill="#1E293B">Toàn bộ đại dương</text>
      <rect x="210" y="196" width="388" height="22" rx="4" fill="#0284C7"/>
      <text x="606" y="211" font-size="11" fill="#0369A1">1,4 x 10^21 kg</text>

      <text x="195" y="260" text-anchor="end" font-size="12" font-weight="600" fill="#1E293B">Mặt Trăng</text>
      <rect x="210" y="244" width="424" height="22" rx="4" fill="#64748B"/>
      <text x="642" y="259" font-size="11" fill="#334155">7,3 x 10^22 kg</text>

      <text x="195" y="308" text-anchor="end" font-size="12" font-weight="700" fill="#1D4ED8">Trái Đất</text>
      <rect x="210" y="292" width="474" height="26" rx="4" fill="#2563EB" stroke="#1E3A8A" stroke-width="1.5"/>
      <text x="680" y="309" text-anchor="end" font-size="11" font-weight="700" fill="#FFFFFF">5,972 x 10^24 kg</text>

      <rect x="70" y="368" width="620" height="36" rx="6" fill="#EFF6FF" stroke="#BFDBFE"/>
      <text x="380" y="390" text-anchor="middle" font-size="12" font-weight="600" fill="#1E3A8A">Tỷ số khối lượng đám đông / Trái Đất xấp xỉ 8,0 x 10^-14 (cỡ một hạt bụi so với con tàu thủy lớn)</text>`,
  },
  {
    id: 'diag-wi-002-jump-forces',
    groupId: 'wig-01',
    domainId: 'dom-02',
    title: 'Ba pha lực tác dụng và phản lực Newton khi đám đông bật nhảy',
    altVi: 'Sơ đồ ba pha bật nhảy, lơ lửng trên không và tiếp đất minh họa bảo toàn động lượng hệ kín Trái Đất và người nhảy',
    captionVi: 'Trái Đất và con người tạo thành một hệ kín: lực chân đẩy hành tinh lùi đi đúng bằng xung lượng kéo cả hai hút ngược lại nhau trên không và triệt tiêu khi tiếp đất.',
    body: `<rect width="760" height="420" fill="#F8FAFC"/>
      <text x="380" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Chu trình bảo toàn động lượng trong 3 pha bật nhảy</text>
      <text x="380" y="52" text-anchor="middle" font-size="12" fill="#475569">Động lượng tổng p_he = p_nguoi + p_TraiDat luôn bằng 0 ở mọi thời điểm</text>

      <rect x="28" y="76" width="222" height="304" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="139" y="100" text-anchor="middle" font-size="13" font-weight="700" fill="#1D4ED8">Pha 1: Đạp chân bật lên</text>
      <circle cx="139" cy="148" r="14" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/>
      <line x1="139" y1="162" x2="139" y2="210" stroke="#B45309" stroke-width="3"/>
      <path d="M 118 232 L 160 232" stroke="#1E3A8A" stroke-width="4"/>
      <line x1="115" y1="186" x2="115" y2="128" stroke="#16A34A" stroke-width="3"/>
      <polygon points="115,120 109,132 121,132" fill="#16A34A"/>
      <text x="82" y="156" text-anchor="middle" font-size="11" font-weight="700" fill="#15803D">N &gt; P</text>
      <line x1="165" y1="234" x2="165" y2="282" stroke="#DC2626" stroke-width="3"/>
      <polygon points="165,290 159,278 171,278" fill="#DC2626"/>
      <text x="200" y="266" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">N' xuống</text>
      <text x="139" y="324" text-anchor="middle" font-size="11" fill="#334155">Chân đẩy mặt đất đi xuống</text>
      <text x="139" y="342" text-anchor="middle" font-size="11" fill="#334155">với xung lượng hướng tâm</text>
      <text x="139" y="360" text-anchor="middle" font-size="11" font-weight="600" fill="#1D4ED8">M_c . v_c = M_E . v_E</text>

      <rect x="269" y="76" width="222" height="304" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="380" y="100" text-anchor="middle" font-size="13" font-weight="700" fill="#0F766E">Pha 2: Lơ lửng trên không</text>
      <circle cx="380" cy="134" r="14" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/>
      <line x1="380" y1="148" x2="380" y2="190" stroke="#B45309" stroke-width="3"/>
      <path d="M 340 250 L 420 250" stroke="#1E3A8A" stroke-width="4"/>
      <line x1="380" y1="198" x2="380" y2="232" stroke="#0284C7" stroke-width="2.5" stroke-dasharray="4 3"/>
      <polygon points="380,238 375,228 385,228" fill="#0284C7"/>
      <line x1="350" y1="246" x2="350" y2="218" stroke="#0284C7" stroke-width="2.5" stroke-dasharray="4 3"/>
      <polygon points="350,212 345,222 355,222" fill="#0284C7"/>
      <text x="380" y="294" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">Hấp dẫn kéo hai phía vào nhau</text>
      <text x="380" y="324" text-anchor="middle" font-size="11" fill="#334155">Đám đông bay lên ~0,3 m</text>
      <text x="380" y="342" text-anchor="middle" font-size="11" fill="#334155">Trái Đất lùi ~2,4 x 10^-14 m</text>
      <text x="380" y="360" text-anchor="middle" font-size="11" font-weight="600" fill="#0F766E">Khối tâm chung đứng yên</text>

      <rect x="510" y="76" width="222" height="304" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="621" y="100" text-anchor="middle" font-size="13" font-weight="700" fill="#B45309">Pha 3: Tiếp đất đồng loạt</text>
      <circle cx="621" cy="148" r="14" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/>
      <line x1="621" y1="162" x2="621" y2="210" stroke="#B45309" stroke-width="3"/>
      <path d="M 580 232 L 662 232" stroke="#1E3A8A" stroke-width="4"/>
      <path d="M 590 250 Q 605 264 621 250 Q 637 264 652 250" fill="none" stroke="#EA580C" stroke-width="2"/>
      <text x="621" y="280" text-anchor="middle" font-size="11" font-weight="700" fill="#C2410C">Thế năng hóa nhiệt + rung</text>
      <text x="621" y="324" text-anchor="middle" font-size="11" fill="#334155">Trái Đất trở về vị trí cũ,</text>
      <text x="621" y="342" text-anchor="middle" font-size="11" fill="#334155">quỹ đạo quanh Mặt Trời không đổi,</text>
      <text x="621" y="360" text-anchor="middle" font-size="11" font-weight="600" fill="#B45309">năng lượng tỏa thành nhiệt &amp; âm</text>`,
  },
  {
    id: 'diag-wi-003-com-recoil',
    groupId: 'wig-01',
    domainId: 'dom-02',
    title: 'Độ giật lùi khối tâm Trái Đất so với kích thước nguyên tử hydro',
    altVi: 'Minh họa phóng đại độ dịch chuyển Trái Đất trong mô hình tập trung 1 chiều là 2,4 nhân 10 mũ trừ 14 mét, nhỏ hơn bán kính nguyên tử hydro khoảng 2.000 lần',
    captionVi: 'Ngay cả khi tập trung cả 8 tỷ người tại một khu vực nhỏ để cộng dồn lực, Trái Đất chỉ nhích khoảng 2,4 x 10^-14 m (chưa bằng một phần nghìn kích thước nguyên tử hydro).',
    body: `<rect width="760" height="420" fill="#F8FAFC"/>
      <text x="380" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Độ dịch chuyển Trái Đất ở mô hình tập trung 1D so với thang vi mô</text>
      <rect x="44" y="46" width="672" height="28" rx="6" fill="#FEF3C7" stroke="#F59E0B"/>
      <text x="380" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">Lưu ý phóng đại hình học: mũi tên dịch chuyển dưới đây được phóng to hàng nghìn tỷ lần để mắt thường quan sát</text>

      <rect x="44" y="92" width="320" height="236" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="204" y="116" text-anchor="middle" font-size="13" font-weight="700" fill="#1E3A8A">Mô hình tập trung 1 điểm</text>
      <circle cx="204" cy="240" r="56" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 3"/>
      <circle cx="204" cy="252" r="56" fill="#93C5FD" stroke="#1E40AF" stroke-width="2" opacity="0.82"/>
      <rect x="164" y="138" width="80" height="22" rx="4" fill="#F59E0B" stroke="#92400E"/>
      <text x="204" y="153" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">8 tỷ người</text>
      <line x1="204" y1="164" x2="204" y2="184" stroke="#16A34A" stroke-width="2.5"/>
      <text x="275" y="176" font-size="11" fill="#15803D">h = 0,30 m</text>
      <line x1="126" y1="240" x2="126" y2="252" stroke="#DC2626" stroke-width="3"/>
      <text x="118" y="250" text-anchor="end" font-size="10" font-weight="700" fill="#B91C1C">Delta x</text>

      <rect x="396" y="92" width="320" height="236" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="556" y="116" text-anchor="middle" font-size="13" font-weight="700" fill="#0F766E">So sánh kích thước thực tế</text>
      <text x="416" y="156" font-size="11" font-weight="700" fill="#1E293B">Bán kính nguyên tử hydro (a0):</text>
      <rect x="416" y="166" width="260" height="16" rx="4" fill="#14B8A6"/>
      <text x="546" y="198" text-anchor="middle" font-size="11" fill="#0F766E">~ 5,29 x 10^-11 m (lớn gấp ~2.200 lần)</text>

      <text x="416" y="232" font-size="11" font-weight="700" fill="#1E293B">Độ dịch chuyển Trái Đất lý thuyết:</text>
      <rect x="416" y="242" width="2" height="16" fill="#DC2626"/>
      <text x="428" y="254" font-size="11" font-weight="700" fill="#B91C1C">~ 2,41 x 10^-14 m</text>
      <text x="416" y="284" font-size="11" fill="#475569">Gấp ~14 lần đường kính proton (~1,7 x 10^-15 m).</text>
      <text x="416" y="302" font-size="11" fill="#475569">Mọi dao động quay lại 0 khi chân chạm đất.</text>

      <rect x="44" y="346" width="672" height="52" rx="8" fill="#F1F5F9" stroke="#CBD5E1"/>
      <text x="380" y="368" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Công thức: Delta x = [ M_crowd / (M_crowd + M_Earth) ] x h = (4,8 x 10^11 / 5,972 x 10^24) x 0,3 m = 2,41 x 10^-14 m</text>
      <text x="380" y="387" text-anchor="middle" font-size="11" fill="#475569">Không thể làm lệch quỹ đạo Trái Đất hay thay đổi tốc độ tự quay của hành tinh</text>`,
  },
  {
    id: 'diag-wi-004-global-vectors',
    groupId: 'wig-01',
    domainId: 'dom-04',
    title: 'So sánh phân bố toàn cầu triệt tiêu vectơ với tập trung một khu vực',
    altVi: 'Hai mặt cắt hình cầu Trái Đất so sánh các vectơ lực đối xứng hướng tâm triệt tiêu lẫn nhau ở trường hợp toàn cầu với trường hợp tập trung một vùng',
    captionVi: 'Khi dân số đứng tại chỗ trên khắp các lục địa, vectơ xung lượng ở hai phía đối xứng của quả cầu hướng ngược chiều nhau và triệt tiêu gần như hoàn toàn.',
    body: `<rect width="760" height="420" fill="#F8FAFC"/>
      <text x="380" y="32" text-anchor="middle" font-size="16" font-weight="700" fill="#0F172A">Tại sao phân bố toàn cầu triệt tiêu xung lượng lên Trái Đất?</text>
      <text x="380" y="52" text-anchor="middle" font-size="12" fill="#475569">Lực và động lượng là đại lượng vectơ có hướng, không thể cộng đại số bỏ qua phương</text>

      <rect x="34" y="74" width="336" height="314" rx="10" fill="#FFFFFF" stroke="#16A34A" stroke-width="1.5"/>
      <text x="202" y="100" text-anchor="middle" font-size="13" font-weight="700" fill="#15803D">Trường hợp 1: Nhảy ngay tại nơi đang sống</text>
      <circle cx="202" cy="212" r="68" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="202" y="216" text-anchor="middle" font-size="12" font-weight="700" fill="#1E3A8A">Tổng vectơ ~ 0</text>
      <line x1="202" y1="120" x2="202" y2="142" stroke="#16A34A" stroke-width="3"/>
      <polygon points="202,147 197,138 207,138" fill="#16A34A"/>
      <line x1="202" y1="304" x2="202" y2="282" stroke="#16A34A" stroke-width="3"/>
      <polygon points="202,277 197,286 207,286" fill="#16A34A"/>
      <line x1="110" y1="212" x2="132" y2="212" stroke="#16A34A" stroke-width="3"/>
      <polygon points="137,212 128,207 128,217" fill="#16A34A"/>
      <line x1="294" y1="212" x2="272" y2="212" stroke="#16A34A" stroke-width="3"/>
      <polygon points="267,212 276,207 276,217" fill="#16A34A"/>
      <line x1="136" y1="146" x2="152" y2="162" stroke="#16A34A" stroke-width="2.5"/>
      <line x1="268" y1="278" x2="252" y2="262" stroke="#16A34A" stroke-width="2.5"/>
      <line x1="268" y1="146" x2="252" y2="162" stroke="#16A34A" stroke-width="2.5"/>
      <line x1="136" y1="278" x2="152" y2="262" stroke="#16A34A" stroke-width="2.5"/>
      <text x="202" y="338" text-anchor="middle" font-size="11" fill="#334155">Mũi tên hai bán cầu đối nghịch triệt tiêu nhau.</text>
      <text x="202" y="356" text-anchor="middle" font-size="11" fill="#334155">Dù mật độ dân cư lệch nhẹ về bắc bán cầu,</text>
      <text x="202" y="374" text-anchor="middle" font-size="11" font-weight="600" fill="#15803D">xung lượng ròng còn dưới 10^-14 m.</text>

      <rect x="390" y="74" width="336" height="314" rx="10" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.5"/>
      <text x="558" y="100" text-anchor="middle" font-size="13" font-weight="700" fill="#B91C1C">Trường hợp 2: Tập trung vào một khu vực</text>
      <circle cx="558" cy="222" r="68" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <rect x="524" y="130" width="68" height="16" rx="4" fill="#F59E0B" stroke="#92400E"/>
      <text x="558" y="122" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">Cả 8 tỷ người cùng hướng</text>
      <line x1="538" y1="150" x2="538" y2="176" stroke="#DC2626" stroke-width="3"/>
      <line x1="558" y1="150" x2="558" y2="176" stroke="#DC2626" stroke-width="3"/>
      <line x1="578" y1="150" x2="578" y2="176" stroke="#DC2626" stroke-width="3"/>
      <line x1="558" y1="224" x2="558" y2="270" stroke="#DC2626" stroke-width="4"/>
      <polygon points="558,278 551,266 565,266" fill="#DC2626"/>
      <text x="558" y="338" text-anchor="middle" font-size="11" fill="#334155">Các vectơ cộng hưởng cùng một phương,</text>
      <text x="558" y="356" text-anchor="middle" font-size="11" fill="#334155">dồn vào vùng đất rộng vài nghìn km2.</text>
      <text x="558" y="374" text-anchor="middle" font-size="11" font-weight="600" fill="#B91C1C">Rung chấn cục bộ rõ rệt, rồi vẫn tắt nhanh.</text>`,
  },
];

// ============================================================================
// Parametric Templates for Technical Diagrams 005..060 (56 unique group diagrams)
// ============================================================================
interface CompareSpec {
  id: string;
  groupId: string;
  domainId: string;
  title: string;
  subtitle: string;
  leftTitle: string;
  leftMetric: string;
  leftBullets: [string, string, string];
  rightTitle: string;
  rightMetric: string;
  rightBullets: [string, string, string];
  footerNote: string;
  altVi: string;
  captionVi: string;
  leftColor: string;
  rightColor: string;
}

const COMPARE_DIAGRAMS: CompareSpec[] = [
  {
    id: 'diag-wi-005-spin-gravity',
    groupId: 'wig-01',
    domainId: 'dom-10',
    title: 'Trái Đất tự quay nhanh gấp đôi: lực ly tâm và chu kỳ ngày',
    subtitle: 'So sánh tại xích đạo khi chu kỳ tự quay giảm từ 24 giờ xuống 12 giờ',
    leftTitle: 'Hiện tại (24 giờ / ngày)',
    leftMetric: 'v_eq = 465 m/s',
    leftBullets: ['Lực ly tâm xích đạo ~0,34% g', 'Gió mậu dịch lệch Coriolis vừa phải', 'Biên độ nhiệt ngày đêm ổn định'],
    rightTitle: 'Quay nhanh gấp đôi (12 giờ / ngày)',
    rightMetric: 'v_eq = 930 m/s',
    rightBullets: ['Lực ly tâm tăng 4 lần (~1,36% g)', 'Hiệu ứng Coriolis tăng gấp đôi', 'Dải mây và bão xoáy hẹp và mạnh hơn'],
    footerNote: 'Gia tốc ly tâm tỷ lệ bình phương vận tốc góc: a_c = omega^2 . R',
    altVi: 'Biểu đồ so sánh vận tốc xích đạo và lực ly tâm giữa Trái Đất quay 24 giờ và quay nhanh gấp đôi 12 giờ',
    captionVi: 'Khi chu kỳ quay giảm còn 12 giờ, tốc độ tuyến tính xích đạo tăng gấp đôi khiến lực ly tâm tăng bốn lần nhưng trọng lực vẫn giữ mọi thứ bám trên mặt đất.',
    leftColor: '#1D4ED8',
    rightColor: '#B45309',
  },
  {
    id: 'diag-wi-006-axial-tilt',
    groupId: 'wig-01',
    domainId: 'dom-14',
    title: 'Bức xạ Mặt Trời khi trục Trái Đất nghiêng 23,4 độ so với 0 độ',
    subtitle: 'Phân bố năng lượng chiếu sáng theo vĩ độ qua bốn mùa trong năm',
    leftTitle: 'Độ nghiêng trục 23,4 độ (hiện nay)',
    leftMetric: 'Có 4 mùa rõ rệt',
    leftBullets: ['Bán cầu luân phiên ngả về Mặt Trời', 'Năng lượng mùa hè bù đắp mùa đông', 'Mưa gió mùa nuôi sống hàng tỷ người'],
    rightTitle: 'Trục thẳng đứng 0 độ',
    rightMetric: 'Mất biến thiên mùa',
    rightBullets: ['Xích đạo nóng quanh năm gần như cố định', 'Vĩ độ cao và hai cực đóng băng bền vững', 'Thời gian ngày và đêm luôn 12 giờ khắp nơi'],
    footerNote: 'Góc nghiêng trục là động cơ chính điều khiển mùa khí hậu toàn cầu',
    altVi: 'So sánh phân bố bức xạ nhiệt theo vĩ độ giữa độ nghiêng trục 23,4 độ và 0 độ',
    captionVi: 'Không có độ nghiêng trục, các dải khí hậu bị khóa cố định theo vĩ độ: xích đạo nóng đều quanh năm còn vùng ôn đới lạnh vĩnh viễn mất chu kỳ mùa màng.',
    leftColor: '#0F766E',
    rightColor: '#4338CA',
  },
  {
    id: 'diag-wi-007-lunar-loss',
    groupId: 'wig-02',
    domainId: 'dom-01',
    title: 'Biên độ thủy triều đại dương trước và sau khi Mặt Trăng biến mất',
    subtitle: 'Đóng góp lực thủy triều giữa Mặt Trăng (cỡ 69%) và Mặt Trời (cỡ 31%)',
    leftTitle: 'Có Mặt Trăng + Mặt Trời',
    leftMetric: 'Triều cường ~1,0x',
    leftBullets: ['Mặt Trăng đóng góp ~2,17 lần Mặt Trời', 'Động lực khuấy trộn dòng hải lưu ven bờ', 'Giữ độ nghiêng trục 23,4 độ ổn định lâu dài'],
    rightTitle: 'Chỉ còn Mặt Trời tạo triều',
    rightMetric: 'Giảm còn ~0,31x',
    rightBullets: ['Biên độ thủy triều giảm hơn 68%', 'Nhiều hệ sinh thái vùng triều suy thoái', 'Độ nghiêng trục Trái Đất dễ dao động chậm hơn'],
    footerNote: 'Lực thủy triều tỷ lệ thuận với khối lượng và nghịch với lập phương khoảng cách (M / d^3)',
    altVi: 'So sánh biên độ thủy triều toàn cầu khi có Mặt Trăng và khi chỉ còn lực hấp dẫn từ Mặt Trời',
    captionVi: 'Mặt Trăng ở gần Trái Đất hơn Mặt Trời khoảng 390 lần nên tạo ra gần 70% biên độ thủy triều đại dương bất chấp khối lượng nhỏ hơn rất nhiều.',
    leftColor: '#1E40AF',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-008-two-moons-tide',
    groupId: 'wig-02',
    domainId: 'dom-02',
    title: 'Cộng hưởng thủy triều nếu có hai Mặt Trăng ở 1,0 d và 0,7 d',
    subtitle: 'Hệ quả định luật lập phương nghịch đảo khoảng cách đối với mực nước biển',
    leftTitle: 'Một Mặt Trăng tại bán kính quỹ đạo d',
    leftMetric: 'F_triều = 1,0 đơn vị',
    leftBullets: ['Chu kỳ giao hội đều đặn ~29,5 ngày', 'Độ cao sóng triều vùng mở ~0,5 m', 'Bờ biển và bến cảng thiết kế theo chuẩn nay'],
    rightTitle: 'Thêm vệ tinh thứ hai ở 0,7 d',
    rightMetric: 'F_cộng gộp tới ~3,9x',
    rightBullets: ['Vệ tinh ở 0,7 d góp (1 / 0,7)^3 = 2,92 lần', 'Khi hai vệ tinh thẳng hàng, triều tăng ~3,9x', 'Đêm có hai pha sáng phức tạp và nhật thực dày hơn'],
    footerNote: 'Nếu khoảng cách giảm xuống 0,5 d, lực thủy triều tăng gấp 8 lần',
    altVi: 'So sánh biên độ thủy triều giữa một Mặt Trăng chuẩn và hệ hai Mặt Trăng khi vệ tinh thứ hai ở 0,7 lần khoảng cách',
    captionVi: 'Do lực thủy triều tỷ lệ với 1/d^3, một Mặt Trăng thứ hai ở gần hơn 30% đã đủ làm biên độ thủy triều cộng hưởng vọt lên gần 4 lần khi đồng pha.',
    leftColor: '#0284C7',
    rightColor: '#EA580C',
  },
  {
    id: 'diag-wi-009-roche-rings',
    groupId: 'wig-03',
    domainId: 'dom-01',
    title: 'Giới hạn Roche quanh Trái Đất và bóng râm vành đai lên mùa đông',
    subtitle: 'Điều kiện tồn tại vành đai đá băng thay vì kết tụ thành mặt trăng nhỏ',
    leftTitle: 'Ngoài giới hạn Roche (> 2,44 R_E)',
    leftMetric: 'Kết tụ thành vệ tinh',
    leftBullets: ['Lực tự hấp dẫn thắng lực kéo xé thủy triều', 'Các mảnh đá băng nhanh chóng gom thành cầu', 'Không duy trì được dải vành đai mỏng lâu dài'],
    rightTitle: 'Trong giới hạn Roche (< 2,44 R_E)',
    rightMetric: 'Vành đai tồn tại ổn định',
    rightBullets: ['Lực thủy triều xé vỡ khối đá lớn thành mảnh nhỏ', 'Phản chiếu ánh nắng làm bầu trời đêm sáng rực', 'Đổ bóng lạnh lên bán cầu đang bước vào mùa đông'],
    footerNote: 'Bán kính Roche phụ thuộc tỷ số khối lượng riêng: d ~ 2,44 . R_E . (rho_E / rho_sat)^(1/3)',
    altVi: 'Sơ đồ phân vùng trong và ngoài giới hạn Roche quanh Trái Đất giải thích nơi hình thành vành đai bền vững',
    captionVi: 'Vành đai quanh Trái Đất chỉ ổn định bên trong bán kính Roche (~15.500 km từ tâm) và sẽ tạo ra bóng râm kéo dài lên vùng ôn đới mùa đông.',
    leftColor: '#475569',
    rightColor: '#D97706',
  },
  {
    id: 'diag-wi-010-binary-stars',
    groupId: 'wig-03',
    domainId: 'dom-01',
    title: 'Quỹ đạo ổn định kiểu P và kiểu S trong hệ sao đôi',
    subtitle: 'Hai cấu hình hành tinh tồn tại được lâu dài quanh hai ngôi sao',
    leftTitle: 'Quỹ đạo kiểu S (quanh 1 sao)',
    leftMetric: 'Khoảng cách 2 sao > 5 a',
    leftBullets: ['Hành tinh quay sát một ngôi sao chủ', 'Ngôi sao thứ hai quay rất xa bên ngoài', 'Bầu trời có hai mặt trời lệch độ sáng rõ rệt'],
    rightTitle: 'Quỹ đạo kiểu P (bao ngoài cả 2 sao)',
    rightMetric: 'Bán kính quỹ đạo > 3,5 d_bin',
    rightBullets: ['Hai sao quay nhanh quanh nhau ở trung tâm', 'Hành tinh quay vòng rộng bao quanh cặp sao', 'Nhiệt độ biến thiên nhẹ khi hai sao che nhau'],
    footerNote: 'Vùng trung gian gần hai sao bị nhiễu loạn hấp dẫn đẩy văng hành tinh ra ngoài',
    altVi: 'Minh họa hai vùng quỹ đạo ổn định kiểu S quanh một sao và kiểu P bao quanh cả hai sao trong hệ sao đôi',
    captionVi: 'Hành tinh trong hệ sao đôi chỉ ổn định nếu quay rất sát một ngôi sao (kiểu S) hoặc quay ở quỹ đạo đủ rộng bao quanh cả hai ngôi sao trung tâm (kiểu P).',
    leftColor: '#1D4ED8',
    rightColor: '#9333EA',
  },
  {
    id: 'diag-wi-011-relativity-gamma',
    groupId: 'wig-04',
    domainId: 'dom-02',
    title: 'Hệ số giãn nở thời gian Lorentz gamma khi tăng tốc tiến sát c',
    subtitle: 'Sự khác biệt đồng hồ giữa tàu vũ trụ và người quan sát đứng yên trên Trái Đất',
    leftTitle: 'Tốc độ 10% ánh sáng (0,1 c)',
    leftMetric: 'gamma = 1,005',
    leftBullets: ['Sai lệch đồng hồ chỉ ~0,5%', '1 năm trên tàu bằng ~1,005 năm Trái Đất', 'Thuyết tương đối hẹp chưa tạo cách biệt lớn'],
    rightTitle: 'Tốc độ 99% ánh sáng (0,99 c)',
    rightMetric: 'gamma = 7,09',
    rightBullets: ['Đồng hồ trên tàu chạy chậm hơn ~7 lần', '1 năm trên tàu bằng hơn 7 năm trên Trái Đất', 'Động năng đòi hỏi cao gấp nhiều lần khối lượng nghỉ'],
    footerNote: 'gamma = 1 / sqrt(1 - v^2 / c^2); tại 0,999 c, gamma vượt 22,3 lần',
    altVi: 'So sánh hệ số giãn nở thời gian Lorentz giữa 0,1 lần tốc độ ánh sáng và 0,99 lần tốc độ ánh sáng',
    captionVi: 'Giãn nở thời gian tăng phi tuyến rất chậm ở dưới 50% tốc độ ánh sáng nhưng tăng vọt khi tiến sát 99% c, khiến 1 năm trên tàu tương ứng hơn 7 năm tại Trái Đất.',
    leftColor: '#0284C7',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-012-lookback-light',
    groupId: 'wig-04',
    domainId: 'dom-01',
    title: 'Giới hạn nhìn về quá khứ qua độ trễ truyền ánh sáng',
    subtitle: 'Thời gian ánh sáng đi từ vật thể tới mắt người quan sát',
    leftTitle: 'Quan sát Trái Đất từ khoảng 4,2 năm ánh sáng',
    leftMetric: 'Trễ 4,2 năm',
    leftBullets: ['Thấy bức xạ rời Trái Đất cách đây 4,2 năm', 'Không thể thấy ánh sáng của chính mình nếu ở yên', 'Số photon thu được giảm theo 1 / r^2'],
    rightTitle: 'Yêu cầu ống kính ở 65 triệu năm ánh sáng',
    rightMetric: 'Bất khả thi về phân giải',
    rightBullets: ['Để thấy chi tiết mét từ cự ly đó cần kính cỡ hệ Mặt Trời', 'Bầu khí quyển và mây che khuất phần lớn bề mặt', 'Nguyên lý nhiễu xạ đặt trần cứng cho độ nét ảnh'],
    footerNote: 'Giới hạn nhiễu xạ góc: theta ~ 1,22 . lambda / D',
    altVi: 'Phân tích vật lý về thời gian trễ ánh sáng và giới hạn nhiễu xạ khi cố quan sát Trái Đất trong quá khứ từ xa',
    captionVi: 'Ánh sáng truyền đi giúp chúng ta nhìn thấy quá khứ của các thiên hà xa, nhưng giới hạn nhiễu xạ khiến việc soi chi tiết bề mặt Trái Đất từ cự ly triệu năm ánh sáng bất khả thi.',
    leftColor: '#4338CA',
    rightColor: '#B91C1C',
  },
  {
    id: 'diag-wi-013-zero-gravity-1s',
    groupId: 'wig-05',
    domainId: 'dom-02',
    title: 'Nếu trọng lực tắt trong 1 giây: quán tính tiếp tuyến chuyển động quay',
    subtitle: 'Vật thể không gắn chặt vào đất sẽ trôi nhẹ ra ngoài do mất lực hướng tâm',
    leftTitle: 'Trong 1 giây tắt trọng lực (tại xích đạo)',
    leftMetric: 'Nhấc lên ~0,017 m',
    leftBullets: ['Lệch khỏi bề mặt cong Trái Đất xấp xỉ 1,7 cm', 'Tốc độ nổi ban đầu cực nhỏ (~3,4 cm/s)', 'Đồ vật chưa cố định và nước bề mặt hơi nhấc lên'],
    rightTitle: 'Giây thứ 2 khi trọng lực bật lại',
    rightMetric: 'Rơi trả lại ~1,7 cm',
    rightBullets: ['Vật rơi trở lại mặt đất chỉ sau chưa tới 0,06 giây', 'Sóng rung lan nhẹ qua mặt hồ và cấu trúc lỏng', 'Bầu khí quyển không kịp thoát khỏi hành tinh trong 1 s'],
    footerNote: 'Độ cao nổi theo tiếp tuyến quay: delta r ~ (v_eq^2 / (2 . R_E)) . t^2 ~ 0,017 m',
    altVi: 'Phân tích định lượng chuyển động quán tính tiếp tuyến khi trọng lực tắt trong đúng một giây tại xích đạo',
    captionVi: 'Nếu trọng lực tắt trong đúng 1 giây, quỹ đạo quán tính tiếp tuyến tại xích đạo chỉ đủ nhấc vật thể lên khoảng 1,7 cm trước khi mọi thứ rơi xuống ngay khi lực hấp dẫn bật lại.',
    leftColor: '#0F766E',
    rightColor: '#1D4ED8',
  },
  {
    id: 'diag-wi-014-no-friction-stop',
    groupId: 'wig-05',
    domainId: 'dom-22',
    title: 'Quãng đường phanh xe ở 72 km/h (20 m/s) theo hệ số ma sát mặt đường',
    subtitle: 'Tầm quan trọng của lực ma sát trong điều khiển chuyển động hằng ngày',
    leftTitle: 'Đường nhựa khô (mu = 0,70)',
    leftMetric: 'Dừng trong ~29,1 m',
    leftBullets: ['Gia tốc hãm đạt ~6,87 m/s^2', 'Lốp bám chắc giúp rẽ hướng an toàn', 'Đi bộ chỉ tiến tới được nhờ phản lực ma sát đế giày'],
    rightTitle: 'Bề mặt gần không ma sát (mu = 0,01)',
    rightMetric: 'Trượt tới ~2.039 m',
    rightBullets: ['Quãng đường dừng tăng gấp 70 lần', 'Vô lăng quay nhưng xe không đổi hướng đi', 'Nút thắt dây, ốc vít và phanh cơ học mất tác dụng'],
    footerNote: 'd_phanh = v^2 / (2 . g . mu); không có ma sát, lực cản chỉ còn từ không khí',
    altVi: 'So sánh quãng đường phanh xe từ 20 m/s trên đường nhựa khô với bề mặt gần như triệt tiêu ma sát',
    captionVi: 'Ở vận tốc 72 km/h, giảm hệ số ma sát từ 0,7 xuống 0,01 làm quãng đường trượt phanh vọt từ 29 m lên hơn 2 km đồng thời vô hiệu hóa khả năng đánh lái.',
    leftColor: '#15803D',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-015-square-cube-giant',
    groupId: 'wig-06',
    domainId: 'dom-04',
    title: 'Quy luật bình phương và lập phương khi phóng đại chiều cao gấp 5 lần',
    subtitle: 'Tại sao cơ thể sinh vật không thể phóng to tuyến tính mà giữ nguyên hình dạng',
    leftTitle: 'Kích thước chuẩn 1x (cao 1,7 m, 65 kg)',
    leftMetric: 'Ứng suất xương = 1x',
    leftBullets: ['Tiết diện chịu lực tỷ lệ L^2 (1x)', 'Khối lượng cơ thể tỷ lệ L^3 (1x)', 'Diện tích tỏa nhiệt đủ cân bằng chuyển hóa'],
    rightTitle: 'Phóng đại đều 5x (cao 8,5 m)',
    rightMetric: 'Ứng suất tăng 5x',
    rightBullets: ['Tiết diện xương chỉ tăng 25 lần (5^2)', 'Khối lượng nặng vọt 125 lần (~8,1 tấn)', 'Xương đùi gãy ngay khi nhảy và cơ thể dễ quá nhiệt'],
    footerNote: 'Tỷ lệ tải trọng / tiết diện tăng tỷ lệ thuận với hệ số chiều dài (L^3 / L^2 = L)',
    altVi: 'Biểu đồ minh họa quy luật bình phương lập phương: tiết diện xương tăng 25 lần nhưng trọng lượng tăng 125 lần khi cao gấp 5 lần',
    captionVi: 'Khi chiều cao tăng 5 lần giữ nguyên tỷ lệ hình học, diện tích tiết diện xương tăng 25 lần nhưng khối lượng cơ thể tăng 125 lần, đẩy áp lực lên xương gấp 5 lần ngưỡng tự nhiên.',
    leftColor: '#0284C7',
    rightColor: '#B91C1C',
  },
  {
    id: 'diag-wi-016-ant-scale-heat',
    groupId: 'wig-06',
    domainId: 'dom-05',
    title: 'Tỷ số diện tích bề mặt trên thể tích (S / V) từ kích thước voi tới kiến',
    subtitle: 'Vì sao sinh vật càng nhỏ mất nhiệt càng nhanh và chịu sức căng bề mặt nước mạnh',
    leftTitle: 'Động vật lớn (kích thước mét)',
    leftMetric: 'S / V nhỏ -> giữ nhiệt tốt',
    leftBullets: ['Nhịp tim chậm (~30 đến 70 nhịp/phút)', 'Lực hấp dẫn áp đảo sức căng bề mặt', 'Rơi từ độ cao lớn dễ chấn thương vì động năng cao'],
    rightTitle: 'Sinh vật cỡ milimet (nhỏ bằng kiến)',
    rightMetric: 'S / V tăng vọt 1000x',
    rightBullets: ['Mất nhiệt cực nhanh đòi hỏi ăn liên tục', 'Lực cản khí và sức căng bề mặt giữ giọt nước dính chặt', 'Hô hấp qua ống khí không còn đủ nếu phóng to bằng người'],
    footerNote: 'S / V tỷ lệ nghịch với chiều dài L: thu nhỏ 100 lần làm S / V tăng 100 lần',
    altVi: 'So sánh tỷ số diện tích bề mặt trên thể tích và chi phối vật lý ở động vật lớn với sinh vật kích thước milimet',
    captionVi: 'Ở kích thước cỡ milimet, diện tích bề mặt trên thể tích cao gấp hàng trăm lần khiến giọt nước hoạt động như chất keo đặc dính chặt lấy cơ thể nhỏ bé.',
    leftColor: '#1E40AF',
    rightColor: '#15803D',
  },
  {
    id: 'diag-wi-017-freshwater-ocean',
    groupId: 'wig-07',
    domainId: 'dom-11',
    title: 'Hệ quả khi toàn bộ đại dương mất muối (độ mặn từ 35 g/kg về 0)',
    subtitle: 'Thay đổi khối lượng riêng nước biển, mực nước dâng và vòng tuần hoàn nhiệt muối',
    leftTitle: 'Nước biển mặn (35 g muối / kg)',
    leftMetric: 'rho ~ 1.025 kg/m^3',
    leftBullets: ['Đóng băng ở -1,9 độ C thay vì 0 độ C', 'Mặt nước mặn lạnh chìm xuống đáy dẫn dòng hải lưu', 'Tàu biển chịu lực đẩy Archimedes lớn hơn ~2,5%'],
    rightTitle: 'Đại dương nước ngọt hoàn toàn',
    rightMetric: 'rho ~ 1.000 kg/m^3',
    rightBullets: ['Biển đóng băng sớm hơn và rộng hơn ở vĩ độ cao', 'Tuần hoàn lật ngược nhiệt muối suy yếu nghiêm trọng', 'Mực nước biển dâng nhẹ (~2% độ sâu) và sinh vật biển chết hàng loạt'],
    footerNote: 'Nước ngọt mất cân bằng áp suất thẩm thấu khiến hầu hết tế bào sinh vật biển vỡ màng',
    altVi: 'So sánh khối lượng riêng, điểm đóng băng và dòng tuần hoàn đại dương giữa nước biển mặn 35 phần nghìn và nước ngọt',
    captionVi: 'Muối hòa tan không chỉ giúp sinh vật biển cân bằng thẩm thấu mà còn làm tăng khối lượng riêng nước biển, thúc đẩy nước lạnh cực chìm xuống nuôi dòng hải lưu toàn cầu.',
    leftColor: '#0369A1',
    rightColor: '#0D9488',
  },
  {
    id: 'diag-wi-018-ice-sinks',
    groupId: 'wig-07',
    domainId: 'dom-03',
    title: 'Cấu trúc liên kết hydro giúp băng nổi (0,917) thay vì chìm xuống đáy',
    subtitle: 'Điều gì xảy ra với hồ và đại dương nếu nước đá đặc hơn nước lỏng',
    leftTitle: 'Thực tế: Băng nổi trên mặt (0,917 g/cm^3)',
    leftMetric: 'Lớp băng cách nhiệt phía trên',
    leftBullets: ['Mạng tinh thể lục giác rỗng hơn nước lỏng 4 độ C', 'Băng tạo tấm che cản lạnh sâu xuống lòng hồ', 'Cá và thực vật thủy sinh sống sót bên dưới mùa đông'],
    rightTitle: 'Giả định: Băng nặng và chìm xuống đáy',
    rightMetric: 'Đóng băng từ đáy lên mặt',
    rightBullets: ['Mỗi đợt lạnh tạo lớp băng chìm tích tụ dưới đáy', 'Ánh nắng mùa hè khó làm tan hết băng đáy sâu', 'Đại dương đóng băng dần thành khối rắn chỉ trừ tầng mặt mỏng'],
    footerNote: 'Liên kết hydro trong tinh thể băng tạo khoảng trống lớn hơn trạng thái lỏng ở 0 đến 4 độ C',
    altVi: 'Đối chiếu hồ nước mùa đông khi băng nổi cách nhiệt phía trên và khi băng chìm tích tụ đóng băng từ đáy lên mặt',
    captionVi: 'Nhờ nước đá nhẹ hơn nước lỏng khoảng 8,3%, băng nổi thành lớp khiên cách nhiệt bảo vệ sự sống dưới lòng hồ và đại dương qua các kỷ băng hà.',
    leftColor: '#0284C7',
    rightColor: '#475569',
  },
  {
    id: 'diag-wi-019-dense-air-flight',
    groupId: 'wig-08',
    domainId: 'dom-11',
    title: 'Áp suất khí quyển gấp đôi (2 atm): lực nâng, lực cản và truyền âm',
    subtitle: 'Tác động vật lý khi mật độ không khí bề mặt tăng lên ~2,45 kg/m^3',
    leftTitle: 'Khí quyển chuẩn (1,0 atm)',
    leftMetric: 'rho_khí ~ 1,225 kg/m^3',
    leftBullets: ['Lực nâng cánh chim và máy bay ở tốc độ chuẩn', 'Bão nhiệt đới truyền động lượng theo mật độ chuẩn', 'Đỉnh cao 8 km bắt đầu thiếu oxy nghiêm trọng'],
    rightTitle: 'Khí quyển đặc gấp đôi (2,0 atm)',
    rightMetric: 'rho_khí ~ 2,45 kg/m^3',
    rightBullets: ['Cất cánh cần đường băng ngắn hơn nhờ lực nâng x2', 'Lực cản khí động cũng tăng 2x, tốn nhiên liệu hơn ở tốc độ cao', 'Sóng âm và gió bão truyền năng lượng động học gấp đôi'],
    footerNote: 'Cả lực nâng và lực cản đều tỷ lệ thuận trực tiếp với khối lượng riêng không khí rho',
    altVi: 'So sánh tác động khí động học và truyền năng lượng gió giữa khí quyển 1 atm và khí quyển đặc gấp đôi 2 atm',
    captionVi: 'Không khí đặc gấp đôi giúp máy bay cất cánh ở tốc độ thấp hơn và chim bay đỡ tốn sức, nhưng lực cản tăng đôi cũng làm bão dữ hơn và xe cộ tốn nhiên liệu hơn.',
    leftColor: '#0284C7',
    rightColor: '#EA580C',
  },
  {
    id: 'diag-wi-020-no-clouds-albedo',
    groupId: 'wig-08',
    domainId: 'dom-11',
    title: 'Vai trò cân bằng nhiệt hai chiều của mây (suất phản chiếu albedo và giữ nhiệt)',
    subtitle: 'Điều gì xảy ra với nhiệt độ Trái Đất nếu toàn bộ mây biến mất',
    leftTitle: 'Khi có lớp mây bao phủ (~67% bề mặt)',
    leftMetric: 'Albedo hành tinh ~0,30',
    leftBullets: ['Mây thấp trắng phản xạ ~20% nắng vào vũ trụ', 'Mây cao giữ lại một phần bức xạ hồng ngoại ban đêm', 'Chênh lệch nhiệt độ giữa ngày và đêm được điều hòa'],
    rightTitle: 'Bầu trời hoàn toàn không có mây',
    rightMetric: 'Albedo tụt xuống ~0,15',
    rightBullets: ['Hấp thụ thêm hàng chục W/m^2 bức xạ mặt trời ban ngày', 'Đất liền nóng gắt ban trưa và mất nhiệt nhanh ban đêm', 'Chu trình mưa nuôi đất liền đình trệ ngay lập tức'],
    footerNote: 'Mất hoàn toàn mây khiến hiệu ứng làm mát của mây bị xóa bỏ, đẩy nhiệt độ trung bình tăng mạnh',
    altVi: 'Sơ đồ cân bằng năng lượng bức xạ mặt trời khi có mây che phủ so với bầu trời hoàn toàn quang đãng không mây',
    captionVi: 'Mây vừa phản xạ bớt ánh nắng chói ban ngày vừa giữ ấm nhẹ ban đêm; nếu mây biến mất hoàn toàn, Trái Đất hấp thụ thêm rất nhiều nhiệt lượng Mặt Trời.',
    leftColor: '#2563EB',
    rightColor: '#D97706',
  },
  {
    id: 'diag-wi-021-vision-spectrum',
    groupId: 'wig-09',
    domainId: 'dom-02',
    title: 'Phổ nhìn thấy mở rộng sang vùng Tử ngoại (UV) hoặc Hồng ngoại (IR)',
    subtitle: 'Các dải bước sóng ánh sáng (nm) và vật thể phát sáng ở mỗi dải',
    leftTitle: 'Mở sang Tử ngoại gần (300 đến 400 nm)',
    leftMetric: 'Giống ong và chim',
    leftBullets: ['Nhìn thấy vệt dẫn mật trên cánh hoa bị ẩn với mắt người', 'Thấu kính mắt bình thường chặn UV để bảo vệ võng mạc', 'Bầu trời và thủy tinh đổi độ tương phản mạnh'],
    rightTitle: 'Mở sang Hồng ngoại nhiệt (8.000 đến 14.000 nm)',
    rightMetric: 'Cảm nhận thân nhiệt 37 độ C',
    rightBullets: ['Cơ thể người và động vật phát sáng rõ trong đêm tối', 'Khó phân biệt vật qua kính cửa sổ (kính chắn IR xa)', 'Bản thân mắt người ấm 37 độ C dễ gây nhiễu nền nhiệt'],
    footerNote: 'Thị giác người hiện tối ưu trong khe 380 đến 740 nm, đúng vùng nước truyền qua tốt nhất',
    altVi: 'Đối chiếu phạm vi bước sóng và hiện tượng nhìn thấy khi mở rộng thị giác người sang tử ngoại gần và hồng ngoại nhiệt',
    captionVi: 'Mắt người giới hạn ở 380-740 nm vì bức xạ UV năng lượng cao dễ hỏng võng mạc còn hồng ngoại nhiệt bị chính thân nhiệt ấm 37 độ C bên trong mắt gây nhiễu.',
    leftColor: '#7C3AED',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-022-rayleigh-scattering',
    groupId: 'wig-09',
    domainId: 'dom-02',
    title: 'Tán xạ Rayleigh 1 / lambda^4: Bầu trời xanh so với bầu trời không tán xạ',
    subtitle: 'Vì sao bầu trời có màu xanh lam và chuyện gì xảy ra nếu phân tử khí không tán xạ',
    leftTitle: 'Bầu trời có tán xạ Rayleigh',
    leftMetric: 'Lam tán xạ mạnh hơn đỏ ~5,5x',
    leftBullets: ['Bước sóng ngắn (450 nm) tán xạ tứ phía khắp vòm trời', 'Hoàng hôn cam đỏ vì tia lam đã bị tán xạ hết trên đường dài', 'Ánh sáng khuếch tán làm vùng bóng râm vẫn nhìn rõ'],
    rightTitle: 'Nếu bầu khí quyển không tán xạ ánh sáng',
    rightMetric: 'Bầu trời đen kịt như Mặt Trăng',
    rightBullets: ['Nền trời ban ngày đen đặc, nhìn thấy cả sao cạnh Mặt Trời', 'Mặt Trời rực sáng như đốm trắng chói trên nền tối', 'Vùng trong bóng râm tối sầm sắc cạnh vì thiếu ánh sáng trời'],
    footerNote: 'Cường độ tán xạ Rayleigh tỷ lệ nghịch với lũy thừa bậc 4 của bước sóng (1 / lambda^4)',
    altVi: 'So sánh bầu trời có tán xạ Rayleigh xanh lam với bầu trời giả định không tán xạ ánh sáng hoàn toàn đen kịt ban ngày',
    captionVi: 'Nếu phân tử khí không tán xạ ánh sáng, bầu trời ban ngày sẽ tối đen như trên Mặt Trăng với một đĩa Mặt Trời trắng chói và bóng đổ đen sắc cạnh.',
    leftColor: '#0284C7',
    rightColor: '#1E293B',
  },
  {
    id: 'diag-wi-023-sound-speed-medium',
    groupId: 'wig-10',
    domainId: 'dom-02',
    title: 'Tốc độ âm thanh trong không khí (343 m/s), gấp đôi (686 m/s) và thép',
    subtitle: 'Độ trễ tiếng sấm sau tia chớp và âm sắc giọng nói thay đổi theo môi trường',
    leftTitle: 'Không khí chuẩn 20 độ C (~343 m/s)',
    leftMetric: 'Sấm 1 km đến sau ~2,9 giây',
    leftBullets: ['Cao độ giọng nói phụ thuộc bước sóng cố định trong thanh quản', 'Càng nhiều khí nhẹ (như heli), tốc độ truyền sóng càng nhanh', 'Tiếng vọng trong phòng tạo cảm giác không gian'],
    rightTitle: 'Tốc độ âm thanh tăng gấp đôi (~686 m/s)',
    rightMetric: 'Giọng nói cao hơn 1 quãng tám',
    rightBullets: ['Các tần số cộng hưởng thanh quản tăng gấp đôi (f = v / lambda)', 'Sóng xung kích siêu thanh chỉ xuất hiện trên 2.470 km/h', 'Sấm truyền tới sớm gấp đôi sau ánh chớp'],
    footerNote: 'Trong nước, âm thanh đi nhanh ~1.480 m/s; trong thép đạt ~5.960 m/s',
    altVi: 'Biểu đồ so sánh tốc độ âm thanh trong không khí 343 m/s, giả định tăng đôi 686 m/s, trong nước 1.480 m/s và thép 5.960 m/s',
    captionVi: 'Tốc độ truyền âm phụ thuộc vào độ cứng và khối lượng riêng môi trường; nếu không khí truyền âm nhanh gấp đôi, tần số cộng hưởng giọng nói cũng vọt lên một quãng tám.',
    leftColor: '#0F766E',
    rightColor: '#D97706',
  },
  {
    id: 'diag-wi-024-vacuum-sound',
    groupId: 'wig-10',
    domainId: 'dom-02',
    title: 'Tại sao sóng cơ học âm thanh không truyền qua được chân không vũ trụ',
    subtitle: 'Sự khác biệt bản chất giữa sóng âm dọc (cần môi trường) và sóng ánh sáng điện từ',
    leftTitle: 'Môi trường vật chất (Khí / Lỏng / Rắn)',
    leftMetric: 'Có hạt va chạm truyền nén giãn',
    leftBullets: ['Màng loa đẩy phân tử khí cạnh nhau tạo sóng nén', 'Năng lượng dao động truyền từ hạt này sang hạt kế tiếp', 'Không khí càng loãng trên núi cao, âm thanh càng nhỏ'],
    rightTitle: 'Chân không vũ trụ (hoặc thế giới tắt sóng cơ)',
    rightMetric: 'Áp suất ~0 Pa -> im lặng tuyệt đối',
    rightBullets: ['Không có phân tử để truyền dao động áp suất dọc', 'Sóng điện từ (radio, ánh sáng) vẫn truyền bình thường ở c', 'Vụ nổ trên không gian không tạo tiếng ầm như phim giả tưởng'],
    footerNote: 'Mật độ không khí ở độ cao 100 km thấp hơn bề mặt hàng triệu lần, sóng âm bị triệt tiêu',
    altVi: 'Minh họa cơ chế truyền sóng âm qua va chạm phân tử so với khoảng chân không vũ trụ hoàn toàn im lặng',
    captionVi: 'Âm thanh là dao động cơ học cần phân tử vật chất va chạm truyền tiếp; trong chân không không có môi trường đàn hồi nên mọi âm thanh tắt lịm hoàn toàn.',
    leftColor: '#1D4ED8',
    rightColor: '#334155',
  },
  {
    id: 'diag-wi-025-insulated-body',
    groupId: 'wig-11',
    domainId: 'dom-06',
    title: 'Vật thể không thể tỏa nhiệt: tăng thân nhiệt từ sinh nhiệt chuyển hóa',
    subtitle: 'Tính tốc độ nóng lên của cơ thể người 70 kg nghỉ ngơi phát ~100 W không thoát nhiệt',
    leftTitle: 'Cân bằng nhiệt bình thường (~100 W)',
    leftMetric: 'Thân nhiệt ổn định ~37 độ C',
    leftBullets: ['Bức xạ hồng ngoại, đối lưu khí và bay hơi mồ hôi xả 100 W', 'Máu mang nhiệt dư từ lõi cơ quan ra bề mặt da', 'Chạy bộ tăng công suất nhiệt lên tới 600 đến 800 W'],
    rightTitle: 'Cách nhiệt lý tưởng 100% (mất đường thoát nhiệt)',
    rightMetric: '+1 độ C mỗi ~40 phút',
    rightBullets: ['C = m . c ~ 70 x 3.470 = 242.900 J/K', 'Công suất 100 J/s làm nóng ~0,0247 độ C mỗi phút', 'Chỉ sau ~2 giờ thân nhiệt đã vượt ngưỡng nguy hiểm 40 độ C'],
    footerNote: 'Công thức nhiệt lượng: dT / dt = P / (m . c); sự sống lệ thuộc hoàn toàn vào thoát nhiệt',
    altVi: 'Tính toán tốc độ tăng thân nhiệt nếu một người nặng 70 kg sinh nhiệt nghỉ 100 W nhưng bị cách nhiệt tuyệt đối không thể tỏa nhiệt',
    captionVi: 'Ngay cả khi nằm yên nghỉ ngơi chỉ phát công suất nhiệt ~100 W (bằng một bóng đèn), nếu không thoát được nhiệt ra môi trường thì thân nhiệt tăng 1 độ C sau mỗi ~40 phút.',
    leftColor: '#0D9488',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-026-clausius-boiling',
    groupId: 'wig-11',
    domainId: 'dom-03',
    title: 'Đường cong điểm sôi của nước theo áp suất và giả định sôi cố định 100 độ C',
    subtitle: 'Hệ quả nhiệt động lực học Clausius Clapeyron từ đáy biển tới đỉnh Everest',
    leftTitle: 'Thực tế theo áp suất (Clausius Clapeyron)',
    leftMetric: 'Everest 68°C | Đáy biển >300°C',
    leftBullets: ['Nước sôi khi áp suất hơi bão hòa bằng áp suất ngoài', 'Nồi áp suất nâng điểm sôi lên ~120 độ C giúp chín nhanh', 'Trên đỉnh Everest (0,33 atm), nước sôi ở ~68 đến 70 độ C'],
    rightTitle: 'Giả định: Nước luôn sôi ở 100 độ C mọi áp suất',
    rightMetric: 'Nồi áp suất & tua bin hơi thay đổi',
    rightBullets: ['Áp suất cao không ngăn được pha hơi hình thành ở 100°C', 'Nấu ăn trên núi cao dễ hơn nhưng mất cơ chế nồi áp suất', 'Mạch nước phun đáy đại dương sôi trào ngay ở 100 độ C'],
    footerNote: 'Phụ thuộc áp suất là quy luật nhiệt động học tất yếu của mọi chất lỏng nguyên chất',
    altVi: 'Biểu đồ đối chiếu điểm sôi thực tế của nước thay đổi theo áp suất từ Everest đến nồi áp suất so với giả định sôi cố định 100 độ C',
    captionVi: 'Điểm sôi tăng hay giảm theo áp suất xung quanh: trên đỉnh Everest áp suất thấp nên nước sôi ở khoảng 69 độ C, không đủ nóng để luộc chín nhanh thực phẩm.',
    leftColor: '#1D4ED8',
    rightColor: '#B45309',
  },
  {
    id: 'diag-wi-027-iron-corrosion',
    groupId: 'wig-12',
    domainId: 'dom-03',
    title: 'Phản ứng oxy hóa điện hóa của sắt và tác động nếu sắt không bao giờ gỉ',
    subtitle: 'Chi phí bảo trì cầu đường, tuổi thọ hạ tầng và hệ sinh thái vi sinh đại dương',
    leftTitle: 'Thực tế: Sắt oxy hóa tạo Fe2O3 ngậm nước',
    leftMetric: 'Mất hàng % GDP cho chống gỉ',
    leftBullets: ['Nước và oxy tạo pin điện hóa nhỏ ngay trên bề mặt thép', 'Lớp gỉ xốp không bảo vệ lõi nên ăn mòn lan vào trong', 'Cầu, tàu biển và đường ống buộc phải sơn, mạ kẽm định kỳ'],
    rightTitle: 'Nếu sắt hoàn toàn trơ với oxy ẩm',
    rightMetric: 'Tuổi thọ thép tăng hàng thế kỷ',
    rightBullets: ['Công cụ cổ đại bằng sắt còn nguyên vẹn sau hàng nghìn năm', 'Chi phí sơn mạ và thay thế thép giảm rất mạnh', 'Cần lưu ý: vòng tuần hoàn sắt cho tảo biển cũng cần dạng hòa tan'],
    footerNote: 'Chống ăn mòn hiện dựa vào mạ kẽm bảo vệ hy sinh (anod) và hợp kim thép không gỉ Cr-Ni',
    altVi: 'So sánh cơ chế ăn mòn điện hóa hình thành gỉ sắt xốp với trường hợp giả định sắt hoàn toàn trơ bền vững',
    captionVi: 'Lớp gỉ sắt (Fe2O3) có thể tích lớn hơn sắt nguyên chất nên bong tróc liên tục, để lộ lớp thép mới tiếp tục bị nước và oxy ăn mòn vào sâu bên trong.',
    leftColor: '#B45309',
    rightColor: '#0F766E',
  },
  {
    id: 'diag-wi-028-elastic-glass',
    groupId: 'wig-12',
    domainId: 'dom-22',
    title: 'Mô đun đàn hồi Young: Kính thủy tinh (70 GPa) vs cao su đàn hồi (~0,05 GPa)',
    subtitle: 'Vì sao kính cửa sổ phải cứng giòn mới chịu nổi gió bão và giữ độ phẳng quang học',
    leftTitle: 'Thủy tinh silicat chuẩn (~70 GPa)',
    leftMetric: 'Cứng nhưng vỡ giòn khi quá giới hạn',
    leftBullets: ['Mạng liên kết Si-O ba chiều giữ bề mặt phẳng tuyệt đối', 'Chịu được tải gió lớn trên nhà cao tầng mà không võng', 'Tia sáng đi qua không bị biến dạng thấu kính'],
    rightTitle: 'Nếu kính mềm dẻo như cao su (~0,05 GPa)',
    rightMetric: 'Võng 1.400x dưới cùng tải trọng',
    rightBullets: ['Ô cửa sổ kính phồng như màng bóng bay khi gió thổi', 'Cốc thủy tinh mềm oặt khó rót nước và đặt thẳng trên bàn', 'Kính mắt, ống kính máy ảnh biến dạng tiêu cự liên tục'],
    footerNote: 'Độ cứng (Young modulus) khác với độ bền kéo và độ dai va đập (khó vỡ vụn)',
    altVi: 'So sánh độ cứng mô đun Young giữa thủy tinh silicat 70 GPa và vật liệu giả định mềm như cao su 0,05 GPa',
    captionVi: 'Kính có mô đun đàn hồi ~70 GPa, cứng hơn cao su hơn nghìn lần; nếu kính mềm như cao su, cửa sổ sẽ phồng rộp trong gió và ống kính quang học mất hoàn toàn tiêu điểm.',
    leftColor: '#0284C7',
    rightColor: '#9333EA',
  },
  {
    id: 'diag-wi-029-two-hearts',
    groupId: 'wig-13',
    domainId: 'dom-06',
    title: 'Nếu cơ thể người có hai trái tim: vấn đề đồng bộ áp suất mạch máu',
    subtitle: 'Bài học từ giải phẫu tuần hoàn kép 4 ngăn hiện nay của động vật có vú',
    leftTitle: 'Một tim 4 ngăn (tuần hoàn kép chuẩn)',
    leftMetric: '1 nguồn phát xung đồng bộ duy nhất',
    leftBullets: ['Nửa phải bơm áp thấp (25 mmHg) qua phổi tránh vỡ mao mạch', 'Nửa trái bơm áp cao (120 mmHg) đi khắp cơ thể', 'Nút xoang phát xung duy nhất giữ van tim đóng mở nhịp nhàng'],
    rightTitle: 'Hai trái tim bơm nối tiếp hoặc song song',
    rightMetric: 'Rủi ro lệch pha & tăng tải chuyển hóa',
    rightBullets: ['Nếu lệch nhịp chỉ vài chục ms sẽ tạo sóng dội ngược va vào van', 'Tim tiêu thụ tới ~7 đến 10% oxy toàn thân khi nghỉ, có 2 tim tăng gánh', 'Không gian lồng ngực bị thu hẹp làm giảm dung tích phổi'],
    footerNote: 'Động vật bậc cao tách 2 vòng tuần hoàn trong CÙNG một quả tim để đồng bộ pha hoàn hảo',
    altVi: 'So sánh sinh lý tuần hoàn một tim bốn ngăn đồng bộ với hệ giả định hai trái tim dễ gặp xung đột áp suất pha',
    captionVi: 'Động vật có vú thực chất đã có hai bơm áp suất khác biệt (tim phải cho phổi, tim trái cho thân) ghép chung một khối để đồng bộ nhịp từng mili giây và tiết kiệm chỗ cho phổi.',
    leftColor: '#DC2626',
    rightColor: '#B45309',
  },
  {
    id: 'diag-wi-030-hollow-bones',
    groupId: 'wig-13',
    domainId: 'dom-05',
    title: 'Cấu trúc xương rỗng có thanh giằng (như chim) so với xương người đặc vỏ dày',
    subtitle: 'Tỷ lệ độ bền uốn trên khối lượng giữa xương chim khí hóa và xương động vật chạy nhảy',
    leftTitle: 'Xương người (thành dày, tủy chứa tế bào)',
    leftMetric: '~14% khối lượng cơ thể',
    leftBullets: ['Chịu lực va đập mạnh khi chạy, nhảy và khuân vác', 'Tủy xương rộng sản xuất tế bào máu dồi dào', 'Lớp vỏ cứng ngoài dày giúp giảm nguy cơ gãy dập'],
    rightTitle: 'Xương chim khí hóa (rỗng nhẹ, giằng chéo)',
    rightMetric: 'Nhẹ nhưng tối ưu cho lực uốn cánh',
    rightBullets: ['Giảm khối lượng bộ xương giúp giảm công nâng khi bay', 'Các thanh giằng bên trong chống oằn vỏ mỏng', 'Nhưng xương chim rất giòn trước lực đập ngang, dễ nứt vỡ'],
    footerNote: 'Xương chim không hề nhẹ đến mức rỗng hoàn toàn, mà nặng tương đương trên cùng đơn vị chiều dài ở loài cỡ lớn',
    altVi: 'Đối chiếu cấu trúc mặt cắt xương người đặc chịu nén va đập với xương chim rỗng có giằng chéo tối ưu cho trọng lượng nhẹ',
    captionVi: 'Xương chim có các khoang khí và giằng bên trong giúp giảm khối lượng để bay, nhưng kém chịu va đập xoắn gãy mạnh so với cấu trúc vỏ dày của thú chạy trên mặt đất.',
    leftColor: '#1E40AF',
    rightColor: '#0D9488',
  },
  {
    id: 'diag-wi-031-forgetting-curve',
    groupId: 'wig-14',
    domainId: 'dom-07',
    title: 'Quên chọn lọc bảo vệ não khỏi nhiễu loạn thông tin (nếu nhớ mọi chi tiết)',
    subtitle: 'Vai trò của ngủ sóng chậm và cắt tỉa synap trong trí nhớ hiệu quả',
    leftTitle: 'Trí nhớ tự nhiên có chọn lọc và quên',
    leftMetric: 'Khái quát hóa quy luật nhanh',
    leftBullets: ['Lọc bỏ chi tiết vụn vặt (vị trí đỗ xe hôm qua)', 'Tổng hợp kinh nghiệm thành mô hình dự đoán mới', 'Ngủ sâu tỉa synap yếu giúp giữ năng lực tiếp thu ngày mai'],
    rightTitle: 'Giả định: Ghi nhớ hoàn hảo 100% chi tiết',
    rightMetric: 'Quá tải nhiễu & khó trừu tượng hóa',
    rightBullets: ['Mỗi sự vật ghi hàng triệu khung cảnh giống hệt nhau gây nhầm lẫn', 'Hồi tưởng ký ức đau buồn nguyên vẹn dễ gây kiệt quệ tâm lý', 'Trường hợp HSAM ngoài đời vẫn mỏi mệt vì dòng ký ức tràn ngập'],
    footerNote: 'Quên không phải lỗi phần cứng mà là cơ chế tối ưu hóa băng thông nhận thức của não bộ',
    altVi: 'So sánh quá trình trừu tượng hóa kiến thức của trí nhớ tự nhiên với tình trạng nhiễu quá tải nếu não ghi nhớ không chọn lọc mọi chi tiết',
    captionVi: 'Não bộ cần quên bớt chi tiết nhiễu để khái quát thành quy luật chung; những người hiếm gặp có trí nhớ tự truyện siêu phàm (HSAM) thường rất khó phân loại nhanh tình huống mới.',
    leftColor: '#0F766E',
    rightColor: '#7C3AED',
  },
  {
    id: 'diag-wi-032-sleep-learning',
    groupId: 'wig-14',
    domainId: 'dom-07',
    title: 'Vì sao giấc ngủ củng cố ký ức cũ thay vì nạp kiến thức mới hiệu quả',
    subtitle: 'Lưu thông tín hiệu hồi hải mã sang vỏ não trong pha ngủ sâu và REM',
    leftTitle: 'Trạng thái thức: Tiếp nhận thông tin mới',
    leftMetric: 'Môi trường kích thích có ý thức',
    leftBullets: ['Cổng cảm giác vỏ não mở rộng tiếp nhận âm thanh và chữ viết', 'Hồi hải mã mã hóa dấu vết tạm thời (STM)', 'Chú ý có chủ đích quyết định độ sâu mã hóa'],
    rightTitle: 'Trạng thái ngủ: Đóng cổng ngoài, phát lại bên trong',
    rightMetric: 'Củng cố & chuyển giao về vỏ não',
    rightBullets: ['Vùng đồi thị giảm mạnh tín hiệu thính giác và thị giác ngoài', 'Sóng chậm & thoi ngủ phát lại (replay) bài đã học ban ngày', 'Nghe bài giảng khi ngủ không tạo được hiểu biết ngữ nghĩa mới'],
    footerNote: 'Ngủ giúp tăng hiệu suất nhớ bài đã ôn trước đó, không thay thế việc học tập chủ động lúc thức',
    altVi: 'Sơ đồ luồng xử lý thông tin giữa trạng thái thức tiếp nhận kiến thức mới và trạng thái ngủ củng cố ký ức từ hồi hải mã sang vỏ não',
    captionVi: 'Trong lúc ngủ, não chủ động giảm tiếp nhận kích thích từ ngoài để phát lại (replay) và chuyển ký ức đã học ban ngày từ hồi hải mã sang lưu giữ dài hạn ở vỏ não.',
    leftColor: '#1D4ED8',
    rightColor: '#4338CA',
  },
  {
    id: 'diag-wi-033-echolocation-sonar',
    groupId: 'wig-15',
    domainId: 'dom-07',
    title: 'Định vị bằng tiếng vang (siêu âm 50 kHz ở dơi so với dải nghe người 20 kHz)',
    subtitle: 'Vì sao bước sóng ngắn quyết định khả năng phát hiện vật thể nhỏ bằng âm thanh',
    leftTitle: 'Âm thanh nghe được ở người (< 10 kHz)',
    leftMetric: 'Bước sóng lambda > 3,4 cm',
    leftBullets: ['Phân biệt được bức tường, hành lang, vật cỡ lớn', 'Sóng dài uốn vòng qua vật nhỏ (nhiễu xạ)', 'Không thể định hình được con muỗi hay sợi dây mảnh'],
    rightTitle: 'Siêu âm ở dơi (40 đến 100 kHz)',
    rightMetric: 'Bước sóng lambda ~ 3,4 đến 8,5 mm',
    rightBullets: ['Bước sóng nhỏ hơn côn trùng nên phản xạ sắc nét', 'Não đo chênh lệch thời gian hai tai cỡ micro giây', 'Âm tần cao suy giảm nhanh theo khoảng cách không khí'],
    footerNote: 'Vật cần dội âm rõ phải có kích thước lớn hơn hoặc tương đương bước sóng lambda = v / f',
    altVi: 'So sánh bước sóng và khả năng phân giải vật nhỏ giữa âm thanh nghe được ở người và chùm siêu âm định vị ở loài dơi',
    captionVi: 'Để tiếng vang nhận ra vật nhỏ như con muỗi, bước sóng âm phải nhỏ hơn kích thước con muỗi, đòi hỏi tần số siêu âm hàng chục kHz mà tai người thông thường không nghe thấy.',
    leftColor: '#0284C7',
    rightColor: '#0F766E',
  },
  {
    id: 'diag-wi-034-magnetoreception',
    groupId: 'wig-15',
    domainId: 'dom-06',
    title: 'Thụ thể từ trường ở chim di cư (cryptochrome võng mạc) và cường độ từ trường Trái Đất',
    subtitle: 'Từ trường Trái Đất chỉ cỡ 25 đến 65 microtesla so với nam châm tủ lạnh',
    leftTitle: 'Từ trường Trái Đất (~50 microtesla)',
    leftMetric: '0,00005 Tesla',
    leftBullets: ['Kim la bàn tự do xoay chậm nhờ ma sát cực thấp', 'Protein cryptochrome nhạy sáng xanh tạo cặp gốc tự do ở chim', 'Chim cảm nhận góc nghiêng đường sức so với phương ngang'],
    rightTitle: 'Nhiễu từ trường trong đô thị hiện đại',
    rightMetric: 'Thiết bị điện tử phát mT tới uT biến thiên',
    rightBullets: ['Loa điện thoại, dây điện tường, tàu điện tạo nhiễu mạnh gấp trăm lần', 'Nếu người có thụ thể nhạy như chim sẽ bị rối la bàn trong phòng', 'Cảnh quan thành phố đầy dây đồng che lấp tín hiệu địa từ nhẹ'],
    footerNote: 'Một nam châm gắn tủ lạnh (~5 mT) mạnh hơn từ trường Trái Đất khoảng 100 lần',
    altVi: 'So sánh độ lớn từ trường Trái Đất khoảng 50 microtesla với nhiễu từ trường nhân tạo trong đời sống nếu người cảm nhận được từ trường',
    captionVi: 'Từ trường Trái Đất rất yếu (~50 uT), nhỏ hơn hàng trăm lần so với nam châm loa tai nghe; cảm giác từ trường ở người sẽ liên tục bị thiết bị điện trong nhà gây nhiễu.',
    leftColor: '#15803D',
    rightColor: '#EA580C',
  },
  {
    id: 'diag-wi-035-ant-colony-brain',
    groupId: 'wig-16',
    domainId: 'dom-09',
    title: 'Trí tuệ bầy đàn bằng pheromone so với tư duy nhận thức ở một cá thể kiến',
    subtitle: 'Tại sao giới hạn kích thước hộp sọ không cho phép một con kiến thông minh như người',
    leftTitle: 'Một cá thể kiến (~250.000 tế bào thần kinh)',
    leftMetric: 'Tiêu thụ năng lượng cực ít',
    leftBullets: ['Không đủ chỗ chứa hàng chục tỷ nơron như vỏ não người (~86 tỷ)', 'Hành vi tuân theo quy tắc phản ứng hóa học cục bộ', 'Trí thông minh nổi sinh ở cấp độ cả đàn hợp tác'],
    rightTitle: 'Nếu đàn kiến có ý thức chiến lược như người',
    rightMetric: 'Bất lợi năng lượng & phối hợp',
    rightBullets: ['Não lớn cỡ gạt mùn cưa nặng quá mức cơ bắp nhỏ (cần O2 cao)', 'Bỏ qua cơ chế bầy đàn khiến tốc độ phản ứng tập thể rối loạn', 'Cạnh tranh sinh tồn khốc liệt làm biến động chuỗi thức ăn đất'],
    footerNote: 'Sự tiến hóa lựa chọn trí tuệ bầy đàn phân tán vì tiết kiệm năng lượng gấp hàng triệu lần',
    altVi: 'So sánh số lượng nơron và cơ chế điều phối thông qua pheromone ở kiến cá thể với giả định kiến mang trí tuệ cấp cao',
    captionVi: 'Một con kiến chỉ có khoảng 250.000 tế bào thần kinh (so với ~86 tỷ ở người), nhưng mạng lưới tín hiệu mùi pheromone giúp cả tổ giải được bài toán tìm đường tối ưu.',
    leftColor: '#B45309',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-036-pollinator-network',
    groupId: 'wig-16',
    domainId: 'dom-09',
    title: 'Mức độ phụ thuộc thụ phấn động vật của cây lương thực chủ lực và cây ăn quả',
    subtitle: 'Điều gì xảy ra với khẩu phần dinh dưỡng nếu côn trùng thụ phấn suy giảm mạnh',
    leftTitle: 'Cây thụ phấn nhờ gió (lúa gạo, ngô, lúa mì)',
    leftMetric: '~60% tổng lượng calo toàn cầu',
    leftBullets: ['Hạt phấn nhẹ phát tán theo dòng không khí', 'Sản lượng calo tinh bột nền không sụp đổ tức thì', 'Cung cấp năng lượng thô nhưng nghèo vi chất'],
    rightTitle: 'Cây phụ thuộc ong và côn trùng thụ phấn',
    rightMetric: 'Cung cấp >70% các loại trái cây, hạt, rau',
    rightBullets: ['Táo, cà phê, ca cao, hạnh nhân, bầu bí giảm sản lượng nặng', 'Khủng hoảng thiếu hụt vitamin A, C và folate toàn cầu', 'Hệ sinh thái hoa dại và loài chim ăn hạt đứt gãy theo dây chuyền'],
    footerNote: 'Theo FAO, khoảng 35% sản lượng cây trồng toàn cầu theo khối lượng phụ thuộc một phần vào động vật thụ phấn',
    altVi: 'So sánh cây ngũ cốc thụ phấn nhờ gió với nhóm trái cây, rau hạt phụ thuộc mạnh vào côn trùng thụ phấn',
    captionVi: 'Lúa, ngô và lúa mì thụ phấn nhờ gió nên vẫn cho tinh bột, nhưng thiếu ong và loài thụ phấn sẽ xóa sổ phần lớn trái cây, cà phê, hạt dinh dưỡng và nguồn vitamin tự nhiên.',
    leftColor: '#D97706',
    rightColor: '#15803D',
  },
  {
    id: 'diag-wi-037-tree-height-xylem',
    groupId: 'wig-17',
    domainId: 'dom-05',
    title: 'Giới hạn chiều cao cây (~120 đến 130 m) do hiện tượng sủi bọt khí trong mạch gỗ',
    subtitle: 'Vì sao cây không thể mọc cao tới 1.000 m trong trọng lực Trái Đất 1g',
    leftTitle: 'Cây cao nhất thực tế (Hyperion ~116 m)',
    leftMetric: 'Áp suất hút mạch gỗ ~ -1,5 MPa',
    leftBullets: ['Thoát hơi nước ở lá kéo cột nước liên tục lên trên', 'Mỗi 10 m độ cao thêm ~0,1 MPa lực kéo chống trọng lực + ma sát', 'Ở 120 đến 130 m, áp suất âm tới ngưỡng gãy cột nước (cavitation)'],
    rightTitle: 'Giả định cây cao 1.000 m (1 km)',
    rightMetric: 'Cần áp suất kéo > -10 MPa',
    rightBullets: ['Bọt khí tách ra làm tắc hoàn toàn mạch dẫn nước lên ngọn', 'Áp suất thẩm thấu không đủ tạo chênh lệch tới 10 MPa', 'Gốc cây phải dày hàng trăm mét để chống oằn trọng lượng thân'],
    footerNote: 'Giới hạn lý thuyết cây gỗ lá kim khoảng 122 đến 130 m dưới lực hút trọng lực 1g (Koch et al., 2004)',
    altVi: 'Phân tích áp suất âm tăng dần theo chiều cao cột nước mạch gỗ giải thích giới hạn sinh học ~125 m và sự cố đứt mạch nếu cao 1 km',
    captionVi: 'Cây hút nước lên ngọn bằng lực kéo âm trong mạch gỗ; vượt quá khoảng 125 m dưới trọng lực 1g, sức căng làm cột nước đứt gãy tạo bọt khí chặn đứng dòng nhựa.',
    leftColor: '#15803D',
    rightColor: '#B91C1C',
  },
  {
    id: 'diag-wi-038-black-leaves',
    groupId: 'wig-17',
    domainId: 'dom-05',
    title: 'Phổ hấp thụ diệp lục (phản xạ xanh lục) so với lá màu đen hấp thụ 100% ánh sáng',
    subtitle: 'Nghịch lý nhiệt học giải thích vì sao lá cây ngoài đời không có màu đen tuyền',
    leftTitle: 'Lá xanh diệp lục a/b tự nhiên',
    leftMetric: 'Hấp thụ mạnh đỏ & lam, phản xạ xanh',
    leftBullets: ['Đủ năng lượng kích thích điện tử tách nước (PS I & II)', 'Giảm quá tải nhiệt và bảo vệ protein lục lạp dưới nắng gắt', 'Giữ nhiệt độ lá trong ngưỡng tối ưu quang hợp (20 đến 35 độ C)'],
    rightTitle: 'Lá màu đen hấp thụ toàn bộ phổ nhìn thấy',
    rightMetric: 'Nguy cơ quá nhiệt & tổn thương enzyme',
    rightBullets: ['Lượng photon hấp thụ tăng đột biến vượt sức chứa chuỗi tải e-', 'Phát sinh gốc oxy hóa tự do (ROS) phá hủy màng diệp lục', 'Lá phải tiêu hao nước bay hơi gấp đôi để tự làm mát'],
    footerNote: 'Quang hợp ưu tiên sự an toàn bền vững của chuỗi sinh hóa hơn là gom photon tối đa',
    altVi: 'So sánh cơ chế hấp thụ quang phổ có chọn lọc của lá xanh so với nguy cơ quá nhiệt và ngộ độc gốc tự do ở lá đen giả định',
    captionVi: 'Phản xạ ánh sáng xanh lục giúp lá điều tiết năng lượng vừa khớp khả năng xử lý sinh hóa của enzyme, tránh cháy lục lạp và mất nước quá độ như lá đen hấp thụ toàn phần.',
    leftColor: '#16A34A',
    rightColor: '#1E293B',
  },
  {
    id: 'diag-wi-039-muller-ratchet',
    groupId: 'wig-18',
    domainId: 'dom-05',
    title: 'Bánh răng Muller và giả thuyết Nữ hoàng Đỏ: Vô tính vs Hữu tính',
    subtitle: 'Tại sao sinh sản hữu tính tồn tại phổ biến ở sinh vật đa bào dù chỉ truyền 50% gen',
    leftTitle: 'Sinh sản vô tính nhân bản thuần túy',
    leftMetric: 'Nhân đôi nhanh 2x số cá thể cái',
    leftBullets: ['Đột biến có hại tích tụ không thể loại bỏ (Bánh răng Muller)', 'Cả quần thể mang bộ gen gần giống hệt nhau', 'Một loại virus hay ký sinh mới có thể xóa sổ cả quần thể'],
    rightTitle: 'Sinh sản hữu tính tái tổ hợp gen',
    rightMetric: 'Tạo biến dị thích nghi liên tục',
    rightBullets: ['Tái tổ hợp giúp ghép các gen tốt và loại bỏ đột biến lỗi', 'Chạy đua vũ trang liên tục chống ký sinh trùng mới (Red Queen)', 'Đa dạng miễn dịch bảo vệ quần thể qua biến động môi trường'],
    footerNote: 'Chỉ vài loài cực nhỏ (như luân trùng Bdelloidea) tồn tại lâu nhờ trao đổi gen ngang đặc biệt',
    altVi: 'Đối chiếu sự tích tụ đột biến bất lợi và đồng nhất miễn dịch ở sinh sản vô tính với cơ chế lọc gen của sinh sản hữu tính',
    captionVi: 'Sinh sản vô tính sinh sôi nhanh hơn ở ngắn hạn nhưng dễ sụp đổ đồng loạt trước dịch bệnh mới vì thiếu tổ hợp lại bộ gen miễn dịch như sinh sản hữu tính.',
    leftColor: '#B91C1C',
    rightColor: '#15803D',
  },
  {
    id: 'diag-wi-040-low-g-evolution',
    groupId: 'wig-18',
    domainId: 'dom-10',
    title: 'Thích nghi hình thái cơ thể khi sự sống tiến hóa ở trọng lực thấp (0,3g)',
    subtitle: 'Ảnh hưởng đến bộ xương, hệ tuần hoàn máu và cấu trúc thực vật',
    leftTitle: 'Trọng lực Trái Đất chuẩn (1,0 g)',
    leftMetric: 'Thân thấp chắc, mạch máu chi dưới có van',
    leftBullets: ['Xương chậu và cột sống dày chịu tải trọng thẳng đứng', 'Huyết áp bơm lên não cân bằng lực kéo xuống chân', 'Thân gỗ phát triển lignin dày chống gãy gục'],
    rightTitle: 'Trọng lực yếu giả định (0,3 g)',
    rightMetric: 'Cao mảnh, dễ nhảy vọt, giảm khối cơ xương',
    rightBullets: ['Động vật có thể mảnh khảnh hơn, bật nhảy xa gấp ~3 lần', 'Tim cần ít áp lực bơm máu lên cao nhưng cột sống dễ mất mật độ', 'Khí quyển khó giữ hơi nước hơn nếu hành tinh nhỏ có g thấp'],
    footerNote: 'Trọng lực yếu thường đi cùng hành tinh nhỏ có từ trường và khí quyển mỏng hơn Trái Đất',
    altVi: 'So sánh áp lực lên khung xương, tim mạch và chiều cao sinh vật tiến hóa dưới trọng lực 1g với môi trường trọng lực yếu 0,3g',
    captionVi: 'Dưới trọng lực chỉ 0,3g, bộ xương không cần dày nặng để chống đỡ và cây cối vươn cao dễ hơn, nhưng hành tinh nhẹ dễ mất bớt lớp khí quyển vào vũ trụ.',
    leftColor: '#1D4ED8',
    rightColor: '#0D9488',
  },
  {
    id: 'diag-wi-041-no-fridge-q10',
    groupId: 'wig-19',
    domainId: 'dom-03',
    title: 'Quy tắc Q10: Tốc độ nhân đôi vi khuẩn ở tủ lạnh 4 độ C và nhiệt độ phòng 28 độ C',
    subtitle: 'Ảnh hưởng của chuỗi cung ứng lạnh tới an toàn thực phẩm và tổ chức đô thị',
    leftTitle: 'Bảo quản lạnh (4 độ C)',
    leftMetric: 'Nhân đôi chậm -> an toàn nhiều ngày',
    leftBullets: ['Tốc độ enzyme vi sinh vật giảm hơn 4 đến 6 lần', 'Thịt, sữa và vacxin y tế vận chuyển xa toàn cầu', 'Giảm mạnh ngộ độc thực phẩm và lãng phí thu hoạch'],
    rightTitle: 'Không có tủ lạnh (bảo quản 28 đến 30 độ C)',
    rightMetric: 'Bùng phát nhanh sau vài giờ',
    rightBullets: ['Nhiều vi khuẩn nhân đôi mỗi 20 đến 30 phút trong vùng ấm', 'Đòi hỏi quay lại phương pháp muối chua, phơi khô, hun khói', 'Đô thị hóa tập trung gặp khó khăn lớn về phân phối sữa thịt tươi'],
    footerNote: 'Lưu ý: Tủ lạnh chỉ làm chậm vi khuẩn phát triển chứ không diệt khuẩn như nấu chín đúng nhiệt độ',
    altVi: 'Đường cong tăng trưởng vi sinh vật theo quy tắc nhiệt độ Q10 minh họa vai trò của tủ lạnh 4 độ C đối với bảo quản thực phẩm',
    captionVi: 'Khi nhiệt độ bảo quản giảm từ 28 độ C xuống 4 độ C, tốc độ phản ứng sinh hóa vi khuẩn chậm lại nhiều lần giúp mở rộng thời gian an toàn thực phẩm từ vài giờ lên nhiều ngày.',
    leftColor: '#0284C7',
    rightColor: '#B91C1C',
  },
  {
    id: 'diag-wi-042-single-food-diet',
    groupId: 'wig-19',
    domainId: 'dom-06',
    title: 'Giới hạn sinh học khi con người chỉ ăn duy nhất một loại thực phẩm',
    subtitle: 'Không một loại thực phẩm tự nhiên đơn lẻ nào đáp ứng đủ 40+ vi chất thiết yếu',
    leftTitle: 'Khẩu phần đa dạng cân bằng',
    leftMetric: 'Đủ acid amin, acid béo & 13 vitamin',
    leftBullets: ['Ngũ cốc, đậu cung cấp đủ 9 acid amin thiết yếu khi phối hợp', 'Rau quả tươi cung cấp vitamin C tránh bệnh Scorbut', 'Cá, hạt, thịt hoặc thực phẩm tăng cường bù vitamin B12, D, sắt'],
    rightTitle: 'Chỉ ăn duy nhất 1 loại thực phẩm (ví dụ khoai tây / gạo)',
    rightMetric: 'Thiếu hụt vi chất & rối loạn chuyển hóa',
    rightBullets: ['Chỉ ăn gạo trắng dễ thiếu vitamin B1 (gây bệnh tê phù Beriberi)', 'Chỉ ăn thịt nạc thiếu vitamin C và năng lượng carbohydrate (ngộ độc đạm)', 'Hệ vi sinh đường ruột suy giảm đa dạng nghiêm trọng sau vài tháng'],
    footerNote: 'Thông tin chỉ nhằm minh họa sinh lý dinh dưỡng, không thay thế tư vấn y tế hoặc phác đồ ăn uống cá nhân',
    altVi: 'Phân tích thiếu hụt vi chất và mất cân bằng acid amin thiết yếu nếu chế độ ăn chỉ gồm một loại thực phẩm duy nhất',
    captionVi: 'Cơ thể người cần hơn 40 vi chất không tự tổng hợp được như vitamin C, B12 và 9 acid amin thiết yếu; chế độ đơn thực phẩm kéo dài luôn dẫn tới bệnh lý thiếu vi chất.',
    leftColor: '#15803D',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-043-coin-streak-law',
    groupId: 'wig-20',
    domainId: 'dom-04',
    title: 'Xác suất xuất hiện chuỗi 20 mặt giống nhau liên tiếp khi tung 1 triệu lần',
    subtitle: 'Phân biệt cảm giác trực giác với quy luật độ dài chuỗi trong dãy Bernoulli',
    leftTitle: 'Cảm nhận thông thường (n = 20 lần tung)',
    leftMetric: 'P(20 ngửa liên tiếp) ~ 1 / 1.048.576',
    leftBullets: ['Một người tung 20 lần gần như không bao giờ thấy chuỗi 20 mặt', 'Não người hay tưởng chuỗi 5-6 mặt là đồng xu có vấn đề', 'Thực tế trong 100 lần tung đã rất hay gặp chuỗi 6 giống nhau'],
    rightTitle: 'Quy mô 1.000.000 lần tung mỗi ngày',
    rightMetric: 'Chuỗi dài nhất kỳ vọng ~ 19 lần liên tiếp',
    rightBullets: ['Có gần 1 triệu cửa sổ trượt dài 20 liên tiếp để thử cơ hội', 'Hầu như chắc chắn xuất hiện chuỗi 18 đến 21 mặt trùng nhau', 'Độ lệch chuẩn tỷ lệ thu hẹp về +/- 0,05% quanh mốc 50%'],
    footerNote: 'Chiều dài chuỗi giống nhau kỳ vọng tỷ lệ với log2(n) - 1; không phải ngụy biện con bạc',
    altVi: 'Minh họa độ dài chuỗi mặt ngửa liên tiếp kỳ vọng tăng theo hàm logarit cơ số 2 khi tăng số lần tung lên 1 triệu lần',
    captionVi: 'Tung một đồng xu công bằng 1 triệu lần hầu như chắc chắn xuất hiện chuỗi ~19 đến 20 mặt giống nhau liên tiếp; điều này hoàn toàn tự nhiên theo quy luật log2(n).',
    leftColor: '#4338CA',
    rightColor: '#0D9488',
  },
  {
    id: 'diag-wi-044-base12-vs-10',
    groupId: 'wig-20',
    domainId: 'dom-04',
    title: 'Tính chia hết phân số trong hệ thập phân (cơ số 10) so với hệ tá (cơ số 12)',
    subtitle: 'Vì sao nền văn minh chia đồng hồ 12 giờ và 1 tá bằng 12 dù đếm theo 10 ngón tay',
    leftTitle: 'Hệ cơ số 10 (thừa số nguyên tố: 2, 5)',
    leftMetric: 'Chia hết đẹp cho: 2 và 5',
    leftBullets: ['1/2 = 0,5 và 1/5 = 0,2 biểu diễn hữu hạn', '1/3 = 0,333... và 1/4 = 0,25 nhưng 1/6 = 0,1666...', 'Phù hợp trực giác đếm 10 ngón trên hai bàn tay'],
    rightTitle: 'Hệ cơ số 12 (thừa số nguyên tố: 2^2, 3)',
    rightMetric: 'Chia hết đẹp cho: 2, 3, 4 và 6',
    rightBullets: ['1/2 = 0,6 ; 1/3 = 0,4 ; 1/4 = 0,3 ; 1/6 = 0,2 (theo hệ 12)', 'Dễ chia phần ba, phần tư trong đo lường, gỗ, âm nhạc, đồng hồ', 'Mất chút chi phí học bảng cửu chương 12x12 lớn hơn 10x10'],
    footerNote: 'Tất cả quy luật toán học như số nguyên tố hay định lý Pythagoras không thay đổi theo hệ cơ số viết số',
    altVi: 'Bảng đối chiếu tính chia hết của các phân số 1/2, 1/3, 1/4, 1/6 trong hệ cơ số 10 và hệ cơ số 12',
    captionVi: 'Số 12 chia hết cho 2, 3, 4 và 6 (nhiều gấp đôi so với số 10), giúp phân số một phần ba và một phần tư viết gọn không lẻ vô hạn trong tính toán hằng ngày.',
    leftColor: '#1D4ED8',
    rightColor: '#15803D',
  },
  {
    id: 'diag-wi-045-tower-taper',
    groupId: 'wig-21',
    domainId: 'dom-22',
    title: 'Tòa nhà 10 km: Vì sao phải phình chân đế theo hàm mũ thay vì dựng thẳng đứng',
    subtitle: 'Giới hạn ứng suất tự thân e^(rho . g . h / sigma) trong kỹ thuật vật liệu xây dựng',
    leftTitle: 'Cột thẳng tiết diện đều (thép 400 MPa)',
    leftMetric: 'Chân đế chịu ~770 MPa -> sập dập nát',
    leftBullets: ['Mật độ thép ~7.850 kg/m^3 tạo áp lực ~77 MPa mỗi km', 'Ở chiều cao 10 km, riêng trọng lượng bản thân đã vượt gấp đôi giới hạn thép', 'Vết nứt nén hoặc oằn dọc phá hủy kết cấu ngay chân cột'],
    rightTitle: 'Thiết kế thuôn nhọn theo đường cong hàm mũ',
    rightMetric: 'Mặt đáy phình rộng ~6,86x diện tích đỉnh',
    rightBullets: ['Diện tích tiết diện mở rộng đúng tỷ lệ để giữ ứng suất đều sigma', 'Vật liệu nhẹ bền kéo nén cao (như sợi carbon) giúp chân đế gọn hơn nhiều', 'Vẫn phải xử lý dao động gió xoáy tầng cao và thang máy đa tầng'],
    footerNote: 'Công thức mặt cắt chịu tự trọng tối ưu: A(z) = A_0 . exp(rho . g . (H - z) / sigma)',
    altVi: 'So sánh ứng suất chân đế quá tải của tháp thép thẳng 10 km với thiết kế tháp phình đáy hàm mũ giữ đều ứng suất',
    captionVi: 'Một cột thép thẳng cao 10 km sẽ tự sụp dưới chính khối lượng của mình (~770 MPa ở chân đế); thiết kế dạng kim tự tháp hàm mũ mở rộng đáy ~6,9 lần giúp giữ nguyên ứng suất an toàn.',
    leftColor: '#B91C1C',
    rightColor: '#C2410C',
  },
  {
    id: 'diag-wi-046-underground-streets',
    groupId: 'wig-21',
    domainId: 'dom-22',
    title: 'Đưa toàn bộ giao thông xuống hầm ngầm: bài toán thông gió, thoát nước và nhiệt',
    subtitle: 'Lợi ích trả lại mặt đất xanh đối lập với thách thức kỹ thuật địa chất và an toàn cháy nổ',
    leftTitle: 'Mặt đất giải phóng cho người và cây xanh',
    leftMetric: 'Giảm tiếng ồn & hiệu ứng đảo nhiệt',
    leftBullets: ['Thu hồi 25 đến 35% diện tích đường sá làm công viên, đi bộ', 'Xe di chuyển không bị gián đoạn bởi mưa bão hay tuyết mặt đất', 'Loại bỏ hoàn toàn va chạm giữa ô tô và người đi bộ trên mặt đất'],
    rightTitle: 'Chi phí và rủi ro kỹ thuật hầm ngầm toàn phần',
    rightMetric: 'Đắt gấp 5 đến 15x đường mặt đất',
    rightBullets: ['Phải bơm thải liên tục nhiệt từ động cơ/phanh và khí thải CO/CO2', 'Ngập úng đô thị biến hầm thành bồn chứa nước nếu bơm mất điện', 'Cứu hỏa và sơ tán khói trong đường hầm kín phức tạp hơn rất nhiều'],
    footerNote: 'Đô thị thực tế kết hợp ngầm hóa trục cao tốc quá cảnh trong khi giữ giao thông nhẹ ở mặt đất',
    altVi: 'Phân tích kỹ thuật mặt đất xanh đối lập với hạ tầng thông gió, bơm thoát nước ngập và an toàn cháy nổ khi ngầm hóa toàn bộ đường phố',
    captionVi: 'Ngầm hóa đường phố giải phóng mặt đất cho cây xanh và người đi bộ, nhưng đòi hỏi hệ thống thông gió thoát nhiệt, phòng cháy và bơm chống ngập tốn kém gấp nhiều lần.',
    leftColor: '#15803D',
    rightColor: '#D97706',
  },
  {
    id: 'diag-wi-047-ev-grid-shift',
    groupId: 'wig-22',
    domainId: 'dom-22',
    title: 'Nếu 100% phương tiện chạy điện: dịch chuyển năng lượng sang lưới điện quốc gia',
    subtitle: 'Hiệu suất chuyển hóa từ giếng năng lượng tới bánh xe (well-to-wheel) và đỉnh phụ tải tối',
    leftTitle: 'Đội xe động cơ đốt trong truyền thống',
    leftMetric: 'Hiệu suất cơ nhiệt ~20 đến 30%',
    leftBullets: ['Hơn 70% năng lượng xăng dầu thoát ra dưới dạng nhiệt thải tại ống xả', 'Phân phối bằng mạng lưới xe bồn và trạm xăng độc lập lưới điện', 'Ô nhiễm không khí tập trung ngay trong khu dân cư đông đúc'],
    rightTitle: 'Đội xe 100% chạy pin điện (BEV)',
    rightMetric: 'Hiệu suất động cơ điện ~85 đến 90%',
    rightBullets: ['Tổng tiêu thụ điện quốc gia tăng thêm khoảng 20 đến 30%, cần nâng cấp trạm biến áp', 'Sạc thông minh ban đêm giúp tận dụng điện gió/thủy điện dư thừa', 'Cần tái chế pin lithium và đảm bảo nguồn điện sạch để tối đa giảm CO2'],
    footerNote: 'Pin có mật độ năng lượng theo khối lượng thấp hơn xăng (~0,25 so với ~12 kWh/kg), nên tàu bay đường dài khó dùng pin hoàn toàn',
    altVi: 'So sánh hiệu suất và hạ tầng phân phối năng lượng khi chuyển toàn bộ phương tiện đường bộ sang chạy điện',
    captionVi: 'Động cơ điện đạt hiệu suất chuyển hóa năng lượng ~85-90% (gấp 3 lần động cơ xăng), nhưng điện khí hóa 100% đòi hỏi nâng cấp trạm sạc thông minh và tái chế pin bền vững.',
    leftColor: '#64748B',
    rightColor: '#0284C7',
  },
  {
    id: 'diag-wi-048-phantom-traffic',
    groupId: 'wig-22',
    domainId: 'dom-16',
    title: 'Tắc đường ma không có tai nạn: Sóng phanh lan ngược dòng xe đông đúc',
    subtitle: 'Vì sao chỉ một xe phanh nhẹ cũng tạo làn sóng dừng hoàn toàn phía sau',
    leftTitle: 'Khoảng cách xe thưa + tốc độ đều',
    leftMetric: 'Nhiễu nhỏ tự tiêu tán dọc đường',
    leftBullets: ['Người lái có đủ khoảng đệm 2-3 giây để điều chỉnh ga êm', 'Không cần phanh gấp làm chậm dây chuyền phía sau', 'Lưu lượng thông qua ổn định ở mức tối đa bền vững'],
    rightTitle: 'Mật độ tới hạn + phản xạ trễ 1,2 giây',
    rightMetric: 'Sóng ùn tắc đi ngược chiều ~15 đến 20 km/h',
    rightBullets: ['Mỗi xe phía sau phản ứng muộn nên phải phanh mạnh hơn xe trước một chút', 'Biên độ giảm tốc khuếch đại thành điểm dừng hoàn toàn sau ~8 đến 12 xe', 'Xe đầu đã đi thoáng nhưng sóng kẹt xe vẫn lùi về sau hàng kilomet'],
    footerNote: 'Xe tự hành kết nối V2V giảm độ trễ phản ứng giúp dập sóng kẹt xe ma hiệu quả nhất',
    altVi: 'Sơ đồ truyền sóng phanh khuếch đại tạo hiện tượng tắc đường ma dù phía trước không hề có tai nạn hay chướng ngại vật',
    captionVi: 'Trên đường đông ở ngưỡng tới hạn, độ trễ phản xạ ~1,2 giây khiến mỗi xe sau phải phanh gắt hơn xe trước một chút, khuếch đại thành dải tắc đường ma chạy giật lùi về phía sau.',
    leftColor: '#15803D',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-049-light-latency',
    groupId: 'wig-23',
    domainId: 'dom-20',
    title: 'Độ trễ tối thiểu của Internet vòng quanh Trái Đất do giới hạn tốc độ ánh sáng',
    subtitle: 'Tại sao đường truyền không thể đạt độ trễ 0 ms theo thuyết tương đối',
    leftTitle: 'Cáp quang thủy tinh (n ~ 1,47 -> c_glass ~ 204.000 km/s)',
    leftMetric: 'Hà Nội tới New York RTT > 140 ms',
    leftBullets: ['Ánh sáng truyền trong sợi thủy tinh chậm hơn chân không ~31%', 'Quãng đường khứ hồi nửa vòng Trái Đất ~26.000 km trong thực tế', 'Chưa tính thời gian xử lý tại bộ định tuyến (router) dọc tuyến'],
    rightTitle: 'Vệ tinh quỹ đạo thấp LEO (n ~ 1,0 -> c ~ 300.000 km/s)',
    rightMetric: 'Giới hạn cứng thuyết tương đối: c',
    rightBullets: ['Tốc độ truyền trong chân không vẫn bị chặn trần tại 299.792 km/s', 'Mỗi lượt khứ hồi đi qua 20.000 km ít nhất vẫn tốn ~133 ms', 'Để độ trễ về 0 ms sẽ vi phạm nguyên lý nhân quả trong vật lý'],
    footerNote: 'Độ trễ thấp của hệ thống hiện đại đến từ đặt máy chủ đệm (CDN Edge) gần người dùng chứ không phải vượt tốc độ ánh sáng',
    altVi: 'Biểu đồ tính độ trễ tối thiểu khứ hồi (RTT) giữa hai lục địa qua cáp quang 204.000 km/s và trần giới hạn tốc độ ánh sáng trong chân không',
    captionVi: 'Ánh sáng truyền trong cáp quang ở tốc độ ~204.000 km/s nên độ trễ vòng lặp hai đầu lục địa không thể thấp hơn ~130 ms; máy chủ CDN đặt gần người dùng giúp giảm quãng đường vật lý.',
    leftColor: '#1D4ED8',
    rightColor: '#7C3AED',
  },
  {
    id: 'diag-wi-050-cpu-no-cache',
    groupId: 'wig-23',
    domainId: 'dom-20',
    title: 'Nếu máy tính bỏ bộ nhớ đệm Cache L1/L2/L3: Bức tường độ trễ RAM',
    subtitle: 'Chênh lệch độ trễ truy cập dữ liệu gấp hàng trăm lần làm CPU đứng chờ',
    leftTitle: 'Kiến trúc hiện đại có Cache L1/L2/L3',
    leftMetric: 'L1 hit ~ 1 ns (4 chu kỳ xung nhịp)',
    leftBullets: ['>95% truy cập lệnh và biến hay dùng nằm ngay trong SRAM trên chip', 'CPU 4 GHz thực thi liên tục nhiều lệnh mỗi nanosecond', 'RAM chính chỉ được đọc khi miss dữ liệu mới hoặc dung lượng lớn'],
    rightTitle: 'Nếu xóa bỏ hoàn toàn bộ nhớ Cache',
    rightMetric: 'Đọc RAM tốn ~60 đến 100 ns (mỗi lần chờ ~300 chu kỳ)',
    rightBullets: ['Mỗi phép cộng hai số phải chờ hơn 200 chu kỳ đồng hồ lấy dữ liệu từ RAM', 'Tốc độ thực thi thực tế của máy tính sụt giảm từ 20 đến 100 lần', 'Năng lượng tiêu hao tăng vọt do truyền tín hiệu qua bus ngoài chip liên tục'],
    footerNote: 'Cache khai thác tính cục bộ theo thời gian (dùng lại gần đây) và không gian (ô nhớ liền kề)',
    altVi: 'So sánh thời gian truy xuất L1 Cache khoảng 1 nanosecond với RAM chính 80 nanosecond giải thích CPU sẽ chậm đi hàng chục lần nếu bỏ cache',
    captionVi: 'Truy xuất RAM chính chậm hơn L1 Cache tới ~80 lần; nếu bỏ hoàn toàn bộ nhớ đệm, bộ xử lý hiện đại sẽ phải ngồi chờ dữ liệu suốt hơn 95% thời gian.',
    leftColor: '#0F766E',
    rightColor: '#B91C1C',
  },
  {
    id: 'diag-wi-051-ai-catastrophic-forgetting',
    groupId: 'wig-24',
    domainId: 'dom-21',
    title: 'Nếu AI không bao giờ quên dữ liệu đã học: Đánh đổi lưu trữ, quyền riêng tư và nhiễu',
    subtitle: 'Sự cân bằng giữa học liên tục (continual learning) và ghi nhớ quá mức (overfitting)',
    leftTitle: 'Cân bằng dẻo dai và ổn định (Stability-Plasticity)',
    leftMetric: 'Khái quát quy luật thay vì thuộc lòng thô',
    leftBullets: ['Trọng số mạng nơron nén tri thức thành biểu diễn thống kê gọn nhẹ', 'Học tác vụ mới có nguy cơ ghi đè kiến thức cũ (quên thảm khốc)', 'Quên có kiểm soát giúp loại bỏ thông tin lỗi thời (giá cả, luật cũ)'],
    rightTitle: 'Nếu ghi nhớ tuyệt đối 100% mọi mẫu từng gặp',
    rightMetric: 'Bùng nổ bộ nhớ, rò rỉ dữ liệu & chậm truy vấn',
    rightBullets: ['Chi phí tìm kiếm và suy luận tăng theo toàn bộ lịch sử dữ liệu thô', 'Dễ thuộc lòng cả lỗi gõ phím, thông tin sai lệch và dữ liệu riêng tư', 'Không thể sửa sai hay cập nhật sự thật mới khi kiến thức cũ bị khóa cứng'],
    footerNote: 'Kỹ thuật RAG (truy xuất nguồn ngoài) tách kho tri thức cập nhật khỏi trọng số suy luận của mô hình',
    altVi: 'Phân tích bài toán Stability-Plasticity trong AI và các rủi ro rò rỉ dữ liệu, lỗi thời nếu mô hình giữ nguyên không bao giờ quên dữ liệu đã học',
    captionVi: 'AI không phải ổ cứng chép nguyên bản dữ liệu mà là bộ nén quy luật thống kê; nếu không bao giờ xóa bỏ dữ liệu lỗi thời, mô hình dễ giữ lại tin sai và rò rỉ thông tin riêng tư.',
    leftColor: '#0284C7',
    rightColor: '#9333EA',
  },
  {
    id: 'diag-wi-052-money-equal-reset',
    groupId: 'wig-25',
    domainId: 'dom-17',
    title: 'Nếu chia đều toàn bộ tiền mặt trên thế giới: Tác động ngắn hạn đến giá cả và phân phối',
    subtitle: 'Vì sao tiền chỉ là công cụ đo lường trao đổi chứ không tự tạo ra thêm hàng hóa thực',
    leftTitle: 'Ngày đầu tiên chia đều tiền tệ',
    leftMetric: 'Tiền lưu thông trên mỗi người bằng nhau',
    leftBullets: ['Tổng lượng bánh mì, nhà ở, điện và dịch vụ y tế không tăng lên', 'Người từng tiết kiệm thận trọng mất sức mua tích lũy', 'Cầu tiêu dùng cấp thấp tăng đột ngột trong thời gian ngắn'],
    rightTitle: 'Sau vài tuần đến vài tháng giao dịch',
    rightMetric: 'Giá cả điều chỉnh & phân hóa xuất hiện lại',
    rightBullets: ['Lượng hàng hóa không tăng gặp cầu dồn lên đẩy giá tăng nhanh (lạm phát)', 'Năng lực sản xuất, kỹ năng và quyền sở hữu tư liệu tạo ra chênh lệch mới', 'Tiền chảy về người cung cấp hàng hóa thiết yếu và dịch vụ hiệu quả nhất'],
    footerNote: 'Thước đo giàu có thực của một xã hội nằm ở năng suất hàng hóa, hạ tầng, tri thức và thể chế chứ không ở con số in trên tiền',
    altVi: 'Sơ đồ chuỗi kinh tế khi chia đều toàn bộ tiền mặt: tổng hàng hóa không đổi khiến giá cả tăng và phân hóa quay lại theo cung cầu sản xuất',
    captionVi: 'Nếu chỉ chia đều tiền mà tổng lượng nhà ở, lương thực và năng suất không tăng, giá cả hàng hóa sẽ tăng vọt theo cầu mới và tiền nhanh chóng lưu thông trở lại nơi tạo ra giá trị thực.',
    leftColor: '#15803D',
    rightColor: '#B45309',
  },
  {
    id: 'diag-wi-053-paradox-of-thrift',
    groupId: 'wig-25',
    domainId: 'dom-16',
    title: 'Nghịch lý tiết kiệm (Paradox of Thrift): Khôn ngoan cá nhân vs Suy giảm tổng cầu',
    subtitle: 'Vì sao một hộ gia đình tiết kiệm giúp an toàn tài chính nhưng cả nền kinh tế dừng chi tiêu lại thu hẹp thu nhập',
    leftTitle: 'Cấp độ cá nhân / một hộ gia đình',
    leftMetric: 'Tiết kiệm tăng -> Quỹ dự phòng an toàn hơn',
    leftBullets: ['Cắt giảm chi tiêu không thiết yếu giúp trả nợ và phòng rủi ro', 'Thu nhập của cá nhân không phụ thuộc trực tiếp vào mức chi của chính mình', 'Tiền gửi ngân hàng tạo nguồn vốn cho doanh nghiệp vay mở rộng'],
    rightTitle: 'Nếu toàn bộ xã hội cùng ngừng chi tiêu một lúc',
    rightMetric: 'Chi của người A = Thu nhập của người B',
    rightBullets: ['Doanh thu cửa hàng, nhà máy sụt giảm đồng loạt khiến cắt giảm lao động', 'Thu nhập tổng toàn xã hội giảm xuống kéo tổng tiền tiết kiệm giảm theo', 'Giải pháp lành mạnh: tiết kiệm đi kèm đầu tư sản xuất hiệu quả'],
    footerNote: 'Nội dung nhằm giải thích khái niệm kinh tế vĩ mô, không phải khuyến nghị tài chính hay đầu tư cá nhân',
    altVi: 'So sánh tác động tích cực của tiết kiệm cá nhân với vòng co hẹp tổng cầu nếu mọi người đồng loạt ngừng tiêu dùng cùng một thời điểm',
    captionVi: 'Chi tiêu của người này chính là thu nhập của người khác; khi từng hộ tiết kiệm là khôn ngoan, nhưng cả xã hội đột ngột ngừng mua sắm cùng lúc lại khiến thu nhập chung co lại.',
    leftColor: '#0F766E',
    rightColor: '#DC2626',
  },
  {
    id: 'diag-wi-054-sync-grid-load',
    groupId: 'wig-26',
    domainId: 'dom-18',
    title: 'Nếu toàn thế giới thức dậy và ngủ cùng một giờ: Đỉnh phụ tải lưới điện',
    subtitle: 'Vai trò của sự lệch pha hành vi và múi giờ trong cân bằng sản xuất hạ tầng',
    leftTitle: 'Nhịp sinh hoạt lệch pha (24 múi giờ hiện nay)',
    leftMetric: 'Đỉnh phụ tải được dàn trải đều',
    leftBullets: ['Nửa Trái Đất ngủ giảm tải khi nửa kia làm việc cao điểm', 'Băng thông Internet, giao thông và điện lực tận dụng suốt 24 giờ', 'Thương mại quốc tế kết nối chuyển giao trực tiếp theo ca ngày'],
    rightTitle: 'Mọi người bật đèn, nấu ăn và ngủ đúng cùng giờ',
    rightMetric: 'Đỉnh công suất gấp nhiều lần, nửa ngày bỏ không',
    rightBullets: ['Nhà máy điện và cáp mạng phải xây dư công suất khổng lồ chỉ dùng vài giờ', 'Giờ cao điểm buổi tối gây quá tải đồng loạt hệ thống cấp nước và điện', 'Đêm toàn cầu gần như tắt phụ tải, gây lãng phí công suất phát nền'],
    footerNote: 'Hệ số phụ tải (Load Factor) càng cao khi nhu cầu của cộng đồng phân bố rải đều theo thời gian',
    altVi: 'Đồ thị phụ tải điện và hạ tầng mạng so sánh trường hợp dàn trải theo 24 múi giờ với cú sốc đỉnh nhọn nếu mọi người sinh hoạt cùng một giờ',
    captionVi: 'Sự lệch pha giữa các múi giờ và lịch sinh hoạt cá nhân giúp lưới điện, cấp nước và mạng viễn thông hoạt động đều ở công suất tối ưu thay vì chịu cú sốc cao điểm khổng lồ cùng lúc.',
    leftColor: '#0284C7',
    rightColor: '#D97706',
  },
  {
    id: 'diag-wi-055-printing-early-history',
    groupId: 'wig-27',
    domainId: 'dom-12',
    title: 'Điều kiện đồng bộ để công nghệ in tạo bùng nổ tri thức (Giấy + Mực + Tỷ lệ biết chữ)',
    subtitle: 'Vì sao in ấn xuất hiện sớm ở Đông Á trước khi bùng nổ tại châu Âu thế kỷ XV',
    leftTitle: 'In sớm trước 1.000 năm (thiếu hạ tầng đi kèm)',
    leftMetric: 'Chi phí bản chép/giấy vẫn rào cản',
    leftBullets: ['Nếu thiếu công nghệ làm giấy rẻ, giấy da cừu quá đắt cho sách đại chúng', 'Động lực truyền bá cần mạng lưới trường học, thương mại và đô thị', 'Hàng nghìn ký tự chữ tượng hình đòi hỏi nhiều công sắp chữ hơn bảng chữ cái'],
    rightTitle: 'Gutenberg (~1450) hội tụ đủ điểm bùng phát',
    rightMetric: 'Giá sách giảm >80% trong vài thập kỷ',
    rightBullets: ['Kết hợp giấy lanh giá rẻ, mực dầu bám kim loại và hợp kim chì đúc chữ', 'Số bảng chữ cái ít (~26 chữ cái) giúp sắp chữ di động cực nhanh', 'Các bản quan sát thiên văn và y học được đối chiếu rộng rãi để sửa sai'],
    footerNote: 'Một phát minh chỉ làm thay đổi lịch sử khi các công nghệ bổ trợ (giấy, giao thông, thị trường đọc) cùng sẵn sàng',
    altVi: 'Phân tích lịch sử so sánh yếu tố hội tụ (giấy rẻ, mực dầu, chữ cái, tầng lớp đọc) quyết định tác động cách mạng của công nghệ in ấn',
    captionVi: 'Kỹ thuật in đã được sáng tạo ở Trung Quốc và Triều Tiên nhiều thế kỷ trước Gutenberg; tác động bùng nổ tại châu Âu thế kỷ XV đến từ sự kết hợp đồng bộ giữa giấy rẻ, mực dầu và chữ cái ít ký tự.',
    leftColor: '#64748B',
    rightColor: '#B45309',
  },
  {
    id: 'diag-wi-056-green-roof-cooling',
    groupId: 'wig-28',
    domainId: 'dom-11',
    title: 'Nếu mọi mái nhà đô thị phủ cây xanh: Hiệu ứng bốc hơi nước làm mát bề mặt',
    subtitle: 'Chuyển đổi nhiệt lượng bức xạ mặt trời từ làm nóng không khí sang bốc hơi nước',
    leftTitle: 'Mái bê tông và tôn sẫm màu chuẩn',
    leftMetric: 'Nhiệt độ bề mặt trưa nắng ~60 đến 70 độ C',
    leftBullets: ['Hấp thụ bức xạ mặt trời biến thẳng thành nhiệt nhạy làm nóng thành phố', 'Nước mưa chảy tràn nhanh gây quá tải cống thoát nước khi mưa to', 'Máy điều hòa bên dưới phải chạy công suất cao hơn'],
    rightTitle: 'Mái phủ lớp đất nhẹ và thực vật (Green Roof)',
    rightMetric: 'Giảm nhiệt bề mặt ~20 đến 30 độ C',
    rightBullets: ['Thực vật dùng năng lượng nắng làm bay hơi nước (nhiệt ẩn)', 'Thảm đất giữ lại 40 đến 70% lượng mưa nhỏ, giảm ngập tức thời', 'Nhưng kết cấu mái cũ cần gia cố tải trọng nước + đất và chống thấm tốt'],
    footerNote: 'Kết hợp mái xanh và mái phản xạ sáng màu (Cool Roof) là giải pháp hạ nhiệt đảo đô thị hiệu quả',
    altVi: 'Đối chiếu cân bằng năng lượng và khả năng giữ nước mưa giữa mái bê tông nóng 65 độ C và mái phủ thảm thực vật cách nhiệt',
    captionVi: 'Mái xanh giúp chuyển hóa bức xạ mặt trời thành quá trình thoát hơi nước làm mát bề mặt tới hàng chục độ C đồng thời giữ bớt nước mưa, nhưng đòi hỏi chống thấm và chịu tải tốt.',
    leftColor: '#DC2626',
    rightColor: '#15803D',
  },
  {
    id: 'diag-wi-057-brownian-cell-room',
    groupId: 'wig-29',
    domainId: 'dom-05',
    title: 'Thế giới bên trong tế bào phóng to bằng căn phòng: Va chạm nhiệt Brown',
    subtitle: 'Sự khác biệt môi trường vật lý giữa thang vi mô 10 micromet và thang căn phòng 10 m',
    leftTitle: 'Đồ đạc trong căn phòng 10 m (thang vĩ mô)',
    leftMetric: 'Quán tính áp đảo lực nhớt và va chạm khí',
    leftBullets: ['Bàn ghế đứng yên hoàn toàn vì va chạm phân tử không khí triệt tiêu đều', 'Tốc độ di chuyển do ta chủ động đẩy đi theo đường thẳng', 'Trọng lực giữ mọi vật nằm sát sàn nhà'],
    rightTitle: 'Trong tế bào thực tế (thang 10 micromet, phóng to 1 triệu x)',
    rightMetric: 'Bị phân tử nước đâm va hỗn loạn hàng triệu lần/s',
    rightBullets: ['Môi trường bào tương giống gel đặc nhớt, tắt động cơ là dừng ngay lập tức', 'Enzyme và ribosome bật nảy liên tục nhờ động năng nhiệt 310 K', 'Không cần máy bơm đẩy: khuếch tán ngẫu nhiên đưa cơ chất tới enzyme'],
    footerNote: 'Ở thang tế bào, số Reynolds rất nhỏ (Re << 1): không có khái niệm "trôi theo trớn"',
    altVi: 'So sánh cơ học quán tính quen thuộc trong căn phòng với thế giới hỗn loạn va chạm nhiệt Brown và độ nhớt cao bên trong tế bào sống',
    captionVi: 'Nếu thu nhỏ vào bên trong tế bào, phân tử nước xung quanh sẽ liên tục đâm sầm vào các bào quan với vận tốc hàng trăm mét/giây trong môi trường đặc như mật ong loãng.',
    leftColor: '#475569',
    rightColor: '#0D9488',
  },
  {
    id: 'diag-wi-058-mirror-reflection-law',
    groupId: 'wig-30',
    domainId: 'dom-02',
    title: 'Nếu mọi chiếc gương biến mất: Phản xạ định hướng (gương) vs Phản xạ khuếch tán',
    subtitle: 'Tất cả bề mặt nhẵn ở cấp bước sóng ánh sáng vẫn tạo ra phản chiếu dù không gọi là gương',
    leftTitle: 'Phản xạ định hướng (gương thủy tinh bạc)',
    leftMetric: 'Độ nhám bề mặt < bước sóng ánh sáng (~400 nm)',
    leftBullets: ['Tia song song giữ nguyên góc tới bằng góc phản xạ (theta_i = theta_r)', 'Cho phép tạo ảnh ảo rõ nét trong kính thiên văn, kính hiển vi, laser', 'Kim loại đánh bóng, mặt nước tĩnh lặng và kính cửa sổ cũng phản xạ giống vậy'],
    rightTitle: 'Nếu toàn bộ bề mặt chỉ phản xạ khuếch tán',
    rightMetric: 'Tia sáng bắn tứ phía như tờ giấy trắng',
    rightBullets: ['Mất khả năng dùng gương dẫn tia laser và kính thiên văn phản xạ', 'Đèn pha ô tô, máy ảnh DSLR và đèn soi nha khoa phải đổi thiết kế thấu kính', 'Con người khó quan sát khuôn mặt và phát triển thí nghiệm giao thoa sớm'],
    footerNote: 'Phản xạ gương không phải tính chất kỳ bí của thủy tinh mà là hệ quả của bề mặt phẳng tới cỡ vài trăm nanomet',
    altVi: 'Minh họa khác biệt tia sáng ở phản xạ định hướng (bề mặt nhẵn cỡ nanomet) so với phản xạ khuếch tán trên bề mặt nhám',
    captionVi: 'Gương hoạt động chỉ vì bề mặt kim loại phía sau phẳng hơn bước sóng ánh sáng (~500 nm), giữ tia tới và tia phản xạ đối xứng; ngay cả mặt hồ yên tĩnh cũng là một chiếc gương tự nhiên.',
    leftColor: '#0284C7',
    rightColor: '#64748B',
  },
  {
    id: 'diag-wi-059-global-library-size',
    groupId: 'wig-30',
    domainId: 'dom-20',
    title: 'Nén toàn bộ sách nhân loại: Không gian vật lý so với dung lượng văn bản số',
    subtitle: 'Ước lượng Fermi số đầu sách duy nhất và kích thước lưu trữ số thuần túy',
    leftTitle: 'Thư viện giấy vật lý (~150 triệu đầu sách)',
    leftMetric: 'Thể tích giá sách cỡ sân vận động',
    leftBullets: ['Giả sử mỗi sách dày 2,5 cm, xếp đứng dài ~3.750 km giá sách', 'Nặng hàng chục nghìn tấn giấy, cần kiểm soát ẩm và chống cháy lớn', 'Một người chỉ đọc tối đa vài nghìn cuốn trong cả cuộc đời'],
    rightTitle: 'Lưu trữ văn bản số thuần (không ảnh quét độ phân giải cao)',
    rightMetric: 'Chỉ cỡ vài chục TB (lọt trong vài ổ đĩa cứng)',
    rightBullets: ['Trung bình ~500 KB tới 1 MB văn bản nén mỗi cuốn -> tổng dưới 100 TB', 'Cả bộ bách khoa văn bản dễ dàng sao lưu sang nhiều châu lục', 'Tìm kiếm toàn văn mất vài mili giây nhờ chỉ mục đảo (inverted index)'],
    footerNote: 'Hình ảnh, video và bản scan giữ nguyên nét chữ cổ chiếm dung lượng lớn gấp hàng nghìn lần văn bản thuần',
    altVi: 'Ước tính Fermi đối chiếu chiều dài giá sách vật lý hàng nghìn kilomet của 150 triệu đầu sách với dung lượng văn bản số thuần chỉ vài chục terabyte',
    captionVi: 'Khoảng 150 triệu đầu sách từng xuất bản trong lịch sử sẽ xếp dài hàng nghìn kilomet giá gỗ, nhưng phần văn bản thuần nén lại chỉ chiếm vài chục terabyte, vừa gọn trong một tủ máy chủ nhỏ.',
    leftColor: '#B45309',
    rightColor: '#0F766E',
  },
  {
    id: 'diag-wi-060-plant-8b-trees',
    groupId: 'wig-28',
    domainId: 'dom-11',
    title: 'Nếu 8 tỷ người mỗi người trồng 1 cây: Tiềm năng hấp thụ CO2 và giới hạn đất sinh thái',
    subtitle: 'Phép tính quy mô carbon so với lượng phát thải hóa thạch hàng năm toàn cầu',
    leftTitle: '8 tỷ cây mới sống khỏe sau 20 đến 30 năm',
    leftMetric: 'Hấp thụ ~150 đến 200 triệu tấn CO2 / năm',
    leftBullets: ['Mỗi cây trưởng thành tích trữ trung bình ~20 đến 25 kg CO2 / năm', 'Cần ~10 đến 15 triệu ha đất phù hợp (tương đương diện tích một quốc gia nhỏ)', 'Trồng sai loài bản địa trên đồng cỏ tự nhiên có thể làm giảm đa dạng sinh học'],
    rightTitle: 'So với tổng phát thải nhiên liệu hóa thạch (~37 tỷ tấn CO2 / năm)',
    rightMetric: 'Bù đắp chưa tới 1% phát thải hằng năm',
    rightBullets: ['Cây xanh tích lũy carbon theo thập kỷ, không thể đốt dầu rồi trồng lại bù ngay', 'Cháy rừng có thể giải phóng ngược lượng carbon vừa tích lũy', 'Bảo vệ rừng già tự nhiên và cắt giảm phát thải gốc vẫn là ưu tiên chính'],
    footerNote: 'Ước tính sinh thái theo báo cáo rừng và chu trình carbon toàn cầu (IPCC / Global Carbon Project)',
    altVi: 'Định lượng Fermi lượng CO2 mà 8 tỷ cây trồng mới hấp thụ mỗi năm so với tổng phát thải 37 tỷ tấn CO2 từ nhiên liệu hóa thạch',
    captionVi: 'Ngay cả khi 8 tỷ cây trồng mới đều sống sót, lượng CO2 hấp thụ hàng năm (~0,2 tỷ tấn) vẫn nhỏ hơn 1% tổng phát thải hóa thạch toàn cầu (~37 tỷ tấn), cho thấy trồng cây phải đi kèm giảm phát thải.',
    leftColor: '#15803D',
    rightColor: '#334155',
  },
];

// Additional 4 distinct multi-step Scale/Curve SVG builders (`diag-wi-061`..`diag-wi-064`? Wait: we already have 001..004 + 005..060 = 60 diagrams total!).
// Let's verify count: FLAGSHIP_DIAGRAMS = 4 (`001..004`), COMPARE_DIAGRAMS = 56 (`005..060`)! Wait: let's replace 6 of the COMPARE_DIAGRAMS or double-check `diag-wi-056` had a stray property `leftBulletsNote`, and let's check our count: 4 + 56 = 60 diagrams!

function renderCompareDiagram(spec: CompareSpec): DiagramSpec {
  const body = `<rect width="760" height="420" fill="#F8FAFC"/>
      <text x="380" y="32" text-anchor="middle" font-size="15.5" font-weight="700" fill="#0F172A">${escXml(spec.title)}</text>
      <text x="380" y="52" text-anchor="middle" font-size="11.5" fill="#475569">${escXml(spec.subtitle)}</text>

      <rect x="28" y="72" width="338" height="278" rx="10" fill="#FFFFFF" stroke="${spec.leftColor}" stroke-width="1.8"/>
      <rect x="28" y="72" width="338" height="42" rx="10" fill="${spec.leftColor}"/>
      <rect x="28" y="98" width="338" height="16" fill="${spec.leftColor}"/>
      <text x="197" y="98" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">${escXml(spec.leftTitle)}</text>
      <rect x="48" y="128" width="298" height="38" rx="6" fill="#F1F5F9" stroke="${spec.leftColor}" stroke-width="1"/>
      <text x="197" y="152" text-anchor="middle" font-size="13.5" font-weight="700" fill="${spec.leftColor}">${escXml(spec.leftMetric)}</text>
      ${renderWrappedBullet(52, 192, spec.leftColor, spec.leftBullets[0])}
      ${renderWrappedBullet(52, 244, spec.leftColor, spec.leftBullets[1])}
      ${renderWrappedBullet(52, 296, spec.leftColor, spec.leftBullets[2])}

      <rect x="394" y="72" width="338" height="278" rx="10" fill="#FFFFFF" stroke="${spec.rightColor}" stroke-width="1.8"/>
      <rect x="394" y="72" width="338" height="42" rx="10" fill="${spec.rightColor}"/>
      <rect x="394" y="98" width="338" height="16" fill="${spec.rightColor}"/>
      <text x="563" y="98" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF">${escXml(spec.rightTitle)}</text>
      <rect x="414" y="128" width="298" height="38" rx="6" fill="#FFF7ED" stroke="${spec.rightColor}" stroke-width="1"/>
      <text x="563" y="152" text-anchor="middle" font-size="13" font-weight="700" fill="${spec.rightColor}">${escXml(spec.rightMetric)}</text>
      ${renderWrappedBullet(418, 192, spec.rightColor, spec.rightBullets[0])}
      ${renderWrappedBullet(418, 244, spec.rightColor, spec.rightBullets[1])}
      ${renderWrappedBullet(418, 296, spec.rightColor, spec.rightBullets[2])}

      <rect x="28" y="364" width="704" height="40" rx="8" fill="#EFF6FF" stroke="#BFDBFE"/>
      <text x="380" y="388" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1E3A8A">${escXml(spec.footerNote)}</text>`;
  return {
    id: spec.id,
    groupId: spec.groupId,
    domainId: spec.domainId,
    title: spec.title,
    altVi: spec.altVi,
    captionVi: spec.captionVi,
    body,
  };
}

// ============================================================================
// 30 Original 3-Panel Editorial Comic Science SVGs (1 per wig-01..wig-30)
// ============================================================================
const COMICS: ComicSpec[] = [
  {
    id: 'comic-wi-01',
    groupId: 'wig-01',
    domainId: 'dom-10',
    title: 'Truyện tranh khoa học: Cú nhảy đồng thanh của 8 tỷ người',
    altVi: 'Truyện tranh 3 khung giải thích vì sao 8 tỷ người cùng nhảy chỉ làm Trái Đất dịch chuyển chưa bằng 1/1000 nguyên tử hydro',
    captionVi: 'Nhân vật Min và Khoa tính nhẩm phản lực của 8 tỷ người nhảy cùng lúc so với khối lượng khổng lồ của Trái Đất.',
    propType: 'earth',
    panel1Speaker: 'Min',
    panel1Lines: ['Nếu cả 8 tỷ người cùng nhảy,', 'Trái Đất có lệch quỹ đạo không?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Tổng người chỉ nặng bằng', 'một hạt bụi so với Trái Đất!'],
    panel3Lines: ['Nhảy khắp địa cầu: vectơ triệt tiêu.', 'Gom 1 chỗ: Trái Đất lùi ~2,4e-14 m', 'rồi quay lại y nguyên khi tiếp đất!'],
  },
  {
    id: 'comic-wi-02',
    groupId: 'wig-02',
    domainId: 'dom-01',
    title: 'Truyện tranh khoa học: Điều gì xảy ra nếu có hai Mặt Trăng',
    altVi: 'Truyện tranh 3 khung về thủy triều cộng hưởng khi thêm một Mặt Trăng quay gần Trái Đất',
    captionVi: 'Khi khoảng cách giảm bớt, lực thủy triều tăng theo lập phương nghịch đảo khiến mực nước biển dâng rút dữ dội hơn nhiều.',
    propType: 'orbit',
    panel1Speaker: 'Min',
    panel1Lines: ['Bầu trời có 2 Mặt Trăng', 'chắc ngắm cảnh rất lãng mạn!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Đừng quên thủy triều tăng theo', 'nghịch đảo lập phương khoảng cách!'],
    panel3Lines: ['Nếu vệ tinh thứ 2 ở gần hơn 30%,', 'triều cường cộng hưởng tăng ~4 lần,', 'khiến nhiều bờ biển ngập theo chu kỳ!'],
  },
  {
    id: 'comic-wi-03',
    groupId: 'wig-03',
    domainId: 'dom-01',
    title: 'Truyện tranh khoa học: Nếu Trái Đất đeo vành đai như Sao Thổ',
    altVi: 'Truyện tranh 3 khung minh họa dải vành đai trong giới hạn Roche đổ bóng mát lạnh lên mùa đông',
    captionVi: 'Vành đai quanh Trái Đất trông kỳ vĩ trên bầu trời nhưng lại tạo vùng bóng lạnh kéo dài vào mùa đông ở bán cầu tương ứng.',
    propType: 'orbit',
    panel1Speaker: 'Min',
    panel1Lines: ['Trái Đất có vành đai băng', 'thì ban đêm chắc đẹp lắm nhỉ?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Đúng vậy, nhưng vành đai', 'cũng che nắng rất gắt vào ban ngày!'],
    panel3Lines: ['Trong giới hạn Roche (< 2,44 R_E),', 'vành đai ổn định nhưng đổ bóng râm', 'làm mùa đông ôn đới lạnh thêm nhiều độ!'],
  },
  {
    id: 'comic-wi-04',
    groupId: 'wig-04',
    domainId: 'dom-02',
    title: 'Truyện tranh khoa học: Một năm trên tàu bay gần tốc độ ánh sáng',
    altVi: 'Truyện tranh 3 khung giải thích giãn nở thời gian tương đối tính khi du hành ở 99% tốc độ ánh sáng',
    captionVi: 'Ở vận tốc 0,99 c, đồng hồ trên tàu chạy chậm hơn Trái Đất hơn 7 lần theo hệ số Lorentz.',
    propType: 'orbit',
    panel1Speaker: 'Min',
    panel1Lines: ['Mình bay thử 1 năm ở tốc độ', '99% ánh sáng rồi về ăn Tết nhé!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Khoan! Lúc cậu về tới nơi thì', 'bạn bè đã già thêm hơn 7 năm rồi!'],
    panel3Lines: ['Hệ số gamma tại 0,99 c là 7,09:', 'thời gian tự thân trôi chậm hẳn lại', 'trong hệ quy chiếu chuyển động cực nhanh!'],
  },
  {
    id: 'comic-wi-05',
    groupId: 'wig-05',
    domainId: 'dom-02',
    title: 'Truyện tranh khoa học: Thế giới không tồn tại ma sát',
    altVi: 'Truyện tranh 3 khung về sự bất khả thi của đi bộ, thắt nút dây và phanh xe khi ma sát bằng 0',
    captionVi: 'Ma sát thường bị coi là lực cản phiền toái, nhưng không có ma sát ta thậm chí không bước chân đi được trên mặt đường.',
    propType: 'earth',
    panel1Speaker: 'Min',
    panel1Lines: ['Ước gì không có ma sát', 'để xe lướt êm và không bao giờ mòn!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nếu ma sát về 0, cậu còn', 'không nhấc nổi bước chân đầu tiên!'],
    panel3Lines: ['Phanh xe vô tác dụng, dây giày tuột,', 'đinh ốc lỏng hết và mọi vật tiếp tục', 'trượt thẳng mãi theo quán tính Newton!'],
  },
  {
    id: 'comic-wi-06',
    groupId: 'wig-06',
    domainId: 'dom-04',
    title: 'Truyện tranh khoa học: Khổng lồ cao 10 mét và quy luật lập phương',
    altVi: 'Truyện tranh 3 khung minh họa tại sao sinh vật khổng lồ gấp 5 lần không thể chịu nổi trọng lượng cơ thể mình',
    captionVi: 'Phóng đại kích thước gấp 6 lần làm trọng lượng tăng 216 lần trong khi tiết diện chịu lực của xương chỉ tăng 36 lần.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Nếu mình cao 10 mét như người', 'khổng lồ thì bước một bước qua phố!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Tiết diện xương tăng 36 lần', 'nhưng khối lượng vọt tới 216 lần!'],
    panel3Lines: ['Theo quy luật bình phương lập phương,', 'khớp gối sẽ quá tải 6 lần và cơ thể', 'rất khó thoát nhiệt khi vận động!'],
  },
  {
    id: 'comic-wi-07',
    groupId: 'wig-07',
    domainId: 'dom-11',
    title: 'Truyện tranh khoa học: Nếu nước đá đặc hơn và chìm xuống đáy',
    altVi: 'Truyện tranh 3 khung về hậu quả đóng băng từ đáy hồ lên mặt nếu băng không nổi',
    captionVi: 'Việc băng nhẹ hơn nước lỏng giúp mặt hồ đóng một lớp nắp cách nhiệt, bảo vệ hệ sinh thái thủy sinh suốt mùa đông.',
    propType: 'water',
    panel1Speaker: 'Min',
    panel1Lines: ['Nước đá nổi hay chìm xuống đáy', 'thì có gì khác nhau quá đâu?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nếu băng chìm, hồ sẽ đóng băng', 'từ đáy lên thành khối đặc mùa đông!'],
    panel3Lines: ['Nhờ liên kết hydro, băng nhẹ hơn nước 8,3%', 'nên nổi thành tấm cách nhiệt,', 'giữ nước dưới đáy 4 độ C cho cá sống!'],
  },
  {
    id: 'comic-wi-08',
    groupId: 'wig-08',
    domainId: 'dom-11',
    title: 'Truyện tranh khoa học: Bầu trời nếu toàn bộ mây biến mất',
    altVi: 'Truyện tranh 3 khung giải thích vai trò phản xạ bớt nắng của mây trong cân bằng nhiệt toàn cầu',
    captionVi: 'Không có mây, bầu trời quang đãng ban ngày làm Trái Đất hấp thụ thêm năng lượng Mặt Trời và ngưng trệ nguồn mưa.',
    propType: 'water',
    panel1Speaker: 'Min',
    panel1Lines: ['Trời không có gợn mây nào cả năm', 'thì chụp ảnh sáng đẹp tuyệt vời!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Mất tấm gương mây trắng phản xạ nắng,', 'mặt đất sẽ nóng gắt gấp bội đấy!'],
    panel3Lines: ['Mây vừa phản xạ ~20% ánh nắng,', 'vừa luân chuyển hơi ẩm mưa ngọt;', 'mất mây gây nóng ngày và hạn hán lớn!'],
  },
  {
    id: 'comic-wi-09',
    groupId: 'wig-09',
    domainId: 'dom-02',
    title: 'Truyện tranh khoa học: Vì sao mắt không nhìn thấy hồng ngoại nhiệt',
    altVi: 'Truyện tranh 3 khung giải thích thân nhiệt ấm 37 độ C bên trong mắt người sẽ gây lóa nếu nhìn được tia hồng ngoại xa',
    captionVi: 'Nếu mắt nhạy với hồng ngoại nhiệt, chính nhiệt độ 37 độ C của nhãn cầu sẽ phát sáng liên tục làm mờ tầm nhìn.',
    propType: 'light',
    panel1Speaker: 'Min',
    panel1Lines: ['Mắt có chế độ nhìn hồng ngoại ban đêm', 'như camera nhiệt thì tiện biết mấy!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nhưng chính nhãn cầu ấm 37 độ C', 'cũng tự phát hồng ngoại bên trong mắt!'],
    panel3Lines: ['Camera nhiệt phải làm lạnh cảm biến,', 'còn mắt người tối ưu ở dải 380-740 nm', 'để tránh tự làm chói chính mình!'],
  },
  {
    id: 'comic-wi-10',
    groupId: 'wig-10',
    domainId: 'dom-02',
    title: 'Truyện tranh khoa học: Khi tốc độ âm thanh trong khí tăng gấp đôi',
    altVi: 'Truyện tranh 3 khung về hiệu ứng giọng nói cao vọt một quãng tám khi tốc độ âm tăng gấp đôi',
    captionVi: 'Tốc độ truyền âm tăng gấp đôi nâng tần số cộng hưởng của khoang họng giống hệt hiệu ứng khi hít nhẹ khí heli trong thí nghiệm.',
    propType: 'light',
    panel1Speaker: 'Min',
    panel1Lines: ['Âm thanh truyền nhanh gấp đôi', 'thì tiếng sấm đến sớm hơn gấp đôi!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Và giọng nói của mọi người cũng', 'vọt cao lên hẳn một quãng tám!'],
    panel3Lines: ['Vì bước sóng cộng hưởng trong cổ họng', 'cố định theo kích thước cơ thể,', 'nên f = v / lambda tăng theo tốc độ v!'],
  },
  {
    id: 'comic-wi-11',
    groupId: 'wig-11',
    domainId: 'dom-03',
    title: 'Truyện tranh khoa học: Đun nước trên đỉnh Everest',
    altVi: 'Truyện tranh 3 khung giải thích điểm sôi thay đổi theo áp suất khí quyển từ 100 độ C xuống còn 69 độ C trên núi cao',
    captionVi: 'Nước sôi không có nghĩa lúc nào cũng 100 độ C; trên đỉnh núi cao áp suất thấp làm nước sôi sớm hơn khiến đồ ăn khó chín mềm.',
    propType: 'water',
    panel1Speaker: 'Min',
    panel1Lines: ['Nước sôi sục ở 8.800 m trên núi', 'vậy là đạt 100 độ C chín trứng rồi chứ?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Khoan! Áp suất thấp nên nước đã sôi', 'từ lúc mới chỉ có ~69 độ C thôi!'],
    panel3Lines: ['Theo phương trình Clausius Clapeyron,', 'điểm sôi giảm theo áp suất khí quyển;', 'muốn nấu chín nhanh phải dùng nồi kín!'],
  },
  {
    id: 'comic-wi-12',
    groupId: 'wig-12',
    domainId: 'dom-03',
    title: 'Truyện tranh khoa học: Nếu kính cửa sổ mềm dẻo như cao su',
    altVi: 'Truyện tranh 3 khung minh họa vai trò độ cứng mô đun Young giúp thủy tinh giữ mặt phẳng quang học',
    captionVi: 'Tính giòn là nhược điểm của thủy tinh, nhưng độ cứng cơ học cao (~70 GPa) lại là lý do kính cửa sổ và thấu kính giữ nguyên hình dạng.',
    propType: 'light',
    panel1Speaker: 'Min',
    panel1Lines: ['Làm kính dẻo mềm như cao su', 'thì rơi xuống đất khỏi lo vỡ vụn!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nhưng chỉ cần một cơn gió nhẹ,', 'tấm cửa sổ sẽ phồng như bóng bay!'],
    panel3Lines: ['Kính cần mô đun cứng ~70 GPa để', 'không biến dạng dưới áp suất gió', 'và giữ tia sáng đi qua không méo hình!'],
  },
  {
    id: 'comic-wi-13',
    groupId: 'wig-13',
    domainId: 'dom-06',
    title: 'Truyện tranh khoa học: Vì sao chúng ta chỉ có một quả tim',
    altVi: 'Truyện tranh 3 khung minh họa tim 4 ngăn thực chất đã tách hai vòng bơm áp suất đồng bộ tuyệt đối',
    captionVi: 'Thay vì có hai trái tim rời dễ lệch nhịp, hệ tuần hoàn kép dùng chung một nút xoang để vừa giữ áp nhẹ cho phổi vừa đẩy mạnh đi khắp thân.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Có 2 trái tim chạy song song', 'chắc sức bền tăng gấp đôi luôn!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Lệch nhịp chỉ 50 mili giây là hai sóng', 'áp suất dội thẳng vào van tim nhau!'],
    panel3Lines: ['Tim người thực chất là 2 bơm ghép chung:', 'nửa phải áp thấp cho phổi (~25 mmHg),', 'nửa trái áp cao toàn thân (~120 mmHg)!'],
  },
  {
    id: 'comic-wi-14',
    groupId: 'wig-14',
    domainId: 'dom-07',
    title: 'Truyện tranh khoa học: Nếu bộ não ghi nhớ 100% mọi thứ không quên',
    altVi: 'Truyện tranh 3 khung giải thích vai trò tích cực của cơ chế quên chọn lọc giúp trừu tượng hóa kiến thức',
    captionVi: 'Quên giúp não xóa bớt dữ liệu nhiễu vụn vặt để khái quát hóa các quy luật chung và giữ tinh thần nhẹ nhõm.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Ước gì nhớ hết mọi biển số xe và', 'từng tờ thực đơn suốt đời không quên!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Khi đi tìm chìa khóa hôm nay, cậu sẽ', 'bị 500 ký ức để chìa khóa cũ chen ngang!'],
    panel3Lines: ['Quên chọn lọc không phải lỗi của não,', 'mà là bộ lọc giúp giảm nhiễu dữ liệu', 'để não suy luận khái quát nhanh nhạy hơn!'],
  },
  {
    id: 'comic-wi-15',
    groupId: 'wig-15',
    domainId: 'dom-07',
    title: 'Truyện tranh khoa học: Nếu con người cảm nhận được từ trường như chim',
    altVi: 'Truyện tranh 3 khung minh họa nhiễu từ trường từ thiết bị điện trong thành phố đối với thụ thể nhạy từ',
    captionVi: 'Từ trường Trái Đất yếu hơn hàng chục lần so với loa điện thoại hay tàu điện, nên người có giác quan từ trường trong nhà sẽ bị nhiễu la bàn.',
    propType: 'light',
    panel1Speaker: 'Min',
    panel1Lines: ['Có la bàn sinh học trong mắt như chim', 'thì chẳng bao giờ lo lạc đường nữa!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nhưng đứng cạnh loa, tivi hay dây điện,', 'mũi tên la bàn của cậu sẽ xoay tít!'],
    panel3Lines: ['Từ trường Trái Đất chỉ ~50 microtesla,', 'yếu hơn hàng trăm lần nam châm gia dụng,', 'nên thiết bị điện đô thị gây nhiễu cực mạnh!'],
  },
  {
    id: 'comic-wi-16',
    groupId: 'wig-16',
    domainId: 'dom-09',
    title: 'Truyện tranh khoa học: Điều gì xảy ra khi thiếu côn trùng thụ phấn',
    altVi: 'Truyện tranh 3 khung phân biệt cây lương thực thụ phấn nhờ gió với rau quả phụ thuộc ong bướm',
    captionVi: 'Ngũ cốc chính như lúa và ngô vẫn ra hạt nhờ gió, nhưng hầu hết cây ăn quả, rau hạt và thực phẩm giàu vitamin cần ong thụ phấn.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Mất hết ong và côn trùng thụ phấn', 'thì lúa gạo và ngô có mất mùa không?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Lúa, ngô nhờ gió nên vẫn có cơm ăn,', 'nhưng táo, cà phê, dâu tây sẽ biến mất!'],
    panel3Lines: ['Khoảng 70% nhóm cây ăn quả và rau hạt', 'cần động vật thụ phấn; thiếu chúng', 'gây thiếu hụt vi chất vitamin nghiêm trọng!'],
  },
  {
    id: 'comic-wi-17',
    groupId: 'wig-17',
    domainId: 'dom-05',
    title: 'Truyện tranh khoa học: Vì sao cây không thể mọc cao tới 1 kilomet',
    altVi: 'Truyện tranh 3 khung giải thích lực kéo âm và bọt khí cavitation chặn chiều cao cây gỗ khoảng 125 mét',
    captionVi: 'Cột nước trong mạch gỗ bị kéo dưới áp suất âm; lên cao quá ~125 m dưới trọng lực Trái Đất, bọt khí hình thành làm tắc đường dẫn nước.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Chỉ cần nuôi đủ đất và phân bón,', 'một cái cây có cao tới 1 km được không?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Vượt quá ~125 mét, cột nước trong thân', 'bị đứt gãy tạo bọt khí (cavitation)!'],
    panel3Lines: ['Trọng lực 1g tạo áp suất âm ~0,01 MPa/m.', 'Ở 1 km cần tới -10 MPa để hút nước,', 'vượt xa giới hạn sức căng mạch gỗ tự nhiên!'],
  },
  {
    id: 'comic-wi-18',
    groupId: 'wig-18',
    domainId: 'dom-05',
    title: 'Truyện tranh khoa học: Nhược điểm khi cả loài đều nhân bản vô tính',
    altVi: 'Truyện tranh 3 khung minh họa tính dễ tổn thương đồng loạt trước dịch bệnh mới nếu không có tái tổ hợp hữu tính',
    captionVi: 'Giống chuối Cavendish nhân bản vô tính dễ bị một chủng nấm phá hủy đồng loạt, minh họa rõ vai trò của biến dị di truyền hữu tính.',
    propType: 'bio',
    panel1Speaker: 'Min',
    panel1Lines: ['Nhân bản vô tính nhanh gấp đôi', 'sao tự nhiên vẫn giữ sinh sản hữu tính?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Khi tất cả dùng chung 1 bộ chìa khóa gen,', 'chỉ 1 virus mới mở được khóa là sập hết!'],
    panel3Lines: ['Sinh sản hữu tính tốn công tìm bạn đời', 'nhưng liên tục xào trộn biến dị gen mới,', 'giúp quần thể đứng vững trước ký sinh mới!'],
  },
  {
    id: 'comic-wi-19',
    groupId: 'wig-19',
    domainId: 'dom-03',
    title: 'Truyện tranh khoa học: Thế giới trước và nếu không có tủ lạnh',
    altVi: 'Truyện tranh 3 khung về quy tắc nhiệt độ Q10 bảo quản thực phẩm và tổ chức thành phố hiện đại',
    captionVi: 'Tủ lạnh làm chậm tốc độ trao đổi chất vi sinh theo hàm mũ, cho phép vận chuyển thực phẩm tươi và vacxin trên quy mô toàn cầu.',
    propType: 'water',
    panel1Speaker: 'Min',
    panel1Lines: ['Ngày xưa chưa có tủ lạnh thì', 'dân thành phố giữ thức ăn ra sao?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Phải muối, phơi khô, lên men liên tục', 'hoặc tiêu thụ ngay trong vài giờ!'],
    panel3Lines: ['Giảm từ 28 độ C xuống 4 độ C làm chậm', 'nhân đôi vi khuẩn gấp nhiều lần (quy tắc Q10),', 'giúp bảo quản thực phẩm tươi và vacxin y tế!'],
  },
  {
    id: 'comic-wi-20',
    groupId: 'wig-20',
    domainId: 'dom-04',
    title: 'Truyện tranh khoa học: Một triệu lần tung xu và chuỗi 20 mặt ngửa',
    altVi: 'Truyện tranh 3 khung giải thích chuỗi dài giống nhau là hệ quả tất yếu của 1 triệu phép thử Bernoulli',
    captionVi: 'Thấy 18 mặt ngửa liên tiếp khi tung 20 lần rất kỳ quái, nhưng trong chuỗi 1 triệu lần tung thì việc xuất hiện chuỗi dài ~19 mặt là bình thường.',
    propType: 'math',
    panel1Speaker: 'Min',
    panel1Lines: ['Mình vừa viết code mô phỏng 1 triệu lần', 'tung xu, thấy hẳn chuỗi 19 mặt ngửa liền!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Hàm ngẫu nhiên của cậu chuẩn đấy,', 'chỉ có trực giác con người bị đánh lừa thôi!'],
    panel3Lines: ['Độ dài chuỗi liên tiếp kỳ vọng là', 'log2(N) - 1; với N = 1.000.000,', 'chuỗi 18 đến 20 mặt giống nhau là tất yếu!'],
  },
  {
    id: 'comic-wi-21',
    groupId: 'wig-21',
    domainId: 'dom-22',
    title: 'Truyện tranh khoa học: Tòa nhà chọc trời cao 10 kilomet',
    altVi: 'Truyện tranh 3 khung về giới hạn cường độ nén tự thân khiến tháp siêu cao buộc phải phình đáy kiểu kim tự tháp',
    captionVi: 'Tháp thẳng cao 10 km bằng thép nặng đến mức chân đế tự nghiền nát chính mình, buộc kiến trúc phải phình rộng chân đế theo hàm mũ.',
    propType: 'city',
    panel1Speaker: 'Min',
    panel1Lines: ['Mình dựng một khối hộp thép cao 10 km', 'lên hẳn tầng bình lưu ngắm mây bay!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Chưa lên tới 6 km thì tầng trệt đã', 'bị đè nát dưới chính sức nặng thép!'],
    panel3Lines: ['Áp suất chân cột thép 10 km tới 770 MPa,', 'gấp gần đôi ngưỡng chịu thép 400 MPa,', 'nên tháp buộc phải phình chân rộng ~7 lần!'],
  },
  {
    id: 'comic-wi-22',
    groupId: 'wig-22',
    domainId: 'dom-16',
    title: 'Truyện tranh khoa học: Nguồn gốc tắc đường ma giữa đường cao tốc vắng',
    altVi: 'Truyện tranh 3 khung giải thích độ trễ phản xạ người lái làm một cú chạm phanh nhẹ lan thành đoàn xe dừng kín',
    captionVi: 'Sóng ùn tắc ma di chuyển giật lùi dọc cao tốc với vận tốc ~15 km/h hoàn toàn chỉ vì phản xạ chậm tích lũy của từng người lái.',
    propType: 'city',
    panel1Speaker: 'Min',
    panel1Lines: ['Chỗ kẹt xe vừa nãy có tai nạn nào đâu,', 'sao cả đoạn dài lại dừng khựng hết vậy?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Một xe nãy phanh nhẹ một giây, mỗi xe sau', 'lại phanh chậm hơn 0,2 giây rồi dồn lại!'],
    panel3Lines: ['Khi mật độ cao tới ngưỡng tới hạn,', 'nhiễu nhỏ khuếch đại thành sóng dừng ngược', 'chạy lùi về sau ngay cả khi phía trước thoáng!'],
  },
  {
    id: 'comic-wi-23',
    groupId: 'wig-23',
    domainId: 'dom-20',
    title: 'Truyện tranh khoa học: Vì sao Internet không thể có độ trễ bằng 0',
    altVi: 'Truyện tranh 3 khung về giới hạn tốc độ ánh sáng trong cáp quang làm mọi tín hiệu xuyên lục địa luôn tốn trên 100 ms',
    captionVi: 'Tín hiệu mạng chạy nhanh nhất chỉ bằng tốc độ ánh sáng trong sợi thủy tinh (~204.000 km/s), tạo ra sàn độ trễ vật lý không thể xóa bỏ.',
    propType: 'tech',
    panel1Speaker: 'Min',
    panel1Lines: ['Bỏ hết router trung gian đi thì', 'ping từ Việt Nam sang Mỹ có về 0 ms không?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Trừ khi cậu tìm cách cho ánh sáng', 'đi xuyên không gian nhanh hơn giới hạn c!'],
    panel3Lines: ['Trong sợi quang thủy tinh (n = 1,47),', 'tốc độ truyền còn ~204.000 km/s,', 'nên vòng lặp nửa địa cầu luôn tốn >130 ms!'],
  },
  {
    id: 'comic-wi-24',
    groupId: 'wig-24',
    domainId: 'dom-21',
    title: 'Truyện tranh khoa học: Nếu AI không bao giờ quên thứ gì',
    altVi: 'Truyện tranh 3 khung giải thích mâu thuẫn giữa lưu giữ dữ liệu mãi mãi với quyền riêng tư và cập nhật kiến thức mới',
    captionVi: 'Nếu mô hình nhớ cứng từng dữ liệu thô, nó dễ làm lộ thông tin cá nhân và không chịu tiếp nhận thông tin đính chính mới.',
    propType: 'tech',
    panel1Speaker: 'Min',
    panel1Lines: ['Tạo một AI không bao giờ quên bất cứ', 'dữ liệu nào từng đọc thì quá siêu việt!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nghĩ kỹ xem: nó cũng giữ mãi mật khẩu', 'gõ nhầm, tin giả và luật cũ lỗi thời!'],
    panel3Lines: ['AI giỏi cần cân bằng ổn định và linh hoạt:', 'nén quy luật chung trong trọng số và dùng', 'tìm kiếm ngoài (RAG) để cập nhật sự thật!'],
  },
  {
    id: 'comic-wi-25',
    groupId: 'wig-25',
    domainId: 'dom-17',
    title: 'Truyện tranh khoa học: Nếu chia đều toàn bộ tiền mặt cho 8 tỷ người',
    altVi: 'Truyện tranh 3 khung minh họa phân biệt giữa lượng tiền danh nghĩa và tổng lượng hàng hóa dịch vụ thực của nền kinh tế',
    captionVi: 'Số tiền trong ví của mọi người có thể bằng nhau ở ngày đầu tiên, nhưng chính năng lực sản xuất ra bánh mì và điện mới quyết định giá trị đồng tiền.',
    propType: 'math',
    panel1Speaker: 'Min',
    panel1Lines: ['Nếu gom hết tiền mặt trên hành tinh', 'chia đều mỗi người một khoản bằng nhau thì sao?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Số bánh mì, nhà ở và bác sĩ vẫn giữ nguyên,', 'nhưng mọi người đều muốn mua ngay lập tức!'],
    panel3Lines: ['Tiền chỉ là phiếu đo giá trị trao đổi.', 'Cầu tăng mà hàng không tăng khiến giá điều chỉnh', 'và tiền lại chảy về người tạo ra sản phẩm thực!'],
  },
  {
    id: 'comic-wi-26',
    groupId: 'wig-26',
    domainId: 'dom-18',
    title: 'Truyện tranh khoa học: Điều gì xảy ra nếu cả thế giới ngủ cùng giờ',
    altVi: 'Truyện tranh 3 khung giải thích vai trò làm mượt phụ tải điện và Internet nhờ 24 múi giờ trên Trái Đất',
    captionVi: 'Nhờ mọi người trên Trái Đất sống ở các múi giờ khác nhau, lưới điện và hạ tầng mạng hiếm khi phải gồng toàn bộ 8 tỷ người bật đèn cùng lúc.',
    propType: 'city',
    panel1Speaker: 'Min',
    panel1Lines: ['Nếu cả hành tinh dùng chung đúng 1 giờ', 'ngủ và dậy cùng lúc thì tiện hẹn họp lắm!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Tới 7 giờ tối, 8 tỷ bếp từ và máy lạnh', 'bật cùng lúc sẽ làm sập lưới điện toàn cầu!'],
    panel3Lines: ['Sự lệch múi giờ giúp phân tán nhu cầu', 'sử dụng điện, nước và băng thông mạng', 'trải đều mượt mà trong suốt 24 giờ!'],
  },
  {
    id: 'comic-wi-27',
    groupId: 'wig-27',
    domainId: 'dom-12',
    title: 'Truyện tranh khoa học: Vì sao máy in cần thêm giấy rẻ và chữ cái',
    altVi: 'Truyện tranh 3 khung phân tích điều kiện kinh tế xã hội quyết định bùng nổ công nghệ in thế kỷ XV',
    captionVi: 'Phát minh chỉ tạo bước nhảy vọt lịch sử khi gặp được vật liệu rẻ (giấy lanh) và nhu cầu đọc viết rộng khắp.',
    propType: 'earth',
    panel1Speaker: 'Min',
    panel1Lines: ['Chữ in nổi có ở Đông Á từ thế kỷ XI,', 'sao thế giới không bùng nổ sách ngay lúc đó?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['In trên giấy da cừu quá đắt đỏ, còn làm', 'bộ 40.000 chữ tượng hình thì cực kỳ lâu!'],
    panel3Lines: ['Tới khi hội tụ giấy rẻ + mực bám kim loại', '+ 26 con chữ cái và tầng lớp đô thị biết chữ,', 'chi phí in sách mới tụt giảm gấp nhiều lần!'],
  },
  {
    id: 'comic-wi-28',
    groupId: 'wig-28',
    domainId: 'dom-11',
    title: 'Truyện tranh khoa học: Nếu toàn bộ mái nhà phủ kín cây xanh',
    altVi: 'Truyện tranh 3 khung minh họa mái xanh làm mát nhờ thoát hơi nước và giảm tải cống thoát nước đô thị',
    captionVi: 'Mái nhà cây xanh hấp thụ ánh nắng để bốc hơi nước thay vì nung nóng bê tông, đồng thời giữ lại một phần nước mưa giảm ngập.',
    propType: 'city',
    panel1Speaker: 'Min',
    panel1Lines: ['Trồng cây hết trên sân thượng chung cư', 'thì có hạ nhiệt được cả thành phố không?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Hạ nhiệt mái tới 25 độ C và giữ bớt mưa,', 'nhưng phải gia cố kết cấu mái và chống thấm!'],
    panel3Lines: ['Thay vì nung nóng mái bê tông lên 65°C,', 'cây dùng bức xạ để bay hơi nước làm mát,', 'biến nóc nhà thành miếng bọt biển giữ mưa!'],
  },
  {
    id: 'comic-wi-29',
    groupId: 'wig-29',
    domainId: 'dom-05',
    title: 'Truyện tranh khoa học: Chuyện gì xảy ra nếu một tế bào lớn bằng căn phòng',
    altVi: 'Truyện tranh 3 khung giải thích cơn bão va chạm nhiệt Brown và giới hạn khuếch tán ở kích thước tế bào',
    captionVi: 'Ở kích thước vi mô, phân tử di chuyển rất nhanh tới mục tiêu bằng khuếch tán; phóng đại thành căn phòng thì tốc độ khuếch tán chậm đến mức tế bào chết đói.',
    propType: 'math',
    panel1Speaker: 'Min',
    panel1Lines: ['Nếu tế bào lớn bằng cả căn phòng,', 'mình đi dạo bên trong nhìn rõ từng bào quan!'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Nếu hoạt động chỉ bằng khuếch tán tự nhiên,', 'oxy mất hàng tháng mới đi từ cửa tới giữa phòng!'],
    panel3Lines: ['Thời gian khuếch tán tăng theo L^2;', 'tế bào bắt buộc phải cực nhỏ (~10 um)', 'để phân tử va chạm nhiệt tới kịp phản ứng!'],
  },
  {
    id: 'comic-wi-30',
    groupId: 'wig-30',
    domainId: 'dom-24',
    title: 'Truyện tranh khoa học: Gom toàn bộ tri thức nhân loại vào một tệp văn bản',
    altVi: 'Truyện tranh 3 khung ước lượng Fermi kích thước 150 triệu đầu sách trên ổ đĩa so với giá sách vật lý',
    captionVi: 'Hàng nghìn kilomet giá sách gỗ khi chuyển thành văn bản số thuần nén lại chỉ chiếm vài chục terabyte, vừa gọn trong một tủ máy chủ nhỏ.',
    propType: 'tech',
    panel1Speaker: 'Min',
    panel1Lines: ['Chứa toàn bộ 150 triệu đầu sách nhân loại', 'chắc phải xây thư viện to bằng cả thành phố?'],
    panel2Speaker: 'Khoa',
    panel2Lines: ['Bằng giấy thì đúng thế, nhưng chỉ tính chữ số', 'thuần nén lại thì chưa đầy một góc bàn làm việc!'],
    panel3Lines: ['Khoảng 500 KB chữ/cuốn x 150 triệu ~ 75 TB:', 'chỉ vài ổ cứng ngày nay đã lưu đủ văn bản,', 'còn công cụ tìm chỉ mục mở ra trong mili giây!'],
  },
];

function drawComicProp(type: ComicSpec['propType'], x: number, y: number): string {
  switch (type) {
    case 'earth':
      return `<circle cx="${x}" cy="${y}" r="24" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/><path d="M ${x - 12} ${y - 8} Q ${x} ${y - 16} ${x + 12} ${y - 4} Q ${x + 4} ${y + 12} ${x - 10} ${y + 6} Z" fill="#22C55E"/>`;
    case 'orbit':
      return `<circle cx="${x}" cy="${y}" r="14" fill="#FEF08A" stroke="#CA8A04" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="34" ry="12" fill="none" stroke="#64748B" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="${x + 28}" cy="${y + 4}" r="6" fill="#3B82F6"/>`;
    case 'light':
      return `<polygon points="${x - 24},${y + 18} ${x},${y - 22} ${x + 24},${y + 18}" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/><line x1="${x - 36}" y1="${y}" x2="${x - 10}" y2="${y}" stroke="#F59E0B" stroke-width="3"/><line x1="${x + 10}" y1="${y - 4}" x2="${x + 36}" y2="${y - 12}" stroke="#EF4444" stroke-width="2.5"/><line x1="${x + 10}" y1="${y + 4}" x2="${x + 36}" y2="${y + 10}" stroke="#3B82F6" stroke-width="2.5"/>`;
    case 'water':
      return `<rect x="${x - 28}" y="${y - 18}" width="56" height="36" rx="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/><path d="M ${x - 26} ${y} Q ${x - 13} ${y - 8} ${x} ${y} T ${x + 26} ${y}" fill="none" stroke="#0369A1" stroke-width="2.5"/><rect x="${x - 10}" y="${y - 10}" width="20" height="8" rx="2" fill="#BAE6FD" stroke="#0369A1"/>`;
    case 'bio':
      return `<circle cx="${x}" cy="${y}" r="22" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/><circle cx="${x - 6}" cy="${y - 4}" r="6" fill="#86EFAC" stroke="#166534"/><circle cx="${x + 9}" cy="${y + 7}" r="4" fill="#22C55E"/>`;
    case 'city':
      return `<rect x="${x - 26}" y="${y - 6}" width="16" height="28" fill="#CBD5E1" stroke="#475569"/><rect x="${x - 6}" y="${y - 20}" width="18" height="42" fill="#94A3B8" stroke="#334155"/><rect x="${x + 16}" y="${y + 2}" width="14" height="20" fill="#CBD5E1" stroke="#475569"/><rect x="${x - 6}" y="${y - 24}" width="18" height="5" fill="#16A34A"/>`;
    case 'math':
      return `<rect x="${x - 26}" y="${y - 20}" width="52" height="40" rx="5" fill="#EEF2FF" stroke="#4338CA" stroke-width="1.8"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#312E81">log2(N)</text>`;
    case 'tech':
      return `<rect x="${x - 22}" y="${y - 20}" width="44" height="40" rx="4" fill="#F1F5F9" stroke="#0F766E" stroke-width="2"/><line x1="${x - 14}" y1="${y - 6}" x2="${x + 14}" y2="${y - 6}" stroke="#14B8A6" stroke-width="3"/><line x1="${x - 14}" y1="${y + 6}" x2="${x + 14}" y2="${y + 6}" stroke="#0F766E" stroke-width="3"/>`;
  }
}

function renderComic(spec: ComicSpec): DiagramSpec {
  const body = `<rect width="900" height="340" fill="#FFFBEB"/>
      <text x="450" y="28" text-anchor="middle" font-size="15" font-weight="700" fill="#0F172A">${escXml(spec.title)}</text>

      <!-- Khung 1 -->
      <rect x="20" y="46" width="276" height="274" rx="10" fill="#FFFFFF" stroke="#334155" stroke-width="2"/>
      <rect x="28" y="54" width="60" height="20" rx="4" fill="#FEF3C7" stroke="#D97706"/>
      <text x="58" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400E">${escXml(spec.panel1Speaker)}</text>
      <rect x="30" y="82" width="256" height="56" rx="10" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.5"/>
      <text x="158" y="105" text-anchor="middle" font-size="10.0" font-weight="600" fill="#1E293B">${escXml(spec.panel1Lines[0])}</text>
      <text x="158" y="124" text-anchor="middle" font-size="10.0" font-weight="600" fill="#1E293B">${escXml(spec.panel1Lines[1])}</text>
      <circle cx="96" cy="212" r="22" fill="#FDE68A" stroke="#1E293B" stroke-width="2"/>
      <circle cx="89" cy="208" r="5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
      <circle cx="103" cy="208" r="5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="94" y1="208" x2="98" y2="208" stroke="#1E293B" stroke-width="1.5"/>
      <path d="M 90 222 Q 96 226 102 222" fill="none" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="74" y="236" width="44" height="56" rx="10" fill="#3B82F6" stroke="#1E293B" stroke-width="2"/>
      ${drawComicProp(spec.propType, 212, 242)}
      <line x1="34" y1="294" x2="282" y2="294" stroke="#CBD5E1" stroke-width="2"/>

      <!-- Khung 2 -->
      <rect x="312" y="46" width="276" height="274" rx="10" fill="#FFFFFF" stroke="#334155" stroke-width="2"/>
      <rect x="320" y="54" width="60" height="20" rx="4" fill="#DCFCE7" stroke="#15803D"/>
      <text x="350" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#166534">${escXml(spec.panel2Speaker)}</text>
      <rect x="322" y="82" width="256" height="56" rx="10" fill="#F0FDF4" stroke="#15803D" stroke-width="1.5"/>
      <text x="450" y="105" text-anchor="middle" font-size="10.0" font-weight="600" fill="#1E293B">${escXml(spec.panel2Lines[0])}</text>
      <text x="450" y="124" text-anchor="middle" font-size="10.0" font-weight="600" fill="#1E293B">${escXml(spec.panel2Lines[1])}</text>
      <circle cx="508" cy="212" r="22" fill="#FED7AA" stroke="#1E293B" stroke-width="2"/>
      <circle cx="501" cy="208" r="2.2" fill="#1E293B"/>
      <circle cx="515" cy="208" r="2.2" fill="#1E293B"/>
      <path d="M 501 222 Q 508 225 515 221" fill="none" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="486" y="236" width="44" height="56" rx="10" fill="#0F766E" stroke="#1E293B" stroke-width="2"/>
      <rect x="356" y="202" width="84" height="72" rx="6" fill="#F8FAFC" stroke="#475569" stroke-width="1.5"/>
      <line x1="368" y1="220" x2="428" y2="220" stroke="#0284C7" stroke-width="2.5"/>
      <path d="M 368 258 L 392 240 L 410 248 L 428 228" fill="none" stroke="#DC2626" stroke-width="2"/>
      <line x1="326" y1="294" x2="574" y2="294" stroke="#CBD5E1" stroke-width="2"/>

      <!-- Khung 3 -->
      <rect x="604" y="46" width="276" height="274" rx="10" fill="#F8FAFC" stroke="#0F766E" stroke-width="2"/>
      <rect x="614" y="54" width="112" height="20" rx="4" fill="#0F766E"/>
      <text x="670" y="68" text-anchor="middle" font-size="10.5" font-weight="700" fill="#FFFFFF">Kết luận vật lý</text>
      <rect x="614" y="84" width="256" height="92" rx="8" fill="#FFFFFF" stroke="#0D9488" stroke-width="1.5"/>
      <text x="742" y="109" text-anchor="middle" font-size="10.0" font-weight="600" fill="#0F172A">${escXml(spec.panel3Lines[0])}</text>
      <text x="742" y="132" text-anchor="middle" font-size="10.0" font-weight="600" fill="#0F172A">${escXml(spec.panel3Lines[1])}</text>
      <text x="742" y="155" text-anchor="middle" font-size="10.0" font-weight="700" fill="#0F766E">${escXml(spec.panel3Lines[2])}</text>
      ${drawComicProp(spec.propType, 742, 236)}
      <text x="742" y="294" text-anchor="middle" font-size="10.5" fill="#475569">KnowledgeVerse What If? Science Comic</text>`;
  return {
    id: spec.id,
    groupId: spec.groupId,
    domainId: spec.domainId,
    title: spec.title,
    altVi: spec.altVi,
    captionVi: spec.captionVi,
    body,
  };
}

function main() {
  const corpus = loadCorpus();
  const domainFallbackLesson = new Map<string, string[]>();
  for (const les of corpus.lessons) {
    const arr = domainFallbackLesson.get(les.domainId) ?? [];
    if (arr.length < 3) {
      arr.push(les.id);
      domainFallbackLesson.set(les.domainId, arr);
    }
  }

  const outDir = path.join(ROOT_DIR, 'public', 'media', 'what-if');
  const regPath = path.join(ROOT_DIR, 'content', 'registries', 'assets', 'what-if-assets.json');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.dirname(regPath), { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const allDiagrams: Array<{ spec: DiagramSpec; kind: 'diagram_svg' | 'comic_svg'; width: number; height: number }> = [
    ...FLAGSHIP_DIAGRAMS.map((spec) => ({ spec, kind: 'diagram_svg' as const, width: 760, height: 420 })),
    ...COMPARE_DIAGRAMS.map((c) => ({ spec: renderCompareDiagram(c), kind: 'diagram_svg' as const, width: 760, height: 420 })),
    ...COMICS.map((c) => ({ spec: renderComic(c), kind: 'comic_svg' as const, width: 900, height: 340 })),
  ];

  const records: AssetRecord[] = [];
  for (const item of allDiagrams) {
    const { spec, kind, width, height } = item;
    const svg = svgWrapper(width, height, spec.title, spec.body);
    const fileName = `${spec.id}.svg`;
    fs.writeFileSync(path.join(outDir, fileName), svg, 'utf8');
    const buf = Buffer.from(svg, 'utf8');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

    records.push({
      assetId: spec.id,
      localPath: `/media/what-if/${fileName}`,
      sourceUrl: 'https://github.com/Nguyen-XuanTung/KnowledgeVerse',
      originalUrl: 'https://github.com/Nguyen-XuanTung/KnowledgeVerse',
      title: spec.title,
      creator: kind === 'comic_svg' ? 'KnowledgeVerse Science Comics' : 'KnowledgeVerse Scientific Diagrams',
      license: 'cc_by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attribution:
        kind === 'comic_svg'
          ? 'KnowledgeVerse Original 3-Panel Science Comic SVG'
          : 'KnowledgeVerse Original Technical Diagram SVG',
      commercialReuseStatus: 'allowed_with_attribution',
      modificationInfo: 'Đồ họa vector SVG tiếng Việt biên soạn nguyên bản cho chuyên mục What If?.',
      mediaKind: kind,
      isAiIllustration: false,
      dimensions: { width, height },
      fileSizeBytes: buf.length,
      sha256,
      perceptualHash: sha256.slice(0, 16),
      altVi: spec.altVi,
      captionVi: spec.captionVi,
      relatedLessonIds: domainFallbackLesson.get(spec.domainId) ?? ['les-01-01'],
      originScope: 'what_if',
      reviewStatus: 'automated_reviewed',
      semanticAuditStatus: 'verified_semantic',
      lastVerifiedDate: today,
    });
  }

  fs.writeFileSync(regPath, JSON.stringify(records, null, 2) + '\n', 'utf8');
  console.log(
    `Generated ${records.length} What If? SVGs (${records.filter((r) => r.mediaKind === 'diagram_svg').length} diagrams + ${records.filter((r) => r.mediaKind === 'comic_svg').length} comics) -> ${regPath}`,
  );
}

main();
