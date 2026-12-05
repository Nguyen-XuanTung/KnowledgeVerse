export interface CalculationComputeResult {
  formattedResult: string;
  rangeNote: string;
  interpretation: string;
}

function formatSciVi(val: number): string {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 0.01 && abs < 1e5) {
    return Number(val.toPrecision(2)).toLocaleString('vi-VN');
  }
  const exp = Math.floor(Math.log10(abs));
  const mantissa = Number((val / 10 ** exp).toPrecision(2));
  return `${mantissa} x 10^(${exp})`;
}

export function evaluateWhatIfPreset(preset: string, inputs: Record<string, number>): CalculationComputeResult {
  switch (preset) {
    case 'crowd_jump_com': {
      const populationB = inputs.populationB ?? 8;
      const massKg = inputs.massKg ?? 60;
      const heightM = inputs.heightM ?? 0.3;
      const crowdMass = populationB * 1e9 * massKg;
      const earthMass = 5.972e24;
      const recoilM = (crowdMass / (crowdMass + earthMass)) * heightM;
      const protonDiamM = 1.7e-15;
      const potentialJ = crowdMass * 9.81 * heightM;
      return {
        formattedResult: `${formatSciVi(recoilM)} m (~${Number((recoilM / protonDiamM).toPrecision(2))} lần đường kính proton)`,
        rangeNote: `Khoảng ước lượng theo bậc độ lớn (sai số +/- 30%): ${formatSciVi(recoilM * 0.7)} đến ${formatSciVi(recoilM * 1.3)} m; thế năng cơ học tổng: ${formatSciVi(potentialJ)} J.`,
        interpretation:
          'Ngay cả khi gom toàn bộ dân số tại một điểm lý tưởng hóa, Trái Đất chỉ giật lùi cỡ một phần trăm kích thước nguyên tử hiđrô rồi quay lại vị trí khối tâm ban đầu khi đám đông tiếp đất.',
      };
    }

    case 'square_cube_scaling': {
      const scaleFactor = inputs.scaleFactor ?? 5.88; // e.g., 10m / 1.7m
      const massRatio = scaleFactor ** 3;
      const crossSectionRatio = scaleFactor ** 2;
      const stressRatio = scaleFactor;
      return {
        formattedResult: `Khối lượng gấp ${formatSciVi(massRatio)} lần | Áp lực lên xương gấp ${Number(stressRatio.toPrecision(2))} lần`,
        rangeNote: `Diện tích mặt cắt ngang chỉ tăng ${formatSciVi(crossSectionRatio)} lần trong khi trọng lượng tăng theo lập phương.`,
        interpretation:
          'Vì trọng lượng tăng theo L^3 còn tiết diện cơ và xương tăng theo L^2, ứng suất cơ học tăng tuyến tính theo L và nhanh chóng vượt ngưỡng chịu gãy của mô sinh học nếu không thay đổi cấu trúc.',
      };
    }

    case 'fermi_water_daily': {
      const populationB = inputs.populationB ?? 8.1;
      const litersPerDay = inputs.litersPerDay ?? 2.2;
      const totalLiters = populationB * 1e9 * litersPerDay;
      const olympicPools = totalLiters / 2_500_000;
      return {
        formattedResult: `${formatSciVi(totalLiters)} lít/ngày (~${formatSciVi(olympicPools)} bể bơi Olympic)`,
        rangeNote: `Khoảng tiêu thụ nước uống trực tiếp ước tính: ${formatSciVi(totalLiters * 0.7)} đến ${formatSciVi(totalLiters * 1.4)} lít/ngày (chưa gồm nước nông nghiệp và sinh hoạt).`,
        interpretation:
          'Khối lượng nước uống mỗi ngày của toàn nhân loại rất lớn theo thang con người, nhưng chỉ bằng phần rất nhỏ lưu lượng sông Amazon trong chưa tới hai phút.',
      };
    }

    case 'fermi_world_book': {
      const writersB = inputs.writersB ?? 8.1;
      const wordsPerLine = inputs.wordsPerLine ?? 12;
      const linesPerPage = inputs.linesPerPage ?? 38;
      const pagesPerVolume = inputs.pagesPerVolume ?? 400;
      const totalWords = writersB * 1e9;
      const totalPages = totalWords / (wordsPerLine * linesPerPage);
      const volumes = totalPages / pagesPerVolume;
      return {
        formattedResult: `~${formatSciVi(totalPages)} trang (~${formatSciVi(volumes)} tập sách dày ${pagesPerVolume} trang)`,
        rangeNote: `Phụ thuộc cỡ chữ và lề sách (+/- 25%): ${formatSciVi(volumes * 0.75)} đến ${formatSciVi(volumes * 1.25)} tập.`,
        interpretation:
          'Mỗi người góp đúng một từ vẫn tạo ra bộ sách đồ sộ tương đương cả trăm giá sách lớn, nhưng toàn bộ tệp văn bản thuần chỉ chiếm khoảng vài chục gigabyte lưu trữ số.',
      };
    }

    case 'tree_capillary_height': {
      const leafWaterPotentialMpa = inputs.leafWaterPotentialMpa ?? -1.5;
      const gravGradientMpaPerM = 0.00981;
      const safetyFraction = inputs.safetyFraction ?? 0.8;
      const maxHeightM = (Math.abs(leafWaterPotentialMpa) / gravGradientMpaPerM) * safetyFraction;
      return {
        formattedResult: `Giới hạn kéo cột nước ~${Math.round(maxHeightM)} m (khoảng ${Math.round(maxHeightM * 0.85)}-${Math.round(maxHeightM * 1.1)} m)`,
        rangeNote: `Dựa trên cột thủy tĩnh rho*g*h ~ 0,01 MPa/m và hệ số an toàn chống tắc mạch khí (embolism).`,
        interpretation:
          'Ngay cả với cơ chế thoát hơi nước ở áp suất âm, cây gỗ bị chặn quanh ngưỡng 115 đến 130 m trước khi cột nước trong mạch gỗ bị đứt liên kết do tạo bọt khí.',
      };
    }

    case 'orbital_period_mass': {
      const semiMajorAu = inputs.semiMajorAu ?? 1;
      const starMassSolar = inputs.starMassSolar ?? 1;
      const periodYears = Math.sqrt((semiMajorAu ** 3) / Math.max(0.1, starMassSolar));
      const days = periodYears * 365.25;
      return {
        formattedResult: `Chu kỳ quỹ đạo ~${Number(periodYears.toPrecision(3))} năm (~${Math.round(days)} ngày Trái Đất)`,
        rangeNote: `Tính từ định luật Kepler thứ ba dạng mở rộng T^2 = a^3 / (M_sao / M_MatTroi).`,
        interpretation:
          'Khối lượng sao trung tâm quyết định lực hướng tâm; giảm khối lượng sao ở cùng bán kính quỹ đạo sẽ làm hành tinh quay chậm lại rõ rệt và nhận ít bức xạ hơn.',
      };
    }

    case 'relativistic_gamma': {
      const beta = Math.min(0.9999, Math.max(0.01, inputs.beta ?? 0.9));
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      const properHours = inputs.properHours ?? 1;
      const labHours = properHours * gamma;
      return {
        formattedResult: `Hệ số Lorentz gamma = ${Number(gamma.toPrecision(3))} | Đồng hồ đứng yên trôi ${Number(labHours.toPrecision(3))} giờ`,
        rangeNote: `Chuyển đổi chính xác trong thuyết tương đối hẹp: Delta t = gamma * Delta tau.`,
        interpretation:
          'Hiệu ứng giãn nở thời gian rất nhỏ ở vận tốc đời thường nhưng tăng bùng nổ khi vận tốc tiến sát ngưỡng ánh sáng.',
      };
    }

    case 'earth_rotation_centrifugal': {
      const dayHours = Math.max(1.5, inputs.dayHours ?? 24);
      const rEarth = 6_371_000;
      const omega = (2 * Math.PI) / (dayHours * 3600);
      const aCent = omega * omega * rEarth;
      const ratioPct = (aCent / 9.81) * 100;
      return {
        formattedResult: `Gia tốc ly tâm tại xích đạo: ${Number(aCent.toPrecision(2))} m/s^2 (~${Number(ratioPct.toPrecision(2))}% trọng lực)`,
        rangeNote: `Ở chu kỳ 24h hiện nay chỉ khoảng 0,35% trọng lực; nếu ngày rút ngắn dưới ~1,4 giờ, gia tốc ly tâm cân bằng lực hấp dẫn ở xích đạo.`,
        interpretation:
          'Quay nhanh hơn làm giảm nhẹ trọng lực biểu kiến ở vùng xích đạo, phình dải đại dương về xích đạo và tăng mạnh hiệu ứng Coriolis của gió bão.',
      };
    }

    default:
      return {
        formattedResult: 'Kết quả tính toán trong giới hạn mô hình đã chọn.',
        rangeNote: 'Sai số phụ thuộc độ chính xác thông số đầu vào.',
        interpretation: 'Hãy điều chỉnh các giả định để quan sát độ nhạy của mô hình.',
      };
  }
}
