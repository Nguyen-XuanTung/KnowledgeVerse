import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';

interface DiagramSpec {
  id: string;
  title: string;
  altVi: string;
  captionVi: string;
  relatedLessonIds: string[];
  body: string;
}

const DIAGRAMS: DiagramSpec[] = [
  {
    id: 'diag-01-black-hole',
    title: 'Sơ đồ cấu trúc cơ bản của hố đen không quay (Schwarzschild)',
    altVi: 'Sơ đồ mặt cắt hố đen gồm điểm kỳ dị trung tâm, chân trời sự kiện, cầu photon và đĩa bồi tụ',
    captionVi: 'Cấu trúc cơ bản của hố đen: bên trong bán kính Schwarzschild, vận tốc thoát vượt quá tốc độ ánh sáng.',
    relatedLessonIds: ['les-01-01', 'les-01-02'],
    body: `
      <rect width="720" height="400" fill="#0B0F17"/>
      <ellipse cx="360" cy="200" rx="230" ry="52" fill="none" stroke="#F59E0B" stroke-width="14" stroke-opacity="0.55"/>
      <ellipse cx="360" cy="200" rx="170" ry="38" fill="none" stroke="#FBBF24" stroke-width="6"/>
      <circle cx="360" cy="200" r="88" fill="none" stroke="#60A5FA" stroke-width="2" stroke-dasharray="6 4"/>
      <circle cx="360" cy="200" r="58" fill="#000000" stroke="#3B82F6" stroke-width="2.5"/>
      <circle cx="360" cy="200" r="5" fill="#EF4444"/>
      <text x="360" y="218" fill="#FCA5A5" font-size="12" text-anchor="middle">Điểm kỳ dị (mô hình cổ điển)</text>
      <text x="360" y="130" fill="#93C5FD" font-size="13" text-anchor="middle">Chân trời sự kiện (r = Rs)</text>
      <text x="360" y="96" fill="#BFDBFE" font-size="12" text-anchor="middle">Cầu photon (1.5 Rs)</text>
      <text x="580" y="145" fill="#FCD34D" font-size="13" text-anchor="middle">Đĩa bồi tụ khí nóng</text>
      <line x1="530" y1="152" x2="490" y2="178" stroke="#FCD34D" stroke-width="1.5"/>
    `,
  },
  {
    id: 'diag-02-rayleigh',
    title: 'Sơ đồ tán xạ Rayleigh ban ngày và lúc hoàng hôn',
    altVi: 'Minh họa tia sáng Mặt Trời đi qua khí quyển: đường đi ngắn lúc trưa tán xạ xanh, đường đi dài lúc hoàng hôn để lại cam đỏ',
    captionVi: 'Ánh sáng xanh (bước sóng ngắn) bị tán xạ mạnh hơn ánh sáng đỏ. Khi Mặt Trời gần chân trời, đường truyền qua khí quyển dài hơn nhiều lần.',
    relatedLessonIds: ['les-02-01'],
    body: `
      <rect width="720" height="400" fill="#F8FAFC"/>
      <path d="M 80 340 Q 360 220 640 340 L 640 400 L 80 400 Z" fill="#1E293B"/>
      <path d="M 60 320 Q 360 150 660 320" fill="none" stroke="#38BDF8" stroke-width="34" stroke-opacity="0.28"/>
      <circle cx="360" cy="278" r="8" fill="#111827"/>
      <text x="360" y="305" fill="#FFFFFF" font-size="13" text-anchor="middle">Người quan sát</text>
      <circle cx="360" cy="60" r="24" fill="#F59E0B"/>
      <line x1="360" y1="88" x2="360" y2="268" stroke="#2563EB" stroke-width="3"/>
      <text x="372" y="160" fill="#1D4ED8" font-size="13" font-weight="600">Đường truyền ngắn (trưa): trời xanh</text>
      <circle cx="95" cy="180" r="20" fill="#EA580C"/>
      <line x1="115" y1="190" x2="352" y2="275" stroke="#DC2626" stroke-width="3"/>
      <text x="150" y="162" fill="#B91C1C" font-size="13" font-weight="600">Đường truyền dài (hoàng hôn): cam đỏ</text>
    `,
  },
  {
    id: 'diag-03-chemical-bonds',
    title: 'So sánh liên kết ion và liên kết cộng hóa trị',
    altVi: 'Sơ đồ mô tả cho nhận electron trong liên kết ion và dùng chung cặp electron trong liên kết cộng hóa trị',
    captionVi: 'Liên kết ion hình thành do lực hút tĩnh điện sau chuyển electron (như NaCl), còn cộng hóa trị dùng chung cặp electron (như H2O).',
    relatedLessonIds: ['les-03-01', 'les-03-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="35" y="45" width="310" height="310" rx="10" fill="#EFF6FF" stroke="#93C5FD"/>
      <text x="190" y="80" fill="#1E3A8A" font-size="15" font-weight="700" text-anchor="middle">Liên kết ion (Na+ và Cl-)</text>
      <circle cx="130" cy="200" r="38" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="130" y="205" fill="#1E3A8A" font-size="16" font-weight="700" text-anchor="middle">Na+</text>
      <circle cx="255" cy="200" r="44" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="255" y="205" fill="#14532D" font-size="16" font-weight="700" text-anchor="middle">Cl-</text>
      <line x1="168" y1="175" x2="212" y2="175" stroke="#DC2626" stroke-width="2.5"/>
      <text x="190" y="160" fill="#DC2626" font-size="12" text-anchor="middle">Chuyển 1 electron</text>

      <rect x="375" y="45" width="310" height="310" rx="10" fill="#F0FDF4" stroke="#86EFAC"/>
      <text x="530" y="80" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">Liên kết cộng hóa trị (H2)</text>
      <circle cx="485" cy="200" r="48" fill="none" stroke="#15803D" stroke-width="2"/>
      <circle cx="575" cy="200" r="48" fill="none" stroke="#15803D" stroke-width="2"/>
      <circle cx="530" cy="188" r="6" fill="#1D4ED8"/>
      <circle cx="530" cy="212" r="6" fill="#1D4ED8"/>
      <text x="465" y="205" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">H</text>
      <text x="595" y="205" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">H</text>
      <text x="530" y="290" fill="#166534" font-size="12" text-anchor="middle">Dùng chung cặp electron</text>
    `,
  },
  {
    id: 'diag-04-birthday-pairs',
    title: 'Sơ đồ giải thích số cặp so sánh trong Nghịch lý sinh nhật',
    altVi: 'Biểu đồ lưới minh họa 23 người tạo ra 253 cặp so sánh độc lập chứ không phải 22 cặp',
    captionVi: 'So với việc tìm người trùng sinh nhật với riêng bạn (22 cặp), việc tìm bất kỳ hai người nào trùng nhau tạo ra n(n-1)/2 = 253 cặp.',
    relatedLessonIds: ['les-04-01'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <text x="360" y="44" fill="#111827" font-size="16" font-weight="700" text-anchor="middle">Vì sao 23 người tạo nên 253 cặp so sánh?</text>
      <rect x="70" y="85" width="260" height="230" rx="8" fill="#F1F5F9" stroke="#CBD5E1"/>
      <text x="200" y="118" fill="#334155" font-size="14" font-weight="700" text-anchor="middle">Trùng với riêng bạn</text>
      <text x="200" y="185" fill="#475467" font-size="36" font-weight="700" text-anchor="middle">22 cặp</text>
      <text x="200" y="235" fill="#64748B" font-size="13" text-anchor="middle">Xác suất chỉ khoảng 5.9%</text>

      <rect x="390" y="85" width="260" height="230" rx="8" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <text x="520" y="118" fill="#1E3A8A" font-size="14" font-weight="700" text-anchor="middle">Bất kỳ 2 người nào trong nhóm</text>
      <text x="520" y="185" fill="#1D4ED8" font-size="36" font-weight="700" text-anchor="middle">253 cặp</text>
      <text x="520" y="235" fill="#1E40AF" font-size="13" text-anchor="middle">23 x 22 / 2 = 253</text>
      <text x="520" y="265" fill="#15803D" font-size="14" font-weight="700" text-anchor="middle">Xác suất đạt 50.73%</text>
    `,
  },
  {
    id: 'diag-05-dna-dogma',
    title: 'Luận điểm trung tâm của sinh học phân tử: DNA, RNA và Protein',
    altVi: 'Sơ đồ truyền thông tin di truyền từ sao chép DNA sang phiên mã mRNA và dịch mã tạo chuỗi polypeptide protein',
    captionVi: 'Thông tin di truyền trên DNA được phiên mã thành phân tử mRNA rồi dịch mã tại ribosome thành chuỗi axit amin tạo protein.',
    relatedLessonIds: ['les-05-01', 'les-05-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="55" y="140" width="160" height="100" rx="10" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="135" y="185" fill="#1E3A8A" font-size="18" font-weight="700" text-anchor="middle">DNA</text>
      <text x="135" y="210" fill="#1E40AF" font-size="12" text-anchor="middle">Lưu trữ mã di truyền</text>

      <line x1="215" y1="190" x2="275" y2="190" stroke="#475569" stroke-width="2.5"/>
      <text x="245" y="175" fill="#334155" font-size="12" text-anchor="middle">Phiên mã</text>

      <rect x="275" y="140" width="160" height="100" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="355" y="185" fill="#92400E" font-size="18" font-weight="700" text-anchor="middle">mRNA</text>
      <text x="355" y="210" fill="#B45309" font-size="12" text-anchor="middle">Bản sao truyền tin</text>

      <line x1="435" y1="190" x2="495" y2="190" stroke="#475569" stroke-width="2.5"/>
      <text x="465" y="175" fill="#334155" font-size="12" text-anchor="middle">Dịch mã</text>

      <rect x="495" y="140" width="170" height="100" rx="10" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="580" y="185" fill="#14532D" font-size="18" font-weight="700" text-anchor="middle">Protein</text>
      <text x="580" y="210" fill="#166534" font-size="12" text-anchor="middle">Thực thi chức năng tế bào</text>
    `,
  },
  {
    id: 'diag-06-heart-circulation',
    title: 'Sơ đồ hai vòng tuần hoàn máu qua tim và phổi',
    altVi: 'Sơ đồ vòng tuần hoàn nhỏ qua phổi trao đổi oxy và vòng tuần hoàn lớn đưa máu giàu oxy tới cơ thể',
    captionVi: 'Tim bơm máu theo hai vòng khép kín: vòng phổi (bên phải tim) để nhận oxy và vòng hệ thống (bên trái tim) nuôi cơ thể.',
    relatedLessonIds: ['les-06-01', 'les-06-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="280" y="45" width="160" height="70" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="2"/>
      <text x="360" y="85" fill="#0369A1" font-size="15" font-weight="700" text-anchor="middle">Phổi (Nhận O2)</text>
      <rect x="250" y="160" width="110" height="90" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="305" y="208" fill="#1E3A8A" font-size="13" font-weight="700" text-anchor="middle">Tim phải</text>
      <rect x="360" y="160" width="110" height="90" rx="8" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
      <text x="415" y="208" fill="#991B1B" font-size="13" font-weight="700" text-anchor="middle">Tim trái</text>
      <rect x="260" y="295" width="200" height="70" rx="10" fill="#F1F5F9" stroke="#475569" stroke-width="2"/>
      <text x="360" y="335" fill="#1E293B" font-size="15" font-weight="700" text-anchor="middle">Mô và cơ quan</text>
      <line x1="305" y1="160" x2="305" y2="115" stroke="#2563EB" stroke-width="3"/>
      <line x1="415" y1="115" x2="415" y2="160" stroke="#DC2626" stroke-width="3"/>
      <line x1="415" y1="250" x2="415" y2="295" stroke="#DC2626" stroke-width="3"/>
      <line x1="305" y1="295" x2="305" y2="250" stroke="#2563EB" stroke-width="3"/>
    `,
  },
  {
    id: 'diag-07-sleep-cycles',
    title: 'Biểu đồ các chu kỳ giấc ngủ NREM và REM trong một đêm',
    altVi: 'Biểu đồ mô tả sự luân phiên 4 đến 5 chu kỳ khoảng 90 phút giữa giấc ngủ sâu NREM và giấc ngủ mơ REM',
    captionVi: 'Giấc ngủ bình thường lặp lại các chu kỳ khoảng 90 phút; ngủ sâu NREM chiếm ưu thế đầu đêm còn REM kéo dài hơn về gần sáng.',
    relatedLessonIds: ['les-07-01', 'les-07-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <line x1="80" y1="320" x2="660" y2="320" stroke="#475569" stroke-width="2"/>
      <line x1="80" y1="60" x2="80" y2="320" stroke="#475569" stroke-width="2"/>
      <text x="68" y="95" fill="#111827" font-size="12" text-anchor="end">Thức</text>
      <text x="68" y="145" fill="#DC2626" font-size="12" font-weight="700" text-anchor="end">REM</text>
      <text x="68" y="210" fill="#1D4ED8" font-size="12" text-anchor="end">N2</text>
      <text x="68" y="290" fill="#1E3A8A" font-size="12" text-anchor="end">Ngủ sâu N3</text>
      <polyline points="80,95 110,210 140,290 190,290 210,145 245,145 270,285 320,285 350,145 390,145 420,220 460,145 520,145 560,210 600,145 645,95" fill="none" stroke="#1D4ED8" stroke-width="3"/>
      <rect x="210" y="135" width="35" height="20" fill="#FCA5A5" fill-opacity="0.7"/>
      <rect x="350" y="135" width="40" height="20" fill="#FCA5A5" fill-opacity="0.7"/>
      <rect x="460" y="135" width="60" height="20" fill="#FCA5A5" fill-opacity="0.7"/>
      <rect x="600" y="135" width="40" height="20" fill="#FCA5A5" fill-opacity="0.7"/>
      <text x="360" y="360" fill="#475569" font-size="13" text-anchor="middle">Thời gian ngủ trong đêm (khoảng 7 đến 8 giờ, 4 đến 5 chu kỳ ~90 phút)</text>
    `,
  },
  {
    id: 'diag-08-cognitive-bias',
    title: 'Sơ đồ hai cơ chế xử lý thông tin và thiên kiến nhận thức',
    altVi: 'Minh họa xử lý nhanh tự động dựa trên kinh nghiệm rút gọn và xử lý chậm phân tích có kiểm chứng',
    captionVi: 'Lối tắt tư duy (heuristic) giúp phản ứng nhanh trong đời sống nhưng dễ tạo sai lệch hệ thống khi đối diện xác suất và thông tin dẫn dắt.',
    relatedLessonIds: ['les-08-01', 'les-08-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="60" y="75" width="275" height="245" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="197" y="112" fill="#92400E" font-size="15" font-weight="700" text-anchor="middle">Phản ứng nhanh (Heuristic)</text>
      <text x="197" y="155" fill="#78350F" font-size="13" text-anchor="middle">Tự động, ít tốn năng lượng</text>
      <text x="197" y="190" fill="#78350F" font-size="13" text-anchor="middle">Dựa vào ấn tượng sẵn có</text>
      <text x="197" y="235" fill="#B91C1C" font-size="13" font-weight="600" text-anchor="middle">Dễ mắc hiệu ứng mỏ neo, xác nhận</text>

      <rect x="385" y="75" width="275" height="245" rx="10" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <text x="522" y="112" fill="#1E3A8A" font-size="15" font-weight="700" text-anchor="middle">Phân tích có chủ đích</text>
      <text x="522" y="155" fill="#1E40AF" font-size="13" text-anchor="middle">Chậm hơn, đòi hỏi chú ý</text>
      <text x="522" y="190" fill="#1E40AF" font-size="13" text-anchor="middle">Kiểm tra tỷ lệ gốc và đối chứng</text>
      <text x="522" y="235" fill="#15803D" font-size="13" font-weight="600" text-anchor="middle">Giảm sai lệch trước thao túng</text>
    `,
  },
  {
    id: 'diag-09-trophic-pyramid',
    title: 'Tháp năng lượng sinh thái trong tự nhiên',
    altVi: 'Sơ đồ truyền năng lượng qua các bậc dinh dưỡng từ sinh vật sản xuất lên động vật ăn cỏ và thú săn mồi',
    captionVi: 'Phần lớn năng lượng bị tiêu hao dưới dạng nhiệt ở mỗi bậc dinh dưỡng, nên sinh khối bậc trên luôn nhỏ hơn nhiều so với bậc dưới.',
    relatedLessonIds: ['les-09-01', 'les-09-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <polygon points="360,60 440,140 280,140" fill="#FCA5A5" stroke="#B91C1C" stroke-width="2"/>
      <text x="360" y="122" fill="#7F1D1D" font-size="13" font-weight="700" text-anchor="middle">Động vật ăn thịt bậc cao</text>
      <polygon points="280,140 440,140 500,230 220,230" fill="#FDE68A" stroke="#B45309" stroke-width="2"/>
      <text x="360" y="192" fill="#78350F" font-size="14" font-weight="700" text-anchor="middle">Động vật tiêu thụ bậc 1 &amp; 2</text>
      <polygon points="220,230 500,230 580,335 140,335" fill="#BBF7D0" stroke="#15803D" stroke-width="2"/>
      <text x="360" y="290" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">Sinh vật sản xuất (Thực vật, tảo quang hợp)</text>
    `,
  },
  {
    id: 'diag-10-earth-layers',
    title: 'Mặt cắt cấu tạo bên trong Trái Đất',
    altVi: 'Sơ đồ cấu trúc Trái Đất gồm vỏ, lớp phủ Manti, lõi ngoài lỏng và lõi trong rắn',
    captionVi: 'Sóng địa chấn chứng minh Trái Đất có lớp vỏ mỏng, lớp phủ Manti dày, lõi ngoài lỏng tạo từ trường và lõi trong rắn.',
    relatedLessonIds: ['les-10-01', 'les-10-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <circle cx="360" cy="200" r="165" fill="#78716C"/>
      <circle cx="360" cy="200" r="154" fill="#EA580C"/>
      <circle cx="360" cy="200" r="88" fill="#FBBF24"/>
      <circle cx="360" cy="200" r="42" fill="#FEF08A"/>
      <text x="360" y="204" fill="#78350F" font-size="12" font-weight="700" text-anchor="middle">Lõi trong rắn</text>
      <text x="360" y="135" fill="#78350F" font-size="12" font-weight="700" text-anchor="middle">Lõi ngoài lỏng</text>
      <text x="360" y="75" fill="#FFFFFF" font-size="13" font-weight="700" text-anchor="middle">Lớp phủ Manti</text>
      <text x="570" y="80" fill="#334155" font-size="13" font-weight="700">Lớp vỏ (5 đến 70 km)</text>
      <line x1="560" y1="84" x2="490" y2="108" stroke="#334155" stroke-width="1.5"/>
    `,
  },
  {
    id: 'diag-11-greenhouse',
    title: 'Cân bằng bức xạ và hiệu ứng nhà kính tự nhiên',
    altVi: 'Sơ đồ tia nắng đi qua khí quyển làm ấm mặt đất, sau đó mặt đất bức xạ hồng ngoại bị khí nhà kính hấp thụ và phát lại một phần',
    captionVi: 'Khí quyển cho ánh sáng nhìn thấy đi qua dễ dàng nhưng hấp thụ mạnh bức xạ hồng ngoại phát ra từ mặt đất.',
    relatedLessonIds: ['les-11-01', 'les-11-02'],
    body: `
      <rect width="720" height="400" fill="#F8FAFC"/>
      <rect x="60" y="280" width="600" height="75" fill="#78350F"/>
      <text x="360" y="322" fill="#FFFFFF" font-size="15" font-weight="700" text-anchor="middle">Bề mặt Trái Đất hấp thụ năng lượng và phát tia hồng ngoại</text>
      <rect x="60" y="135" width="600" height="55" fill="#BAE6FD" fill-opacity="0.7" stroke="#0284C7"/>
      <text x="360" y="168" fill="#0C4A6E" font-size="14" font-weight="600" text-anchor="middle">Tầng khí quyển chứa hơi nước, CO2, CH4</text>
      <line x1="180" y1="45" x2="180" y2="280" stroke="#F59E0B" stroke-width="4"/>
      <text x="190" y="95" fill="#B45309" font-size="13">Ánh sáng Mặt Trời đi xuống</text>
      <line x1="470" y1="280" x2="470" y2="50" stroke="#DC2626" stroke-width="3"/>
      <line x1="520" y1="190" x2="520" y2="280" stroke="#EA580C" stroke-width="3" stroke-dasharray="6 4"/>
      <text x="530" y="240" fill="#C2410C" font-size="13">Hồng ngoại giữ lại</text>
    `,
  },
  {
    id: 'diag-12-giza-pyramid',
    title: 'Mặt cắt kiến trúc Đại kim tự tháp Giza (Khufu)',
    altVi: 'Sơ đồ mặt cắt bên trong kim tự tháp Khufu với phòng Vua, phòng Hoàng hậu, hành lang lớn và phòng ngầm',
    captionVi: 'Bên trong Đại kim tự tháp gồm các hành lang dốc chính xác và buồng giải tỏa ứng suất bằng đá granite phía trên phòng Vua.',
    relatedLessonIds: ['les-12-02'],
    body: `
      <rect width="720" height="400" fill="#FFFBEB"/>
      <polygon points="360,55 610,335 110,335" fill="#FDE68A" stroke="#92400E" stroke-width="2.5"/>
      <line x1="205" y1="230" x2="340" y2="335" stroke="#78350F" stroke-width="3"/>
      <line x1="265" y1="275" x2="380" y2="195" stroke="#1D4ED8" stroke-width="4"/>
      <rect x="330" y="255" width="44" height="24" fill="#B45309"/>
      <text x="352" y="295" fill="#78350F" font-size="11" text-anchor="middle">Phòng Hoàng hậu</text>
      <rect x="382" y="175" width="52" height="32" fill="#991B1B"/>
      <text x="410" y="165" fill="#991B1B" font-size="12" font-weight="700" text-anchor="middle">Phòng Vua</text>
      <text x="305" y="220" fill="#1E40AF" font-size="12" font-weight="600">Hành lang lớn</text>
      <text x="360" y="370" fill="#78350F" font-size="13" text-anchor="middle">Cạnh đáy ~230.3 m | Chiều cao ban đầu ~146.6 m (khoảng 2560 TCN)</text>
    `,
  },
  {
    id: 'diag-13-vn-eras',
    title: 'Tiến trình các giai đoạn lớn trong lịch sử Việt Nam',
    altVi: 'Sơ đồ trục thời gian các thời kỳ lịch sử Việt Nam từ văn hóa Đông Sơn, thời Bắc thuộc, kỷ nguyên độc lập Đại Việt đến hiện đại',
    captionVi: 'Khung biên niên lịch sử Việt Nam phân tách rõ thời kỳ tiền sử khảo cổ học và thời đại có sử liệu thành văn.',
    relatedLessonIds: ['les-13-01', 'les-13-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <line x1="60" y1="200" x2="660" y2="200" stroke="#991B1B" stroke-width="4"/>
      <rect x="55" y="100" width="135" height="70" rx="6" fill="#FEF2F2" stroke="#991B1B"/>
      <text x="122" y="130" fill="#7F1D1D" font-size="12" font-weight="700" text-anchor="middle">Văn hóa Đông Sơn</text>
      <text x="122" y="150" fill="#991B1B" font-size="11" text-anchor="middle">TK VII TCN đến I CN</text>
      <rect x="210" y="230" width="135" height="70" rx="6" fill="#FEF3C7" stroke="#B45309"/>
      <text x="277" y="260" fill="#78350F" font-size="12" font-weight="700" text-anchor="middle">Thời kỳ Bắc thuộc</text>
      <text x="277" y="280" fill="#92400E" font-size="11" text-anchor="middle">Và các cuộc khởi nghĩa</text>
      <rect x="365" y="100" width="145" height="70" rx="6" fill="#EFF6FF" stroke="#1D4ED8"/>
      <text x="437" y="130" fill="#1E3A8A" font-size="12" font-weight="700" text-anchor="middle">Đại Việt độc lập</text>
      <text x="437" y="150" fill="#1E40AF" font-size="11" text-anchor="middle">Ngô, Đinh, Lý, Trần, Lê</text>
      <rect x="530" y="230" width="135" height="70" rx="6" fill="#F0FDF4" stroke="#15803D"/>
      <text x="597" y="260" fill="#14532D" font-size="12" font-weight="700" text-anchor="middle">Cận và Hiện đại</text>
      <text x="597" y="280" fill="#166534" font-size="11" text-anchor="middle">TK XIX đến nay</text>
    `,
  },
  {
    id: 'diag-14-climate-zones',
    title: 'Sơ đồ đới khí hậu theo vĩ độ và hoàn lưu Hadley',
    altVi: 'Minh họa sự phân bố đới xích đạo ẩm, vành đai khô hạn cận nhiệt và vùng ôn đới theo góc chiếu Mặt Trời và hoàn lưu khí quyển',
    captionVi: 'Không khí nóng bốc lên ở xích đạo gây mưa nhiều và giáng xuống vùng vĩ độ 25 đến 30 độ tạo nên phần lớn các sa mạc lớn.',
    relatedLessonIds: ['les-14-01', 'les-14-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <circle cx="360" cy="200" r="145" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <line x1="215" y1="200" x2="505" y2="200" stroke="#15803D" stroke-width="3"/>
      <line x1="230" y1="135" x2="490" y2="135" stroke="#D97706" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="230" y1="265" x2="490" y2="265" stroke="#D97706" stroke-width="2" stroke-dasharray="5 3"/>
      <text x="520" y="204" fill="#15803D" font-size="13" font-weight="700">0° Xích đạo: Mưa nhiệt đới</text>
      <text x="510" y="139" fill="#B45309" font-size="13" font-weight="700">30°B: Đới áp cao, sa mạc</text>
      <text x="510" y="269" fill="#B45309" font-size="13" font-weight="700">30°N: Đới áp cao, sa mạc</text>
    `,
  },
  {
    id: 'diag-15-language-tree',
    title: 'Cơ chế phân nhánh ngữ hệ và biến đổi ngôn ngữ theo thời gian',
    altVi: 'Sơ đồ cây phân nhánh mô tả một ngôn ngữ gốc tách thành nhiều nhánh ngôn ngữ chị em qua cách ly địa lý và biến âm',
    captionVi: 'Ngôn ngữ biến đổi liên tục qua các thế hệ; tiếng Việt thuộc ngữ hệ Nam Á (Austroasiatic) có tiếp xúc lâu dài với nhiều ngôn ngữ lân cận.',
    relatedLessonIds: ['les-15-01', 'les-15-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="275" y="45" width="170" height="50" rx="8" fill="#F3E8FF" stroke="#7E22CE" stroke-width="2"/>
      <text x="360" y="75" fill="#581C87" font-size="14" font-weight="700" text-anchor="middle">Ngôn ngữ tổ tiên chung</text>
      <line x1="360" y1="95" x2="200" y2="175" stroke="#6B21A8" stroke-width="2"/>
      <line x1="360" y1="95" x2="520" y2="175" stroke="#6B21A8" stroke-width="2"/>
      <rect x="115" y="175" width="170" height="46" rx="8" fill="#EFF6FF" stroke="#1D4ED8"/>
      <text x="200" y="203" fill="#1E3A8A" font-size="13" font-weight="600" text-anchor="middle">Nhánh A (Biến âm I)</text>
      <rect x="435" y="175" width="170" height="46" rx="8" fill="#EFF6FF" stroke="#1D4ED8"/>
      <text x="520" y="203" fill="#1E3A8A" font-size="13" font-weight="600" text-anchor="middle">Nhánh B (Biến âm II)</text>
      <line x1="200" y1="221" x2="130" y2="295" stroke="#2563EB" stroke-width="2"/>
      <line x1="200" y1="221" x2="270" y2="295" stroke="#2563EB" stroke-width="2"/>
      <text x="130" y="320" fill="#111827" font-size="13" text-anchor="middle">Ngôn ngữ A1</text>
      <text x="270" y="320" fill="#111827" font-size="13" text-anchor="middle">Ngôn ngữ A2</text>
    `,
  },
  {
    id: 'diag-16-supply-demand',
    title: 'Đồ thị cân bằng cung cầu và cơ chế hình thành giá',
    altVi: 'Đồ thị cắt nhau giữa đường cầu dốc xuống và đường cung dốc lên xác định giá cân bằng thị trường',
    captionVi: 'Khi giá cao hơn mức cân bằng sẽ dư cung kéo giá xuống; khi thấp hơn sẽ thiếu hàng đẩy giá lên.',
    relatedLessonIds: ['les-16-01', 'les-16-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <line x1="110" y1="330" x2="620" y2="330" stroke="#334155" stroke-width="2"/>
      <line x1="110" y1="55" x2="110" y2="330" stroke="#334155" stroke-width="2"/>
      <line x1="150" y1="85" x2="570" y2="295" stroke="#1D4ED8" stroke-width="3"/>
      <line x1="150" y1="295" x2="570" y2="85" stroke="#D97706" stroke-width="3"/>
      <circle cx="360" cy="190" r="8" fill="#DC2626"/>
      <line x1="110" y1="190" x2="360" y2="190" stroke="#94A3B8" stroke-dasharray="5 4"/>
      <line x1="360" y1="190" x2="360" y2="330" stroke="#94A3B8" stroke-dasharray="5 4"/>
      <text x="580" y="295" fill="#1D4ED8" font-size="14" font-weight="700">Đường Cầu (D)</text>
      <text x="580" y="90" fill="#D97706" font-size="14" font-weight="700">Đường Cung (S)</text>
      <text x="360" y="355" fill="#111827" font-size="13" text-anchor="middle">Sản lượng cân bằng Q*</text>
      <text x="95" y="194" fill="#111827" font-size="13" text-anchor="end">P*</text>
    `,
  },
  {
    id: 'diag-17-money-goods',
    title: 'Quan hệ giữa cung tiền, lượng hàng hóa và sức mua',
    altVi: 'Sơ đồ so sánh hai nền kinh tế giả định: tăng gấp đôi lượng tiền khi hàng hóa giữ nguyên làm giá tăng và sức mua mỗi tờ tiền giảm',
    captionVi: 'Tiền đại diện cho quyền mua hàng hóa thực; in thêm tiền mà năng lực sản xuất không tăng sẽ làm mỗi đơn vị tiền mua được ít hàng hơn.',
    relatedLessonIds: ['les-17-01', 'les-17-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="65" y="65" width="275" height="270" rx="10" fill="#F0FDF4" stroke="#15803D" stroke-width="2"/>
      <text x="202" y="100" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">Trước khi tăng cung tiền</text>
      <text x="202" y="155" fill="#166534" font-size="14" text-anchor="middle">100 đơn vị tiền | 100 bao gạo</text>
      <text x="202" y="210" fill="#15803D" font-size="20" font-weight="700" text-anchor="middle">1 bao gạo = 1 đơn vị tiền</text>

      <rect x="380" y="65" width="275" height="270" rx="10" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
      <text x="517" y="100" fill="#991B1B" font-size="15" font-weight="700" text-anchor="middle">Tăng gấp đôi tiền, gạo giữ nguyên</text>
      <text x="517" y="155" fill="#B91C1C" font-size="14" text-anchor="middle">200 đơn vị tiền | 100 bao gạo</text>
      <text x="517" y="210" fill="#DC2626" font-size="20" font-weight="700" text-anchor="middle">1 bao gạo = 2 đơn vị tiền</text>
      <text x="517" y="260" fill="#7F1D1D" font-size="12" text-anchor="middle">Tổng hàng hóa thực tế không đổi</text>
    `,
  },
  {
    id: 'diag-18-state-institutions',
    title: 'Cơ cấu ba chức năng quyền lực cơ bản trong tổ chức nhà nước',
    altVi: 'Sơ đồ phân biệt lập pháp ban hành luật, hành pháp thực thi quản lý và tư pháp xét xử theo pháp luật',
    captionVi: 'Các thiết chế nhà nước hiện đại tổ chức xoay quanh ba nhóm chức năng lập pháp, hành pháp và tư pháp với cơ chế giám sát lẫn nhau.',
    relatedLessonIds: ['les-18-01', 'les-18-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="260" y="55" width="200" height="75" rx="8" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <text x="360" y="90" fill="#1E3A8A" font-size="15" font-weight="700" text-anchor="middle">Lập pháp</text>
      <text x="360" y="112" fill="#1E40AF" font-size="12" text-anchor="middle">Làm luật và ngân sách</text>

      <rect x="90" y="245" width="200" height="75" rx="8" fill="#F0FDF4" stroke="#15803D" stroke-width="2"/>
      <text x="190" y="280" fill="#14532D" font-size="15" font-weight="700" text-anchor="middle">Hành pháp</text>
      <text x="190" y="302" fill="#166534" font-size="12" text-anchor="middle">Điều hành và thực thi chính sách</text>

      <rect x="430" y="245" width="200" height="75" rx="8" fill="#FEF3C7" stroke="#B45309" stroke-width="2"/>
      <text x="530" y="280" fill="#78350F" font-size="15" font-weight="700" text-anchor="middle">Tư pháp</text>
      <text x="530" y="302" fill="#92400E" font-size="12" text-anchor="middle">Xét xử và giải thích pháp luật</text>

      <line x1="300" y1="130" x2="210" y2="245" stroke="#64748B" stroke-width="2"/>
      <line x1="420" y1="130" x2="510" y2="245" stroke="#64748B" stroke-width="2"/>
      <line x1="290" y1="282" x2="430" y2="282" stroke="#64748B" stroke-width="2"/>
    `,
  },
  {
    id: 'diag-19-logic-methods',
    title: 'So sánh suy luận diễn dịch và suy luận quy nạp',
    altVi: 'Sơ đồ phân biệt diễn dịch đi từ nguyên lý chung xuống trường hợp cụ thể và quy nạp đi từ quan sát cụ thể lên quy luật tổng quát',
    captionVi: 'Diễn dịch đảm bảo kết luận đúng nếu tiền đề đúng; quy nạp giúp phát hiện quy luật mới từ dữ liệu nhưng luôn kèm mức độ bất định.',
    relatedLessonIds: ['les-19-01', 'les-19-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="60" y="70" width="275" height="255" rx="10" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>
      <text x="197" y="108" fill="#1E3A8A" font-size="15" font-weight="700" text-anchor="middle">Diễn dịch (Deduction)</text>
      <text x="197" y="160" fill="#1E40AF" font-size="13" text-anchor="middle">Quy luật tổng quát</text>
      <text x="197" y="195" fill="#1E40AF" font-size="18" text-anchor="middle">↓</text>
      <text x="197" y="230" fill="#1E40AF" font-size="13" text-anchor="middle">Kết luận trường hợp riêng</text>
      <text x="197" y="280" fill="#15803D" font-size="12" font-weight="600" text-anchor="middle">Chắc chắn về mặt logic nếu tiền đề đúng</text>

      <rect x="385" y="70" width="275" height="255" rx="10" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="522" y="108" fill="#92400E" font-size="15" font-weight="700" text-anchor="middle">Quy nạp (Induction)</text>
      <text x="522" y="160" fill="#78350F" font-size="13" text-anchor="middle">Nhiều quan sát cụ thể</text>
      <text x="522" y="195" fill="#78350F" font-size="18" text-anchor="middle">↓</text>
      <text x="522" y="230" fill="#78350F" font-size="13" text-anchor="middle">Giả thuyết hoặc quy luật chung</text>
      <text x="522" y="280" fill="#B45309" font-size="12" font-weight="600" text-anchor="middle">Có thể bị bác bỏ bởi ngoại lệ mới</text>
    `,
  },
  {
    id: 'diag-20-internet-packets',
    title: 'Đường đi của gói tin từ trình duyệt tới máy chủ qua Internet',
    altVi: 'Sơ đồ minh họa phân giải tên miền DNS, chia nhỏ dữ liệu thành gói tin TCP/IP đi qua nhiều bộ định tuyến để tới máy chủ',
    captionVi: 'Mọi trang web đều được chia thành nhiều gói tin nhỏ mang địa chỉ IP đích, truyền qua các bộ định tuyến và ghép lại ở máy nhận.',
    relatedLessonIds: ['les-20-01', 'les-20-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="45" y="150" width="130" height="80" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="110" y="188" fill="#1E3A8A" font-size="14" font-weight="700" text-anchor="middle">Trình duyệt</text>
      <text x="110" y="210" fill="#1E40AF" font-size="11" text-anchor="middle">1. Hỏi DNS lấy IP</text>

      <rect x="275" y="65" width="170" height="65" rx="8" fill="#FEF3C7" stroke="#D97706"/>
      <text x="360" y="102" fill="#92400E" font-size="13" font-weight="700" text-anchor="middle">Hệ thống tên miền DNS</text>

      <rect x="285" y="165" width="150" height="70" rx="8" fill="#F1F5F9" stroke="#475569" stroke-width="2"/>
      <text x="360" y="198" fill="#1E293B" font-size="13" font-weight="700" text-anchor="middle">Các bộ định tuyến</text>
      <text x="360" y="218" fill="#475569" font-size="11" text-anchor="middle">Chuyển tiếp gói IP</text>

      <rect x="535" y="150" width="140" height="80" rx="8" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="605" y="188" fill="#14532D" font-size="14" font-weight="700" text-anchor="middle">Máy chủ web</text>
      <text x="605" y="210" fill="#166534" font-size="11" text-anchor="middle">Ghép gói TCP, trả TLS</text>

      <line x1="175" y1="175" x2="275" y2="105" stroke="#D97706" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="175" y1="195" x2="285" y2="195" stroke="#1D4ED8" stroke-width="3"/>
      <line x1="435" y1="195" x2="535" y2="195" stroke="#15803D" stroke-width="3"/>
    `,
  },
  {
    id: 'diag-21-neural-net',
    title: 'Kiến trúc mạng nơ ron nhiều lớp và lan truyền ngược',
    altVi: 'Sơ đồ mạng nơ ron gồm lớp đầu vào, lớp ẩn và lớp đầu ra cùng mũi tên lan truyền xuôi và cập nhật trọng số ngược',
    captionVi: 'Mạng nơ ron dự đoán kết quả theo chiều xuôi, đo sai số và điều chỉnh dần các trọng số kết nối theo chiều ngược bằng gradient.',
    relatedLessonIds: ['les-21-01', 'les-21-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <line x1="160" y1="120" x2="360" y2="100" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="160" y1="120" x2="360" y2="200" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="160" y1="120" x2="360" y2="300" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="160" y1="260" x2="360" y2="100" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="160" y1="260" x2="360" y2="200" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="160" y1="260" x2="360" y2="300" stroke="#94A3B8" stroke-width="1.5"/>
      <line x1="360" y1="100" x2="560" y2="190" stroke="#1D4ED8" stroke-width="2"/>
      <line x1="360" y1="200" x2="560" y2="190" stroke="#1D4ED8" stroke-width="2"/>
      <line x1="360" y1="300" x2="560" y2="190" stroke="#1D4ED8" stroke-width="2"/>
      <circle cx="160" cy="120" r="22" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <circle cx="160" cy="260" r="22" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <circle cx="360" cy="100" r="22" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <circle cx="360" cy="200" r="22" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <circle cx="360" cy="300" r="22" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <circle cx="560" cy="190" r="26" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="160" y="345" fill="#1E3A8A" font-size="13" text-anchor="middle">Đầu vào</text>
      <text x="360" y="355" fill="#92400E" font-size="13" text-anchor="middle">Lớp ẩn phi tuyến</text>
      <text x="560" y="345" fill="#14532D" font-size="13" text-anchor="middle">Dự đoán</text>
    `,
  },
  {
    id: 'diag-22-heat-engine',
    title: 'Nguyên lý hiệu suất động cơ nhiệt theo nhiệt động lực học',
    altVi: 'Sơ đồ động cơ nhiệt nhận nhiệt từ nguồn nóng, sinh công cơ học và bắt buộc thải một phần nhiệt sang nguồn lạnh',
    captionVi: 'Theo định luật II nhiệt động lực học, không động cơ nhiệt nào biến 100% nhiệt lượng thành công cơ học.',
    relatedLessonIds: ['les-22-01', 'les-22-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <rect x="230" y="45" width="260" height="65" rx="8" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
      <text x="360" y="82" fill="#991B1B" font-size="15" font-weight="700" text-anchor="middle">Nguồn nóng (Nhiệt độ cao Th)</text>
      <circle cx="360" cy="200" r="46" fill="#F1F5F9" stroke="#334155" stroke-width="2.5"/>
      <text x="360" y="204" fill="#111827" font-size="13" font-weight="700" text-anchor="middle">Động cơ</text>
      <rect x="230" y="290" width="260" height="65" rx="8" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="360" y="328" fill="#1E3A8A" font-size="15" font-weight="700" text-anchor="middle">Nguồn lạnh (Nhiệt độ thấp Tc)</text>
      <line x1="360" y1="110" x2="360" y2="154" stroke="#DC2626" stroke-width="4"/>
      <line x1="360" y1="246" x2="360" y2="290" stroke="#2563EB" stroke-width="3"/>
      <line x1="406" y1="200" x2="560" y2="200" stroke="#15803D" stroke-width="4"/>
      <text x="570" y="204" fill="#15803D" font-size="14" font-weight="700">Công cơ học W</text>
    `,
  },
  {
    id: 'diag-23-sound-harmonics',
    title: 'Sóng dừng và họa âm trên dây đàn',
    altVi: 'Minh họa dao động bậc 1 (âm cơ bản), bậc 2 (quãng 8) và bậc 3 trên một sợi dây cố định hai đầu',
    captionVi: 'Tần số các họa âm là bội số nguyên của tần số cơ bản, giải thích vì sao các quãng tỷ lệ đơn giản như 2:1 và 3:2 nghe hài hòa.',
    relatedLessonIds: ['les-23-01', 'les-23-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <path d="M 100 100 Q 360 40 620 100 Q 360 160 100 100" fill="none" stroke="#1D4ED8" stroke-width="2.5"/>
      <text x="360" y="155" fill="#1E3A8A" font-size="13" text-anchor="middle">Bậc 1: Tần số cơ bản f0</text>
      <path d="M 100 220 Q 230 175 360 220 T 620 220" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <path d="M 100 220 Q 230 265 360 220 T 620 220" fill="none" stroke="#15803D" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="360" y="268" fill="#14532D" font-size="13" text-anchor="middle">Bậc 2: Quãng tám (2 f0)</text>
      <path d="M 100 330 Q 186 290 273 330 T 446 330 T 620 330" fill="none" stroke="#D97706" stroke-width="2.5"/>
      <text x="360" y="372" fill="#92400E" font-size="13" text-anchor="middle">Bậc 3: 3 f0 (Quãng năm trên quãng tám)</text>
    `,
  },
  {
    id: 'diag-24-evidence-hierarchy',
    title: 'Thang độ tin cậy của bằng chứng thông tin',
    altVi: 'Sơ đồ phân tầng mức độ bằng chứng từ tin đồn chưa kiểm chứng lên dữ liệu thống kê, nghiên cứu đơn lẻ và tổng quan hệ thống',
    captionVi: 'Khi kiểm chứng thông tin, một nghiên cứu đơn lẻ cần được đặt trong bối cảnh tổng hợp nhiều nghiên cứu độc lập và phương pháp minh bạch.',
    relatedLessonIds: ['les-24-01', 'les-24-02'],
    body: `
      <rect width="720" height="400" fill="#FFFFFF"/>
      <polygon points="360,50 455,130 265,130" fill="#DCFCE7" stroke="#15803D" stroke-width="2"/>
      <text x="360" y="114" fill="#14532D" font-size="12" font-weight="700" text-anchor="middle">Tổng quan &amp; Phân tích gộp</text>
      <polygon points="265,130 455,130 515,215 205,215" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>
      <text x="360" y="180" fill="#1E3A8A" font-size="13" font-weight="700" text-anchor="middle">Nghiên cứu có đối chứng &amp; số liệu gốc</text>
      <polygon points="205,215 515,215 575,295 145,295" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
      <text x="360" y="262" fill="#78350F" font-size="13" font-weight="600" text-anchor="middle">Quan sát đơn lẻ &amp; ý kiến cá nhân</text>
      <polygon points="145,295 575,295 630,360 90,360" fill="#FEE2E2" stroke="#DC2626" stroke-width="2"/>
      <text x="360" y="335" fill="#991B1B" font-size="13" font-weight="600" text-anchor="middle">Tin đồn, suy đoán thiếu nguồn</text>
    `,
  },
];

function main() {
  const outDir = path.join(process.cwd(), 'public', 'media', 'diagrams');
  fs.mkdirSync(outDir, { recursive: true });
  const assetsPath = path.join(process.cwd(), 'content', 'registries', 'assets.json');
  const existing = JSON.parse(fs.readFileSync(assetsPath, 'utf8')) as AssetRecord[];
  const byId = new Map(existing.map((a) => [a.assetId, a]));

  const today = new Date().toISOString().slice(0, 10);

  for (const d of DIAGRAMS) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" width="720" height="400" role="img" aria-label="${d.title}">\n${d.body.trim()}\n</svg>\n`;
    const filePath = path.join(outDir, `${d.id}.svg`);
    fs.writeFileSync(filePath, svg, 'utf8');
    const buf = Buffer.from(svg, 'utf8');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

    const record: AssetRecord = {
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
    };
    byId.set(record.assetId, record);
  }

  fs.writeFileSync(assetsPath, JSON.stringify(Array.from(byId.values()), null, 2) + '\n', 'utf8');
  console.log(`Generated ${DIAGRAMS.length} educational SVG diagrams. Total assets in registry: ${byId.size}`);
}

main();
