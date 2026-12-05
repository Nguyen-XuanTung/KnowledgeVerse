import { computeCrowdJumpRecoil, computeLorentzGamma } from '../../domain/calculations/whatIfCalculators.ts';
import { createSeededRng } from '../core/mathCore.ts';
import type { SimComputeFn, SimFrame, SimShape } from '../types.ts';

const W = 600;
const H = 360;

function sciStr(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 0.01 && a < 10000) return Number(v.toPrecision(3)).toString();
  const e = Math.floor(Math.log10(a));
  return `${Number((v / 10 ** e).toPrecision(2))}e${e}`;
}

function makeChartFrame(
  title: string,
  pts: Array<[number, number]>,
  color: string,
  xLabel: string,
  yLabel: string,
  readouts: SimFrame['readouts'],
  interpretation: string,
  extraShapes: SimShape[] = [],
): SimFrame {
  const shapes: SimShape[] = [
    { kind: 'text', x: W / 2, y: 26, text: title, align: 'center', size: 14, color: '#0F172A' },
    { kind: 'line', x1: 68, y1: H - 55, x2: 550, y2: H - 55, stroke: '#94A3B8', strokeWidth: 1.5 },
    { kind: 'line', x1: 68, y1: 54, x2: 68, y2: H - 55, stroke: '#94A3B8', strokeWidth: 1.5 },
    { kind: 'polyline', points: pts, stroke: color, strokeWidth: 2.8 },
    { kind: 'text', x: 309, y: H - 24, text: xLabel, align: 'center', size: 11, color: '#475569' },
    { kind: 'text', x: 74, y: 50, text: yLabel, align: 'left', size: 11, color: '#475569' },
    ...extraShapes,
  ];
  return { width: W, height: H, shapes, readouts, interpretation };
}

export const whatIfEngines: Record<string, SimComputeFn> = {
  // 01. Global human jump vs concentrated 1D model (Section 9)
  'sim-wi-01': (p, t) => {
    const popB = p.populationB ?? 8;
    const massKg = p.massKg ?? 60;
    const jumpH = p.jumpHeightM ?? 0.3;
    const globalRatio = p.globalDistribution ?? 1; // 0 = concentrated, 1 = spherical distributed

    const { crowdMassKg: crowdMass, recoilM: recoilIdeal, protonDiameterRatio, bohrRadiusInvRatio, potentialEnergyJ: potEnergyJ } =
      computeCrowdJumpRecoil(popB, massKg, jumpH);
    const effectiveRecoil = recoilIdeal * (1 - 0.99 * globalRatio);
    const bounce = Math.abs(Math.sin(t * 2.2));
    const personY = 175 - bounce * 42;
    const exRecoil = Math.min(18, (1 - 0.85 * globalRatio) * 14 * bounce);

    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: 'Phản lực khối tâm Trái Đất - Đám đông (tỷ lệ phóng đại để quan sát)', align: 'center', size: 13, color: '#0F172A' },
      { kind: 'circle', x: 300, y: 245 + exRecoil, r: 78, fill: '#DBEAFE', stroke: '#1D4ED8', strokeWidth: 2, label: 'Trái Đất' },
      { kind: 'rect', x: 265, y: personY, w: 70, h: 22, fill: '#FEF3C7', stroke: '#B45309', label: `${popB} tỷ người` },
      { kind: 'line', x1: 300, y1: 162, x2: 300, y2: personY + 12, stroke: '#16A34A', strokeWidth: 2, dashed: true },
      { kind: 'text', x: 300, y: 344, text: globalRatio > 0.5 ? 'Phân bố hình cầu: xung lượng hướng tâm triệt tiêu gần hoàn toàn' : `Tập trung 1 điểm: giật lùi ~${Math.round(protonDiameterRatio)} lần đường kính proton rồi hồi vị`, align: 'center', size: 11, color: '#334155' },
    ];
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Tổng khối lượng đám đông', value: sciStr(crowdMass), unit: 'kg' },
        { label: 'Dịch chuyển Trái Đất lý thuyết', value: sciStr(effectiveRecoil), unit: 'm' },
        { label: 'So với proton / bán kính Bohr', value: globalRatio > 0.5 ? 'Triệt tiêu' : `~${Math.round(protonDiameterRatio)}x / 1:${Math.round(bohrRadiusInvRatio)}`, unit: '' },
        { label: 'Thế năng cơ học toàn đám đông', value: sciStr(potEnergyJ), unit: 'J' },
      ],
      interpretation: globalRatio > 0.5
        ? 'Khi con người đứng rải khắp bề mặt cầu Trái Đất, các xung lực hướng tâm đối xứng triệt tiêu gần như hoàn toàn.'
        : `Khi gom toàn bộ ${popB} tỷ người tại một vùng lý tưởng hóa, độ dịch chuyển ~${sciStr(effectiveRecoil)} m tương đương ~${Math.round(protonDiameterRatio)} lần đường kính proton (~1/${Math.round(bohrRadiusInvRatio)} bán kính Bohr nguyên tử hydro) rồi hồi vị khi tiếp đất.`,
    };
  },

  // 02. Earth + Two Moons Tidal & Orbital Balance
  'sim-wi-02': (p, t) => {
    const d1Ratio = p.moon1DistRatio ?? 1.0;
    const d2Ratio = p.moon2DistRatio ?? 1.4;
    const r1 = 75 * d1Ratio;
    const r2 = 75 * d2Ratio;
    const a1 = t * (1.4 / Math.pow(d1Ratio, 1.5));
    const a2 = t * (1.4 / Math.pow(d2Ratio, 1.5)) + 2.1;
    const tidalFactor = 1 / Math.pow(d1Ratio, 3) + 1 / Math.pow(d2Ratio, 3);
    const x1 = 300 + r1 * Math.cos(a1);
    const y1 = 185 + r1 * 0.72 * Math.sin(a1);
    const x2 = 300 + r2 * Math.cos(a2);
    const y2 = 185 + r2 * 0.72 * Math.sin(a2);

    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: 'Trái Đất với hai Mặt Trăng và lực thủy triều cộng hưởng', align: 'center', size: 14, color: '#0F172A' },
      { kind: 'circle', x: 300, y: 185, r: Math.max(8, Math.min(210, r1)), stroke: '#CBD5E1', strokeWidth: 1.5 },
      { kind: 'circle', x: 300, y: 185, r: Math.max(8, Math.min(210, r2)), stroke: '#CBD5E1', strokeWidth: 1.5 },
      { kind: 'circle', x: 300, y: 185, r: 22, fill: '#2563EB', stroke: '#1E3A8A', label: 'Trái Đất' },
      { kind: 'circle', x: x1, y: y1, r: 10, fill: '#E2E8F0', stroke: '#475569', label: 'M1' },
      { kind: 'circle', x: x2, y: y2, r: 9, fill: '#FEF08A', stroke: '#CA8A04', label: 'M2' },
    ];
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Cường độ thủy triều tương đối', value: tidalFactor.toFixed(2), unit: 'lần hiện nay' },
        { label: 'Chu kỳ M1', value: (27.3 * Math.pow(d1Ratio, 1.5)).toFixed(1), unit: 'ngày' },
        { label: 'Chu kỳ M2', value: (27.3 * Math.pow(d2Ratio, 1.5)).toFixed(1), unit: 'ngày' },
      ],
      interpretation: 'Lực thủy triều tỷ lệ nghịch với lập phương khoảng cách, nên thêm một vệ tinh gần sẽ khuếch đại biên độ triều ven bờ rất mạnh.',
    };
  },

  // 03. Planet Ring Roche Limit & Shadow
  'sim-wi-03': (p) => {
    const ringInnerR = p.innerRadiusRe ?? 1.4;
    const tiltDeg = p.tiltDeg ?? 23.4;
    const insolationDrop = Math.min(45, (tiltDeg / 45) * 28 + Math.max(0, 2.5 - ringInnerR) * 10);
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: 'Nếu Trái Đất có vành đai đá băng ở giới hạn Roche', align: 'center', size: 14, color: '#0F172A' },
      { kind: 'circle', x: 300, y: 185, r: 44, fill: '#3B82F6', stroke: '#1D4ED8', label: 'Trái Đất' },
      { kind: 'circle', x: 300, y: 185, r: 44 * ringInnerR, stroke: '#B45309', strokeWidth: 8 },
      { kind: 'circle', x: 300, y: 185, r: 44 * (ringInnerR + 0.7), stroke: '#D97706', strokeWidth: 5 },
    ];
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Bán kính trong vành đai', value: `${ringInnerR.toFixed(1)}`, unit: 'R_Earth' },
        { label: 'Suy giảm bức xạ vùng bóng', value: `${insolationDrop.toFixed(1)}`, unit: '%' },
      ],
      interpretation: 'Vành đai ổn định phải nằm trong giới hạn Roche (~2,4 lần bán kính hành tinh) và sẽ đổ dải bóng lạnh theo mùa lên bán cầu mùa đông.',
    };
  },

  // 04. Variable Speed of Light & Relativistic Lorentz Gamma
  'sim-wi-04': (p) => {
    const rawBeta = p.beta ?? 0.8;
    const curGamma = computeLorentzGamma(rawBeta);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const b = (i / 40) * 0.99;
      const g = computeLorentzGamma(b) ?? 1;
      const y = H - 55 - Math.min(230, (g - 1) * 26);
      pts.push([68 + b * 470, y]);
    }
    if (curGamma === null) {
      return makeChartFrame(
        'Độ giãn nở thời gian theo tỷ số vận tốc v/c',
        pts,
        '#DC2626',
        'v / c',
        'Hệ số gamma',
        [
          { label: 'Tham số v/c nhập', value: String(rawBeta), unit: '' },
          { label: 'Hệ số Lorentz gamma', value: 'Ngoài miền [0, 1)', unit: '' },
        ],
        `Tham số v/c = ${rawBeta} vượt ngoài nửa khoảng [0, 1) hợp lệ của thuyết tương đối hẹp.`,
      );
    }
    const gStr = Number(curGamma.toPrecision(6)).toString();
    return makeChartFrame(
      'Độ giãn nở thời gian theo tỷ số vận tốc v/c',
      pts,
      '#1D4ED8',
      'v / c',
      'Hệ số gamma',
      [
        { label: 'Tỷ số vận tốc sử dụng v/c', value: String(rawBeta), unit: '' },
        { label: 'Hệ số Lorentz gamma', value: gStr, unit: 'lần' },
        { label: '1 giờ trên tàu ứng với Trái Đất', value: gStr, unit: 'giờ' },
      ],
      rawBeta === 0
        ? 'Tại v/c = 0, hệ số Lorentz bằng đúng 1 và không có giãn nở thời gian.'
        : `Tại v/c = ${rawBeta}, hệ số Lorentz đạt ${gStr}, tức đồng hồ đứng yên trôi nhanh gấp ${gStr} lần đồng hồ trên tàu.`,
      [{ kind: 'circle', x: 68 + rawBeta * 470, y: H - 55 - Math.min(230, (curGamma - 1) * 26), r: 5, fill: '#DC2626' }],
    );
  },

  // 05. Frictionless World vs Stopping Distance
  'sim-wi-05': (p) => {
    const v0 = p.speedMs ?? 20;
    const mu = Math.max(0.005, p.frictionCoeff ?? 0.6);
    const stopDist = (v0 * v0) / (2 * 9.81 * mu);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const xFrac = i / 30;
      const mVal = 0.02 + xFrac * 0.78;
      const d = (v0 * v0) / (2 * 9.81 * mVal);
      pts.push([68 + xFrac * 470, H - 55 - Math.min(220, d * 0.25)]);
    }
    return makeChartFrame(
      'Quãng đường dừng xe theo hệ số ma sát',
      pts,
      '#0F766E',
      'Hệ số ma sát mu',
      'Quãng đường phanh',
      [
        { label: 'Quãng đường hãm phanh', value: stopDist > 2000 ? '> 2000' : stopDist.toFixed(1), unit: 'm' },
        { label: 'Thời gian trượt', value: (v0 / (9.81 * mu)).toFixed(1), unit: 's' },
      ],
      'Khi ma sát tiến dần về 0, lực hãm biến mất và vật tiếp tục trượt thẳng đều gần như vô hạn nếu không có lực cản khác.',
    );
  },

  // 06. Square-Cube Law: Giant vs Ant Scaling
  'sim-wi-06': (p) => {
    const scale = p.scaleFactor ?? 3.0;
    const weightRatio = scale ** 3;
    const areaRatio = scale ** 2;
    const stressFactor = scale;
    const ptsArea: Array<[number, number]> = [];
    const ptsMass: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const s = 1 + (i / 25) * 4;
      const x = 68 + ((s - 1) / 4) * 470;
      ptsArea.push([x, H - 55 - Math.min(220, (s * s) * 8)]);
      ptsMass.push([x, H - 55 - Math.min(220, (s * s * s) * 1.7)]);
    }
    return makeChartFrame(
      'Quy luật bình phương (diện tích) và lập phương (khối lượng)',
      ptsMass,
      '#DC2626',
      'Hệ số phóng đại chiều cao L',
      'Mức tăng khối lượng (đỏ) vs tiết diện (xanh)',
      [
        { label: 'Trọng lượng tăng', value: `${weightRatio.toFixed(1)}`, unit: 'lần' },
        { label: 'Tiết diện xương tăng', value: `${areaRatio.toFixed(1)}`, unit: 'lần' },
        { label: 'Ứng suất gãy xương', value: `${stressFactor.toFixed(2)}`, unit: 'lần hiện tại' },
      ],
      'Phóng đại chiều cao L lần làm khối lượng tăng L^3 trong khi tiết diện chịu lực của xương chỉ tăng L^2.',
      [{ kind: 'polyline', points: ptsArea, stroke: '#1D4ED8', strokeWidth: 2.2 }],
    );
  },

  // 07. Ocean Density: Floating vs Sinking Ice & Salinity
  'sim-wi-07': (p) => {
    const iceDense = p.iceDensity ?? 0.917;
    const waterDense = p.waterDensity ?? 1.025;
    const sinks = iceDense >= waterDense;
    const submergedPct = Math.min(100, (iceDense / waterDense) * 100);
    const iceY = sinks ? 278 : 130 + (submergedPct / 100) * 32;
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: sinks ? 'Nếu băng nặng hơn nước: băng chìm xuống đáy đại dương' : 'Băng nhẹ hơn nước: nổi tạo lớp cách nhiệt trên mặt biển', align: 'center', size: 13, color: '#0F172A' },
      { kind: 'rect', x: 90, y: 145, w: 420, h: 170, fill: '#DBEAFE', stroke: '#2563EB' },
      { kind: 'rect', x: 245, y: iceY, w: 110, h: 36, fill: '#FFFFFF', stroke: '#0284C7', strokeWidth: 2, label: 'Khối băng' },
      { kind: 'text', x: 300, y: 338, text: sinks ? 'Biển đóng băng từ đáy lên trên, cản trở tuần hoàn nhiệt mùa hè' : 'Lớp băng mặt bảo vệ nước lỏng và sinh vật biển bên dưới', align: 'center', size: 11, color: '#334155' },
    ];
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Trạng thái băng', value: sinks ? 'Chìm xuống đáy' : `Nổi (chìm ${submergedPct.toFixed(0)}%)` },
        { label: 'Tỷ trọng băng/nước', value: (iceDense / waterDense).toFixed(3) },
      ],
      interpretation: sinks
        ? 'Khi băng chìm xuống đáy sâu tránh bức xạ Mặt Trời, đại dương có thể tích tụ băng vĩnh cửu từ dưới lên.'
        : 'Liên kết hiđrô tạo cấu trúc tinh thể rỗng giúp băng nổi và cách nhiệt cho hệ sinh thái đại dương.',
    };
  },

  // 08. Double Air Density: Drag & Aerodynamic Lift
  'sim-wi-08': (p) => {
    const rhoRatio = p.airDensityRatio ?? 2.0;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const r = 0.5 + (i / 25) * 2.5;
      const terminalScale = 1 / Math.sqrt(r);
      pts.push([68 + ((r - 0.5) / 2.5) * 470, H - 55 - terminalScale * 150]);
    }
    const termRatio = 1 / Math.sqrt(rhoRatio);
    return makeChartFrame(
      'Vận tốc rơi tới hạn và lực nâng theo mật độ không khí',
      pts,
      '#0284C7',
      'Mật độ không khí (so với 1 atm)',
      'Vận tốc tới hạn tương đối',
      [
        { label: 'Lực nâng ở cùng vận tốc', value: `${rhoRatio.toFixed(2)}`, unit: 'lần' },
        { label: 'Vận tốc cất cánh cần thiết', value: `${(termRatio * 100).toFixed(0)}`, unit: '% hiện nay' },
      ],
      'Không khí đặc gấp đôi tăng gấp đôi lực nâng và lực cản, giảm quãng đường cất cánh nhưng tăng tiêu hao nhiên liệu ở tốc độ cao.',
    );
  },

  // 09. Rayleigh Scattering & Sky Color vs Atmosphere Thickness
  'sim-wi-09': (p) => {
    const depth = p.atmThickness ?? 1.0;
    const blueScatter = Math.min(1, 0.72 * depth);
    const redTransmit = Math.max(0.15, 1 - 0.25 * depth);
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: 'Phổ tán xạ bầu trời theo độ dày khí quyển', align: 'center', size: 14, color: '#0F172A' },
      { kind: 'rect', x: 100, y: 70, w: 400, h: 170, fill: depth < 0.2 ? '#0F172A' : depth > 1.8 ? '#B45309' : '#3B82F6', stroke: '#475569' },
      { kind: 'circle', x: 300, y: 155, r: 24, fill: '#FDE047', label: 'Mặt Trời' },
      { kind: 'text', x: 300, y: 285, text: depth < 0.2 ? 'Khí quyển rất mỏng: bầu trời tối đen như Mặt Trăng' : 'Sóng ngắn (lam) tán xạ mạnh hơn sóng dài (đỏ) theo 1/lambda^4', align: 'center', size: 11, color: '#334155' },
    ];
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Cường độ tán xạ lam', value: `${(blueScatter * 100).toFixed(0)}`, unit: '%' },
        { label: 'Ánh sáng đỏ truyền thẳng', value: `${(redTransmit * 100).toFixed(0)}`, unit: '%' },
      ],
      interpretation: 'Nếu không có phân tử khí tán xạ ánh sáng, bầu trời ban ngày sẽ tối đen ngay cả khi Mặt Trời đang chiếu sáng.',
    };
  },

  // 10. Speed of Sound Across Density / Medium Stiffness
  'sim-wi-10': (p) => {
    const vSound = p.soundSpeedMs ?? 686;
    const distM = 1000;
    const delayS = distM / vSound;
    const freqShiftPct = ((vSound / 343) - 1) * 100;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const x = 68 + (i / 40) * 470;
      const y = 175 - 65 * Math.sin((i / 40) * Math.PI * (vSound / 180));
      pts.push([x, y]);
    }
    return makeChartFrame(
      'Độ trễ truyền âm 1 km và tần số cộng hưởng ống khí',
      pts,
      '#6D28D9',
      'Khoảng truyền sóng',
      'Biên độ áp suất âm',
      [
        { label: 'Thời gian âm truyền 1 km', value: delayS.toFixed(2), unit: 'giây' },
        { label: 'Độ lệch tần số cộng hưởng họng', value: `${freqShiftPct >= 0 ? '+' : ''}${freqShiftPct.toFixed(0)}`, unit: '%' },
      ],
      'Tốc độ âm thanh nhanh hơn làm tiếng vang ngắn lại, giảm độ trễ giữa tia chớp và tiếng sấm, đồng thời nâng cao âm sắc cộng hưởng.',
    );
  },

  // 11. Carnot Heat Engine vs Hypothetical 100% Efficiency Violation
  'sim-wi-11': (p) => {
    const tHot = p.tHotK ?? 600;
    const tCold = Math.min(tHot - 10, p.tColdK ?? 300);
    const carnotEff = (1 - tCold / tHot) * 100;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const th = 320 + (i / 25) * 880;
      const e = Math.max(0, (1 - tCold / th) * 100);
      pts.push([68 + (i / 25) * 470, H - 55 - e * 2.1]);
    }
    return makeChartFrame(
      'Giới hạn hiệu suất Carnot theo nhiệt độ nguồn nóng',
      pts,
      '#C2410C',
      'Nhiệt độ nguồn nóng T_hot (K)',
      'Hiệu suất tối đa (%)',
      [
        { label: 'Hiệu suất Carnot tối đa', value: carnotEff.toFixed(1), unit: '%' },
        { label: 'Nhiệt thải tối thiểu bắt buộc', value: (100 - carnotEff).toFixed(1), unit: '%' },
      ],
      'Động cơ 100% hiệu suất mâu thuẫn với định luật hai nhiệt động lực học vì bắt buộc phải thải một phần nhiệt sang nguồn lạnh ở T_cold > 0 K.',
    );
  },

  // 12. Iron Corrosion Rate Without Passivation
  'sim-wi-12': (p) => {
    const humidityPct = p.humidityPct ?? 75;
    const coatingProtect = p.protectFactor ?? 0.2;
    const pts: Array<[number, number]> = [];
    const rate = Math.max(0.01, (humidityPct / 100) * (1 - coatingProtect) * 1.2);
    for (let yr = 0; yr <= 20; yr++) {
      const rem = 100 * Math.exp(-0.08 * rate * yr);
      pts.push([68 + (yr / 20) * 470, H - 55 - rem * 2.1]);
    }
    return makeChartFrame(
      'Lượng thép kết cấu nguyên vẹn theo năm và độ ẩm',
      pts,
      '#9A3412',
      'Thời gian (năm)',
      'Khối lượng còn nguyên (%)',
      [
        { label: 'Còn nguyên sau 20 năm', value: (100 * Math.exp(-0.08 * rate * 20)).toFixed(1), unit: '%' },
        { label: 'Tốc độ ăn mòn tương đối', value: rate.toFixed(2), unit: 'mm/năm (mô hình)' },
      ],
      'Nếu sắt tạo được lớp ôxit bám chặt như nhôm (nhôm ôxit) thay vì gỉ sắt xốp dễ bong tróc, tuổi thọ công trình kim loại sẽ tăng nhiều lần.',
    );
  },

  // 13. Dual-Heart Circulation & Oxygen Supply Scaling
  'sim-wi-13': (p) => {
    const bodyMassKg = p.bodyMassKg ?? 70;
    const heartRateBpm = p.heartRateBpm ?? 70;
    const strokeVolMl = 70 * (bodyMassKg / 70);
    const cardiacOutLMin = (heartRateBpm * strokeVolMl) / 1000;
    const basalPowerW = 80 * Math.pow(bodyMassKg / 70, 0.75);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const m = 40 + (i / 25) * 160;
      const pw = 80 * Math.pow(m / 70, 0.75);
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, pw * 0.85)]);
    }
    return makeChartFrame(
      'Nhu cầu năng lượng cơ bản và cung lượng tim (định luật Kleiber M^0.75)',
      pts,
      '#BE185D',
      'Khối lượng cơ thể (kg)',
      'Công suất trao đổi chất (W)',
      [
        { label: 'Cung lượng tim 1 tim', value: cardiacOutLMin.toFixed(1), unit: 'lít/phút' },
        { label: 'Công suất chuyển hóa nghỉ', value: basalPowerW.toFixed(0), unit: 'W' },
      ],
      'Hai trái tim đòi hỏi hệ van đồng bộ pha chính xác và tiêu tốn thêm oxy cho chính cơ tim nếu tổng kháng lực mạch máu không thay đổi.',
    );
  },

  // 14. Total Recall Memory vs Forgetting Pruning Curve
  'sim-wi-14': (p) => {
    const pruneStrength = p.pruneStrength ?? 0.5;
    const ptsPruned: Array<[number, number]> = [];
    const ptsUnpruned: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const days = i;
      const noiseRatio = Math.min(95, 20 + days * (2.6 * (1 - 0.65 * pruneStrength)));
      ptsPruned.push([68 + (i / 30) * 470, H - 55 - noiseRatio * 2.1]);
      ptsUnpruned.push([68 + (i / 30) * 470, H - 55 - Math.min(98, 25 + days * 2.5) * 2.1]);
    }
    const retrievalAccuracy = Math.max(15, 92 - (1 - pruneStrength) * 58);
    return makeChartFrame(
      'Tỷ lệ nhiễu ký ức và khả năng tổng quát hóa theo mức độ quên chọn lọc',
      ptsPruned,
      '#0E7490',
      'Thời gian tích lũy ký ức (ngày)',
      'Tỷ lệ nhiễu trùng lặp (%)',
      [
        { label: 'Hiệu quả suy luận khái quát', value: retrievalAccuracy.toFixed(0), unit: '%' },
        { label: 'Dung lượng lưu trữ nén', value: `${(100 - pruneStrength * 60).toFixed(0)}`, unit: '% giữ lại' },
      ],
      'Quên có chọn lọc giúp não bộ loại bỏ chi tiết vụn vặt để khái quát hóa quy luật mới; nhớ tuyệt đối mọi giây làm tăng mạnh nhiễu truy xuất.',
      [{ kind: 'polyline', points: ptsUnpruned, stroke: '#94A3B8', strokeWidth: 1.8 }],
    );
  },

  // 15. Echolocation Angular Resolution vs Frequency
  'sim-wi-15': (p) => {
    const freqKhz = p.freqKhz ?? 40;
    const wavelengthMm = (343 / (freqKhz * 1000)) * 1000;
    const maxRangeM = Math.max(2, 45 - freqKhz * 0.42);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const f = 10 + (i / 25) * 90;
      const wl = (343 / (f * 1000)) * 1000;
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, wl * 5.2)]);
    }
    return makeChartFrame(
      'Độ phân giải bước sóng định vị tiếng vang theo tần số siêu âm',
      pts,
      '#0D9488',
      'Tần số phát (kHz)',
      'Bước sóng / chi tiết nhỏ nhất (mm)',
      [
        { label: 'Chi tiết nhỏ nhất phân biệt được', value: wavelengthMm.toFixed(1), unit: 'mm' },
        { label: 'Tầm phát hiện ước tính trong không khí', value: maxRangeM.toFixed(1), unit: 'm' },
      ],
      'Tần số càng cao phân biệt vật nhỏ càng nét nhưng bị không khí hấp thụ nhanh hơn nên tầm xa bị thu hẹp.',
    );
  },

  // 16. Pollinator Collapse & Food Web Trophic Impact
  'sim-wi-16': (p) => {
    const pollinatorRemain = p.pollinatorRemainPct ?? 20;
    const pts: Array<[number, number]> = [];
    for (let yr = 0; yr <= 15; yr++) {
      const bio = Math.max(12, 100 - (100 - pollinatorRemain) * 0.72 * (1 - Math.exp(-yr * 0.35)));
      pts.push([68 + (yr / 15) * 470, H - 55 - bio * 2.1]);
    }
    const fruitCropPct = Math.max(10, 15 + pollinatorRemain * 0.85);
    return makeChartFrame(
      'Suy giảm chuỗi thực vật lệ thuộc thụ phấn theo thời gian',
      pts,
      '#15803D',
      'Thời gian (năm)',
      'Sinh khối loài thụ phấn chéo (%)',
      [
        { label: 'Sản lượng cây trồng phụ thuộc thụ phấn', value: fruitCropPct.toFixed(0), unit: '%' },
        { label: 'Suy giảm đa dạng thực vật hoa', value: (100 - fruitCropPct).toFixed(0), unit: '%' },
      ],
      'Thiếu thụ phấn động vật tác động trực tiếp tới cây ăn quả, rau hạt và động vật ăn hạt, trong khi cây thụ phấn nhờ gió ít bị ảnh hưởng trực tiếp hơn.',
    );
  },

  // 17. Maximum Tree Height (Xylem Cavitation Limit)
  'sim-wi-17': (p) => {
    const tensionMpa = p.xylemTensionMpa ?? 1.5;
    const gravityG = p.gravityG ?? 1.0;
    const maxH = (tensionMpa * 1e6) / (1000 * 9.81 * gravityG);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const h = (i / 25) * 200;
      const pressureMpa = -0.00981 * gravityG * h - 0.25;
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, Math.abs(pressureMpa) * 55)]);
    }
    return makeChartFrame(
      'Áp suất âm trong mạch gỗ tăng theo chiều cao cây và trọng lực',
      pts,
      '#166534',
      'Chiều cao tán lá (m)',
      'Độ lớn áp suất hút âm (MPa)',
      [
        { label: 'Chiều cao giới hạn lý thuyết', value: Math.round(maxH).toString(), unit: 'm' },
        { label: 'Áp suất hút tại ngọn 100 m', value: (-0.00981 * gravityG * 100 - 0.25).toFixed(2), unit: 'MPa' },
      ],
      'Khi cột nước lên cao trên ~120 m ở trọng lực 1g, sức căng trong mạch gỗ vượt ngưỡng gây bọt khí (cavitation) làm gián đoạn dòng vận chuyển.',
    );
  },

  // 18. Genetic Diversity: Asexual vs Sexual Recombination Under Stress
  'sim-wi-18': (p) => {
    const mutationRate = p.mutationRate ?? 0.3;
    const sexualFraction = p.sexualFraction ?? 0.5;
    const ptsSex: Array<[number, number]> = [];
    const ptsAsex: Array<[number, number]> = [];
    for (let g = 0; g <= 30; g++) {
      const fAsex = Math.max(5, 100 * Math.exp(-g * mutationRate * 0.14));
      const fSex = Math.max(25, 100 * Math.exp(-g * mutationRate * 0.14 * (1 - 0.72 * sexualFraction)));
      ptsAsex.push([68 + (g / 30) * 470, H - 55 - fAsex * 2.1]);
      ptsSex.push([68 + (g / 30) * 470, H - 55 - fSex * 2.1]);
    }
    return makeChartFrame(
      'Tích tụ đột biến có hại (Bánh răng Muller) qua các thế hệ',
      ptsSex,
      '#15803D',
      'Số thế hệ',
      'Thích nghi quần thể (%)',
      [
        { label: 'Khả năng thích nghi với ký sinh mới', value: `${(40 + sexualFraction * 55).toFixed(0)}`, unit: '%' },
      ],
      'Sinh sản vô tính nhân bản nhanh nhưng tích tụ dần đột biến có hại và dễ tổn thương đồng loạt trước mầm bệnh mới hơn sinh sản hữu tính.',
      [{ kind: 'polyline', points: ptsAsex, stroke: '#B91C1C', strokeWidth: 2 }],
    );
  },

  // 19. Food Spoilage Q10 Temperature Rule (Why Refrigerators Matter)
  'sim-wi-19': (p) => {
    const tempC = p.tempC ?? 25;
    const rate = Math.pow(2.2, (tempC - 4) / 10);
    const shelfDays = Math.max(0.5, 14 / rate);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const tc = 0 + i;
      const d = Math.min(20, 14 / Math.pow(2.2, (tc - 4) / 10));
      pts.push([68 + (i / 30) * 470, H - 55 - d * 10]);
    }
    return makeChartFrame(
      'Thời gian an toàn thực phẩm tươi theo nhiệt độ bảo quản',
      pts,
      '#B45309',
      'Nhiệt độ bảo quản (độ C)',
      'Thời hạn bảo quản tương đối (ngày)',
      [
        { label: 'Hệ số tăng sinh vi sinh vs tủ lạnh 4°C', value: rate.toFixed(1), unit: 'lần' },
        { label: 'Thời hạn ước tính (mô hình Q10)', value: shelfDays.toFixed(1), unit: 'ngày' },
      ],
      'Không có tủ lạnh làm tốc độ phản ứng enzyme và nhân đôi vi khuẩn tăng theo hàm mũ theo quy tắc nhiệt độ Q10.',
    );
  },

  // 20. 1 Million Coin Flips: Longest Streak & Standard Error
  'sim-wi-20': (p) => {
    const flipsK = p.flipsThousands ?? 1000;
    const expectedStreak = Math.log2(flipsK * 1000) - 1;
    const relErrPct = (0.5 / Math.sqrt(flipsK * 1000)) * 100;
    const rng = createSeededRng(Math.round(flipsK));
    const pts: Array<[number, number]> = [];
    let heads = 0;
    for (let i = 1; i <= 50; i++) {
      if (rng() < 0.5) heads++;
      const frac = heads / i;
      pts.push([68 + (i / 50) * 470, H - 55 - frac * 220]);
    }
    return makeChartFrame(
      'Hội tụ về 0,5 và chuỗi liên tiếp dài nhất theo số lần tung đồng xu',
      pts,
      '#4338CA',
      'Tiến trình mẫu thử',
      'Tỷ lệ mặt ngửa tích lũy',
      [
        { label: 'Chuỗi ngửa liên tiếp kỳ vọng', value: expectedStreak.toFixed(1), unit: 'lần liên tiếp' },
        { label: 'Sai lệch chuẩn tỷ lệ', value: `+/- ${relErrPct.toFixed(2)}`, unit: '%' },
      ],
      'Tung 1 triệu lần chắc chắn xuất hiện chuỗi gần 20 mặt giống nhau liên tiếp do quy luật xác suất, hoàn toàn không phải đồng xu bị lệch.',
    );
  },

  // 21. 10 km Mega-Tower Compressive Tapering (Self-Weight Limit)
  'sim-wi-21': (p) => {
    const heightKm = p.heightKm ?? 10;
    const sigmaMpa = p.materialStrengthMpa ?? 400;
    const rho = 7850;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const zKm = (i / 25) * heightKm;
      const areaFactor = Math.exp((rho * 9.81 * (heightKm - zKm) * 1000) / (sigmaMpa * 1e6));
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, areaFactor * 60)]);
    }
    const baseRatio = Math.exp((rho * 9.81 * heightKm * 1000) / (sigmaMpa * 1e6));
    return makeChartFrame(
      'Tỷ lệ phình chân đế theo chiều cao tháp dưới trọng lượng bản thân',
      pts,
      '#C2410C',
      'Độ cao so với mặt đất',
      'Tiết diện yêu cầu (hệ số e^(rho*g*h/sigma))',
      [
        { label: 'Tỷ số tiết diện đáy / đỉnh', value: `${baseRatio.toFixed(2)}`, unit: 'lần' },
        { label: 'Ứng suất chân đế nếu thẳng đứng', value: ((rho * 9.81 * heightKm * 1000) / 1e6).toFixed(0), unit: 'MPa' },
      ],
      'Tháp cực cao không thể có vách đứng đều vì trọng lượng bản thân tăng theo hàm mũ, buộc chân đế phải mở rộng liên tục.',
    );
  },

  // 22. Phantom Traffic Jam & Speed Variation
  'sim-wi-22': (p) => {
    const densityVehKm = p.densityVehKm ?? 45;
    const reactionSec = p.reactionSec ?? 1.2;
    const jamWaveSpeed = Math.max(5, 30 - densityVehKm * 0.28 * reactionSec);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const k = 5 + (i / 30) * 95;
      const flow = k * Math.max(2, 95 - k * 0.92 * reactionSec);
      pts.push([68 + (i / 30) * 470, H - 55 - Math.min(220, flow * 0.085)]);
    }
    return makeChartFrame(
      'Biểu đồ cơ bản lưu lượng xe và sóng ùn tắc lan truyền ngược',
      pts,
      '#0F766E',
      'Mật độ xe (xe/km)',
      'Lưu lượng qua nút (xe/giờ)',
      [
        { label: 'Tốc độ dòng xe ổn định', value: jamWaveSpeed.toFixed(1), unit: 'km/h' },
        { label: 'Ngưỡng kích hoạt kẹt xe tự phát', value: densityVehKm > 38 ? 'Cao (dễ kẹt sóng)' : 'Ổn định' },
      ],
      'Khi mật độ vượt ngưỡng tới hạn, chỉ một lần rà phanh nhỏ đủ khuếch đại thành sóng dừng xe lan truyền ngược nhiều kilomet.',
    );
  },

  // 23. Zero-Cache CPU Penalty vs Zero-Latency Fiber Network
  'sim-wi-23': (p) => {
    const cacheHitPct = p.cacheHitPct ?? 95;
    const dramCycles = p.dramLatencyCycles ?? 250;
    const avgCycles = (cacheHitPct / 100) * 4 + (1 - cacheHitPct / 100) * dramCycles;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const hit = (i / 25) * 99;
      const cyc = (hit / 100) * 4 + (1 - hit / 100) * dramCycles;
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, cyc * 0.85)]);
    }
    return makeChartFrame(
      'Số chu kỳ chờ bộ nhớ trung bình theo tỷ lệ trúng bộ nhớ đệm Cache',
      pts,
      '#1D4ED8',
      'Tỷ lệ Cache Hit (%)',
      'Chu kỳ trễ trung bình',
      [
        { label: 'Chu kỳ chờ trung bình mỗi lệnh đọc', value: avgCycles.toFixed(1), unit: 'chu kỳ' },
        { label: 'Hệ số chậm đi nếu tắt Cache (0%)', value: `${(dramCycles / avgCycles).toFixed(1)}`, unit: 'lần chậm hơn' },
      ],
      'Không có bộ nhớ cache, CPU hiện đại phải chờ hàng trăm chu kỳ mỗi lần truy xuất RAM, làm giảm tốc độ tính toán hàng chục lần.',
    );
  },

  // 24. AI Continual Learning: Catastrophic Forgetting vs Experience Replay
  'sim-wi-24': (p) => {
    const replayRatio = p.replayRatio ?? 0.3;
    const pts: Array<[number, number]> = [];
    for (let t = 0; t <= 20; t++) {
      const retain = Math.max(15, 100 * Math.exp(-t * 0.18 * (1 - 0.82 * replayRatio)));
      pts.push([68 + (t / 20) * 470, H - 55 - retain * 2.1]);
    }
    const after20 = Math.max(15, 100 * Math.exp(-20 * 0.18 * (1 - 0.82 * replayRatio)));
    return makeChartFrame(
      'Độ chính xác nhiệm vụ cũ khi AI học liên tiếp các nhiệm vụ mới',
      pts,
      '#4F46E5',
      'Số nhiệm vụ mới đã học tiếp',
      'Độ chính xác nhiệm vụ đầu (%)',
      [
        { label: 'Giữ lại kiến thức cũ sau 20 đợt học', value: after20.toFixed(1), unit: '%' },
      ],
      'Mạng nơ ron thay đổi trọng số dùng chung khi học tác vụ mới sẽ xóa đè biểu diễn cũ trừ khi có cơ chế phát lại ký ức hoặc điều chuẩn trọng số.',
    );
  },

  // 25. Paradox of Thrift & Velocity of Money in Closed Economy
  'sim-wi-25': (p) => {
    const savePropensity = p.saveRatePct ?? 40;
    const velocity = Math.max(0.5, 4 * (1 - savePropensity / 105));
    const gdpProxy = 100 * velocity;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const sr = 5 + (i / 25) * 85;
      const v = Math.max(0.4, 4 * (1 - sr / 105));
      pts.push([68 + (i / 25) * 470, H - 55 - v * 52]);
    }
    return makeChartFrame(
      'Vòng quay tiền tệ ngắn hạn theo xu hướng tiết kiệm đồng loạt',
      pts,
      '#1E40AF',
      'Tỷ lệ giữ lại không chi tiêu (%)',
      'Tổng cầu tương đối',
      [
        { label: 'Tốc độ vòng quay tiền tương đối', value: velocity.toFixed(2), unit: 'vòng/kỳ' },
        { label: 'Chỉ số tổng chi tiêu kỳ vọng', value: gdpProxy.toFixed(0), unit: 'điểm (mô hình đơn giản)' },
      ],
      'Trong ngắn hạn khi đầu tư không tự động hấp thụ hết khoản tiết kiệm tăng thêm, mọi người cùng thắt chặt chi tiêu làm tổng thu nhập chung co lại.',
    );
  },

  // 26. Synchronized Global Power Grid Morning Spike
  'sim-wi-26': (p) => {
    const syncPct = p.syncLevelPct ?? 85;
    const pts: Array<[number, number]> = [];
    for (let h = 0; h <= 24; h++) {
      const sigma = 4.5 - 3.6 * (syncPct / 100);
      const load = 1 + (2.4 * (syncPct / 100)) * Math.exp(-Math.pow(h - 7.5, 2) / (2 * sigma * sigma));
      pts.push([68 + (h / 24) * 470, H - 55 - Math.min(220, load * 60)]);
    }
    const peakRatio = 1 + 2.4 * (syncPct / 100);
    return makeChartFrame(
      'Đỉnh phụ tải điện quốc gia nếu mọi người thức dậy và bật thiết bị cùng giờ',
      pts,
      '#334155',
      'Giờ trong ngày (0h - 24h)',
      'Hệ số phụ tải lưới điện',
      [
        { label: 'Phụ tải đỉnh so với công suất nền', value: `${peakRatio.toFixed(2)}`, unit: 'lần' },
        { label: 'Rủi ro quá tải trạm biến áp', value: peakRatio > 2.4 ? 'Rất cao nếu thiếu dự phòng' : 'Trong ngưỡng cân bằng' },
      ],
      'Lệch múi giờ và lịch sinh hoạt phân tán giúp san phẳng nhu cầu điện và băng thông; đồng bộ hóa hoàn toàn buộc hạ tầng phải gánh đỉnh khổng lồ.',
    );
  },

  // 27. Conditional Knowledge Diffusion (Earlier Printing Press Counterfactual)
  'sim-wi-27': (p) => {
    const copyCostRatio = p.copyCostRatio ?? 0.2;
    const literacyBase = p.initialLiteracyPct ?? 12;
    const pts: Array<[number, number]> = [];
    for (let c = 0; c <= 20; c++) {
      const k = 0.08 + (1 - copyCostRatio) * 0.24;
      const lit = 100 / (1 + ((100 - literacyBase) / literacyBase) * Math.exp(-k * c));
      pts.push([68 + (c / 20) * 470, H - 55 - lit * 2.1]);
    }
    return makeChartFrame(
      'Mô hình lan truyền tri thức có điều kiện theo chi phí sao chép văn bản',
      pts,
      '#B45309',
      'Chu kỳ truyền bá (thập kỷ)',
      'Tỷ lệ tiếp cận tri thức (%)',
      [
        { label: 'Chi phí bản sao tương đối', value: `${(copyCostRatio * 100).toFixed(0)}`, unit: '% chép tay' },
        { label: 'Lưu ý mô hình', value: 'Phản thực tế có điều kiện, phụ thuộc thể chế và ngôn ngữ' },
      ],
      'Giảm chi phí nhân bản văn bản thúc đẩy lưu giữ tri thức, nhưng tác động thực tế còn phụ thuộc hạ tầng giấy, hệ thống chữ viết và thể chế giáo dục.',
    );
  },

  // 28. Urban Green Roofs & Surface Cooling Balance
  'sim-wi-28': (p) => {
    const greenCoverPct = p.greenCoverPct ?? 60;
    const tempDropC = (greenCoverPct / 100) * 2.8;
    const runoffRetention = (greenCoverPct / 100) * 55;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const g = (i / 25) * 100;
      pts.push([68 + (i / 25) * 470, H - 55 - (g / 100) * 190]);
    }
    return makeChartFrame(
      'Giảm nhiệt đảo đô thị và giữ nước mưa khi phủ xanh mái nhà',
      pts,
      '#047857',
      'Tỷ lệ mái nhà phủ xanh (%)',
      'Mức giảm nhiệt bề mặt tương đối',
      [
        { label: 'Giảm nhiệt độ không khí tầng thấp', value: `-${tempDropC.toFixed(1)}`, unit: '°C (ước lượng vùng)' },
        { label: 'Giữ lại lượng mưa bề mặt', value: `${runoffRetention.toFixed(0)}`, unit: '%' },
      ],
      'Thảm thực vật chuyển hóa một phần bức xạ Mặt Trời thành bay hơi nước thay vì nung nóng bê tông, hạ nhiệt cục bộ và giảm ngập úng ngắn hạn.',
    );
  },

  // 29. Microscopic Scale: Brownian Thermal Buffeting at Cell Scale
  'sim-wi-29': (p) => {
    const particleUm = p.particleSizeUm ?? 2.0;
    const tempK = p.tempK ?? 300;
    const diffusionCoeff = (1.38e-23 * tempK) / (6 * Math.PI * 0.001 * (particleUm * 0.5e-6));
    const rmsStepUm = Math.sqrt(2 * diffusionCoeff * 1.0) * 1e6;
    const rng = createSeededRng(Math.round(particleUm * 100 + tempK));
    const walkPts: Array<[number, number]> = [];
    let x = 300;
    let y = 185;
    for (let i = 0; i < 40; i++) {
      walkPts.push([x, y]);
      x = Math.max(80, Math.min(520, x + (rng() - 0.5) * Math.min(48, rmsStepUm * 14)));
      y = Math.max(60, Math.min(310, y + (rng() - 0.5) * Math.min(48, rmsStepUm * 14)));
    }
    return makeChartFrame(
      'Chuyển động Brown hỗn loạn ở kích thước tế bào (1 giây quan sát)',
      walkPts,
      '#0284C7',
      'Không gian mẫu 2D (tỷ lệ vi mô)',
      'Quỹ đạo va chạm nhiệt phân tử',
      [
        { label: 'Độ dịch chuyển RMS trong 1 giây', value: rmsStepUm.toFixed(2), unit: 'micromet' },
        { label: 'Nhiệt độ dung dịch', value: `${tempK}`, unit: 'K' },
      ],
      'Ở thang tế bào vài micromet, va chạm nhiệt ngẫu nhiên từ phân tử nước thắng thế quán tính, khiến vi hạt rung lắc liên tục.',
    );
  },

  // 30. Global Collective Book: Shelf Volume & Digital Compression
  'sim-wi-30': (p) => {
    const popB = p.writersB ?? 8.1;
    const wordsPerPerson = p.wordsPerPerson ?? 1;
    const totalWords = popB * 1e9 * wordsPerPerson;
    const books400p = totalWords / (12 * 38 * 400);
    const plainTextGb = (totalWords * 6.5) / 1e9;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const w = 1 + (i / 25) * 9;
      const vols = (popB * 1e9 * w) / (12 * 38 * 400);
      pts.push([68 + (i / 25) * 470, H - 55 - Math.min(220, (vols / 400000) * 180)]);
    }
    return makeChartFrame(
      'Quy mô sách chung khi mỗi người viết một số từ nhất định',
      pts,
      '#0D9488',
      'Số từ mỗi người đóng góp',
      'Số tập sách in 400 trang',
      [
        { label: 'Số tập sách in (400 trang/tập)', value: Math.round(books400p).toLocaleString('vi-VN'), unit: 'tập' },
        { label: 'Dung lượng văn bản số thuần', value: plainTextGb.toFixed(1), unit: 'GB' },
      ],
      'Một cuốn sách tổng hợp vài chục nghìn tập giấy trên kệ vật lý lại chỉ chiếm vài chục gigabyte văn bản thuần trên một ổ đĩa hiện đại.',
    );
  },
};
