export interface CalculationComputeResult {
  formattedResult: string;
  rangeNote: string;
  interpretation: string;
}

export interface CrowdJumpRecoilResult {
  crowdMassKg: number;
  recoilM: number;
  protonDiameterRatio: number;
  bohrRadiusInvRatio: number;
  hydrogenDiameterInvRatio: number;
  potentialEnergyJ: number;
}

export const EARTH_MASS_KG = 5.972e24;
export const PROTON_DIAMETER_M = 1.7e-15;
export const BOHR_RADIUS_M = 5.29177e-11;
export const HYDROGEN_DIAMETER_M = 2 * BOHR_RADIUS_M;

export function computeCrowdJumpRecoil(
  populationB: number,
  massKg: number,
  heightM: number,
): CrowdJumpRecoilResult {
  const safePopB = Math.max(0, populationB);
  const safeMass = Math.max(0, massKg);
  const safeHeight = Math.max(0, heightM);
  const crowdMassKg = safePopB * 1e9 * safeMass;
  const recoilM = (crowdMassKg / (crowdMassKg + EARTH_MASS_KG)) * safeHeight;
  const protonDiameterRatio = recoilM / PROTON_DIAMETER_M;
  const bohrRadiusInvRatio = recoilM > 0 ? BOHR_RADIUS_M / recoilM : Infinity;
  const hydrogenDiameterInvRatio = recoilM > 0 ? HYDROGEN_DIAMETER_M / recoilM : Infinity;
  const potentialEnergyJ = crowdMassKg * 9.81 * safeHeight;
  return {
    crowdMassKg,
    recoilM,
    protonDiameterRatio,
    bohrRadiusInvRatio,
    hydrogenDiameterInvRatio,
    potentialEnergyJ,
  };
}

export function computeLorentzGamma(beta: number): number | null {
  if (!Number.isFinite(beta) || beta < 0 || beta >= 1) return null;
  if (beta === 0) return 1;
  return 1 / Math.sqrt(1 - beta * beta);
}

function formatSciVi(val: number): string {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 0.01 && abs < 1e5) {
    return Number(val.toPrecision(3)).toLocaleString('vi-VN');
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
      const { recoilM, protonDiameterRatio, bohrRadiusInvRatio, hydrogenDiameterInvRatio, potentialEnergyJ } =
        computeCrowdJumpRecoil(populationB, massKg, heightM);
      const lowSens = computeCrowdJumpRecoil(populationB, Math.max(10, massKg - 15), Math.max(0.05, heightM - 0.1)).recoilM;
      const highSens = computeCrowdJumpRecoil(populationB, massKg + 15, heightM + 0.15).recoilM;

      return {
        formattedResult: `${formatSciVi(recoilM)} m (~${Math.round(protonDiameterRatio).toLocaleString('vi-VN')} lần đường kính proton; nhỏ hơn đường kính nguyên tử hydro ~${Math.round(hydrogenDiameterInvRatio).toLocaleString('vi-VN')} lần)`,
        rangeNote: `Kịch bản độ nhạy minh họa (khi khối lượng trung bình từ ${Math.max(10, massKg - 15)} đến ${massKg + 15} kg và độ nhảy từ ${Math.max(0.05, heightM - 0.1).toFixed(2)} đến ${(heightM + 0.15).toFixed(2)} m): ${formatSciVi(lowSens)} đến ${formatSciVi(highSens)} m; tổng thế năng cơ học: ${formatSciVi(potentialEnergyJ)} J.`,
        interpretation:
          `Trong mô hình 1 chiều tập trung toàn bộ ${populationB} tỷ người tại một địa điểm, Trái Đất giật lùi khoảng ${Math.round(protonDiameterRatio)} lần đường kính proton (~1/${Math.round(bohrRadiusInvRatio).toLocaleString('vi-VN')} bán kính Bohr nguyên tử hydro) rồi tự trở về vị trí khối tâm cũ khi mọi người tiếp đất. Nếu mọi người đứng rải khắp bề mặt cầu Trái Đất, các xung lực đối xứng hướng tâm triệt tiêu gần như hoàn toàn.`,
      };
    }

    case 'square_cube_scaling': {
      const scaleFactor = Math.max(0.1, inputs.scaleFactor ?? 5.88);
      const massRatio = scaleFactor ** 3;
      const crossSectionRatio = scaleFactor ** 2;
      const stressRatio = scaleFactor;
      const humanHeightM = 1.7 * scaleFactor;
      const estMassKg = 62 * massRatio;
      return {
        formattedResult: `Chiều cao ~${humanHeightM.toFixed(1)} m | Khối lượng gấp ${formatSciVi(massRatio)} lần (~${formatSciVi(estMassKg)} kg) | Ứng suất gấp ${Number(stressRatio.toPrecision(3))} lần`,
        rangeNote: `Kịch bản độ nhạy hình học: tiết diện xương chỉ tăng ${formatSciVi(crossSectionRatio)} lần (L^2) trong khi thể tích và trọng lượng tăng ${formatSciVi(massRatio)} lần (L^3).`,
        interpretation:
          scaleFactor > 3
            ? `Ở hệ số phóng đại L = ${scaleFactor}, ứng suất cơ học tăng ${Number(stressRatio.toPrecision(3))} lần tiến sát hoặc vượt ngưỡng chịu gãy của mô xương giữ nguyên tỷ lệ.`
            : scaleFactor < 1
              ? `Khi thu nhỏ kích thước (L = ${scaleFactor}), ứng suất tương đối giảm chỉ còn ${Math.round(stressRatio * 100)}% nên cấu trúc nhỏ chịu va đập cơ học tốt hơn nhưng tỏa nhiệt nhanh hơn.`
              : `Ở hệ số L = ${scaleFactor}, khối lượng tăng nhanh gấp ${Number(scaleFactor.toPrecision(2))} lần tốc độ tăng tiết diện chịu lực.`,
      };
    }

    case 'fermi_water_daily': {
      const populationB = Math.max(0.1, inputs.populationB ?? 8.1);
      const litersPerDay = Math.max(0.1, inputs.litersPerDay ?? 2.2);
      const totalLiters = populationB * 1e9 * litersPerDay;
      const olympicPools = totalLiters / 2_500_000;
      const amazonSeconds = (totalLiters / 1000) / 209_000; // ~209,000 m^3/s Amazon mean discharge
      return {
        formattedResult: `${formatSciVi(totalLiters)} lít/ngày (~${formatSciVi(olympicPools)} bể bơi Olympic)`,
        rangeNote: `Kịch bản độ nhạy theo nhu cầu uống trực tiếp (${Math.max(0.5, litersPerDay - 0.7).toFixed(1)} đến ${(litersPerDay + 1.0).toFixed(1)} lít/người/ngày): ${formatSciVi(populationB * 1e9 * Math.max(0.5, litersPerDay - 0.7))} đến ${formatSciVi(populationB * 1e9 * (litersPerDay + 1.0))} lít/ngày (chưa gồm nước nông nghiệp).`,
        interpretation:
          `Với ${populationB} tỷ người uống ${litersPerDay} lít/ngày, tổng lượng nước tương đương ${formatSciVi(olympicPools)} bể bơi Olympic, chỉ bằng dòng chảy trung bình của sông Amazon trong khoảng ${Math.round(amazonSeconds)} giây.`,
      };
    }

    case 'fermi_world_book': {
      const writersB = Math.max(0.1, inputs.writersB ?? 8.1);
      const wordsPerLine = Math.max(1, inputs.wordsPerLine ?? 12);
      const linesPerPage = Math.max(1, inputs.linesPerPage ?? 38);
      const pagesPerVolume = Math.max(10, inputs.pagesPerVolume ?? 400);
      const totalWords = writersB * 1e9;
      const totalPages = totalWords / (wordsPerLine * linesPerPage);
      const volumes = totalPages / pagesPerVolume;
      const compactVol = totalPages / 600;
      const largeFontVol = totalPages / 250;
      return {
        formattedResult: `~${formatSciVi(totalPages)} trang (~${formatSciVi(volumes)} tập sách dày ${pagesPerVolume} trang)`,
        rangeNote: `Kịch bản độ nhạy mật độ in (từ khổ chữ thưa 250 trang đến nén 600 trang): khoảng ${formatSciVi(Math.min(compactVol, largeFontVol))} đến ${formatSciVi(Math.max(compactVol, largeFontVol))} tập cho ${writersB} tỷ từ.`,
        interpretation:
          `${writersB} tỷ người mỗi người góp một từ tạo thành bộ sách khoảng ${Math.round(volumes).toLocaleString('vi-VN')} tập dày ${pagesPerVolume} trang, trong khi dữ liệu văn bản UTF-8 thuần tương ứng chỉ cỡ vài chục gigabyte.`,
      };
    }

    case 'tree_capillary_height': {
      const leafWaterPotentialMpa = inputs.leafWaterPotentialMpa ?? -1.5;
      const gravGradientMpaPerM = 0.00981;
      const safetyFraction = Math.min(1, Math.max(0.1, inputs.safetyFraction ?? 0.8));
      const theoreticalNoSafety = Math.abs(leafWaterPotentialMpa) / gravGradientMpaPerM;
      const maxHeightM = theoreticalNoSafety * safetyFraction;
      return {
        formattedResult: `Giới hạn kéo cột nước ~${Math.round(maxHeightM)} m (trần thủy tĩnh thuần túy ${Math.round(theoreticalNoSafety)} m)`,
        rangeNote: `Kịch bản độ nhạy thủy lực: tính theo gradient cột nước ${gravGradientMpaPerM} MPa/m kết hợp hệ số an toàn chống tắc mạch khí ${(safetyFraction * 100).toFixed(0)}%.`,
        interpretation:
          maxHeightM < 80
            ? `Với thế năng nước ${leafWaterPotentialMpa} MPa và hệ số an toàn ${safetyFraction}, cây khó vượt quá ${Math.round(maxHeightM)} m trước nguy cơ sủi bọt tắc mạch xylem.`
            : `Ngay cả với áp suất âm ${leafWaterPotentialMpa} MPa trong lá, cột nước bị giới hạn quanh ${Math.round(maxHeightM)} m (so với ngưỡng sinh học ~115 đến 130 m của cây gỗ đỏ ngoài tự nhiên).`,
      };
    }

    case 'orbital_period_mass': {
      const semiMajorAu = Math.max(0.05, inputs.semiMajorAu ?? 1);
      const starMassSolar = Math.max(0.05, inputs.starMassSolar ?? 1);
      const periodYears = Math.sqrt((semiMajorAu ** 3) / starMassSolar);
      const days = periodYears * 365.25;
      return {
        formattedResult: `Chu kỳ quỹ đạo ~${Number(periodYears.toPrecision(4))} năm (~${Math.round(days).toLocaleString('vi-VN')} ngày Trái Đất)`,
        rangeNote: `Tính theo định luật Kepler thứ ba dạng Newton T^2 = a^3 / (M_sao / M_MatTroi) cho quỹ đạo hai vật thể khép kín.`,
        interpretation:
          periodYears < 0.8
            ? `Bán trục quỹ đạo gần hoặc ngôi sao nặng khiến một năm chỉ kéo dài ${Math.round(days)} ngày Trái Đất và hành tinh quay rất nhanh.`
            : periodYears > 1.5
              ? `Bán kính quỹ đạo lớn hoặc ngôi sao nhẹ kéo dài một năm lên tới ${Number(periodYears.toPrecision(3))} năm Trái Đất.`
              : `Với a = ${semiMajorAu} AU quanh sao ${starMassSolar} M_Sun, chu kỳ quỹ đạo xấp xỉ ${Number(periodYears.toPrecision(3))} năm Trái Đất.`,
      };
    }

    case 'relativistic_gamma': {
      const beta = inputs.beta ?? 0.9;
      const properHours = inputs.properHours ?? 1;
      const gamma = computeLorentzGamma(beta);
      if (gamma === null || properHours < 0) {
        return {
          formattedResult: `Đầu vào ngoài miền hợp lệ (nhận beta = ${beta}; yêu cầu 0 <= beta < 1 theo thuyết tương đối hẹp)`,
          rangeNote: `Không áp dụng cắt ngưỡng âm thầm: vật có khối lượng nghỉ dương không thể đạt hoặc vượt tốc độ ánh sáng (beta >= 1).`,
          interpretation: `Tham số beta = v/c phải nằm trong nửa khoảng [0, 1). Hãy chọn giá trị nhỏ hơn 1 (ví dụ 0,8; 0,99 hoặc 0,9999) để tính hệ số Lorentz chính xác.`,
        };
      }
      const labHours = properHours * gamma;
      const gammaStr = gamma === 1 ? '1' : Number(gamma.toPrecision(6)).toString();
      const labStr = Number(labHours.toPrecision(6)).toString();
      return {
        formattedResult: `Tại beta = v/c = ${beta}: hệ số Lorentz gamma = ${gammaStr} | Đồng hồ đứng yên trôi ${labStr} giờ`,
        rangeNote: `Phép tính giải tích trực tiếp gamma = 1 / sqrt(1 - beta^2) với chính xác beta = ${beta} (không làm tròn hoặc kẹp ẩn đầu vào).`,
        interpretation:
          beta === 0
            ? `Khi đứng yên (beta = 0), gamma = 1 đúng tuyệt đối và hai đồng hồ chạy đồng tốc như nhau.`
            : beta < 0.5
              ? `Ở mức ${Math.round(beta * 100)}% tốc độ ánh sáng, hiệu ứng giãn nở thời gian mới ở mức vừa phải (gamma = ${gammaStr}).`
              : `Khi đạt beta = ${beta}, ${properHours} giờ trên tàu tương ứng ${labStr} giờ ở hệ quy chiếu đứng yên nhờ hệ số gamma = ${gammaStr}.`,
      };
    }

    case 'earth_rotation_centrifugal': {
      const dayHours = Math.max(0.5, inputs.dayHours ?? 24);
      const rEarth = 6_371_000;
      const omega = (2 * Math.PI) / (dayHours * 3600);
      const aCent = omega * omega * rEarth;
      const ratioPct = (aCent / 9.81) * 100;
      const criticalHours = (2 * Math.PI * Math.sqrt(rEarth / 9.81)) / 3600; // ~1.408 h
      return {
        formattedResult: `Với chu kỳ ${dayHours} giờ: gia tốc ly tâm xích đạo ~${Number(aCent.toPrecision(3))} m/s^2 (~${Number(ratioPct.toPrecision(3))}% trọng lực)`,
        rangeNote: `Tính theo bán kính trung bình R = 6.371 km (tại bán kính xích đạo 6.378 km, giá trị lớn hơn khoảng 0,11%). Ngưỡng tới hạn mất trọng lực biểu kiến ở xích đạo ứng với ngày dài ~${criticalHours.toFixed(2)} giờ.`,
        interpretation:
          dayHours <= criticalHours
            ? `Ngày dài ${dayHours} giờ ngắn hơn ngưỡng tới hạn ~1,41 giờ: lực hấp dẫn không đủ giữ vật chất ở xích đạo bám chặt mặt đất.`
            : dayHours < 10
              ? `Quay nhanh gấp ${(24 / dayHours).toFixed(1)} lần làm trọng lực biểu kiến ở xích đạo giảm ~${Number(ratioPct.toPrecision(2))}% và đẩy gió bão Coriolis cực mạnh.`
              : `Với chu kỳ ${dayHours} giờ, gia tốc ly tâm chỉ chiếm khoảng ${Number(ratioPct.toPrecision(2))}% trọng lực bề mặt, làm hành tinh dẹt nhẹ về hai cực.`,
      };
    }

    default:
      return {
        formattedResult: 'Kết quả tính toán trong giới hạn mô hình đã chọn.',
        rangeNote: 'Độ nhạy phụ thuộc thông số đầu vào đã thiết lập.',
        interpretation: 'Hãy điều chỉnh các giả định để quan sát độ nhạy của mô hình.',
      };
  }
}
