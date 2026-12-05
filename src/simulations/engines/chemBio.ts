import { createSeededRng, rk4Step } from '../core/mathCore.ts';
import type { SimComputeFn, SimShape } from '../types.ts';

const W = 600;
const H = 360;

export const chemBioEngines: Record<string, SimComputeFn> = {
  // 17. Molecular Motion (Ideal Gas Kinetic Theory)
  'sim-17': (p, t) => {
    const tempK = p.temperatureK ?? 300;
    const count = Math.round(p.moleculeCount ?? 24);
    const speedScale = Math.sqrt(tempK / 300);
    const rng = createSeededRng(17);
    const shapes: SimShape[] = [{ kind: 'rect', x: 50, y: 40, w: 500, h: 250, stroke: '#475569', strokeWidth: 2 }];

    for (let i = 0; i < count; i++) {
      const x0 = rng() * 460;
      const y0 = rng() * 210;
      const vx = (rng() - 0.5) * 180 * speedScale;
      const vy = (rng() - 0.5) * 180 * speedScale;
      const rawX = Math.abs(((x0 + vx * t) % 920 + 920) % 920);
      const rawY = Math.abs(((y0 + vy * t) % 420 + 420) % 420);
      const x = 70 + (rawX > 460 ? 920 - rawX : rawX);
      const y = 60 + (rawY > 210 ? 420 - rawY : rawY);
      shapes.push({ kind: 'circle', x, y, r: 5, fill: tempK > 450 ? '#DC2626' : '#1D4ED8' });
    }
    const vRms = Math.sqrt((3 * 8.314 * tempK) / 0.028); // N2 approx

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Nhiệt độ tuyệt đối T', value: tempK.toFixed(0), unit: 'K' },
        { label: 'Tốc độ hiệu dụng v_rms (N2)', value: vRms.toFixed(0), unit: 'm/s' },
        { label: 'Áp suất tương đối P ~ n·T', value: ((count * tempK) / 7200).toFixed(2), unit: 'atm' },
      ],
      interpretation: 'Nhiệt độ phản ánh động năng tịnh tiến trung bình của phân tử; tăng nhiệt độ làm phân tử chuyển động nhanh và va chạm thành bình mạnh hơn.',
    };
  },

  // 18. Diffusion (Fick's Law spreading)
  'sim-18': (p, t) => {
    const D = p.diffusivity ?? 1.0;
    const elapsed = Math.max(0.2, t + 0.5);
    const sigma = Math.sqrt(2 * D * elapsed);
    const rng = createSeededRng(18);
    const shapes: SimShape[] = [{ kind: 'rect', x: 50, y: 50, w: 500, h: 240, stroke: '#475569' }];
    let rightCount = 0;

    for (let i = 0; i < 40; i++) {
      const u1 = Math.max(1e-4, rng());
      const u2 = rng();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const x = Math.min(540, Math.max(60, 120 + z * sigma * 45));
      const y = 70 + rng() * 200;
      if (x > 300) rightCount++;
      shapes.push({ kind: 'circle', x, y, r: 4.5, fill: '#0284C7' });
    }
    shapes.push({ kind: 'line', x1: 300, y1: 50, x2: 300, y2: 290, stroke: '#94A3B8', dashed: true });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Độ lệch chuẩn phân tán σ', value: sigma.toFixed(2), unit: 'đơn vị' },
        { label: 'Tỷ lệ hạt sang nửa phải', value: ((rightCount / 40) * 100).toFixed(0), unit: '%' },
      ],
      interpretation: 'Khuếch tán là kết quả thống kê của chuyển động nhiệt ngẫu nhiên từ vùng nồng độ cao sang vùng nồng độ thấp mà không cần lực đẩy định hướng.',
    };
  },

  // 19. Osmosis across semi-permeable membrane
  'sim-19': (p) => {
    const leftSolute = p.leftConcentration ?? 0.2;
    const rightSolute = p.rightConcentration ?? 0.8;
    const diff = rightSolute - leftSolute;
    const rightLevelShift = Math.max(-40, Math.min(40, diff * 45));

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 80, y: 120 + rightLevelShift * 0.5, w: 215, h: 170 - rightLevelShift * 0.5, fill: '#DBEAFE', stroke: '#2563EB', label: `Bên trái (${leftSolute.toFixed(1)}M)` },
        { kind: 'rect', x: 305, y: 120 - rightLevelShift * 0.5, w: 215, h: 170 + rightLevelShift * 0.5, fill: '#BFDBFE', stroke: '#1D4ED8', label: `Bên phải (${rightSolute.toFixed(1)}M)` },
        { kind: 'line', x1: 300, y1: 60, x2: 300, y2: 290, stroke: '#0F766E', strokeWidth: 3, dashed: true },
        { kind: 'text', x: 300, y: 45, text: 'Màng bán thấm (chỉ cho nước đi qua)', align: 'center', size: 12 },
      ],
      readouts: [
        { label: 'Chênh lệch nồng độ ΔC', value: Math.abs(diff).toFixed(2), unit: 'mol/L' },
        { label: 'Hướng dòng nước ròng', value: diff > 0.05 ? 'Trái → Phải' : diff < -0.05 ? 'Phải → Trái' : 'Cân bằng động' },
        { label: 'Áp suất thẩm thấu ước tính (298K)', value: (Math.abs(diff) * 0.0821 * 298).toFixed(2), unit: 'atm' },
      ],
      interpretation: 'Nước di chuyển ròng qua màng bán thấm về phía có nồng độ chất tan cao hơn nhằm cân bằng thế năng hóa học của dung môi.',
    };
  },

  // 20. pH Scale & Acid-Base Dilution
  'sim-20': (p) => {
    const molarity = Math.pow(10, -(p.logConcentration ?? 2));
    const isBase = Math.round(p.isBase ?? 0) === 1;
    const pH = isBase ? Math.min(14, 14 + Math.log10(molarity)) : Math.max(0, -Math.log10(molarity));
    const markerX = 60 + (pH / 14) * 480;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 60, y: 120, w: 160, h: 40, fill: '#FCA5A5', label: 'Axit (pH < 7)' },
        { kind: 'rect', x: 220, y: 120, w: 160, h: 40, fill: '#BBF7D0', label: 'Trung tính (~7)' },
        { kind: 'rect', x: 380, y: 120, w: 160, h: 40, fill: '#93C5FD', label: 'Bazơ (pH > 7)' },
        { kind: 'line', x1: markerX, y1: 95, x2: markerX, y2: 190, stroke: '#111827', strokeWidth: 3 },
        { kind: 'circle', x: markerX, y: 95, r: 6, fill: '#111827' },
      ],
      readouts: [
        { label: 'Giá trị pH', value: pH.toFixed(2) },
        { label: 'Nồng độ [H+]', value: Math.pow(10, -pH).toExponential(2), unit: 'mol/L' },
      ],
      interpretation: 'Thang pH là thang logarit cơ số 10: giảm 1 đơn vị pH đồng nghĩa nồng độ ion H+ tăng gấp 10 lần.',
    };
  },

  // 21. Reaction Rate (Arrhenius Equation)
  'sim-21': (p) => {
    const T = p.temperatureK ?? 320;
    const Ea = p.activationEnergyKj ?? 45;
    const R = 0.008314; // kJ/(mol K)
    const kRel = Math.exp(-Ea / (R * T)) / Math.exp(-45 / (R * 300));
    const pts: Array<[number, number]> = [];
    for (let temp = 260; temp <= 440; temp += 10) {
      const rate = Math.exp(-Ea / (R * temp)) / Math.exp(-45 / (R * 300));
      pts.push([60 + ((temp - 260) / 180) * 460, H - 50 - Math.min(240, rate * 35)]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 520, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: '#D97706', strokeWidth: 2.5 },
        { kind: 'circle', x: 60 + ((T - 260) / 180) * 460, y: H - 50 - Math.min(240, kRel * 35), r: 7, fill: '#DC2626' },
      ],
      readouts: [
        { label: 'Nhiệt độ phản ứng', value: T.toFixed(0), unit: 'K' },
        { label: 'Năng lượng hoạt hóa Ea', value: Ea.toFixed(0), unit: 'kJ/mol' },
        { label: 'Tốc độ tương đối (so với 300K, Ea=45)', value: kRel.toFixed(2), unit: 'x' },
      ],
      interpretation: 'Theo phương trình Arrhenius, tăng nhiệt độ hoặc dùng chất xúc tác để hạ Ea sẽ làm tăng mạnh tỷ lệ va chạm vượt hàng rào năng lượng.',
    };
  },

  // 22. States of Matter (Water phase curve via Clausius-Clapeyron)
  'sim-22': (p) => {
    const tempC = p.tempC ?? 25;
    const pressureAtm = Math.max(0.05, p.pressureAtm ?? 1.0);
    const meltC = 0 - (pressureAtm - 1) * 0.0074;
    // Clausius-Clapeyron: 1/T_b = 1/373.15 - (R / dH_vap) * ln(P)
    const invTb = 1 / 373.15 - (8.31446 / 40650) * Math.log(pressureAtm);
    const boilC = 1 / invTb - 273.15;
    const state = tempC < meltC ? 'Rắn (Nước đá)' : tempC < boilC ? 'Lỏng (Nước)' : 'Khí (Hơi nước)';

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 60, y: 60, w: 150, h: 220, fill: '#E0F2FE', stroke: '#0284C7', label: 'Rắn' },
        { kind: 'rect', x: 210, y: 60, w: 160, h: 220, fill: '#DBEAFE', stroke: '#1D4ED8', label: 'Lỏng' },
        { kind: 'rect', x: 370, y: 60, w: 170, h: 220, fill: '#FEF3C7', stroke: '#D97706', label: 'Khí' },
        { kind: 'circle', x: Math.min(530, Math.max(70, 210 + (tempC / 150) * 200)), y: 260 - Math.min(180, pressureAtm * 30), r: 9, fill: '#DC2626', label: state },
      ],
      readouts: [
        { label: 'Nhiệt độ', value: tempC.toFixed(0), unit: '°C' },
        { label: 'Áp suất', value: pressureAtm.toFixed(2), unit: 'atm' },
        { label: 'Trạng thái vật chất', value: state },
        { label: 'Điểm sôi Clausius-Clapeyron', value: boilC.toFixed(1), unit: '°C' },
      ],
      interpretation: 'Theo phương trình Clausius-Clapeyron với ẩn nhiệt hóa hơi 40,65 kJ/mol, giảm áp suất khí quyển trên núi cao làm điểm sôi hạ xuống dưới 100°C (giả định hơi là khí lý tưởng và ẩn nhiệt không đổi quanh 1 atm).',
    };
  },

  // 23. DNA Replication & Complementary Base Pairing
  'sim-23': (p) => {
    const templateBases = ['A', 'T', 'G', 'C', 'G', 'A', 'T', 'C'];
    const comp: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
    const progress = Math.round(p.forkStep ?? 5);
    const errorRatePct = p.mutationPct ?? 0;
    const shapes: SimShape[] = [];
    let mismatchCount = 0;

    templateBases.forEach((b, idx) => {
      const x = 65 + idx * 62;
      shapes.push({ kind: 'rect', x, y: 90, w: 46, h: 40, fill: '#DBEAFE', stroke: '#1D4ED8', label: b });
      if (idx < progress) {
        const paired = idx === 3 && errorRatePct > 5 ? 'T' : comp[b]!;
        const isErr = paired !== comp[b];
        if (isErr) mismatchCount++;
        shapes.push({
          kind: 'rect',
          x,
          y: 190,
          w: 46,
          h: 40,
          fill: isErr ? '#FEE2E2' : '#DCFCE7',
          stroke: isErr ? '#DC2626' : '#15803D',
          label: paired,
        });
        shapes.push({ kind: 'line', x1: x + 23, y1: 130, x2: x + 23, y2: 190, stroke: '#64748B', dashed: true });
      }
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số cặp bazơ đã tổng hợp', value: `${progress} / ${templateBases.length}` },
        { label: 'Số lỗi bắt cặp mô phỏng', value: String(mismatchCount) },
      ],
      interpretation: 'Nguyên tắc bổ sung A-T và G-C cho phép mỗi mạch đơn làm khuôn tổng hợp mạch mới giống hệt bản gốc, trừ khi xảy ra sai sót không được sửa chữa.',
    };
  },

  // 24. Gene Expression (Transcription & Translation)
  'sim-24': (p) => {
    const enhancer = p.transcriptionRate ?? 1.0;
    const degradation = p.mrnaDecay ?? 0.5;
    const steadyMrna = (enhancer * 10) / Math.max(0.2, degradation);
    const proteinCount = steadyMrna * 4.5;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 50, y: 120, w: 120, h: 90, fill: '#EFF6FF', stroke: '#1D4ED8', label: 'Gen DNA' },
        { kind: 'line', x1: 170, y1: 165, x2: 240, y2: 165, stroke: '#475569', strokeWidth: 2 },
        { kind: 'rect', x: 240, y: 120, w: 130, h: 90, fill: '#FEF3C7', stroke: '#D97706', label: `mRNA (${steadyMrna.toFixed(0)})` },
        { kind: 'line', x1: 370, y1: 165, x2: 430, y2: 165, stroke: '#475569', strokeWidth: 2 },
        { kind: 'rect', x: 430, y: 100, w: 130, h: 130, fill: '#DCFCE7', stroke: '#15803D', label: `Protein (${proteinCount.toFixed(0)})` },
      ],
      readouts: [
        { label: 'Mức mRNA cân bằng tương đối', value: steadyMrna.toFixed(1), unit: 'bản sao' },
        { label: 'Lượng protein ước tính', value: proteinCount.toFixed(0), unit: 'đơn vị' },
      ],
      interpretation: 'Cường độ biểu hiện gen phụ thuộc đồng thời vào tốc độ phiên mã tạo mRNA và tốc độ phân hủy mRNA trong tế bào chất.',
    };
  },

  // 25. Mendelian Genetics (Monohybrid Cross)
  'sim-25': (p) => {
    const pDom = Math.min(1, Math.max(0, p.dominantAlleleFreq ?? 0.5));
    const qRec = 1 - pDom;
    const fAA = pDom * pDom;
    const fAa = 2 * pDom * qRec;
    const faa = qRec * qRec;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 80, y: 260 - fAA * 190, w: 110, h: Math.max(8, fAA * 190), fill: '#1D4ED8', label: `AA ${(fAA * 100).toFixed(1)}%` },
        { kind: 'rect', x: 245, y: 260 - fAa * 190, w: 110, h: Math.max(8, fAa * 190), fill: '#3B82F6', label: `Aa ${(fAa * 100).toFixed(1)}%` },
        { kind: 'rect', x: 410, y: 260 - faa * 190, w: 110, h: Math.max(8, faa * 190), fill: '#93C5FD', label: `aa ${(faa * 100).toFixed(1)}%` },
        { kind: 'line', x1: 60, y1: 260, x2: 540, y2: 260, stroke: '#475569' },
      ],
      readouts: [
        { label: 'Tần số alen trội (p) / lặn (q)', value: `${pDom.toFixed(2)} / ${qRec.toFixed(2)}` },
        { label: 'Tỷ lệ kiểu hình trội (AA + Aa)', value: ((fAA + fAa) * 100).toFixed(1), unit: '%' },
        { label: 'Tỷ lệ kiểu hình lặn (aa)', value: (faa * 100).toFixed(1), unit: '%' },
      ],
      interpretation: 'Trong điều kiện Hardy-Weinberg (quần thể lớn, giao phối ngẫu nhiên, không chọn lọc), tần số kiểu gen giữ nguyên theo p^2 : 2pq : q^2.',
    };
  },

  // 26. Mutation & Natural Selection
  'sim-26': (p) => {
    const s = p.selectionAdvantage ?? 0.08;
    const gens = Math.round(p.generations ?? 40);
    let freq = 0.05;
    const pts: Array<[number, number]> = [[60, H - 50 - freq * 230]];

    for (let g = 1; g <= gens; g++) {
      const wBar = freq * (1 + s) + (1 - freq) * 1;
      freq = (freq * (1 + s)) / wBar;
      pts.push([60 + (g / Math.max(1, gens)) * 480, H - 50 - freq * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: '#15803D', strokeWidth: 2.5 },
        { kind: 'text', x: W / 2, y: 40, text: 'Tần số alen có lợi theo thế hệ', align: 'center', size: 13 },
      ],
      readouts: [
        { label: 'Tần số ban đầu', value: '5.0', unit: '%' },
        { label: `Tần số sau ${gens} thế hệ`, value: (freq * 100).toFixed(1), unit: '%' },
      ],
      interpretation: 'Ngay cả một lợi thế thích nghi nhỏ (ví dụ s = 5%) cũng giúp alen lan rộng nhanh chóng qua vài chục thế hệ chọn lọc tự nhiên.',
    };
  },

  // 27. Logistic Population Growth
  'sim-27': (p) => {
    const r = p.growthRate ?? 0.25;
    const K = p.carryingCapacity ?? 1000;
    let N = 40;
    const pts: Array<[number, number]> = [[60, H - 50 - (N / 1200) * 230]];
    for (let tStep = 1; tStep <= 40; tStep++) {
      N = N + r * N * (1 - N / K) * 0.5;
      pts.push([60 + (tStep / 40) * 480, H - 50 - (N / 1200) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50 - (K / 1200) * 230, x2: 540, y2: H - 50 - (K / 1200) * 230, stroke: '#DC2626', dashed: true },
        { kind: 'polyline', points: pts, stroke: '#0F766E', strokeWidth: 2.5 },
        { kind: 'text', x: 470, y: H - 56 - (K / 1200) * 230, text: `Sức chứa K=${K}`, color: '#DC2626', size: 11 },
      ],
      readouts: [
        { label: 'Sức chứa môi trường K', value: String(K), unit: 'cá thể' },
        { label: 'Quy mô quần thể cuối mô phỏng', value: N.toFixed(0), unit: 'cá thể' },
      ],
      interpretation: 'Tăng trưởng hàm mũ chỉ kéo dài khi nguồn sống dư dả; khi tiến tới sức chứa K, tốc độ tăng trưởng chậm dần tạo đường cong chữ S.',
    };
  },

  // 28. Predator-Prey (Lotka-Volterra)
  'sim-28': (p) => {
    const alpha = p.preyGrowth ?? 0.6;
    const beta = 0.025;
    const delta = 0.02;
    const gamma = p.predatorDecay ?? 0.5;
    let prey = 35;
    let pred = 12;
    const dt = 0.08;
    const preyPts: Array<[number, number]> = [];
    const predPts: Array<[number, number]> = [];

    for (let i = 0; i <= 150; i++) {
      preyPts.push([50 + (i / 150) * 500, H - 45 - Math.min(240, prey * 3.5)]);
      predPts.push([50 + (i / 150) * 500, H - 45 - Math.min(240, pred * 3.5)]);
      const next = rk4Step([prey, pred], dt, ([x, y]: number[]) => [
        alpha * x! - beta * x! * y!,
        delta * x! * y! - gamma * y!,
      ]);
      prey = Math.max(0.5, next[0]!);
      pred = Math.max(0.5, next[1]!);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 50, y1: H - 45, x2: 550, y2: H - 45, stroke: '#475569' },
        { kind: 'polyline', points: preyPts, stroke: '#15803D', strokeWidth: 2 },
        { kind: 'polyline', points: predPts, stroke: '#DC2626', strokeWidth: 2 },
        { kind: 'text', x: 120, y: 40, text: 'Xanh: Con mồi | Đỏ: Thú săn mồi', size: 12 },
      ],
      readouts: [
        { label: 'Con mồi (cuối chu kỳ)', value: prey.toFixed(1) },
        { label: 'Thú săn mồi (cuối chu kỳ)', value: pred.toFixed(1) },
      ],
      interpretation: 'Số lượng thú săn mồi dao động lệch pha theo sau số lượng con mồi trong mô hình Lotka-Volterra lý tưởng.',
    };
  },
};
