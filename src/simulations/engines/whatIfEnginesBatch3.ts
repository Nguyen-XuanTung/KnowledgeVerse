import { createSeededRng, rk4Step } from '../core/mathCore.ts';
import type { SimComputeFn, SimFrame, SimShape } from '../types.ts';

const W = 600;
const H = 360;

function sciStr(v: number): string {
  if (!Number.isFinite(v)) return '0';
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

function outOfDomainFrame(title: string, message: string, readouts: SimFrame['readouts']): SimFrame {
  return {
    width: W,
    height: H,
    shapes: [
      { kind: 'text', x: W / 2, y: 28, text: title, align: 'center', size: 14, color: '#B91C1C' },
      { kind: 'rect', x: 70, y: 120, w: 460, h: 110, fill: '#FEF2F2', stroke: '#DC2626', strokeWidth: 2 },
      { kind: 'text', x: W / 2, y: 168, text: 'Tham số đầu vào nằm ngoài miền hợp lệ vật lý', align: 'center', size: 13, color: '#991B1B' },
      { kind: 'text', x: W / 2, y: 194, text: message, align: 'center', size: 11, color: '#7F1D1D' },
    ],
    readouts,
    interpretation: message,
  };
}

function simulateCoffeeCooling(emissivity: number, totalMinutes: number): Array<{ min: number; tempC: number }> {
  const sigma = 5.670374e-8;
  const areaM2 = 0.03;
  const heatCapacity = 0.35 * 4184; // 0.35 L coffee
  const tEnvK = 298.15; // 25 C
  const dtSec = 15;
  const totalSteps = Math.max(1, Math.round((totalMinutes * 60) / dtSec));
  let state = [363.15]; // 90 C
  const series: Array<{ min: number; tempC: number }> = [{ min: 0, tempC: 90 }];
  const sampleEvery = Math.max(1, Math.floor(totalSteps / 40));

  for (let i = 1; i <= totalSteps; i++) {
    state = rk4Step(state, dtSec, ([tK]) => {
      const clampedT = Math.max(tEnvK, tK!);
      const dTdt = -(emissivity * sigma * areaM2 * (Math.pow(clampedT, 4) - Math.pow(tEnvK, 4))) / heatCapacity;
      return [dTdt];
    });
    if (i % sampleEvery === 0 || i === totalSteps) {
      series.push({ min: (i * dtSec) / 60, tempC: state[0]! - 273.15 });
    }
  }
  return series;
}

function rocketPayloadFraction(ispSec: number, structuralFrac: number, stages: number, deltaV = 9300): number {
  const ve = ispSec * 9.80665;
  const dvStage = deltaV / stages;
  const massRatio = Math.exp(dvStage / ve);
  const stagePayload = (1 / massRatio - structuralFrac) / (1 - structuralFrac);
  if (stagePayload <= 0) return 0;
  return Math.pow(stagePayload, stages);
}

export const whatIfEnginesBatch3: Record<string, SimComputeFn> = {
  // 51. Isostasy & Maximum Mountain Height
  'sim-wi-51': (p) => {
    const gravityG = p.gravityG ?? 1.0;
    const strengthMpa = p.rockStrengthMpa ?? 250;
    if (!Number.isFinite(gravityG) || gravityG <= 0 || !Number.isFinite(strengthMpa) || strengthMpa <= 0) {
      return outOfDomainFrame(
        'Đẳng tĩnh và chiều cao núi cực đại',
        'Trọng lực và độ bền nén của đá phải dương.',
        [{ label: 'Trọng lực g', value: String(gravityG), unit: 'g' }],
      );
    }

    const rhoRock = 2700;
    const rhoMantle = 3300;
    const gMs2 = gravityG * 9.81;
    const hMaxKm = (strengthMpa * 1e6) / (rhoRock * gMs2 * 1000);
    const rootDepthKm = hMaxKm * (rhoRock / (rhoMantle - rhoRock));

    const maxPlotKm = Math.max(30, Math.min(120, (strengthMpa * 1e6) / (rhoRock * 0.14 * 9.81 * 1000) * 1.05));
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const gVal = 0.14 + (i / 40) * (2.5 - 0.14);
      const hVal = (strengthMpa * 1e6) / (rhoRock * gVal * 9.81 * 1000);
      const x = 68 + ((gVal - 0.14) / (2.5 - 0.14)) * 470;
      const y = H - 55 - Math.min(210, (hVal / maxPlotKm) * 210);
      pts.push([x, y]);
    }

    const toCoord = (gVal: number): [number, number] => {
      const hVal = (strengthMpa * 1e6) / (rhoRock * gVal * 9.81 * 1000);
      const x = 68 + (Math.max(0, Math.min(1, (gVal - 0.14) / (2.5 - 0.14)))) * 470;
      const y = H - 55 - Math.min(210, (hVal / maxPlotKm) * 210);
      return [x, y];
    };

    const [titanX, titanY] = toCoord(0.14);
    const [marsX, marsY] = toCoord(0.38);
    const [earthX, earthY] = toCoord(1.0);
    const [curX, curY] = toCoord(gravityG);

    const extraShapes: SimShape[] = [
      { kind: 'circle', x: titanX, y: titanY, r: 4, fill: '#D97706' },
      { kind: 'text', x: titanX + 8, y: titanY + 4, text: 'Titan (0,14g)', align: 'left', size: 10, color: '#B45309' },
      { kind: 'circle', x: marsX, y: marsY, r: 4, fill: '#EA580C' },
      { kind: 'text', x: marsX + 8, y: marsY - 4, text: 'Sao Hỏa (0,38g)', align: 'left', size: 10, color: '#C2410C' },
      { kind: 'circle', x: earthX, y: earthY, r: 4, fill: '#2563EB' },
      { kind: 'text', x: earthX + 8, y: earthY - 6, text: 'Trái Đất (1,0g)', align: 'left', size: 10, color: '#1D4ED8' },
      { kind: 'circle', x: curX, y: curY, r: 6, fill: '#DC2626', stroke: '#7F1D1D', strokeWidth: 1.5 },
    ];

    return makeChartFrame(
      'Chiều cao núi cực đại theo trọng lực h_max = sigma_y / (rho*g)',
      pts,
      '#0F766E',
      'Gia tốc trọng trường g (0,14 g tới 2,50 g)',
      'Chiều cao núi cực đại (km)',
      [
        { label: 'Chiều cao núi cực đại h_max', value: hMaxKm.toFixed(2), unit: 'km' },
        { label: 'Chiều sâu rễ đẳng tĩnh Airy', value: rootDepthKm.toFixed(1), unit: 'km' },
        { label: 'Áp suất chảy dẻo tại chân núi', value: strengthMpa.toFixed(0), unit: 'MPa' },
        { label: 'Tỷ lệ so với đỉnh Everest (8,85 km)', value: (hMaxKm / 8.849).toFixed(2), unit: 'lần' },
      ],
      `Với độ bền đá ${strengthMpa} MPa tại trọng trường ${gravityG.toFixed(2)} g, núi cao tối đa ${hMaxKm.toFixed(2)} km và kéo rễ vỏ lục địa sâu ${rootDepthKm.toFixed(1)} km xuống lớp manti trước khi đá nền bị ép chảy dẻo.`,
      extraShapes,
    );
  },

  // 52. Planetary Radiative Equilibrium Temperature vs Orbital Distance
  'sim-wi-52': (p) => {
    const distanceAu = p.distanceAu ?? 1.0;
    const albedo = p.albedo ?? 0.30;
    const greenhouseK = p.greenhouseK ?? 33;
    if (
      !Number.isFinite(distanceAu) ||
      distanceAu <= 0 ||
      !Number.isFinite(albedo) ||
      albedo < 0 ||
      albedo >= 1 ||
      !Number.isFinite(greenhouseK) ||
      greenhouseK < 0
    ) {
      return outOfDomainFrame(
        'Nhiệt độ cân bằng bức xạ hành tinh',
        'Khoảng cách quỹ đạo phải dương, suất phản chiếu trong [0, 1) và nhà kính không âm.',
        [{ label: 'Khoảng cách a', value: String(distanceAu), unit: 'AU' }],
      );
    }

    const tSun = 5778;
    const rSunM = 6.957e8;
    const auM = 1.496e11;
    const calcTemp = (aAu: number) => {
      const tEqK = tSun * Math.sqrt(rSunM / (2 * aAu * auM)) * Math.pow(1 - albedo, 0.25);
      const tSurfK = tEqK + greenhouseK;
      return { tEqK, tSurfK, tSurfC: tSurfK - 273.15 };
    };

    const cur = calcTemp(distanceAu);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const a = 0.5 + (i / 40) * 1.5;
      const tC = calcTemp(a).tSurfC;
      const x = 68 + ((a - 0.5) / 1.5) * 470;
      const y = H - 55 - Math.max(0, Math.min(210, ((tC + 100) / 320) * 210));
      pts.push([x, y]);
    }
    const zeroY = H - 55 - ((0 + 100) / 320) * 210;
    const boilY = H - 55 - ((100 + 100) / 320) * 210;
    const curX = 68 + ((Math.max(0.5, Math.min(2.0, distanceAu)) - 0.5) / 1.5) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((cur.tSurfC + 100) / 320) * 210));

    return makeChartFrame(
      'Nhiệt độ bề mặt cân bằng bức xạ T(a) từ 0,5 đến 2,0 AU',
      pts,
      '#EA580C',
      'Khoảng cách quỹ đạo a (AU)',
      'Nhiệt độ bề mặt (°C)',
      [
        { label: 'Nhiệt độ bức xạ trần T_eq', value: `${cur.tEqK.toFixed(1)} K (${(cur.tEqK - 273.15).toFixed(1)} °C)`, unit: '' },
        { label: 'Nhiệt độ bề mặt sau nhà kính', value: cur.tSurfC.toFixed(1), unit: '°C' },
        { label: 'Nhiệt độ tuyệt đối bề mặt', value: cur.tSurfK.toFixed(1), unit: 'K' },
        { label: 'Hằng số bức xạ tại vị trí a', value: Math.round(1361 / (distanceAu * distanceAu)).toString(), unit: 'W/m²' },
      ],
      `Tại ${distanceAu.toFixed(2)} AU với suất phản chiếu ${albedo.toFixed(2)}, nhiệt độ cân bằng không khí quyển là ${(cur.tEqK - 273.15).toFixed(1)} °C; cộng thêm ${greenhouseK} K hiệu ứng nhà kính đưa bề mặt lên ${cur.tSurfC.toFixed(1)} °C.`,
      [
        { kind: 'line', x1: 68, y1: zeroY, x2: 538, y2: zeroY, stroke: '#2563EB', strokeWidth: 1.2, dashed: true },
        { kind: 'text', x: 535, y: zeroY + 12, text: '0 °C (đóng băng)', align: 'right', size: 10, color: '#2563EB' },
        { kind: 'line', x1: 68, y1: boilY, x2: 538, y2: boilY, stroke: '#DC2626', strokeWidth: 1.2, dashed: true },
        { kind: 'text', x: 535, y: boilY - 5, text: '100 °C (sôi nước)', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 53. GPS Relativistic Clock Drift & Position Error
  'sim-wi-53': (p) => {
    const days = p.daysUncorrected ?? 1.0;
    const corrected = (p.enableRelativityCorrection ?? 0) >= 0.5;
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      return outOfDomainFrame(
        'Trôi đồng hồ tương đối tính vệ tinh GPS',
        'Số ngày phải nằm trong đoạn từ 0 đến 365 ngày.',
        [{ label: 'Số ngày', value: String(days), unit: 'ngày' }],
      );
    }

    const grUsPerDay = 45.9;
    const srUsPerDay = -7.2;
    const rawDailyUs = grUsPerDay + srUsPerDay; // +38.7 us/day
    const effectiveDailyUs = corrected ? 0 : rawDailyUs;
    const accumulatedUs = effectiveDailyUs * days;
    const cKmPerUs = 299792.458 / 1e6; // ~0.299792 km/us
    const posErrorKm = Math.abs(accumulatedUs) * cKmPerUs;

    const maxPlotDays = Math.max(10, Math.ceil(days));
    const maxErrKm = rawDailyUs * cKmPerUs * maxPlotDays;
    const ptsUncorrected: Array<[number, number]> = [];
    const ptsCorrected: Array<[number, number]> = [];
    for (let i = 0; i <= 20; i++) {
      const d = (i / 20) * maxPlotDays;
      const errRaw = rawDailyUs * cKmPerUs * d;
      const x = 68 + (i / 20) * 470;
      ptsUncorrected.push([x, H - 55 - (errRaw / maxErrKm) * 210]);
      ptsCorrected.push([x, H - 55]);
    }
    const curX = 68 + (days / maxPlotDays) * 470;
    const curY = H - 55 - (posErrorKm / maxErrKm) * 210;

    return makeChartFrame(
      'Sai số định vị GPS tích lũy khi không hiệu chỉnh thuyết tương đối',
      corrected ? ptsCorrected : ptsUncorrected,
      corrected ? '#16A34A' : '#DC2626',
      `Thời gian hoạt động (0 tới ${maxPlotDays} ngày)`,
      'Sai số vị trí tích lũy (km)',
      [
        { label: 'Trôi đồng hồ ròng mỗi ngày', value: effectiveDailyUs.toFixed(1), unit: 'us/ngày' },
        { label: 'Độ lệch thời gian tích lũy', value: accumulatedUs.toFixed(1), unit: 'us' },
        { label: 'Sai số vị trí tích lũy', value: posErrorKm.toFixed(2), unit: 'km' },
        { label: 'Thành phần GR / SR', value: '+45,9 / -7,2', unit: 'us/ngày' },
      ],
      corrected
        ? `Khi bật hiệu chỉnh tương đối tính (giảm tần số dao động nguyên tử trên quỹ đạo r = 26.560 km, v = 3,87 km/s), độ trôi +38,7 us/ngày bị triệt tiêu hoàn toàn và sai số vị trí giữ ở mức 0,00 km.`
        : `Ở quỹ đạo 26.560 km, đồng hồ vệ tinh nhanh hơn mặt đất +45,9 us/ngày (GR) và chậm đi -7,2 us/ngày (SR), cộng dồn thành +38,7 us/ngày. Sau ${days.toFixed(1)} ngày không hiệu chỉnh, GPS lệch tới ${posErrorKm.toFixed(2)} km.`,
      [
        { kind: 'polyline', points: corrected ? ptsUncorrected : ptsCorrected, stroke: corrected ? '#FCA5A5' : '#16A34A', strokeWidth: 1.8 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: corrected ? '#15803D' : '#991B1B' },
      ],
    );
  },

  // 54. Relativistic Velocity Addition vs Galilean Addition
  'sim-wi-54': (p) => {
    const v1C = p.v1C ?? 0.8;
    const v2C = p.v2C ?? 0.8;
    if (!Number.isFinite(v1C) || v1C < 0 || v1C >= 1 || !Number.isFinite(v2C) || v2C < 0 || v2C >= 1) {
      return outOfDomainFrame(
        'Cộng vận tốc tương đối tính Einstein',
        'Vận tốc thành phần phải nằm trong [0, 1) theo đơn vị tốc độ ánh sáng c.',
        [{ label: 'v1 / c', value: String(v1C), unit: 'c' }],
      );
    }

    const vGalileo = v1C + v2C;
    const vRel = (v1C + v2C) / (1 + v1C * v2C);
    const gammaRel = 1 / Math.sqrt(1 - vRel * vRel);

    const ptsRel: Array<[number, number]> = [];
    const ptsGal: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const v2 = (i / 30) * 0.99;
      const x = 68 + (v2 / 0.99) * 470;
      const rel = (v1C + v2) / (1 + v1C * v2);
      const gal = v1C + v2;
      ptsRel.push([x, H - 55 - (rel / 2.0) * 210]);
      ptsGal.push([x, H - 55 - Math.min(210, (gal / 2.0) * 210)]);
    }
    const cLineY = H - 55 - (1.0 / 2.0) * 210;
    const curX = 68 + (v2C / 0.99) * 470;
    const curYRel = H - 55 - (vRel / 2.0) * 210;

    return makeChartFrame(
      `Cộng vận tốc khi giữ v1 = ${v1C.toFixed(2)} c: Einstein (xanh) vs Galilei (cam)`,
      ptsRel,
      '#1D4ED8',
      'Vận tốc tàu thứ hai v2 (theo đơn vị c)',
      'Vận tốc tổng hợp (c)',
      [
        { label: 'Vận tốc tương đối Einstein', value: vRel.toFixed(4), unit: 'c' },
        { label: 'Cộng cổ điển Galilei', value: vGalileo.toFixed(4), unit: 'c' },
        { label: 'Độ chênh lệch phi tuyến', value: (vGalileo - vRel).toFixed(4), unit: 'c' },
        { label: 'Hệ số Lorentz tổng hợp', value: gammaRel.toFixed(2), unit: '' },
      ],
      `Với v1 = ${v1C.toFixed(2)} c và v2 = ${v2C.toFixed(2)} c, phép cộng Galilei cho ${vGalileo.toFixed(2)} c vượt tốc độ ánh sáng, nhưng phép cộng Lorentz cho kết quả chính xác ${vRel.toFixed(4)} c, luôn nhỏ hơn c.`,
      [
        { kind: 'polyline', points: ptsGal, stroke: '#EA580C', strokeWidth: 2.0 },
        { kind: 'line', x1: 68, y1: cLineY, x2: 538, y2: cLineY, stroke: '#DC2626', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: 535, y: cLineY - 5, text: 'Giới hạn vũ trụ c = 1,00 c', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curYRel, r: 5.5, fill: '#1E40AF' },
      ],
    );
  },

  // 55. Gravity Tunnel Harmonic Oscillation Through Uniform Earth
  'sim-wi-55': (p, t) => {
    const radiusKm = p.radiusKm ?? 6371;
    const gSurface = p.surfaceGravity ?? 9.81;
    const timeScale = p.timeScale ?? 600;
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || !Number.isFinite(gSurface) || gSurface <= 0 || !Number.isFinite(timeScale) || timeScale <= 0) {
      return outOfDomainFrame(
        'Đường hầm trọng lực xuyên tâm hành tinh',
        'Bán kính hành tinh, trọng trường và tốc độ mô phỏng phải dương.',
        [{ label: 'Bán kính R', value: String(radiusKm), unit: 'km' }],
      );
    }

    const rM = radiusKm * 1000;
    const omega = Math.sqrt(gSurface / rM);
    const periodSec = 2 * Math.PI * Math.sqrt(rM / gSurface);
    const periodMin = periodSec / 60;
    const halfTripMin = periodMin / 2;
    const vMaxKms = (omega * rM) / 1000;

    const tSimSec = t * timeScale;
    const phase = omega * tSimSec;
    const zKm = radiusKm * Math.cos(phase);
    const vKms = -vMaxKms * Math.sin(phase);

    // Draw Earth cross-section on left and z(t) harmonic curve on right
    const cx = 145;
    const cy = 190;
    const rPx = 95;
    const podY = cy - (zKm / radiusKm) * rPx;

    const wavePts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const frac = i / 40;
      const x = 285 + frac * 265;
      const val = Math.cos(frac * 2 * Math.PI);
      const y = 190 - val * 85;
      wavePts.push([x, y]);
    }
    const phaseMod = ((phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const waveCurX = 285 + (phaseMod / (2 * Math.PI)) * 265;
    const waveCurY = 190 - Math.cos(phaseMod) * 85;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'text', x: W / 2, y: 26, text: 'Dao động điều hòa trong đường hầm trọng lực xuyên tâm', align: 'center', size: 14, color: '#0F172A' },
        { kind: 'circle', x: cx, y: cy, r: rPx, fill: '#DBEAFE', stroke: '#1D4ED8', strokeWidth: 2 },
        { kind: 'rect', x: cx - 7, y: cy - rPx, w: 14, h: 2 * rPx, fill: '#F8FAFC', stroke: '#64748B', strokeWidth: 1 },
        { kind: 'line', x1: cx - rPx - 8, y1: cy, x2: cx + rPx + 8, y2: cy, stroke: '#94A3B8', strokeWidth: 1, dashed: true },
        { kind: 'circle', x: cx, y: podY, r: 6.5, fill: '#DC2626', stroke: '#7F1D1D', strokeWidth: 1.5 },
        { kind: 'text', x: cx, y: cy + rPx + 22, text: `Mặt cắt hành tinh (R = ${radiusKm} km)`, align: 'center', size: 11, color: '#334155' },
        { kind: 'line', x1: 285, y1: 190, x2: 555, y2: 190, stroke: '#94A3B8', strokeWidth: 1.2 },
        { kind: 'line', x1: 285, y1: 90, x2: 285, y2: 290, stroke: '#94A3B8', strokeWidth: 1.2 },
        { kind: 'polyline', points: wavePts, stroke: '#0F766E', strokeWidth: 2.6 },
        { kind: 'circle', x: waveCurX, y: waveCurY, r: 5.5, fill: '#DC2626' },
        { kind: 'text', x: 418, y: 312, text: 'Quỹ tích z(t) = R cos(omega t) trong 1 chu kỳ', align: 'center', size: 11, color: '#475569' },
      ],
      readouts: [
        { label: 'Thời gian xuyên tâm nửa vòng', value: halfTripMin.toFixed(1), unit: 'phút' },
        { label: 'Chu kỳ toàn phần T', value: periodMin.toFixed(1), unit: 'phút' },
        { label: 'Vận tốc cực đại qua tâm', value: vMaxKms.toFixed(2), unit: 'km/s' },
        { label: 'Tọa độ / Vận tốc hiện tại', value: `${Math.round(zKm)} km / ${Math.abs(vKms).toFixed(2)} km/s`, unit: '' },
      ],
      interpretation: `Với bán kính ${radiusKm} km và trọng trường ${gSurface.toFixed(2)} m/s², khoang tàu rơi tự do xuyên qua tâm hành tinh mất ${halfTripMin.toFixed(1)} phút cho mỗi chiều đi và đạt tốc độ cực đại ${vMaxKms.toFixed(2)} km/s tại tâm.`,
    };
  },

  // 56. Simple Pendulum Clock Period & 24h Drift Across Worlds
  'sim-wi-56': (p, t) => {
    const presetIdx = Math.round(p.planetPreset ?? 1);
    const lengthM = p.lengthM ?? 0.994;
    if (!Number.isFinite(lengthM) || lengthM <= 0 || presetIdx < 0 || presetIdx > 3) {
      return outOfDomainFrame(
        'Đồng hồ quả lắc trên các thiên thể',
        'Chiều dài dây phải dương và chỉ số thiên thể nằm trong 0 đến 3.',
        [{ label: 'Chiều dài L', value: String(lengthM), unit: 'm' }],
      );
    }

    const worlds = [
      { name: 'Trái Đất', g: 9.81, color: '#2563EB' },
      { name: 'Mặt Trăng', g: 1.62, color: '#64748B' },
      { name: 'Sao Hỏa', g: 3.72, color: '#EA580C' },
      { name: 'Sao Mộc', g: 24.79, color: '#B45309' },
    ];
    const active = worlds[presetIdx]!;
    const tEarth = 2 * Math.PI * Math.sqrt(lengthM / 9.81);
    const tPlanet = 2 * Math.PI * Math.sqrt(lengthM / active.g);
    const clockHoursPer24h = 24 * Math.sqrt(active.g / 9.81);
    const driftHours = clockHoursPer24h - 24;

    const omega = (2 * Math.PI) / tPlanet;
    const theta = 0.42 * Math.cos(omega * t);
    const pivotX = 140;
    const pivotY = 82;
    const ropePx = 110 + lengthM * 30;
    const bobX = pivotX + ropePx * Math.sin(theta);
    const bobY = pivotY + ropePx * Math.cos(theta);

    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 26, text: `Chu kỳ con lắc và độ trôi đồng hồ 24h trên ${active.name}`, align: 'center', size: 14, color: '#0F172A' },
      { kind: 'line', x1: pivotX - 45, y1: pivotY, x2: pivotX + 45, y2: pivotY, stroke: '#334155', strokeWidth: 3 },
      { kind: 'line', x1: pivotX, y1: pivotY, x2: bobX, y2: bobY, stroke: '#475569', strokeWidth: 2 },
      { kind: 'circle', x: bobX, y: bobY, r: 12, fill: active.color, stroke: '#0F172A', strokeWidth: 1.5 },
      { kind: 'text', x: pivotX, y: 318, text: `g = ${active.g} m/s² (T = ${tPlanet.toFixed(2)} s)`, align: 'center', size: 11, color: '#334155' },
      { kind: 'line', x1: 280, y1: 285, x2: 560, y2: 285, stroke: '#94A3B8', strokeWidth: 1.5 },
    ];

    worlds.forEach((w, idx) => {
      const hrs = 24 * Math.sqrt(w.g / 9.81);
      const barH = (hrs / 40) * 195;
      const bx = 300 + idx * 66;
      const by = 285 - barH;
      shapes.push({
        kind: 'rect',
        x: bx,
        y: by,
        w: 44,
        h: barH,
        fill: idx === presetIdx ? w.color : '#CBD5E1',
        stroke: idx === presetIdx ? '#0F172A' : '#94A3B8',
        strokeWidth: idx === presetIdx ? 2 : 1,
      });
      shapes.push({ kind: 'text', x: bx + 22, y: by - 6, text: `${hrs.toFixed(1)}h`, align: 'center', size: 10, color: '#1E293B' });
      shapes.push({ kind: 'text', x: bx + 22, y: 304, text: w.name, align: 'center', size: 10, color: '#475569' });
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: `Chu kỳ T trên ${active.name}`, value: tPlanet.toFixed(3), unit: 's' },
        { label: 'Chu kỳ chuẩn trên Trái Đất', value: tEarth.toFixed(3), unit: 's' },
        { label: 'Giờ đồng hồ sau 24h thực', value: clockHoursPer24h.toFixed(2), unit: 'giờ' },
        { label: 'Độ trôi mỗi 24 giờ', value: `${driftHours >= 0 ? '+' : ''}${driftHours.toFixed(2)}`, unit: 'giờ/ngày' },
      ],
      interpretation: `Trên ${active.name} (g = ${active.g} m/s²), chu kỳ con lắc là ${tPlanet.toFixed(2)} s so với ${tEarth.toFixed(2)} s ở Trái Đất. Sau đúng 24 giờ thực tế, đồng hồ quả lắc chỉ hiển thị ${clockHoursPer24h.toFixed(2)} giờ (lệch ${driftHours >= 0 ? '+' : ''}${driftHours.toFixed(2)} giờ).`,
    };
  },

  // 57. Rotating Space Station Artificial Gravity & Head-to-Foot Gradient
  'sim-wi-57': (p, t) => {
    const radiusM = p.radiusM ?? 100;
    const targetG = p.targetGravityG ?? 1.0;
    const personH = p.personHeightM ?? 1.8;
    if (
      !Number.isFinite(radiusM) ||
      radiusM <= 2 ||
      !Number.isFinite(targetG) ||
      targetG <= 0 ||
      !Number.isFinite(personH) ||
      personH <= 0 ||
      personH >= radiusM
    ) {
      return outOfDomainFrame(
        'Trạm vũ trụ quay tạo trọng lực nhân tạo',
        'Bán kính trạm phải lớn hơn chiều cao người và trọng lực mục tiêu phải dương.',
        [{ label: 'Bán kính R', value: String(radiusM), unit: 'm' }],
      );
    }

    const aTarget = targetG * 9.81;
    const omega = Math.sqrt(aTarget / radiusM);
    const rpm = (omega * 60) / (2 * Math.PI);
    const vRimMs = omega * radiusM;
    const headG = (omega * omega * (radiusM - personH)) / 9.81;
    const gradientPct = (personH / radiusM) * 100;

    const pts: Array<[number, number]> = [];
    const maxRpmPlot = 10;
    for (let i = 0; i <= 40; i++) {
      const r = 20 + (i / 40) * 480;
      const w = Math.sqrt(aTarget / r);
      const rVal = (w * 60) / (2 * Math.PI);
      const x = 68 + ((r - 20) / 480) * 470;
      const y = H - 55 - Math.min(210, (rVal / maxRpmPlot) * 210);
      pts.push([x, y]);
    }
    const comfortY = H - 55 - (2 / maxRpmPlot) * 210;
    const curX = 68 + ((Math.max(20, Math.min(500, radiusM)) - 20) / 480) * 470;
    const curY = H - 55 - Math.min(210, (rpm / maxRpmPlot) * 210);

    // Animated rotating wheel inset in top-right
    const wx = 475;
    const wy = 112;
    const wr = 34;
    const angle = omega * t;
    const extraShapes: SimShape[] = [
      { kind: 'line', x1: 68, y1: comfortY, x2: 538, y2: comfortY, stroke: '#16A34A', strokeWidth: 1.4, dashed: true },
      { kind: 'text', x: 74, y: comfortY - 5, text: 'Ngưỡng êm ái <= 2 RPM', align: 'left', size: 10, color: '#15803D' },
      { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      { kind: 'circle', x: wx, y: wy, r: wr, fill: 'none', stroke: '#1D4ED8', strokeWidth: 3 },
      { kind: 'line', x1: wx - wr * Math.cos(angle), y1: wy - wr * Math.sin(angle), x2: wx + wr * Math.cos(angle), y2: wy + wr * Math.sin(angle), stroke: '#64748B', strokeWidth: 1.5 },
      { kind: 'line', x1: wx + wr * Math.sin(angle), y1: wy - wr * Math.cos(angle), x2: wx - wr * Math.sin(angle), y2: wy + wr * Math.cos(angle), stroke: '#64748B', strokeWidth: 1.5 },
      { kind: 'circle', x: wx + wr * Math.cos(angle), y: wy + wr * Math.sin(angle), r: 4, fill: '#DC2626' },
    ];

    return makeChartFrame(
      `Tốc độ quay RPM theo bán kính R tại trọng lực sàn ${targetG.toFixed(2)} g`,
      pts,
      '#1D4ED8',
      'Bán kính trạm R (20 m tới 500 m)',
      'Tốc độ quay (vòng/phút)',
      [
        { label: 'Tốc độ quay cần thiết', value: rpm.toFixed(2), unit: 'RPM' },
        { label: 'Vận tốc tiếp tuyến vành', value: vRimMs.toFixed(1), unit: 'm/s' },
        { label: `Trọng lực tại đầu (${personH.toFixed(1)} m)`, value: headG.toFixed(3), unit: 'g' },
        { label: 'Chênh lệch trọng lực đầu chân', value: gradientPct.toFixed(2), unit: '%' },
      ],
      `Trạm bán kính ${radiusM} m cần quay ở ${rpm.toFixed(2)} vòng/phút (vành chạy ${vRimMs.toFixed(1)} m/s) để đạt ${targetG.toFixed(2)} g ở sàn. Đầu người cao ${personH.toFixed(1)} m chịu ${headG.toFixed(3)} g, chênh lệch ${gradientPct.toFixed(2)}% so với bàn chân.`,
      extraShapes,
    );
  },

  // 58. Hagen-Poiseuille Vascular Flow (Q ~ r^4)
  'sim-wi-58': (p) => {
    const radiusPct = p.radiusPct ?? 50;
    const pressureBoost = p.pressureBoost ?? 1.0;
    if (!Number.isFinite(radiusPct) || radiusPct <= 0 || radiusPct > 100 || !Number.isFinite(pressureBoost) || pressureBoost <= 0) {
      return outOfDomainFrame(
        'Lưu lượng mạch máu Hagen-Poiseuille',
        'Bán kính lòng mạch phải trong (0, 100]% và hệ số áp suất phải dương.',
        [{ label: 'Bán kính còn lại', value: String(radiusPct), unit: '%' }],
      );
    }

    const rFrac = radiusPct / 100;
    const baseFlowPct = Math.pow(rFrac, 4) * 100;
    const actualFlowPct = baseFlowPct * pressureBoost;
    const reqPressureX = 1 / Math.pow(rFrac, 4);

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 35; i++) {
      const rP = 30 + (i / 35) * 70;
      const qP = Math.pow(rP / 100, 4) * 100;
      pts.push([68 + ((rP - 30) / 70) * 470, H - 55 - (qP / 100) * 210]);
    }
    const curX = 68 + ((Math.max(30, Math.min(100, radiusPct)) - 30) / 70) * 470;
    const curY = H - 55 - Math.min(210, (baseFlowPct / 100) * 210);

    // Artery cross-section inset top-left
    const ax = 155;
    const ay = 115;
    const rOuter = 34;
    const rInner = rOuter * rFrac;

    return makeChartFrame(
      'Lưu lượng máu tỷ lệ lũy thừa bậc bốn theo bán kính mạch (Q ~ r^4)',
      pts,
      '#DC2626',
      'Bán kính lòng mạch còn lại (% so với bình thường)',
      'Lưu lượng giữ nguyên áp suất (%)',
      [
        { label: 'Lưu lượng khi áp suất không đổi', value: baseFlowPct.toFixed(2), unit: '%' },
        { label: 'Lưu lượng thực tế sau tăng áp', value: actualFlowPct.toFixed(1), unit: '%' },
        { label: 'Sức cản mạch / Áp suất bù cần thiết', value: reqPressureX.toFixed(1), unit: 'lần' },
        { label: 'Diện tích mặt cắt còn lại', value: (rFrac * rFrac * 100).toFixed(1), unit: '%' },
      ],
      `Khi bán kính lòng mạch thu hẹp còn ${radiusPct}%, sức cản mạch tăng gấp ${reqPressureX.toFixed(1)} lần và lưu lượng tụt xuống chỉ còn ${baseFlowPct.toFixed(2)}% nếu chênh áp tim giữ nguyên.`,
      [
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
        { kind: 'circle', x: ax, y: ay, r: rOuter, fill: '#FDE68A', stroke: '#B45309', strokeWidth: 2 },
        { kind: 'circle', x: ax, y: ay, r: rInner, fill: '#EF4444', stroke: '#991B1B', strokeWidth: 1.5 },
        { kind: 'text', x: ax, y: ay + rOuter + 14, text: `Mặt cắt mạch (${radiusPct}%)`, align: 'center', size: 10, color: '#475569' },
      ],
    );
  },

  // 59. Tsunami Shallow-Water Speed & Green's Law Shoaling
  'sim-wi-59': (p) => {
    const deepH = p.deepDepthM ?? 4000;
    const shoreH = p.shoreDepthM ?? 10;
    const deepAmp = p.deepAmpM ?? 0.5;
    if (
      !Number.isFinite(deepH) ||
      deepH <= 0 ||
      !Number.isFinite(shoreH) ||
      shoreH <= 0 ||
      shoreH > deepH ||
      !Number.isFinite(deepAmp) ||
      deepAmp <= 0
    ) {
      return outOfDomainFrame(
        'Sóng thần nước nông và định luật Green',
        'Độ sâu phải dương và độ sâu vùng bờ không được vượt độ sâu ngoài khơi.',
        [{ label: 'Độ sâu bờ', value: String(shoreH), unit: 'm' }],
      );
    }

    const g = 9.81;
    const vDeepMs = Math.sqrt(g * deepH);
    const vShoreMs = Math.sqrt(g * shoreH);
    const shoalingGain = Math.pow(deepH / shoreH, 0.25);
    const shoreAmpM = deepAmp * shoalingGain;

    const ptsAmp: Array<[number, number]> = [];
    const ptsSpeed: Array<[number, number]> = [];
    const maxAmpScale = Math.max(4, deepAmp * Math.pow(deepH / 1, 0.25) * 0.65);
    const maxSpeedScale = Math.sqrt(g * 6000);
    for (let i = 0; i <= 40; i++) {
      // Plot from deepH down to shoreH left-to-right
      const frac = i / 40;
      const hVal = deepH * Math.pow(shoreH / deepH, frac);
      const amp = deepAmp * Math.pow(deepH / hVal, 0.25);
      const spd = Math.sqrt(g * hVal);
      const x = 68 + frac * 470;
      ptsAmp.push([x, H - 55 - Math.min(210, (amp / maxAmpScale) * 210)]);
      ptsSpeed.push([x, H - 55 - Math.min(210, (spd / maxSpeedScale) * 210)]);
    }

    return makeChartFrame(
      'Sóng thần tiến vào bờ: Biên độ dâng cao (xanh đậm) & Tốc độ giảm (cam)',
      ptsAmp,
      '#0369A1',
      `Tiến trình từ khơi (${deepH} m) vào vùng bờ (${shoreH} m)`,
      'Biên độ sóng dâng (m)',
      [
        { label: 'Tốc độ ngoài khơi (sqrt(g*H))', value: `${vDeepMs.toFixed(1)} m/s (${Math.round(vDeepMs * 3.6)} km/h)`, unit: '' },
        { label: 'Tốc độ gần bờ', value: `${vShoreMs.toFixed(1)} m/s (${(vShoreMs * 3.6).toFixed(1)} km/h)`, unit: '' },
        { label: 'Hệ số khuếch đại Green', value: shoalingGain.toFixed(2), unit: 'lần' },
        { label: 'Biên độ sóng tại bờ', value: shoreAmpM.toFixed(2), unit: 'm' },
      ],
      `Ngoài khơi sâu ${deepH} m, sóng thần lao đi với vận tốc ${Math.round(vDeepMs * 3.6)} km/h nhưng chỉ cao ${deepAmp.toFixed(1)} m. Khi vào vùng nước nông ${shoreH} m, tốc độ hãm còn ${(vShoreMs * 3.6).toFixed(1)} km/h và biên độ dựng cao gấp ${shoalingGain.toFixed(2)} lần lên ${shoreAmpM.toFixed(2)} m.`,
      [
        { kind: 'polyline', points: ptsSpeed, stroke: '#EA580C', strokeWidth: 2.0 },
        { kind: 'circle', x: 538, y: H - 55 - Math.min(210, (shoreAmpM / maxAmpScale) * 210), r: 5.5, fill: '#1D4ED8' },
      ],
    );
  },

  // 60. Subsonic Doppler Shift
  'sim-wi-60': (p) => {
    const mach = p.mach ?? 0.50;
    const f0 = p.baseFreqHz ?? 440;
    if (!Number.isFinite(mach) || mach < 0 || mach >= 1 || !Number.isFinite(f0) || f0 <= 0) {
      return outOfDomainFrame(
        'Dịch chuyển tần số Doppler cận âm',
        'Số Mach phải trong [0, 1) và tần số gốc f0 phải dương.',
        [{ label: 'Số Mach M', value: String(mach), unit: 'Mach' }],
      );
    }

    const ratioApp = 1 / (1 - mach);
    const ratioRec = 1 / (1 + mach);
    const fApp = f0 * ratioApp;
    const fRec = f0 * ratioRec;
    const maxScale = 6.0;

    const ptsApp: Array<[number, number]> = [];
    const ptsRec: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const m = 0.05 + (i / 40) * (0.92 - 0.05);
      const x = 68 + ((m - 0.05) / (0.92 - 0.05)) * 470;
      const rA = 1 / (1 - m);
      const rR = 1 / (1 + m);
      ptsApp.push([x, H - 55 - Math.min(210, (rA / maxScale) * 210)]);
      ptsRec.push([x, H - 55 - Math.min(210, (rR / maxScale) * 210)]);
    }
    const curX = 68 + ((Math.max(0.05, Math.min(0.92, mach)) - 0.05) / (0.92 - 0.05)) * 470;
    const curYA = H - 55 - Math.min(210, (ratioApp / maxScale) * 210);
    const curYR = H - 55 - Math.min(210, (ratioRec / maxScale) * 210);
    const oneY = H - 55 - (1 / maxScale) * 210;

    return makeChartFrame(
      'Tỷ số tần số Doppler cận âm: Tiến lại gần (đỏ) vs Rời xa (xanh)',
      ptsApp,
      '#DC2626',
      'Số Mach M của nguồn phát (0,05 tới 0,92)',
      'Tỷ số tần số f / f0',
      [
        { label: 'Hệ số tần số tiến lại gần', value: ratioApp.toFixed(3), unit: 'x' },
        { label: 'Hệ số tần số rời xa', value: ratioRec.toFixed(3), unit: 'x' },
        { label: 'Tần số nghe thấy (lại gần / rời xa)', value: `${Math.round(fApp)} / ${Math.round(fRec)}`, unit: 'Hz' },
        { label: 'Tỷ số chênh lệch tới/lùi', value: (ratioApp / ratioRec).toFixed(2), unit: 'lần' },
      ],
      `Tại Mach ${mach.toFixed(2)} với nguồn phát ${f0} Hz, âm thanh lao tới tăng lên ${ratioApp.toFixed(3)}x (${fApp.toFixed(1)} Hz) trong khi âm rời xa hạ xuống ${ratioRec.toFixed(3)}x (${fRec.toFixed(1)} Hz).`,
      [
        { kind: 'polyline', points: ptsRec, stroke: '#2563EB', strokeWidth: 2.5 },
        { kind: 'line', x1: 68, y1: oneY, x2: 538, y2: oneY, stroke: '#94A3B8', strokeWidth: 1.2, dashed: true },
        { kind: 'circle', x: curX, y: curYA, r: 5.5, fill: '#991B1B' },
        { kind: 'circle', x: curX, y: curYR, r: 5.5, fill: '#1D4ED8' },
      ],
    );
  },

  // 61. Stefan-Boltzmann Radiative Cooling in Ideal Vacuum Thermos
  'sim-wi-61': (p) => {
    const emissivity = p.emissivity ?? 0.03;
    const minutes = p.minutes ?? 180;
    if (!Number.isFinite(emissivity) || emissivity <= 0 || emissivity > 1 || !Number.isFinite(minutes) || minutes <= 0) {
      return outOfDomainFrame(
        'Nguội bức xạ trong bình chân không',
        'Độ phát xạ phải trong (0, 1] và thời gian theo dõi phải dương.',
        [{ label: 'Độ phát xạ', value: String(emissivity) }],
      );
    }

    const activeCurve = simulateCoffeeCooling(emissivity, minutes);
    const mirrorCurve = simulateCoffeeCooling(0.03, minutes);
    const blackCurve = simulateCoffeeCooling(0.95, minutes);

    const toPts = (curve: Array<{ min: number; tempC: number }>): Array<[number, number]> =>
      curve.map((pt) => [
        68 + (pt.min / minutes) * 470,
        H - 55 - Math.max(0, Math.min(210, ((pt.tempC - 20) / 75) * 210)),
      ]);

    const curEndC = activeCurve[activeCurve.length - 1]!.tempC;
    const mirrorEndC = mirrorCurve[mirrorCurve.length - 1]!.tempC;
    const blackEndC = blackCurve[blackCurve.length - 1]!.tempC;
    const initPowerW = emissivity * 5.670374e-8 * 0.03 * (Math.pow(363.15, 4) - Math.pow(298.15, 4));

    return makeChartFrame(
      'Đường nguội bức xạ cà phê 90 °C: Gương bạc (xanh) vs Thủy tinh đen (xám)',
      toPts(activeCurve),
      '#EA580C',
      `Thời gian trong bình chân không (0 tới ${minutes} phút)`,
      'Nhiệt độ cà phê (°C)',
      [
        { label: `Nhiệt độ cuối (epsilon=${emissivity.toFixed(2)})`, value: curEndC.toFixed(1), unit: '°C' },
        { label: 'Tham chiếu gương bạc (0,03)', value: mirrorEndC.toFixed(1), unit: '°C' },
        { label: 'Tham chiếu thủy tinh đen (0,95)', value: blackEndC.toFixed(1), unit: '°C' },
        { label: 'Công suất tỏa bức xạ ban đầu', value: initPowerW.toFixed(2), unit: 'W' },
      ],
      `Sau ${minutes} phút trong bình chân không lý tưởng (A = 0,030 m^2), cà phê từ 90 °C với độ phát xạ ${emissivity.toFixed(2)} hạ xuống ${curEndC.toFixed(1)} °C, so với ${mirrorEndC.toFixed(1)} °C ở bình mạ gương bạc và ${blackEndC.toFixed(1)} °C ở bình đen.`,
      [
        { kind: 'polyline', points: toPts(mirrorCurve), stroke: '#0284C7', strokeWidth: 1.8 },
        { kind: 'polyline', points: toPts(blackCurve), stroke: '#475569', strokeWidth: 1.8 },
        { kind: 'circle', x: 538, y: H - 55 - Math.max(0, Math.min(210, ((curEndC - 20) / 75) * 210)), r: 5.5, fill: '#C2410C' },
      ],
    );
  },

  // 62. Human Muscle Thermodynamic Efficiency & Sweat Evaporation
  'sim-wi-62': (p) => {
    const mechW = p.mechPowerW ?? 200;
    const effPct = p.efficiencyPct ?? 24;
    const hours = p.durationHours ?? 1.0;
    if (
      !Number.isFinite(mechW) ||
      mechW <= 0 ||
      !Number.isFinite(effPct) ||
      effPct <= 0 ||
      effPct >= 100 ||
      !Number.isFinite(hours) ||
      hours <= 0
    ) {
      return outOfDomainFrame(
        'Hiệu suất nhiệt động cơ bắp người',
        'Công suất cơ, thời gian phải dương và hiệu suất phải trong (0, 100)%.',
        [{ label: 'Hiệu suất', value: String(effPct), unit: '%' }],
      );
    }

    const eta = effPct / 100;
    const totalMetabolicW = mechW / eta;
    const wasteHeatW = totalMetabolicW - mechW;
    const lvJPerKg = 2.42e6;
    const sweatLitersPerHour = (wasteHeatW * 3600) / lvJPerKg;
    const totalSweatLiters = sweatLitersPerHour * hours;

    const maxSweatScale = ((mechW * (1 / 0.20 - 1)) * 3600) / lvJPerKg;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 35; i++) {
      const ePct = 20 + (i / 35) * 70;
      const heat = mechW * (100 / ePct - 1);
      const sLph = (heat * 3600) / lvJPerKg;
      pts.push([68 + ((ePct - 20) / 70) * 470, H - 55 - Math.min(210, (sLph / maxSweatScale) * 210)]);
    }
    const curX = 68 + ((Math.max(20, Math.min(90, effPct)) - 20) / 70) * 470;
    const curY = H - 55 - Math.min(210, (sweatLitersPerHour / maxSweatScale) * 210);

    return makeChartFrame(
      `Mồ hôi giải nhiệt theo hiệu suất cơ bắp ở công suất ${mechW} W`,
      pts,
      '#0284C7',
      'Hiệu suất chuyển hóa cơ bắp (%)',
      'Lượng mồ hôi bay hơi (lít/giờ)',
      [
        { label: 'Tổng công suất chuyển hóa', value: Math.round(totalMetabolicW).toString(), unit: 'W' },
        { label: 'Nhiệt lượng thải ra', value: Math.round(wasteHeatW).toString(), unit: 'W' },
        { label: 'Tốc độ bay hơi mồ hôi', value: sweatLitersPerHour.toFixed(3), unit: 'lít/giờ' },
        { label: `Tổng mồ hôi trong ${hours.toFixed(1)} giờ`, value: totalSweatLiters.toFixed(2), unit: 'lít' },
      ],
      `Để duy trì ${mechW} W công cơ học ở hiệu suất ${effPct}%, cơ thể đốt ${Math.round(totalMetabolicW)} W năng lượng và thải ${Math.round(wasteHeatW)} W nhiệt thừa, đòi hỏi bay hơi ${sweatLitersPerHour.toFixed(3)} lít mồ hôi mỗi giờ.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 63. Human Skin Photosynthesis Energy Budget
  'sim-wi-63': (p) => {
    const areaM2 = p.exposedAreaM2 ?? 1.0;
    const irradiance = p.solarIrradianceWm2 ?? 600;
    const effPct = p.photoEfficiencyPct ?? 2.0;
    const sunHours = p.sunHours ?? 6;
    if (
      !Number.isFinite(areaM2) ||
      areaM2 <= 0 ||
      !Number.isFinite(irradiance) ||
      irradiance <= 0 ||
      !Number.isFinite(effPct) ||
      effPct <= 0 ||
      !Number.isFinite(sunHours) ||
      sunHours <= 0
    ) {
      return outOfDomainFrame(
        'Ngân sách năng lượng quang hợp da người',
        'Diện tích, cường độ nắng, hiệu suất và số giờ nắng phải dương.',
        [{ label: 'Diện tích phơi nắng', value: String(areaM2), unit: 'm²' }],
      );
    }

    const dailyEnergyKj = (areaM2 * irradiance * (effPct / 100) * sunHours * 3600) / 1000;
    const dailyKcal = dailyEnergyKj / 4.184;
    const dailyNeedKcal = 2000;
    const pctDailyNeed = (dailyKcal / dailyNeedKcal) * 100;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const a = 0.2 + (i / 30) * 1.8;
      const kcal = (a * irradiance * (effPct / 100) * sunHours * 3600) / 4184;
      pts.push([68 + ((a - 0.2) / 1.8) * 470, H - 55 - Math.min(210, (kcal / 2200) * 210)]);
    }
    const needY = H - 55 - (2000 / 2200) * 210;
    const curX = 68 + ((Math.max(0.2, Math.min(2.0, areaM2)) - 0.2) / 1.8) * 470;
    const curY = H - 55 - Math.min(210, (dailyKcal / 2200) * 210);

    return makeChartFrame(
      'Năng lượng quang hợp thu được so với nhu cầu 2.000 kcal/ngày',
      pts,
      '#16A34A',
      'Diện tích da phơi nắng trực tiếp (0,2 tới 2,0 m²)',
      'Năng lượng tích lũy (kcal/ngày)',
      [
        { label: 'Năng lượng quang hợp thu được', value: dailyKcal.toFixed(1), unit: 'kcal/ngày' },
        { label: 'Năng lượng tương đương (kJ)', value: dailyEnergyKj.toFixed(1), unit: 'kJ/ngày' },
        { label: 'Tỷ lệ đáp ứng 2.000 kcal/ngày', value: pctDailyNeed.toFixed(2), unit: '%' },
        { label: 'Số ngày phơi nắng cho 1 ngày ăn', value: (dailyNeedKcal / Math.max(1e-6, dailyKcal)).toFixed(1), unit: 'ngày' },
      ],
      `Với ${areaM2.toFixed(1)} m² da phơi nắng ${sunHours} giờ ở ${irradiance} W/m² và hiệu suất ${effPct.toFixed(1)}%, cơ thể chỉ tổng hợp được ${dailyKcal.toFixed(1)} kcal (${pctDailyNeed.toFixed(2)}% nhu cầu 2.000 kcal/ngày).`,
      [
        { kind: 'line', x1: 68, y1: needY, x2: 538, y2: needY, stroke: '#DC2626', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: 535, y: needY - 5, text: 'Nhu cầu 2.000 kcal/ngày (8,37 MJ)', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#15803D' },
      ],
    );
  },

  // 64. Bayesian Base-Rate Fallacy (Medical & Face Recognition)
  'sim-wi-64': (p) => {
    const prevPct = p.prevalencePct ?? 0.1;
    const accPct = p.accuracyPct ?? 99.0;
    const popM = p.populationMillions ?? 1.0;
    if (
      !Number.isFinite(prevPct) ||
      prevPct <= 0 ||
      prevPct >= 100 ||
      !Number.isFinite(accPct) ||
      accPct <= 50 ||
      accPct >= 100 ||
      !Number.isFinite(popM) ||
      popM <= 0
    ) {
      return outOfDomainFrame(
        'Ngụy biện tỷ lệ gốc Bayes',
        'Tỷ lệ hiện mắc phải trong (0, 100)%, độ chính xác trong (50, 100)% và dân số dương.',
        [{ label: 'Tỷ lệ hiện mắc', value: String(prevPct), unit: '%' }],
      );
    }

    const prev = prevPct / 100;
    const acc = accPct / 100;
    const pop = popM * 1e6;
    const tp = pop * prev * acc;
    const fp = pop * (1 - prev) * (1 - acc);
    const totalPos = tp + fp;
    const ppvPct = (tp / totalPos) * 100;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const prPct = 0.01 + (i / 40) * (5.0 - 0.01);
      const pr = prPct / 100;
      const ppv = ((pr * acc) / (pr * acc + (1 - pr) * (1 - acc))) * 100;
      pts.push([68 + ((prPct - 0.01) / (5.0 - 0.01)) * 470, H - 55 - (ppv / 100) * 210]);
    }
    const curX = 68 + ((Math.max(0.01, Math.min(5.0, prevPct)) - 0.01) / (5.0 - 0.01)) * 470;
    const curY = H - 55 - (ppvPct / 100) * 210;

    return makeChartFrame(
      `Giá trị tiên đoán dương PPV theo tỷ lệ gốc (độ chính xác ${accPct.toFixed(1)}%)`,
      pts,
      '#7C3AED',
      'Tỷ lệ hiện mắc thực tế trong quần thể (0,01% tới 5,0%)',
      'Xác suất dương tính thật PPV (%)',
      [
        { label: 'Xác suất dương tính thật (PPV)', value: ppvPct.toFixed(2), unit: '%' },
        { label: 'Ca dương tính thật (TP)', value: Math.round(tp).toLocaleString('vi-VN'), unit: 'người' },
        { label: 'Ca báo động giả (FP)', value: Math.round(fp).toLocaleString('vi-VN'), unit: 'người' },
        { label: 'Tỷ lệ báo động giả trên mỗi ca thật', value: (fp / Math.max(1e-9, tp)).toFixed(2), unit: 'lần' },
      ],
      `Trong quần thể ${popM.toFixed(1)} triệu người với tỷ lệ hiện mắc ${prevPct.toFixed(2)}% và công cụ chính xác ${accPct.toFixed(1)}%, có ${Math.round(tp).toLocaleString('vi-VN')} ca thật và tới ${Math.round(fp).toLocaleString('vi-VN')} ca báo động giả, khiến PPV chỉ đạt ${ppvPct.toFixed(2)}%.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 65. Convergent Geometric Series vs Divergent Harmonic Series
  'sim-wi-65': (p) => {
    const termsN = Math.round(p.termsN ?? 20);
    if (!Number.isFinite(termsN) || termsN < 1 || termsN > 1000) {
      return outOfDomainFrame(
        'Chuỗi hình học hội tụ vs Chuỗi điều hòa phân kỳ',
        'Số hạng N phải là số nguyên trong đoạn 1 đến 1000.',
        [{ label: 'Số hạng N', value: String(termsN) }],
      );
    }

    let geomSum = 0; // sum_{k=0}^{N} (1/2)^k -> 2
    let harmSum = 0; // sum_{k=1}^{N} 1/k -> infty
    const geomSeries: number[] = [];
    const harmSeries: number[] = [];
    geomSum = 1; // k = 0 term
    for (let k = 1; k <= termsN; k++) {
      geomSum += Math.pow(0.5, k);
      harmSum += 1 / k;
      geomSeries.push(geomSum);
      harmSeries.push(harmSum);
    }

    const maxY = Math.max(3.0, harmSum * 1.1);
    const ptsGeom: Array<[number, number]> = [];
    const ptsHarm: Array<[number, number]> = [];
    const sampleStep = Math.max(1, Math.floor(termsN / 50));
    for (let i = 0; i < termsN; i += sampleStep) {
      const x = 68 + ((i + 1) / termsN) * 470;
      ptsGeom.push([x, H - 55 - (geomSeries[i]! / maxY) * 210]);
      ptsHarm.push([x, H - 55 - (harmSeries[i]! / maxY) * 210]);
    }
    if ((termsN - 1) % sampleStep !== 0 || termsN === 1) {
      ptsGeom.push([538, H - 55 - (geomSum / maxY) * 210]);
      ptsHarm.push([538, H - 55 - (harmSum / maxY) * 210]);
    }
    const limitY = H - 55 - (2.0 / maxY) * 210;

    return makeChartFrame(
      'Tổng riêng phần: Chuỗi hình học (xanh) vs Chuỗi điều hòa (cam)',
      ptsHarm,
      '#EA580C',
      `Chỉ số số hạng k (1 tới ${termsN})`,
      'Giá trị tổng tích lũy',
      [
        { label: `Tổng hình học S_${termsN} (k=0..N)`, value: geomSum.toFixed(6), unit: '' },
        { label: `Tổng điều hòa H_${termsN} (k=1..N)`, value: harmSum.toFixed(4), unit: '' },
        { label: 'Khoảng cách tới giới hạn 2', value: sciStr(2 - geomSum), unit: '' },
        { label: 'Số hạng tiếp theo 1/(N+1)', value: (1 / (termsN + 1)).toFixed(4), unit: '' },
      ],
      `Sau ${termsN} số hạng, chuỗi hình học sum (1/2)^k tiến sát giới hạn 2 ở mức ${geomSum.toFixed(6)}, trong khi chuỗi điều hòa H_N đã vượt lên ${harmSum.toFixed(4)} và tiếp tục tăng không bị chặn ra vô cực.`,
      [
        { kind: 'polyline', points: ptsGeom, stroke: '#16A34A', strokeWidth: 2.5 },
        { kind: 'line', x1: 68, y1: limitY, x2: 538, y2: limitY, stroke: '#15803D', strokeWidth: 1.3, dashed: true },
        { kind: 'text', x: 535, y: limitY - 5, text: 'Giới hạn hội tụ = 2,0', align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: 538, y: H - 55 - (harmSum / maxY) * 210, r: 5, fill: '#C2410C' },
      ],
    );
  },

  // 66. Tsiolkovsky Rocket Equation: SSTO vs 2-Stage vs 3-Stage to LEO
  'sim-wi-66': (p) => {
    const ispSec = p.ispSec ?? 350;
    const structPct = p.structuralRatioPct ?? 10;
    const stages = Math.round(p.stages ?? 2);
    if (
      !Number.isFinite(ispSec) ||
      ispSec <= 0 ||
      !Number.isFinite(structPct) ||
      structPct <= 0 ||
      structPct >= 50 ||
      stages < 1 ||
      stages > 5
    ) {
      return outOfDomainFrame(
        'Phương trình tên lửa Tsiolkovsky lên quỹ đạo LEO',
        'Isp phải dương, tỷ lệ vỏ trong (0, 50)% và số tầng từ 1 đến 5.',
        [{ label: 'Isp', value: String(ispSec), unit: 's' }],
      );
    }

    const eps = structPct / 100;
    const f1 = rocketPayloadFraction(ispSec, eps, 1) * 100;
    const f2 = rocketPayloadFraction(ispSec, eps, 2) * 100;
    const f3 = rocketPayloadFraction(ispSec, eps, 3) * 100;
    const fSel = rocketPayloadFraction(ispSec, eps, stages) * 100;
    const ve = ispSec * 9.80665;

    const maxPct = 10;
    const curveFor = (n: number): Array<[number, number]> => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 35; i++) {
        const isp = 280 + (i / 35) * (455 - 280);
        const pct = rocketPayloadFraction(isp, eps, n) * 100;
        pts.push([68 + ((isp - 280) / (455 - 280)) * 470, H - 55 - Math.min(210, (pct / maxPct) * 210)]);
      }
      return pts;
    };

    const curX = 68 + ((Math.max(280, Math.min(455, ispSec)) - 280) / (455 - 280)) * 470;
    const curY = H - 55 - Math.min(210, (fSel / maxPct) * 210);

    return makeChartFrame(
      'Tỷ lệ tải trọng lên quỹ đạo LEO (delta_v = 9,3 km/s): 1, 2 và 3 tầng',
      curveFor(2),
      '#2563EB',
      'Xung riêng động cơ Isp (280 s tới 455 s)',
      'Tỷ lệ tải trọng hữu ích (%)',
      [
        { label: `Tải trọng cấu hình ${stages} tầng`, value: fSel > 0 ? fSel.toFixed(2) : '0 (Bất khả thi)', unit: fSel > 0 ? '%' : '' },
        { label: 'SSTO (1 tầng)', value: f1 > 0 ? f1.toFixed(2) : '0.00', unit: '%' },
        { label: 'Tên lửa 2 tầng / 3 tầng', value: `${f2.toFixed(2)}% / ${f3.toFixed(2)}%`, unit: '' },
        { label: 'Vận tốc phụt hiệu dụng v_e', value: Math.round(ve).toString(), unit: 'm/s' },
      ],
      fSel <= 0
        ? `Ở Isp = ${ispSec} s và vỏ kết cấu ${structPct}%, tên lửa ${stages} tầng không đủ ngân sách delta_v = 9,3 km/s để đưa bất kỳ tải trọng nào lên quỹ đạo LEO. Tách 2 tầng (${f2.toFixed(2)}%) hoặc 3 tầng (${f3.toFixed(2)}%) giải quyết bế tắc hàm mũ Tsiolkovsky.`
        : `Với Isp = ${ispSec} s và tỷ lệ vỏ ${structPct}%, cấu hình ${stages} tầng đưa được ${fSel.toFixed(2)}% khối lượng xuất phát thành tải trọng hữu ích lên quỹ đạo LEO (so với SSTO là ${f1.toFixed(2)}% và 3 tầng là ${f3.toFixed(2)}%).`,
      [
        { kind: 'polyline', points: curveFor(1), stroke: '#DC2626', strokeWidth: 2.2 },
        { kind: 'polyline', points: curveFor(3), stroke: '#16A34A', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#0F172A' },
      ],
    );
  },

  // 67. Full Linear Scan O(N) vs Inverted Index O(k) Latency
  'sim-wi-67': (p) => {
    const docsK = p.corpusDocsK ?? 500;
    const postings = p.postingsCount ?? 250;
    if (!Number.isFinite(docsK) || docsK <= 0 || !Number.isFinite(postings) || postings <= 0) {
      return outOfDomainFrame(
        'Quét tuyến tính O(N) vs Chỉ mục ngược O(k)',
        'Số tài liệu và số kết quả khớp phải dương.',
        [{ label: 'Số tài liệu', value: String(docsK), unit: 'nghìn' }],
      );
    }

    const scanMs = docsK * 1000 * 0.05; // 50 us per doc
    const indexMs = 0.05 + postings * 0.002; // 50 us hash + 2 us per posting
    const speedup = scanMs / indexMs;

    const maxScanMs = 1000 * 1000 * 0.05;
    const ptsScan: Array<[number, number]> = [];
    const ptsIndex: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const dK = 1 + (i / 30) * 999;
      const x = 68 + ((dK - 1) / 999) * 470;
      const sMs = dK * 50;
      ptsScan.push([x, H - 55 - Math.min(210, (sMs / maxScanMs) * 210)]);
      ptsIndex.push([x, H - 55 - Math.min(210, (indexMs / maxScanMs) * 210)]);
    }
    const curX = 68 + ((Math.max(1, Math.min(1000, docsK)) - 1) / 999) * 470;
    const curY = H - 55 - Math.min(210, (scanMs / maxScanMs) * 210);

    return makeChartFrame(
      'Độ trễ tìm kiếm: Quét tuần tự O(N) (đỏ) vs Chỉ mục ngược O(k) (xanh)',
      ptsScan,
      '#DC2626',
      'Quy mô kho tài liệu N (1 nghìn tới 1.000 nghìn văn bản)',
      'Thời gian phản hồi (ms)',
      [
        { label: 'Thời gian quét toàn bộ O(N)', value: scanMs >= 1000 ? `${(scanMs / 1000).toFixed(2)} s` : `${scanMs.toFixed(1)} ms`, unit: '' },
        { label: 'Thời gian chỉ mục ngược O(k)', value: indexMs.toFixed(3), unit: 'ms' },
        { label: 'Hệ số tăng tốc', value: Math.round(speedup).toLocaleString('vi-VN'), unit: 'lần' },
        { label: 'Số mục khớp xử lý k', value: postings.toString(), unit: 'tài liệu' },
      ],
      `Trên kho ${docsK} nghìn tài liệu với ${postings} kết quả khớp từ khóa, quét tuyến tự O(N) tốn ${(scanMs / 1000).toFixed(2)} giây trong khi chỉ mục ngược chỉ mất ${indexMs.toFixed(3)} ms (nhanh gấp ${Math.round(speedup).toLocaleString('vi-VN')} lần).`,
      [
        { kind: 'polyline', points: ptsIndex, stroke: '#16A34A', strokeWidth: 2.5 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 68. Monthly Savings DCA Compound Interest
  'sim-wi-68': (p) => {
    const monthlyM = p.monthlyMillionVnd ?? 5;
    const years = Math.round(p.years ?? 20);
    const ratePct = p.realAnnualRatePct ?? 7;
    if (!Number.isFinite(monthlyM) || monthlyM <= 0 || !Number.isFinite(years) || years <= 0 || !Number.isFinite(ratePct) || ratePct < 0) {
      return outOfDomainFrame(
        'Tích lũy định kỳ DCA và lãi kép thực',
        'Khoản góp hàng tháng và số năm phải dương; lãi suất không âm.',
        [{ label: 'Số năm', value: String(years), unit: 'năm' }],
      );
    }

    const rMonthly = ratePct / 100 / 12;
    const calcFv = (y: number) => {
      const n = y * 12;
      if (rMonthly === 0) return monthlyM * n;
      return monthlyM * ((Math.pow(1 + rMonthly, n) - 1) / rMonthly);
    };

    const principalTotal = monthlyM * years * 12;
    const fvTotal = calcFv(years);
    const interestTotal = fvTotal - principalTotal;
    const gainPct = (interestTotal / fvTotal) * 100;

    const ptsFv: Array<[number, number]> = [];
    const ptsPrin: Array<[number, number]> = [];
    const maxScale = Math.max(100, fvTotal * 1.05);
    for (let y = 0; y <= years; y++) {
      const x = 68 + (y / years) * 470;
      const fvY = calcFv(y);
      const prY = monthlyM * y * 12;
      ptsFv.push([x, H - 55 - (fvY / maxScale) * 210]);
      ptsPrin.push([x, H - 55 - (prY / maxScale) * 210]);
    }

    return makeChartFrame(
      `Tích lũy DCA ${monthlyM} triệu/tháng trong ${years} năm (lãi thực ${ratePct}%/năm)`,
      ptsFv,
      '#16A34A',
      `Thời gian tích lũy (0 tới ${years} năm)`,
      'Giá trị tài sản (triệu VND)',
      [
        { label: 'Tổng giá trị tương lai (FV)', value: fvTotal.toFixed(1), unit: 'triệu' },
        { label: 'Tổng tiền gốc tự góp', value: principalTotal.toFixed(1), unit: 'triệu' },
        { label: 'Lãi kép sinh thêm', value: interestTotal.toFixed(1), unit: 'triệu' },
        { label: 'Tỷ trọng tiền lãi trong tổng tài sản', value: gainPct.toFixed(1), unit: '%' },
      ],
      `Góp đều ${monthlyM} triệu/tháng suốt ${years} năm với lãi suất thực ${ratePct}%/năm, bạn bỏ ra ${principalTotal.toFixed(1)} triệu tiền gốc nhưng lãi kép sinh thêm ${interestTotal.toFixed(1)} triệu, đạt tổng ${fvTotal.toFixed(1)} triệu VND (${(fvTotal / 1000).toFixed(2)} tỷ).`,
      [
        { kind: 'polyline', points: ptsPrin, stroke: '#2563EB', strokeWidth: 2.2 },
        { kind: 'circle', x: 538, y: H - 55 - (fvTotal / maxScale) * 210, r: 5.5, fill: '#15803D' },
      ],
    );
  },

  // 69. Fick's Molecular Diffusion vs Gentle Convection
  'sim-wi-69': (p) => {
    const widthM = p.roomWidthM ?? 5;
    const diffMm2s = p.diffusivityMm2s ?? 15;
    const speedCms = p.airSpeedCmS ?? 10;
    if (!Number.isFinite(widthM) || widthM <= 0 || !Number.isFinite(diffMm2s) || diffMm2s <= 0 || !Number.isFinite(speedCms) || speedCms <= 0) {
      return outOfDomainFrame(
        'Khuếch tán phân tử Fick vs Đối lưu nhẹ',
        'Chiều rộng phòng, hệ số khuếch tán và tốc độ dòng khí phải dương.',
        [{ label: 'Chiều rộng L', value: String(widthM), unit: 'm' }],
      );
    }

    const diffM2s = diffMm2s * 1e-6;
    const tDiffSec = (widthM * widthM) / (2 * diffM2s);
    const tDiffHours = tDiffSec / 3600;
    const speedMs = speedCms / 100;
    const tConvSec = widthM / speedMs;
    const peclet = (speedMs * widthM) / diffM2s;

    const maxHours = (10 * 10) / (2 * diffM2s) / 3600;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 35; i++) {
      const L = 1 + (i / 35) * 9;
      const hrs = (L * L) / (2 * diffM2s) / 3600;
      pts.push([68 + ((L - 1) / 9) * 470, H - 55 - Math.min(210, (hrs / maxHours) * 210)]);
    }
    const curX = 68 + ((Math.max(1, Math.min(10, widthM)) - 1) / 9) * 470;
    const curY = H - 55 - Math.min(210, (tDiffHours / maxHours) * 210);

    return makeChartFrame(
      'Thời gian khuếch tán Fick thuần túy t = L^2 / (2D) trong phòng kín',
      pts,
      '#9333EA',
      'Khoảng cách lan truyền L (1 m tới 10 m)',
      'Thời gian khuếch tán (giờ)',
      [
        { label: 'Thời gian khuếch tán thuần túy', value: `${tDiffHours.toFixed(1)} giờ (${(tDiffHours / 24).toFixed(2)} ngày)`, unit: '' },
        { label: 'Thời gian đối lưu nhẹ', value: tConvSec.toFixed(1), unit: 'giây' },
        { label: 'Tỷ số nhanh hơn nhờ đối lưu', value: sciStr(tDiffSec / tConvSec), unit: 'lần' },
        { label: 'Số Péclet (Pe = vL / D)', value: sciStr(peclet), unit: '' },
      ],
      `Trong không khí đứng yên tuyệt đối (D = ${diffMm2s} mm²/s), một phân tử hương khuếch tán qua phòng rộng ${widthM} m mất tới ${tDiffHours.toFixed(1)} giờ (${(tDiffHours / 24).toFixed(2)} ngày), lâu gấp ${sciStr(tDiffSec / tConvSec)} lần so với gió nhẹ ${speedCms} cm/s (${tConvSec.toFixed(1)} giây).`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#6B21A8' }],
    );
  },

  // 70. Lincoln-Petersen / Hypergeometric Capture-Recapture Estimator
  'sim-wi-70': (p) => {
    const truePop = Math.round(p.truePopulation ?? 1000);
    const taggedM = Math.round(p.taggedCount ?? 100);
    const sampleC = Math.round(p.sampleSize ?? 100);
    const seed = Math.round(p.seed ?? 42);
    if (
      !Number.isFinite(truePop) ||
      truePop <= 0 ||
      !Number.isFinite(taggedM) ||
      taggedM <= 0 ||
      !Number.isFinite(sampleC) ||
      sampleC <= 0 ||
      taggedM > truePop ||
      sampleC > truePop
    ) {
      return outOfDomainFrame(
        'Ước lượng quần thể Lincoln-Petersen',
        'Quần thể N, số đánh dấu M và mẫu bắt lại C phải dương và M, C <= N.',
        [{ label: 'Quần thể thực N', value: String(truePop) }],
      );
    }

    const rng = createSeededRng(seed);
    const runHypergeometricTrial = (): number => {
      let remainingTagged = taggedM;
      let remainingTotal = truePop;
      let recaptured = 0;
      for (let i = 0; i < sampleC; i++) {
        if (rng() < remainingTagged / remainingTotal) {
          recaptured++;
          remainingTagged--;
        }
        remainingTotal--;
      }
      return recaptured;
    };

    const trialEstimates: number[] = [];
    let primaryR = 0;
    for (let t = 0; t < 24; t++) {
      const r = runHypergeometricTrial();
      if (t === 0) primaryR = r;
      const chap = ((taggedM + 1) * (sampleC + 1)) / (r + 1) - 1;
      trialEstimates.push(chap);
    }

    const nHatLp = primaryR > 0 ? (taggedM * sampleC) / primaryR : Infinity;
    const nHatChapman = ((taggedM + 1) * (sampleC + 1)) / (primaryR + 1) - 1;
    const expectedR = (taggedM * sampleC) / truePop;

    const maxPlotN = Math.max(truePop * 2.2, ...trialEstimates) * 1.05;
    const pts: Array<[number, number]> = trialEstimates.map((est, idx) => [
      68 + (idx / 23) * 470,
      H - 55 - Math.min(210, (est / maxPlotN) * 210),
    ]);
    const trueY = H - 55 - (truePop / maxPlotN) * 210;

    return makeChartFrame(
      `Ước lượng bắt thả đánh dấu qua 24 phép thử siêu bội (N thực = ${truePop})`,
      pts,
      '#0F766E',
      'Thứ tự lần lấy mẫu độc lập (1 tới 24)',
      'Ước lượng quần thể N_hat',
      [
        { label: 'Số cá thể bắt lại có dấu R', value: primaryR.toString(), unit: `(kỳ vọng ${expectedR.toFixed(1)})` },
        { label: 'Ước lượng Lincoln-Petersen (M*C/R)', value: Number.isFinite(nHatLp) ? Math.round(nHatLp).toString() : 'Vô cực (R=0)', unit: 'cá thể' },
        { label: 'Ước lượng hiệu chỉnh Chapman', value: Math.round(nHatChapman).toString(), unit: 'cá thể' },
        { label: 'Sai số tương đối Chapman', value: `${(((nHatChapman - truePop) / truePop) * 100).toFixed(1)}`, unit: '%' },
      ],
      `Từ quần thể thực ${truePop} cá thể đã đánh dấu ${taggedM} cá thể, lần lấy mẫu lại ${sampleC} cá thể thu được ${primaryR} cá thể có dấu (kỳ vọng lý thuyết ${expectedR.toFixed(1)}). Công thức Lincoln-Petersen ước lượng ${Number.isFinite(nHatLp) ? Math.round(nHatLp) : 'vô cực'} và Chapman cho ${Math.round(nHatChapman)} cá thể.`,
      [
        { kind: 'line', x1: 68, y1: trueY, x2: 538, y2: trueY, stroke: '#DC2626', strokeWidth: 1.6, dashed: true },
        { kind: 'text', x: 535, y: trueY - 5, text: `Quần thể thực N = ${truePop}`, align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: 68, y: pts[0]![1], r: 5.5, fill: '#0F172A' },
      ],
    );
  },
};
