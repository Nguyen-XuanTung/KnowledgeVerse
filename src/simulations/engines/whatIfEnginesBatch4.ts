import { rk4Step } from '../core/mathCore.ts';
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

function isaAtmosphere(altM: number): { rho: number; soundSpeed: number; g: number } {
  const z = Math.max(0, altM);
  const zKm = z / 1000;
  let tempK = 288.15;
  let pressurePa = 101325;

  if (zKm <= 11) {
    tempK = 288.15 - 6.5 * zKm;
    pressurePa = 101325 * Math.pow(tempK / 288.15, 5.2561);
  } else if (zKm <= 20) {
    tempK = 216.65;
    pressurePa = 22632 * Math.exp(-0.00015769 * (z - 11000));
  } else if (zKm <= 32) {
    tempK = 216.65 + (zKm - 20);
    pressurePa = 5474.9 * Math.pow(216.65 / tempK, 34.163);
  } else if (zKm <= 47) {
    tempK = 228.65 + 2.8 * (zKm - 32);
    pressurePa = 868.02 * Math.pow(228.65 / tempK, 12.201);
  } else if (zKm <= 51) {
    tempK = 270.65;
    pressurePa = 110.91 * Math.exp(-0.00012623 * (z - 47000));
  } else {
    tempK = Math.max(186.9, 270.65 - 2.8 * (zKm - 51));
    pressurePa = 66.939 * Math.pow(270.65 / tempK, -12.201);
  }

  const rho = pressurePa / (287.058 * tempK);
  const soundSpeed = Math.sqrt(1.4 * 287.058 * tempK);
  const g = 9.80665 * Math.pow(6371000 / (6371000 + z), 2);
  return { rho, soundSpeed, g };
}

function simulateStratosphericSkydive(startAltKm: number, cdAreaMass: number) {
  const dt = 0.5;
  let state = [startAltKm * 1000, 0]; // [altitudeM, downwardSpeedMs]
  const samples: Array<{ t: number; altKm: number; speedMs: number; mach: number }> = [];
  let maxSpeedMs = 0;
  let maxMach = 0;
  let peakAltKm = startAltKm;

  for (let step = 0; step <= 1400; step++) {
    const tSec = step * dt;
    const altM = Math.max(0, state[0]!);
    const v = Math.max(0, state[1]!);
    const atm = isaAtmosphere(altM);
    const mach = v / atm.soundSpeed;
    if (v > maxSpeedMs) {
      maxSpeedMs = v;
      peakAltKm = altM / 1000;
    }
    if (mach > maxMach) {
      maxMach = mach;
    }
    if (step % 4 === 0 || altM <= 0) {
      samples.push({ t: tSec, altKm: altM / 1000, speedMs: v, mach });
    }
    if (altM <= 0) break;

    state = rk4Step(state, dt, ([zVal, vVal]) => {
      const zSafe = Math.max(0, zVal!);
      const vSafe = vVal!;
      const localAtm = isaAtmosphere(zSafe);
      const dragAcc = 0.5 * localAtm.rho * cdAreaMass * vSafe * Math.abs(vSafe);
      return [-vSafe, localAtm.g - dragAcc];
    });
  }

  const seaLevelTermMs = Math.sqrt((2 * 9.80665) / (1.225 * cdAreaMass));
  return { samples, maxSpeedMs, maxMach, peakAltKm, seaLevelTermMs };
}

function doublePendulumDeriv(s: number[]): number[] {
  const th1 = s[0]!;
  const th2 = s[1]!;
  const w1 = s[2]!;
  const w2 = s[3]!;
  const gOverL = 9.81;
  const d = th1 - th2;
  const cosD = Math.cos(d);
  const sinD = Math.sin(d);
  const det = 2 - cosD * cosD;
  const rhs1 = -sinD * w2 * w2 - 2 * gOverL * Math.sin(th1);
  const rhs2 = sinD * w1 * w1 - gOverL * Math.sin(th2);
  const a1 = (rhs1 - cosD * rhs2) / det;
  const a2 = (2 * rhs2 - cosD * rhs1) / det;
  return [w1, w2, a1, a2];
}

function simulateDoublePendulumPair(theta1Deg: number, deltaThetaDeg: number) {
  const rad1 = (theta1Deg * Math.PI) / 180;
  const rad2 = ((theta1Deg + deltaThetaDeg) * Math.PI) / 180;
  let stateA = [rad1, rad1, 0, 0];
  let stateB = [rad2, rad2, 0, 0];
  const dt = 0.02;
  const totalSec = 16;
  const steps = Math.round(totalSec / dt);
  const history: Array<{
    t: number;
    th1A: number;
    th2A: number;
    th1B: number;
    th2B: number;
    diffDeg: number;
  }> = [];

  let divergeTimeSec: number | null = null;
  let maxDiffDeg = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const rawDiff = Math.abs(((stateA[1]! - stateB[1]!) * 180) / Math.PI);
    const wrappedDiff = rawDiff % 360 > 180 ? 360 - (rawDiff % 360) : rawDiff % 360;
    if (wrappedDiff > maxDiffDeg) maxDiffDeg = wrappedDiff;
    if (divergeTimeSec === null && wrappedDiff >= 15) {
      divergeTimeSec = t;
    }
    if (i % 5 === 0) {
      history.push({
        t,
        th1A: stateA[0]!,
        th2A: stateA[1]!,
        th1B: stateB[0]!,
        th2B: stateB[1]!,
        diffDeg: wrappedDiff,
      });
    }
    if (i < steps) {
      stateA = rk4Step(stateA, dt, doublePendulumDeriv);
      stateB = rk4Step(stateB, dt, doublePendulumDeriv);
    }
  }

  return { history, divergeTimeSec, maxDiffDeg, totalSec };
}

export const whatIfEnginesBatch4: Record<string, SimComputeFn> = {
  // 71. Global Sea Level Rise & Polar Glacier Melt
  'sim-wi-71': (p) => {
    const riseM = p.seaLevelRiseM ?? 65;
    if (!Number.isFinite(riseM) || riseM < 0 || riseM > 150) {
      return outOfDomainFrame(
        'Mực nước biển dâng và băng cực tan chảy',
        'Mực nước biển dâng phải nằm trong đoạn từ 0 đến 150 m.',
        [{ label: 'Mực nước biển dâng', value: String(riseM), unit: 'm' }],
      );
    }

    const polarIceCapM = 65; // ~58 m Antarctica + ~7 m Greenland
    const rhoSea = 1025;
    const g = 9.81;
    const landAreaMillionKm2 = 148.9;
    const oceanAreaM2 = 3.61e14;

    const submergedPct = riseM === 0 ? 0 : 100 * (1 - Math.exp(-Math.pow(riseM / 900, 0.88)));
    const submergedKm2M = (submergedPct / 100) * landAreaMillionKm2;
    const pressureKpa = (rhoSea * g * riseM) / 1000;
    const polarMeltPct = Math.min(100, (riseM / polarIceCapM) * 100);
    const excessM = Math.max(0, riseM - polarIceCapM);
    const waterVolBillionKm3 = (oceanAreaM2 * riseM) / 1e18;

    const ptsSub: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const h = (i / 40) * 100;
      const pct = h === 0 ? 0 : 100 * (1 - Math.exp(-Math.pow(h / 900, 0.88)));
      ptsSub.push([68 + (h / 100) * 470, H - 55 - Math.min(210, (pct / 16) * 210)]);
    }
    const capX = 68 + (polarIceCapM / 100) * 470;
    const curX = 68 + (Math.min(100, riseM) / 100) * 470;
    const curY = H - 55 - Math.min(210, (submergedPct / 16) * 210);

    return makeChartFrame(
      'Tỷ lệ đất liền ngập nước theo mực nước biển dâng (0 đến 100 m)',
      ptsSub,
      '#0284C7',
      'Mực nước biển dâng toàn cầu (0 tới 100 m)',
      'Diện tích đất liền ngập (%)',
      [
        { label: 'Diện tích đất liền ngập', value: submergedPct.toFixed(2), unit: '%' },
        { label: 'Diện tích đất ngập ước tính', value: submergedKm2M.toFixed(2), unit: 'triệu km²' },
        { label: 'Tăng áp suất thủy tĩnh đáy biển', value: pressureKpa.toFixed(1), unit: 'kPa' },
        {
          label: 'Tỷ lệ băng cực tan tương đương',
          value: excessM > 0 ? `100% (+${excessM.toFixed(0)} m dư)` : polarMeltPct.toFixed(1),
          unit: excessM > 0 ? '' : '%',
        },
      ],
      excessM > 0
        ? `Mức dâng ${riseM} m vượt quá giới hạn ~65 m của toàn bộ băng Nam Cực và Greenland (cần thêm ${waterVolBillionKm3.toFixed(3)} tỷ km³ nước), nhấn chìm ${submergedPct.toFixed(2)}% đất liền và tăng áp suất đáy đại dương thêm ${pressureKpa.toFixed(1)} kPa.`
        : `Khi mực nước biển dâng ${riseM} m (tương đương ${polarMeltPct.toFixed(1)}% tổng lượng băng cực ~65 m tan chảy), khoảng ${submergedPct.toFixed(2)}% diện tích lục địa bị ngập và áp suất thủy tĩnh tăng thêm ${pressureKpa.toFixed(1)} kPa.`,
      [
        { kind: 'line', x1: capX, y1: 58, x2: capX, y2: H - 55, stroke: '#EA580C', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: capX - 4, y: 70, text: 'Tan hết băng cực (~65 m)', align: 'right', size: 10, color: '#C2410C' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 72. Moving Earth to Mars Orbit (1.0 .. 1.6 AU) & Ice-Albedo Feedback
  'sim-wi-72': (p) => {
    const aAu = p.orbitalRadiusAu ?? 1.52;
    const useFeedback = (p.iceAlbedoFeedback ?? 1) >= 0.5;
    if (!Number.isFinite(aAu) || aAu <= 0 || aAu > 5) {
      return outOfDomainFrame(
        'Đưa Trái Đất ra quỹ đạo Sao Hỏa',
        'Bán kính quỹ đạo a phải nằm trong khoảng (0, 5] AU.',
        [{ label: 'Bán kính quỹ đạo a', value: String(aAu), unit: 'AU' }],
      );
    }

    const s0 = 1361;
    const sigma = 5.670374e-8;
    const bareAlbedo = 0.30;

    const computePlanetState = (a: number) => {
      const fluxRel = 1 / (a * a);
      const fluxWm2 = s0 * fluxRel;
      const tEqBareK = Math.pow((fluxWm2 * (1 - bareAlbedo)) / (4 * sigma), 0.25);

      let effAlbedo = bareAlbedo;
      let tSurfK = tEqBareK + 33;
      if (useFeedback) {
        let tGuess = 288;
        for (let iter = 0; iter < 30; iter++) {
          effAlbedo = 0.30 + 0.32 / (1 + Math.exp((tGuess - 268) / 4));
          const tEqLocal = Math.pow((fluxWm2 * (1 - effAlbedo)) / (4 * sigma), 0.25);
          tGuess = tEqLocal + 33;
        }
        tSurfK = tGuess;
      }
      const tEqFeedbackK = Math.pow((fluxWm2 * (1 - effAlbedo)) / (4 * sigma), 0.25);
      return { fluxRel, fluxWm2, tEqBareK, effAlbedo, tEqFeedbackK, tSurfK };
    };

    const cur = computePlanetState(aAu);
    const ptsBare: Array<[number, number]> = [];
    const ptsIce: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const a = 1.0 + (i / 40) * 0.6;
      const st = computePlanetState(a);
      const x = 68 + ((a - 1.0) / 0.6) * 470;
      const tBareC = st.tEqBareK + 33 - 273.15;
      const tIceC = st.tSurfK - 273.15;
      ptsBare.push([x, H - 55 - Math.max(0, Math.min(210, ((tBareC + 90) / 120) * 210))]);
      ptsIce.push([x, H - 55 - Math.max(0, Math.min(210, ((tIceC + 90) / 120) * 210))]);
    }
    const zeroY = H - 55 - ((0 + 90) / 120) * 210;
    const curX = 68 + ((Math.max(1.0, Math.min(1.6, aAu)) - 1.0) / 0.6) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((cur.tSurfK - 273.15 + 90) / 120) * 210));

    return makeChartFrame(
      'Đưa Trái Đất ra quỹ đạo Sao Hỏa: Bức xạ (1/a^2) và khuếch đại băng tuyết',
      ptsIce,
      '#1D4ED8',
      'Bán kính quỹ đạo a (1,00 AU Trái Đất tới 1,60 AU)',
      'Nhiệt độ bề mặt ước tính (°C)',
      [
        { label: 'Hệ số thông lượng Mặt Trời (1/a^2)', value: cur.fluxRel.toFixed(3), unit: 'x' },
        { label: 'Thông lượng tới trung bình', value: cur.fluxWm2.toFixed(1), unit: 'W/m²' },
        { label: 'Nhiệt độ cân bằng trần T_eq (A=0,30)', value: cur.tEqBareK.toFixed(1), unit: 'K' },
        {
          label: 'Nhiệt độ bề mặt (phản hồi băng)',
          value: (cur.tSurfK - 273.15).toFixed(1),
          unit: `°C (A=${cur.effAlbedo.toFixed(2)})`,
        },
      ],
      `Tại quỹ đạo ${aAu.toFixed(2)} AU, thông lượng Mặt Trời tụt còn ${cur.fluxRel.toFixed(3)}x (${cur.fluxWm2.toFixed(1)} W/m²) và nhiệt độ cân bằng trần T_eq là ${cur.tEqBareK.toFixed(1)} K (${(cur.tEqBareK - 273.15).toFixed(1)} °C). Khi bật phản hồi băng tuyết, suất phản chiếu tăng lên ${cur.effAlbedo.toFixed(2)} kéo bề mặt xuống ${(cur.tSurfK - 273.15).toFixed(1)} °C.`,
      [
        { kind: 'polyline', points: ptsBare, stroke: '#94A3B8', strokeWidth: 1.8 },
        { kind: 'line', x1: 68, y1: zeroY, x2: 538, y2: zeroY, stroke: '#0284C7', strokeWidth: 1.2, dashed: true },
        { kind: 'text', x: 535, y: zeroY - 5, text: '0 °C', align: 'right', size: 10, color: '#0284C7' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 73. Space Solar Power (GEO vs Terrestrial) & Microwave Efficiency
  'sim-wi-73': (p) => {
    const areaM2 = p.arrayAreaM2 ?? 10000;
    const groundCf = p.terrestrialCf ?? 0.22;
    const etaTxPct = p.txEfficiencyPct ?? 50;
    if (
      !Number.isFinite(areaM2) ||
      areaM2 <= 0 ||
      !Number.isFinite(groundCf) ||
      groundCf <= 0 ||
      groundCf > 1 ||
      !Number.isFinite(etaTxPct) ||
      etaTxPct <= 0 ||
      etaTxPct > 100
    ) {
      return outOfDomainFrame(
        'Điện Mặt Trời không gian quỹ đạo địa tĩnh GEO',
        'Diện tích mảng pin phải dương, hệ số công suất và hiệu suất truyền nằm trong (0, 1].',
        [{ label: 'Hiệu suất truyền eta_tx', value: String(etaTxPct), unit: '%' }],
      );
    }

    const etaPv = 0.22;
    const geoCf = 0.99;
    const geoIrr = 1361;
    const groundPeakIrr = 1000;
    const etaTx = etaTxPct / 100;

    const geoDcKw = (areaM2 * geoIrr * etaPv * geoCf) / 1000;
    const geoDeliveredKw = geoDcKw * etaTx;
    const groundAvgKw = (areaM2 * groundPeakIrr * etaPv * groundCf) / 1000;
    const advantageRatio = geoDeliveredKw / groundAvgKw;
    const breakEvenTxPct = ((groundPeakIrr * groundCf) / (geoIrr * geoCf)) * 100;

    const maxPlotKw = (areaM2 * geoIrr * etaPv * geoCf * 0.8) / 1000;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const tx = 25 + (i / 30) * 50;
      const pKw = geoDcKw * (tx / 100);
      pts.push([68 + ((tx - 25) / 50) * 470, H - 55 - Math.min(210, (pKw / maxPlotKw) * 210)]);
    }
    const groundY = H - 55 - Math.min(210, (groundAvgKw / maxPlotKw) * 210);
    const curX = 68 + ((Math.max(25, Math.min(75, etaTxPct)) - 25) / 50) * 470;
    const curY = H - 55 - Math.min(210, (geoDeliveredKw / maxPlotKw) * 210);

    return makeChartFrame(
      'Công suất điện về lưới: Vệ tinh GEO (1.361 W/m²) vs Mặt đất',
      pts,
      '#D97706',
      'Hiệu suất truyền không dây RF/vi ba eta_tx (25% tới 75%)',
      'Công suất trung bình về lưới (kW)',
      [
        { label: 'Công suất giao lưới từ GEO', value: geoDeliveredKw.toFixed(1), unit: 'kW' },
        { label: 'Công suất trung bình mặt đất', value: groundAvgKw.toFixed(1), unit: 'kW' },
        { label: 'Tỷ số sản lượng GEO / Mặt đất', value: advantageRatio.toFixed(2), unit: 'lần' },
        { label: 'Ngưỡng hiệu suất hòa vốn eta_tx', value: breakEvenTxPct.toFixed(1), unit: '%' },
      ],
      `Với mảng pin ${areaM2.toLocaleString('en-US')} m² nhận bức xạ liên tục 1.361 W/m² ở GEO (CF = 0,99) và hiệu suất truyền vi ba ${etaTxPct}%, công suất giao xuống lưới đạt ${geoDeliveredKw.toFixed(1)} kW, gấp ${advantageRatio.toFixed(2)} lần mảng cùng kích thước trên mặt đất (CF = ${groundCf.toFixed(2)}).`,
      [
        { kind: 'line', x1: 68, y1: groundY, x2: 538, y2: groundY, stroke: '#16A34A', strokeWidth: 1.6, dashed: true },
        { kind: 'text', x: 535, y: groundY - 5, text: `Mặt đất CF=${groundCf.toFixed(2)} (${groundAvgKw.toFixed(0)} kW)`, align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#B45309' },
      ],
    );
  },

  // 74. Red Dwarf M-Star Habitable Zone Orbital Period, Tidal Lock & XUV Flares
  'sim-wi-74': (p) => {
    const mStar = p.starMassSolar ?? 0.12;
    if (!Number.isFinite(mStar) || mStar < 0.05 || mStar > 2.0) {
      return outOfDomainFrame(
        'Vùng ở được quanh sao lùn đỏ M',
        'Khối lượng sao phải nằm trong đoạn 0,05 đến 2,0 M_sun.',
        [{ label: 'Khối lượng sao', value: String(mStar), unit: 'M_sun' }],
      );
    }

    const lumSolar = (m: number) => (m < 0.43 ? 0.23 * Math.pow(m, 2.3) : Math.pow(m, 4.0));
    const calcHz = (m: number) => {
      const l = lumSolar(m);
      const aHz = Math.sqrt(l);
      const periodDays = Math.sqrt((aHz * aHz * aHz) / m) * 365.25;
      const xuvRel = Math.pow(1 / m, 2.2);
      const tidalLockRatio = Math.pow(aHz, 6) / (m * m);
      return { l, aHz, periodDays, xuvRel, tidalLockRatio };
    };

    const cur = calcHz(mStar);
    const ptsPeriod: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const m = 0.08 + (i / 40) * 0.92;
      const hz = calcHz(m);
      ptsPeriod.push([68 + ((m - 0.08) / 0.92) * 470, H - 55 - Math.min(210, (hz.periodDays / 380) * 210)]);
    }
    const curX = 68 + ((Math.max(0.08, Math.min(1.0, mStar)) - 0.08) / 0.92) * 470;
    const curY = H - 55 - Math.min(210, (cur.periodDays / 380) * 210);
    const lockThresholdDays = 85;
    const isLocked = cur.periodDays <= lockThresholdDays;
    const lockY = H - 55 - (lockThresholdDays / 380) * 210;

    return makeChartFrame(
      'Chu kỳ quỹ đạo vùng ở được và khóa thủy triều theo khối lượng sao M_star',
      ptsPeriod,
      '#DC2626',
      'Khối lượng sao chủ M_star (0,08 M_sun tới 1,00 M_sun)',
      'Chu kỳ một năm hành tinh (ngày Trái Đất)',
      [
        { label: 'Bán kính vùng ở được a_HZ', value: cur.aHz.toFixed(4), unit: 'AU' },
        { label: 'Chu kỳ quỹ đạo T = sqrt(a^3/M)', value: cur.periodDays.toFixed(1), unit: 'ngày' },
        { label: 'Trạng thái tự quay', value: isLocked ? 'Khóa thủy triều 1:1' : 'Quay tự do', unit: '' },
        { label: 'Cường độ bùng phát XUV tương đối', value: sciStr(cur.xuvRel), unit: 'x Trái Đất' },
      ],
      `Quanh sao khối lượng ${mStar.toFixed(2)} M_sun, vùng ở được nằm sát ở ${cur.aHz.toFixed(4)} AU với chu kỳ 1 năm chỉ dài ${cur.periodDays.toFixed(1)} ngày. ${isLocked ? 'Lực thủy triều cực mạnh khóa chặt một mặt hành tinh hướng mãi về sao và bức xạ XUV cao gấp ' + sciStr(cur.xuvRel) + ' lần.' : 'Hành tinh ở xa đủ để duy trì tự quay và mức XUV ôn hòa.'}`,
      [
        { kind: 'line', x1: 68, y1: lockY, x2: 538, y2: lockY, stroke: '#7C3AED', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: lockY - 5, text: 'Ngưỡng khóa thủy triều mạnh', align: 'right', size: 10, color: '#6D28D9' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 75. Cosmological Redshift & Tolman Surface Brightness Dimming
  'sim-wi-75': (p) => {
    const z = p.redshiftZ ?? 3.0;
    const emitNm = p.emitWavelengthNm ?? 500;
    if (!Number.isFinite(z) || z < 0 || z > 20 || !Number.isFinite(emitNm) || emitNm <= 0) {
      return outOfDomainFrame(
        'Dịch chuyển đỏ vũ trụ và tắt sáng Tolman',
        'Độ dịch chuyển đỏ z phải không âm và bước sóng phát phải dương.',
        [{ label: 'Độ dịch chuyển đỏ z', value: String(z) }],
      );
    }

    const onePlusZ = 1 + z;
    const obsNm = emitNm * onePlusZ;
    const photonEnergyRatio = 1 / onePlusZ;
    const tolmanDimming = 1 / Math.pow(onePlusZ, 4);

    const ptsTolman: Array<[number, number]> = [];
    const ptsEnergy: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const zi = (i / 40) * 10;
      const opz = 1 + zi;
      const x = 68 + (zi / 10) * 470;
      ptsTolman.push([x, H - 55 - (1 / Math.pow(opz, 4)) * 210]);
      ptsEnergy.push([x, H - 55 - (1 / opz) * 210]);
    }
    const curX = 68 + (Math.min(10, z) / 10) * 470;
    const curY = H - 55 - tolmanDimming * 210;

    return makeChartFrame(
      'Suy giảm độ sáng bề mặt Tolman 1/(1+z)^4 (tím) và năng lượng photon 1/(1+z) (xanh)',
      ptsTolman,
      '#7C3AED',
      'Độ dịch chuyển đỏ vũ trụ z (0 tới 10)',
      'Hệ số cường độ còn lại (chuẩn hóa z=0)',
      [
        { label: 'Hệ số giãn bước sóng (1+z)', value: onePlusZ.toFixed(2), unit: 'x' },
        { label: 'Bước sóng quan sát được', value: obsNm >= 1000 ? `${(obsNm / 1000).toFixed(2)} um` : `${Math.round(obsNm)} nm`, unit: '' },
        { label: 'Năng lượng mỗi photon còn lại', value: (photonEnergyRatio * 100).toFixed(2), unit: '%' },
        { label: 'Độ sáng bề mặt Tolman 1/(1+z)^4', value: sciStr(tolmanDimming), unit: 'x' },
      ],
      `Tại độ dịch chuyển đỏ z = ${z.toFixed(1)}, không gian giãn gấp ${onePlusZ.toFixed(2)} lần kéo bước sóng ${emitNm.toFixed(0)} nm sang ${obsNm >= 1000 ? (obsNm / 1000).toFixed(2) + ' um' : Math.round(obsNm) + ' nm'}, giảm năng lượng photon còn ${(photonEnergyRatio * 100).toFixed(2)}% và làm độ sáng bề mặt thiên hà mờ đi chỉ còn ${sciStr(tolmanDimming)} lần.`,
      [
        { kind: 'polyline', points: ptsEnergy, stroke: '#0284C7', strokeWidth: 2.0 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#5B21B6' },
      ],
    );
  },

  // 76. Pushing a 1 Light-Year Rigid Rod (Sound Wave Propagation vs Speed of Light)
  'sim-wi-76': (p) => {
    const lengthLy = p.lengthLy ?? 1.0;
    const matIdx = Math.round(p.materialPreset ?? 0);
    if (!Number.isFinite(lengthLy) || lengthLy <= 0 || matIdx < 0 || matIdx > 2) {
      return outOfDomainFrame(
        'Đẩy thanh cứng dài hàng năm ánh sáng',
        'Chiều dài thanh phải dương và chỉ số vật liệu nằm trong 0 đến 2.',
        [{ label: 'Chiều dài L', value: String(lengthLy), unit: 'năm ánh sáng' }],
      );
    }

    const materials = [
      { name: 'Thép', speedMs: 5960, color: '#2563EB' },
      { name: 'Titan', speedMs: 6070, color: '#0D9488' },
      { name: 'Kim cương', speedMs: 12000, color: '#7C3AED' },
    ];
    const mat = materials[matIdx]!;
    const cMs = 299792458;
    const pushYears = lengthLy * (cMs / mat.speedMs);
    const lightYears = lengthLy;
    const speedRatio = cMs / mat.speedMs;

    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 26, text: `Thời gian xung đẩy truyền hết thanh ${lengthLy.toFixed(3)} năm ánh sáng`, align: 'center', size: 14, color: '#0F172A' },
      { kind: 'line', x1: 80, y1: 270, x2: 520, y2: 270, stroke: '#94A3B8', strokeWidth: 1.5 },
    ];

    const maxYearsLog = Math.log10(Math.max(100, lengthLy * (cMs / 5960) * 1.4));
    materials.forEach((m, idx) => {
      const yrs = lengthLy * (cMs / m.speedMs);
      const barH = Math.max(12, (Math.log10(Math.max(1, yrs)) / maxYearsLog) * 175);
      const bx = 115 + idx * 135;
      const by = 270 - barH;
      shapes.push({
        kind: 'rect',
        x: bx,
        y: by,
        w: 75,
        h: barH,
        fill: idx === matIdx ? m.color : '#CBD5E1',
        stroke: idx === matIdx ? '#0F172A' : '#94A3B8',
        strokeWidth: idx === matIdx ? 2 : 1,
      });
      shapes.push({ kind: 'text', x: bx + 37.5, y: by - 8, text: `${Math.round(yrs).toLocaleString('en-US')} năm`, align: 'center', size: 10, color: '#0F172A' });
      shapes.push({ kind: 'text', x: bx + 37.5, y: 290, text: `${m.name} (${m.speedMs} m/s)`, align: 'center', size: 10, color: '#475569' });
    });
    shapes.push({
      kind: 'text',
      x: W / 2,
      y: 325,
      text: `Ánh sáng đi cùng quãng đường mất ${lightYears.toFixed(3)} năm (nhanh gấp ${Math.round(speedRatio).toLocaleString('en-US')} lần)`,
      align: 'center',
      size: 11,
      color: '#DC2626',
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: `Thời gian xung đẩy tới đầu kia (${mat.name})`, value: Math.round(pushYears).toString(), unit: 'năm' },
        { label: 'Vận tốc sóng dọc trong vật liệu', value: mat.speedMs.toString(), unit: 'm/s' },
        { label: 'Thời gian ánh sáng đi hết thanh', value: Number.isInteger(lightYears) ? lightYears.toString() : lightYears.toFixed(2), unit: 'năm' },
        { label: 'Chậm hơn tốc độ ánh sáng', value: Math.round(speedRatio).toString(), unit: 'lần' },
      ],
      interpretation: `Không có vật rắn tuyệt đối: lực đẩy ở một đầu truyền qua mạng tinh thể ${mat.name} bằng vận tốc âm thanh ${mat.speedMs} m/s, mất tới ${Math.round(pushYears).toLocaleString('en-US')} năm để sang đầu kia của thanh dài ${Number.isInteger(lengthLy) ? lengthLy.toString() : lengthLy.toFixed(2)} năm ánh sáng (chậm hơn ánh sáng ${Math.round(speedRatio).toLocaleString('en-US')} lần).`,
    };
  },

  // 77. Stratospheric Skydive (RK4 Drag + Barometric Air Density)
  'sim-wi-77': (p, t) => {
    const startAltKm = p.startAltKm ?? 39;
    const cdAreaMass = p.cdAreaMass ?? 0.0055;
    if (!Number.isFinite(startAltKm) || startAltKm <= 0 || startAltKm > 80 || !Number.isFinite(cdAreaMass) || cdAreaMass <= 0) {
      return outOfDomainFrame(
        'Nhảy dù từ tầng bình lưu',
        'Độ cao nhảy phải trong (0, 80] km và hệ số khí động phải dương.',
        [{ label: 'Độ cao xuất phát', value: String(startAltKm), unit: 'km' }],
      );
    }

    const sim = simulateStratosphericSkydive(startAltKm, cdAreaMass);
    const totalT = sim.samples[sim.samples.length - 1]!.t;
    const animT = totalT > 0 ? t % totalT : 0;
    let curSample = sim.samples[0]!;
    for (const s of sim.samples) {
      if (s.t <= animT) curSample = s;
    }

    const maxPlotSpeed = Math.max(120, sim.maxSpeedMs * 1.15);
    const pts: Array<[number, number]> = sim.samples.map((s) => [
      68 + ((startAltKm - s.altKm) / startAltKm) * 470,
      H - 55 - Math.min(210, (s.speedMs / maxPlotSpeed) * 210),
    ]);
    const curX = 68 + ((startAltKm - curSample.altKm) / startAltKm) * 470;
    const curY = H - 55 - Math.min(210, (curSample.speedMs / maxPlotSpeed) * 210);
    const termY = H - 55 - Math.min(210, (sim.seaLevelTermMs / maxPlotSpeed) * 210);

    return makeChartFrame(
      `Tích phân RK4 nhảy tự do từ ${startAltKm} km: Vận tốc theo độ cao giảm dần`,
      pts,
      '#2563EB',
      `Quãng đường rơi từ ${startAltKm} km xuống mặt đất (0 km)`,
      'Vận tốc rơi (m/s)',
      [
        { label: 'Vận tốc cực đại đạt được', value: sim.maxSpeedMs.toFixed(1), unit: `m/s (${Math.round(sim.maxSpeedMs * 3.6)} km/h)` },
        { label: 'Số Mach cực đại', value: sim.maxMach.toFixed(2), unit: 'Mach' },
        { label: 'Vận tốc giới hạn tầng thấp', value: sim.seaLevelTermMs.toFixed(1), unit: 'm/s' },
        { label: 'Trạng thái hiện tại', value: `${curSample.altKm.toFixed(1)} km / ${curSample.speedMs.toFixed(0)} m/s`, unit: '' },
      ],
      `Xuất phát ở độ cao ${startAltKm} km nơi không khí cực loãng, người nhảy bứt tốc vượt ngưỡng âm thanh lên ${sim.maxSpeedMs.toFixed(1)} m/s (Mach ${sim.maxMach.toFixed(2)}) quanh độ cao ${sim.peakAltKm.toFixed(1)} km trước khi khí quyển đặc dần hãm về tốc độ giới hạn tầng thấp ${sim.seaLevelTermMs.toFixed(1)} m/s.`,
      [
        { kind: 'line', x1: 68, y1: termY, x2: 538, y2: termY, stroke: '#16A34A', strokeWidth: 1.3, dashed: true },
        { kind: 'text', x: 535, y: termY - 5, text: `Giới hạn tầng thấp ~${sim.seaLevelTermMs.toFixed(0)} m/s`, align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 78. Fan on a Sailboat (Newton's 3rd Law Momentum Balance)
  'sim-wi-78': (p) => {
    const fanForceN = p.fanForceN ?? 100;
    const capturePct = p.sailCapturePct ?? 80;
    const reverseMode = (p.reverseMode ?? 0) >= 0.5;
    if (!Number.isFinite(fanForceN) || fanForceN <= 0 || !Number.isFinite(capturePct) || capturePct < 0 || capturePct > 100) {
      return outOfDomainFrame(
        'Quạt thổi vào buồm trên chính con thuyền',
        'Lực đẩy quạt phải dương và tỷ lệ chắn gió của buồm nằm trong [0, 100]%.',
        [{ label: 'Tỷ lệ chắn gió', value: String(capturePct), unit: '%' }],
      );
    }

    const captureFrac = capturePct / 100;
    const forwardSailThrust = reverseMode ? fanForceN : fanForceN * (captureFrac - 1);

    const pts: Array<[number, number]> = [];
    const maxMag = fanForceN * 1.1;
    for (let i = 0; i <= 20; i++) {
      const cap = 10 + (i / 20) * 85;
      const fNet = fanForceN * (cap / 100 - 1);
      const x = 68 + ((cap - 10) / 85) * 470;
      const y = 175 - (fNet / maxMag) * 95;
      pts.push([x, y]);
    }
    const zeroY = 175;
    const revY = 175 - (fanForceN / maxMag) * 95;
    const curX = 68 + ((Math.max(10, Math.min(95, capturePct)) - 10) / 85) * 470;
    const curY = 175 - (forwardSailThrust / maxMag) * 95;

    return makeChartFrame(
      'Cân bằng động lượng định luật III Newton: Thổi vào buồm vs Quay ngược ra sau',
      pts,
      '#DC2626',
      'Tỷ lệ luồng gió bị buồm chặn lại (10% tới 95%)',
      'Lực đẩy ròng F_ròng (N)',
      [
        { label: 'Lực đẩy ròng tác dụng lên thuyền', value: forwardSailThrust.toFixed(1), unit: 'N' },
        { label: reverseMode ? 'Phản lực đẩy tới tại quạt' : 'Phản lực giật lùi tại quạt', value: (reverseMode ? fanForceN : -fanForceN).toFixed(1), unit: 'N' },
        { label: 'Lực gió đẩy tới trên cánh buồm', value: (reverseMode ? 0 : fanForceN * captureFrac).toFixed(1), unit: 'N' },
        { label: 'Chiều chuyển động thực tế', value: forwardSailThrust > 0 ? 'Tiến tới (+)' : forwardSailThrust < 0 ? 'Trôi lùi (-)' : 'Đứng yên (0)', unit: '' },
      ],
      reverseMode
        ? `Khi quay quạt thổi thẳng ra phía sau (không qua buồm), luồng khí bắn ngược tạo phản lực ròng +${fanForceN.toFixed(1)} N đẩy thuyền tiến về phía trước.`
        : `Khi quạt gắn trên thuyền thổi vào buồm với tỷ lệ hấp thụ ${capturePct}%, phản lực giật lùi tại quạt là -${fanForceN.toFixed(1)} N lớn hơn lực đẩy buồm +${(fanForceN * captureFrac).toFixed(1)} N, khiến lực ròng bằng ${forwardSailThrust.toFixed(1)} N (không thể đẩy thuyền tiến tới!).`,
      [
        { kind: 'line', x1: 68, y1: zeroY, x2: 538, y2: zeroY, stroke: '#475569', strokeWidth: 1.4, dashed: true },
        { kind: 'line', x1: 68, y1: revY, x2: 538, y2: revY, stroke: '#16A34A', strokeWidth: 2.0, dashed: true },
        { kind: 'text', x: 535, y: revY - 5, text: `Quạt quay ngược (+${fanForceN.toFixed(0)} N)`, align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: reverseMode ? '#15803D' : '#991B1B' },
      ],
    );
  },

  // 79. Maximum Raindrop Diameter & Aerodynamic Weber Breakup
  'sim-wi-79': (p) => {
    const diameterMm = p.diameterMm ?? 6.0;
    if (!Number.isFinite(diameterMm) || diameterMm <= 0 || diameterMm > 150) {
      return outOfDomainFrame(
        'Kích thước cực đại của giọt mưa',
        'Đường kính giọt nước phải nằm trong đoạn (0, 150] mm.',
        [{ label: 'Đường kính D', value: String(diameterMm), unit: 'mm' }],
      );
    }

    const rhoAir = 1.225;
    const rhoWater = 1000;
    const sigma = 0.0728;
    const g = 9.81;
    const cd = 0.50;
    const weCrit = 12;

    const calcDrop = (dMm: number) => {
      const dM = dMm / 1000;
      const vTerm = Math.sqrt((4 * rhoWater * g * dM) / (3 * rhoAir * cd));
      const we = (rhoAir * vTerm * vTerm * dM) / sigma;
      return { vTerm, we };
    };

    const cur = calcDrop(diameterMm);
    const dCritMm = Math.sqrt((weCrit * 3 * cd * sigma) / (4 * rhoWater * g)) * 1000;

    const pts: Array<[number, number]> = [];
    const maxWeScale = 60;
    for (let i = 0; i <= 40; i++) {
      const d = 1 + (i / 40) * 14;
      const weVal = calcDrop(d).we;
      pts.push([68 + ((d - 1) / 14) * 470, H - 55 - Math.min(210, (weVal / maxWeScale) * 210)]);
    }
    const critY = H - 55 - (weCrit / maxWeScale) * 210;
    const curX = 68 + ((Math.min(15, Math.max(1, diameterMm)) - 1) / 14) * 470;
    const curY = H - 55 - Math.min(210, (cur.we / maxWeScale) * 210);

    return makeChartFrame(
      'Số Weber khí động We = rho_air*v^2*D/sigma theo đường kính giọt mưa',
      pts,
      '#0284C7',
      'Đường kính giọt nước D (hiển thị 1 tới 15 mm)',
      'Số Weber khí động We',
      [
        { label: 'Số Weber khí động We', value: cur.we.toFixed(2), unit: '' },
        { label: 'Vận tốc rơi giả định trước khi vỡ', value: cur.vTerm.toFixed(2), unit: 'm/s' },
        { label: 'Đường kính giới hạn vỡ (We=12)', value: dCritMm.toFixed(2), unit: 'mm' },
        { label: 'Trạng thái ổn định giọt nước', value: cur.we > weCrit ? 'Vỡ tan thành giọt nhỏ' : 'Ổn định nhờ sức căng mặt ngoài', unit: '' },
      ],
      cur.we > weCrit
        ? `Giọt đường kính ${diameterMm.toFixed(1)} mm đạt số Weber We = ${cur.we.toFixed(1)} vượt xa ngưỡng tới hạn We = 12 (tương ứng đường kính tới hạn ${dCritMm.toFixed(2)} mm), nên áp suất khí động lập tức xé vỡ giọt lớn thành nhiều giọt nhỏ.`
        : `Giọt đường kính ${diameterMm.toFixed(1)} mm có số Weber We = ${cur.we.toFixed(2)} nhỏ hơn ngưỡng vỡ We = 12, nên sức căng bề mặt nước giữ được khối giọt không bị thổi tung khi rơi ở ${cur.vTerm.toFixed(2)} m/s.`,
      [
        { kind: 'line', x1: 68, y1: critY, x2: 538, y2: critY, stroke: '#DC2626', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: 535, y: critY - 5, text: `Ngưỡng vỡ We_crit = 12 (D ~ ${dCritMm.toFixed(1)} mm)`, align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: cur.we > weCrit ? '#DC2626' : '#0369A1' },
      ],
    );
  },

  // 80. Smartphone Thickness Scaling: Battery Capacity vs Heat Dissipation Limit
  'sim-wi-80': (p) => {
    const thicknessMm = p.thicknessMm ?? 8;
    const powerW = p.powerDrawW ?? 5.0;
    if (!Number.isFinite(thicknessMm) || thicknessMm < 3 || thicknessMm > 50 || !Number.isFinite(powerW) || powerW <= 0) {
      return outOfDomainFrame(
        'Mở rộng độ dày điện thoại: Pin vs Tản nhiệt',
        'Độ dày thân máy phải trong [3, 50] mm và công suất tỏa nhiệt phải dương.',
        [{ label: 'Độ dày máy', value: String(thicknessMm), unit: 'mm' }],
      );
    }

    const calcPhone = (tMm: number) => {
      const batThickMm = Math.max(0.5, tMm - 2.6);
      const batAreaM2 = 0.15 * 0.072 * 0.55;
      const batVolL = batAreaM2 * (batThickMm / 1000) * 1000;
      const energyWh = batVolL * 680;
      const surfAreaM2 = 2 * 0.15 * 0.072 + 2 * (0.15 + 0.072) * (tMm / 1000);
      const hEff = 11;
      const tSurfC = 25 + powerW / (hEff * surfAreaM2);
      // Effective through-plane conductivity of layered Li-ion pouch cell k_eff ~ 0.50 W/(m*K)
      const tCoreC = tSurfC + powerW * ((tMm / 2000) / (0.5 * 0.0108));
      return { energyWh, surfAreaM2, tSurfC, tCoreC };
    };

    const base8 = calcPhone(8);
    const cur = calcPhone(thicknessMm);
    const batGainRatio = cur.energyWh / base8.energyWh;
    const areaGainRatio = cur.surfAreaM2 / base8.surfAreaM2;

    const ptsBat: Array<[number, number]> = [];
    const ptsArea: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const t = 5 + (i / 40) * 20;
      const ph = calcPhone(t);
      const x = 68 + ((t - 5) / 20) * 470;
      ptsBat.push([x, H - 55 - Math.min(210, ((ph.energyWh / base8.energyWh) / 4.5) * 210)]);
      ptsArea.push([x, H - 55 - Math.min(210, ((ph.surfAreaM2 / base8.surfAreaM2) / 4.5) * 210)]);
    }
    const curX = 68 + ((Math.max(5, Math.min(25, thicknessMm)) - 5) / 20) * 470;
    const curY = H - 55 - Math.min(210, (batGainRatio / 4.5) * 210);

    return makeChartFrame(
      'Tăng độ dày máy: Dung lượng pin tăng vọt (xanh) vs Diện tích tản nhiệt (cam)',
      ptsBat,
      '#16A34A',
      'Độ dày thân máy (5 mm tới 25 mm)',
      'Hệ số tăng so với máy 8 mm',
      [
        { label: 'Dung lượng pin khả dụng', value: cur.energyWh.toFixed(1), unit: 'Wh' },
        { label: 'Hệ số tăng pin / diện tích vỏ', value: `${batGainRatio.toFixed(2)}x / ${areaGainRatio.toFixed(2)}x`, unit: '' },
        { label: 'Nhiệt độ vỏ ngoài ổn định', value: cur.tSurfC.toFixed(1), unit: '°C' },
        { label: 'Nhiệt độ lõi vi xử lý ước tính', value: cur.tCoreC.toFixed(1), unit: '°C' },
      ],
      `Ở độ dày ${thicknessMm.toFixed(1)} mm, dung lượng pin đạt ${cur.energyWh.toFixed(1)} Wh (tăng ${batGainRatio.toFixed(2)}x so với máy 8 mm), nhưng diện tích bề mặt tản nhiệt chỉ tăng ${areaGainRatio.toFixed(2)}x và đường truyền nhiệt dày lên đẩy lõi lên ${cur.tCoreC.toFixed(1)} °C ở mức ${powerW} W.`,
      [
        { kind: 'polyline', points: ptsArea, stroke: '#EA580C', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#15803D' },
      ],
    );
  },

  // 81. Torricelli Deep-Ocean Vacuum Drain
  'sim-wi-81': (p) => {
    const holeDiaM = p.holeDiameterM ?? 10;
    const depthKm = p.depthKm ?? 4.0;
    if (!Number.isFinite(holeDiaM) || holeDiaM <= 0 || holeDiaM > 100 || !Number.isFinite(depthKm) || depthKm <= 0 || depthKm > 15) {
      return outOfDomainFrame(
        'Lỗ thoát nước đáy đại dương kiểu Torricelli',
        'Đường kính lỗ phải trong (0, 100] m và độ sâu trong (0, 15] km.',
        [{ label: 'Độ sâu cột nước', value: String(depthKm), unit: 'km' }],
      );
    }

    const rho = 1025;
    const g = 9.81;
    const pAtm = 101325;
    const pacificVolM3 = 7.1e17;

    const pressurePa = pAtm + rho * g * (depthKm * 1000);
    const jetSpeedMs = Math.sqrt((2 * pressurePa) / rho);
    const areaM2 = Math.PI * Math.pow(holeDiaM / 2, 2);
    const volFluxM3s = areaM2 * jetSpeedMs;
    const massFluxKgs = rho * volFluxM3s;
    const drainSec = pacificVolM3 / volFluxM3s;
    const drainMillennia = drainSec / (365.25 * 86400 * 1000);

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const d = 1 + (i / 30) * 10;
      const v = Math.sqrt((2 * (pAtm + rho * g * d * 1000)) / rho);
      pts.push([68 + ((d - 1) / 10) * 470, H - 55 - Math.min(210, (v / 500) * 210)]);
    }
    const curX = 68 + ((Math.min(11, Math.max(1, depthKm)) - 1) / 10) * 470;
    const curY = H - 55 - Math.min(210, (jetSpeedMs / 500) * 210);

    return makeChartFrame(
      'Tốc độ tia nước phụt qua lỗ chân không đáy biển theo độ sâu H',
      pts,
      '#0369A1',
      'Độ sâu cột nước đại dương H (1 km tới 11 km)',
      'Vận tốc tia nước sqrt(2P/rho) (m/s)',
      [
        { label: 'Vận tốc tia nước phụt', value: jetSpeedMs.toFixed(1), unit: 'm/s' },
        { label: 'Lưu lượng thể tích', value: Math.round(volFluxM3s).toString(), unit: 'm³/s' },
        { label: 'Lưu lượng khối lượng', value: sciStr(massFluxKgs), unit: 'kg/s' },
        { label: 'Thời gian rút cạn Thái Bình Dương (7,1e17 m³)', value: drainMillennia.toFixed(1), unit: 'thiên niên kỷ' },
      ],
      `Ở độ sâu ${depthKm.toFixed(1)} km, nước phụt qua lỗ đường kính ${holeDiaM} m với vận tốc ${jetSpeedMs.toFixed(1)} m/s (${Math.round(jetSpeedMs * 3.6)} km/h), đạt lưu lượng ${Math.round(volFluxM3s).toLocaleString('en-US')} m³/s, nhưng vẫn cần tới ${drainMillennia.toFixed(1)} nghìn năm mới rút hết Thái Bình Dương.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 82. Polar Snow Darkening & Albedo Melt Acceleration
  'sim-wi-82': (p) => {
    const albedo = p.albedo ?? 0.45;
    const solarFlux = p.solarFluxWm2 ?? 300;
    if (!Number.isFinite(albedo) || albedo < 0 || albedo >= 1 || !Number.isFinite(solarFlux) || solarFlux <= 0) {
      return outOfDomainFrame(
        'Làm tối tuyết vùng cực và gia tốc tan băng',
        'Suất phản chiếu phải trong [0, 1) và bức xạ Mặt Trời phải dương.',
        [{ label: 'Suất phản chiếu A', value: String(albedo) }],
      );
    }

    const cleanAlbedo = 0.85;
    const absorbedWm2 = (1 - albedo) * solarFlux;
    const cleanAbsorbedWm2 = (1 - cleanAlbedo) * solarFlux;
    const meltRatio = absorbedWm2 / cleanAbsorbedWm2;
    const meltCmPerDay = ((absorbedWm2 * 86400) / (334000 * 917)) * 100;
    const cleanMeltCmPerDay = ((cleanAbsorbedWm2 * 86400) / (334000 * 917)) * 100;

    const maxMeltScale = ((solarFlux * 0.95 * 86400) / (334000 * 917)) * 100;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const a = 0.08 + (i / 40) * 0.80;
      const mCm = (((1 - a) * solarFlux * 86400) / (334000 * 917)) * 100;
      pts.push([68 + ((a - 0.08) / 0.80) * 470, H - 55 - Math.min(210, (mCm / maxMeltScale) * 210)]);
    }
    const curX = 68 + ((Math.max(0.08, Math.min(0.88, albedo)) - 0.08) / 0.80) * 470;
    const curY = H - 55 - Math.min(210, (meltCmPerDay / maxMeltScale) * 210);

    return makeChartFrame(
      'Tốc độ tan băng bức xạ theo suất phản chiếu bề mặt tuyết A',
      pts,
      '#0284C7',
      'Suất phản chiếu tuyết A (0,08 hồ băng sẫm tới 0,88 tuyết tinh khiết)',
      'Độ dày băng tan mỗi ngày (cm/ngày)',
      [
        { label: 'Nhiệt bức xạ hấp thụ', value: absorbedWm2.toFixed(1), unit: 'W/m²' },
        { label: 'Hệ số tăng hấp thụ vs tuyết sạch (0,85)', value: meltRatio.toFixed(2), unit: 'lần' },
        { label: 'Tốc độ tan băng bức xạ', value: meltCmPerDay.toFixed(2), unit: 'cm/ngày' },
        { label: 'Tham chiếu tuyết sạch (A=0,85)', value: cleanMeltCmPerDay.toFixed(2), unit: 'cm/ngày' },
      ],
      `Khi muội than hoặc vũng nước tan hạ suất phản chiếu tuyết xuống ${albedo.toFixed(2)}, lượng bức xạ hấp thụ tăng vọt lên ${absorbedWm2.toFixed(1)} W/m² (gấp ${meltRatio.toFixed(2)} lần tuyết sạch 0,85), đẩy tốc độ tan bức xạ lên ${meltCmPerDay.toFixed(2)} cm/ngày.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 83. Solar Photovoltaic Window Glass Trade-off
  'sim-wi-83': (p) => {
    const absPct = p.absorptionPct ?? 40;
    const areaM2 = p.areaM2 ?? 10;
    if (!Number.isFinite(absPct) || absPct < 0 || absPct > 92 || !Number.isFinite(areaM2) || areaM2 <= 0) {
      return outOfDomainFrame(
        'Kính cửa sổ pin Mặt Trời bán trong suốt',
        'Tỷ lệ hấp thụ phải trong [0, 92]% và diện tích cửa kính phải dương.',
        [{ label: 'Tỷ lệ hấp thụ', value: String(absPct), unit: '%' }],
      );
    }

    const facadeIrrWm2 = 600;
    const outdoorLux = 65000;
    const glassReflect = 0.08;
    const internalPce = 0.18;

    const transmittance = Math.max(0.02, 1 - glassReflect - absPct / 100);
    const powerW = areaM2 * facadeIrrWm2 * (absPct / 100) * internalPce;
    const indoorLux = outdoorLux * transmittance;
    const cri = Math.max(55, 99 - 0.42 * absPct);

    const maxPower = areaM2 * facadeIrrWm2 * 0.85 * internalPce;
    const ptsPower: Array<[number, number]> = [];
    const ptsLight: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const a = 10 + (i / 30) * 75;
      const pW = areaM2 * facadeIrrWm2 * (a / 100) * internalPce;
      const tr = Math.max(0.02, 1 - glassReflect - a / 100);
      const x = 68 + ((a - 10) / 75) * 470;
      ptsPower.push([x, H - 55 - Math.min(210, (pW / maxPower) * 210)]);
      ptsLight.push([x, H - 55 - Math.min(210, tr * 210)]);
    }
    const curX = 68 + ((Math.max(10, Math.min(85, absPct)) - 10) / 75) * 470;
    const curY = H - 55 - Math.min(210, (powerW / maxPower) * 210);

    return makeChartFrame(
      'Đánh đổi kính quang điện: Điện phát (vàng) vs Độ truyền sáng (xanh)',
      ptsPower,
      '#D97706',
      'Tỷ lệ hấp thụ quang năng của kính PV (10% tới 85%)',
      'Công suất phát (W) và Truyền sáng',
      [
        { label: 'Công suất điện phát ra', value: Math.round(powerW).toString(), unit: 'W' },
        { label: 'Độ truyền sáng khả kiến VLT', value: (transmittance * 100).toFixed(0), unit: '%' },
        { label: 'Độ rọi xuyên qua kính', value: Math.round(indoorLux).toString(), unit: 'lux' },
        { label: 'Chỉ số hoàn màu ánh sáng phòng (CRI)', value: cri.toFixed(1), unit: '' },
      ],
      `Hệ kính ${areaM2} m² hấp thụ ${absPct}% ánh sáng tạo ra ${Math.round(powerW)} W điện năng, nhưng chỉ còn ${(transmittance * 100).toFixed(0)}% ánh sáng truyền vào phòng (${Math.round(indoorLux).toLocaleString('en-US')} lux tại mặt kính) với chỉ số hoàn màu CRI hạ xuống ${cri.toFixed(1)}.`,
      [
        { kind: 'polyline', points: ptsLight, stroke: '#0284C7', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#B45309' },
      ],
    );
  },

  // 84. Acoustic Shock Clipping Limit at 1 atm (~194.1 dB / 101,325 Pa)
  'sim-wi-84': (p) => {
    const splDb = p.splDb ?? 194;
    if (!Number.isFinite(splDb) || splDb < 0 || splDb > 260) {
      return outOfDomainFrame(
        'Ngưỡng giới hạn âm thanh 1 atm',
        'Mức cường độ âm thanh SPL phải nằm trong đoạn [0, 260] dB.',
        [{ label: 'Mức SPL', value: String(splDb), unit: 'dB' }],
      );
    }

    const p0 = 2e-5;
    const pAtm = 101325;
    const pRms = p0 * Math.pow(10, splDb / 20);
    const pPeak = Math.SQRT2 * pRms;
    const dbRmsAtm = 20 * Math.log10(pAtm / p0); // ~194.094 dB
    const dbPeakAtm = 20 * Math.log10(pAtm / Math.SQRT2 / p0); // ~191.084 dB

    const maxPlotP = Math.max(pAtm * 2.2, pPeak * 1.15);
    const wavePts: Array<[number, number]> = [];
    for (let i = 0; i <= 80; i++) {
      const phase = (i / 80) * 4 * Math.PI;
      const rawInst = pAtm + pPeak * Math.sin(phase);
      const clippedInst = Math.max(0, rawInst);
      const x = 68 + (i / 80) * 470;
      const y = H - 55 - Math.min(210, (clippedInst / maxPlotP) * 210);
      wavePts.push([x, y]);
    }
    const baseAtmY = H - 55 - (pAtm / maxPlotP) * 210;
    const vacuumY = H - 55;
    const regime =
      pPeak < pAtm
        ? 'Sóng sin tuyến tính'
        : pRms < pAtm
          ? 'Bắt đầu xén đáy chân không (>191,1 dB)'
          : 'Sóng xung kích xén đáy (>194,1 dB)';

    return makeChartFrame(
      `Biên dạng áp suất sóng âm tại ${splDb.toFixed(1)} dB so với nền khí quyển 1 atm`,
      wavePts,
      pPeak >= pAtm ? '#DC2626' : '#2563EB',
      'Pha dao động sóng âm (2 chu kỳ)',
      'Áp suất tuyệt đối tức thời (Pa)',
      [
        { label: 'Biên độ áp suất đỉnh (sqrt(2)*p_rms)', value: pPeak >= 1000 ? Math.round(pPeak).toString() : pPeak.toFixed(2), unit: 'Pa' },
        { label: 'Áp suất hiệu dụng RMS', value: pRms >= 1000 ? Math.round(pRms).toString() : pRms.toFixed(2), unit: 'Pa' },
        { label: 'Ngưỡng chuẩn 1 atm (RMS / Đỉnh)', value: `${dbRmsAtm.toFixed(1)} / ${dbPeakAtm.toFixed(1)}`, unit: 'dB' },
        { label: 'Chế độ sóng âm', value: regime, unit: '' },
      ],
      pPeak >= pAtm
        ? `Ở ${splDb.toFixed(1)} dB, biên độ đỉnh (${Math.round(pPeak).toLocaleString('en-US')} Pa) vượt quá áp suất khí quyển ${pAtm.toLocaleString('en-US')} Pa (1 atm). Pha âm bị chặn cứng ở chân không 0 Pa (xén đáy), biến âm thanh tuyến tính thành sóng xung kích.`
        : `Ở ${splDb.toFixed(1)} dB, biên độ áp suất đỉnh là ${pPeak >= 100 ? Math.round(pPeak) : pPeak.toFixed(2)} Pa, vẫn nhỏ hơn nền 1 atm (${pAtm.toLocaleString('en-US')} Pa) nên sóng âm dao động hình sin nguyên vẹn.`,
      [
        { kind: 'line', x1: 68, y1: baseAtmY, x2: 538, y2: baseAtmY, stroke: '#16A34A', strokeWidth: 1.3, dashed: true },
        { kind: 'text', x: 535, y: baseAtmY - 5, text: 'Nền 1 atm (101.325 Pa)', align: 'right', size: 10, color: '#15803D' },
        { kind: 'line', x1: 68, y1: vacuumY, x2: 538, y2: vacuumY, stroke: '#991B1B', strokeWidth: 1.2 },
      ],
    );
  },

  // 85. Speed of Sound Thermal Pitch Drift
  'sim-wi-85': (p) => {
    const tempC = p.tempC ?? 0;
    const refTempC = p.refTempC ?? 30;
    if (!Number.isFinite(tempC) || tempC <= -273.15 || !Number.isFinite(refTempC) || refTempC <= -273.15) {
      return outOfDomainFrame(
        'Nhiệt độ làm lệch cao độ nhạc cụ hơi',
        'Nhiệt độ không khí phải lớn hơn độ không tuyệt đối (-273,15 °C).',
        [{ label: 'Nhiệt độ', value: String(tempC), unit: '°C' }],
      );
    }

    const soundSpeed = (tc: number) => Math.sqrt(1.4 * 287.058 * (tc + 273.15));
    const cCur = soundSpeed(tempC);
    const cRef = soundSpeed(refTempC);
    const freqRatio = cCur / cRef;
    const pitchCents = 1200 * Math.log2(freqRatio);
    const a4ShiftedHz = 440 * freqRatio;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const tc = -10 + (i / 40) * 50;
      const cents = 1200 * Math.log2(soundSpeed(tc) / cRef);
      pts.push([68 + ((tc + 10) / 50) * 470, H - 55 - Math.max(0, Math.min(210, ((cents + 140) / 220) * 210))]);
    }
    const zeroY = H - 55 - ((0 + 140) / 220) * 210;
    const curX = 68 + ((Math.max(-10, Math.min(40, tempC)) + 10) / 50) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((pitchCents + 140) / 220) * 210));

    return makeChartFrame(
      `Lệch cao độ nhạc cụ hơi theo nhiệt độ (chuẩn lên dây ${refTempC} °C)`,
      pts,
      '#7C3AED',
      'Nhiệt độ không khí (-10 °C tới 40 °C)',
      'Độ lệch cao độ (cents)',
      [
        { label: 'Vận tốc âm thanh c(T)', value: cCur.toFixed(1), unit: 'm/s' },
        { label: `Vận tốc chuẩn tại ${refTempC} °C`, value: cRef.toFixed(1), unit: 'm/s' },
        { label: 'Độ lệch cao độ', value: pitchCents.toFixed(1), unit: 'cents' },
        { label: 'Tần số nốt La chuẩn (440 Hz)', value: a4ShiftedHz.toFixed(1), unit: 'Hz' },
      ],
      `Khi nhiệt độ chuyển từ ${refTempC} °C (c = ${cRef.toFixed(1)} m/s) sang ${tempC} °C (c = ${cCur.toFixed(1)} m/s), tần số cộng hưởng ống khí đổi theo c nên cao độ lệch ${pitchCents.toFixed(1)} cents (nốt La 440 Hz thành ${a4ShiftedHz.toFixed(1)} Hz).`,
      [
        { kind: 'line', x1: 68, y1: zeroY, x2: 538, y2: zeroY, stroke: '#16A34A', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: zeroY - 5, text: `Đúng tông 0 cents (${refTempC} °C)`, align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 86. Sealed PET Bottle with Dry Ice CO2 Sublimation
  'sim-wi-86': (p) => {
    const dryIceG = p.dryIceGrams ?? 30;
    const bottleL = p.bottleLiters ?? 1.5;
    const tempC = p.tempC ?? 25;
    if (!Number.isFinite(dryIceG) || dryIceG <= 0 || !Number.isFinite(bottleL) || bottleL <= 0 || !Number.isFinite(tempC) || tempC <= -273.15) {
      return outOfDomainFrame(
        'Áp suất thăng hoa đá khô CO2 trong chai kín',
        'Khối lượng đá khô, dung tích chai phải dương và nhiệt độ > -273,15 °C.',
        [{ label: 'Đá khô CO2', value: String(dryIceG), unit: 'g' }],
      );
    }

    const moles = dryIceG / 44.01;
    const volM3 = bottleL * 1e-3;
    const tempK = tempC + 273.15;
    const rGas = 8.31446;
    const burstMpa = 0.9; // ~9 atm typical PET burst threshold (0.8-1.0 MPa)

    const pressureMpa = (moles * rGas * tempK) / volM3 / 1e6 + 0.101325;
    const pressureAtm = pressureMpa / 0.101325;
    const safetyRatio = pressureMpa / burstMpa;

    const maxPlotMpa = Math.max(2.0, ((100 / 44.01) * rGas * tempK) / volM3 / 1e6 + 0.101325);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const gVal = 5 + (i / 30) * 95;
      const pMpa = ((gVal / 44.01) * rGas * tempK) / volM3 / 1e6 + 0.101325;
      pts.push([68 + ((gVal - 5) / 95) * 470, H - 55 - Math.min(210, (pMpa / maxPlotMpa) * 210)]);
    }
    const burstY = H - 55 - Math.min(210, (burstMpa / maxPlotMpa) * 210);
    const curX = 68 + ((Math.max(5, Math.min(100, dryIceG)) - 5) / 95) * 470;
    const curY = H - 55 - Math.min(210, (pressureMpa / maxPlotMpa) * 210);

    return makeChartFrame(
      `Áp suất khí CO2 thăng hoa PV = nRT trong chai ${bottleL.toFixed(2)} L ở ${tempC} °C`,
      pts,
      '#DC2626',
      'Khối lượng đá khô CO2 (5 g tới 100 g)',
      'Áp suất tuyệt đối trong chai (MPa)',
      [
        { label: 'Số mol CO2 sinh ra', value: moles.toFixed(3), unit: 'mol' },
        { label: 'Áp suất tổng trong chai', value: pressureMpa.toFixed(2), unit: `MPa (${pressureAtm.toFixed(1)} atm)` },
        { label: 'Tỷ lệ so với ngưỡng nổ PET (0,9 MPa)', value: safetyRatio.toFixed(2), unit: 'x' },
        { label: 'Kết quả an toàn chai', value: pressureMpa >= burstMpa ? 'VƯỢT NGƯỠNG NỔ VỠ CHAI' : 'Dưới ngưỡng nổ (áp suất cao)', unit: '' },
      ],
      `Cho ${dryIceG} g đá khô (${moles.toFixed(3)} mol CO2) vào chai kín ${bottleL.toFixed(2)} L ở ${tempC} °C tạo áp suất ${pressureMpa.toFixed(2)} MPa (${pressureAtm.toFixed(1)} atm), ${pressureMpa >= burstMpa ? 'vượt quá ngưỡng chịu đựng ~0,8 đến 1,0 MPa của vỏ PET và gây nổ áp suất nguy hiểm' : 'vẫn dưới ngưỡng vỡ tức thì ~0,9 MPa nhưng đã tích áp rất lớn'}.`,
      [
        { kind: 'line', x1: 68, y1: burstY, x2: 538, y2: burstY, stroke: '#B91C1C', strokeWidth: 1.6, dashed: true },
        { kind: 'text', x: 535, y: burstY - 5, text: 'Ngưỡng nổ chai PET (~0,90 MPa / 9 atm)', align: 'right', size: 10, color: '#991B1B' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 87. NOAA NWS Wind Chill & Frostbite Risk
  'sim-wi-87': (p) => {
    const tempC = p.tempC ?? -15;
    const windKmh = p.windKmh ?? 40;
    if (!Number.isFinite(tempC) || tempC < -70 || tempC > 10 || !Number.isFinite(windKmh) || windKmh < 4.8 || windKmh > 200) {
      return outOfDomainFrame(
        'Chỉ số lạnh buốt gió NOAA và nguy cơ tê cóng',
        'Công thức NOAA hợp lệ khi T <= 10 °C và gió >= 4,8 km/h.',
        [{ label: 'Nhiệt độ / Gió', value: `${tempC} °C / ${windKmh} km/h` }],
      );
    }

    const windChill = (tc: number, vKmh: number) =>
      13.12 + 0.6215 * tc - 11.37 * Math.pow(vKmh, 0.16) + 0.3965 * tc * Math.pow(vKmh, 0.16);

    const wcC = windChill(tempC, windKmh);
    const coolingDropC = tempC - wcC;
    const frostbiteMin = wcC <= -18 ? Math.max(2, Math.round(30 * Math.exp((wcC + 28) / 11))) : 999;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 35; i++) {
      const v = 5 + (i / 35) * 75;
      const w = windChill(tempC, v);
      pts.push([68 + ((v - 5) / 75) * 470, H - 55 - Math.max(0, Math.min(210, ((w + 65) / 75) * 210))]);
    }
    const frostY = H - 55 - ((-28 + 65) / 75) * 210;
    const curX = 68 + ((Math.max(5, Math.min(80, windKmh)) - 5) / 75) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((wcC + 65) / 75) * 210));

    return makeChartFrame(
      `Nhiệt độ cảm nhận lạnh buốt gió NOAA ở nhiệt độ không khí ${tempC} °C`,
      pts,
      '#0284C7',
      'Tốc độ gió V (5 km/h tới 80 km/h)',
      'Nhiệt độ cảm nhận Wind Chill (°C)',
      [
        { label: 'Nhiệt độ cảm nhận Wind Chill', value: wcC.toFixed(1), unit: '°C' },
        { label: 'Mức lạnh buốt tăng thêm do gió', value: coolingDropC.toFixed(1), unit: '°C' },
        { label: 'Thời gian ước tính gây tê cóng da trần', value: frostbiteMin >= 999 ? '> 60' : frostbiteMin.toString(), unit: 'phút' },
        { label: 'Cảnh báo NOAA', value: wcC <= -40 ? 'Nguy hiểm cao' : wcC <= -28 ? 'Cảnh báo tê cóng' : 'Lạnh buốt nhẹ', unit: '' },
      ],
      `Ở ${tempC} °C cùng gió ${windKmh} km/h, đối lưu cưỡng bức thổi bay lớp khí ấm sát da khiến cảm giác lạnh tương đương ${wcC.toFixed(1)} °C (thấp hơn ${coolingDropC.toFixed(1)} °C), ${frostbiteMin >= 999 ? 'nguy cơ tê cóng thấp (>60 phút).' : 'có thể gây tê cóng da lộ thiên chỉ sau khoảng ' + frostbiteMin + ' phút.'}`,
      [
        { kind: 'line', x1: 68, y1: frostY, x2: 538, y2: frostY, stroke: '#DC2626', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: frostY - 5, text: 'Ngưỡng tê cóng 30 phút (-28 °C)', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#1D4ED8' },
      ],
    );
  },

  // 88. Ebbinghaus Spaced Repetition vs Cramming
  'sim-wi-88': (p) => {
    const daysAfter = p.daysAfter ?? 30;
    const sessions = Math.round(p.spacedSessions ?? 10);
    if (!Number.isFinite(daysAfter) || daysAfter < 0 || daysAfter > 365 || !Number.isFinite(sessions) || sessions < 1 || sessions > 20) {
      return outOfDomainFrame(
        'Đường cong quên Ebbinghaus: Nhồi nhét vs Lặp giãn cách',
        'Số ngày phải trong [0, 365] và số phiên ôn trong [1, 20].',
        [{ label: 'Số ngày sau học', value: String(daysAfter), unit: 'ngày' }],
      );
    }

    const stabilityCram = 3.5; // 1 marathon 10h session
    const stabilitySpaced = 3.5 * Math.pow(1.4, sessions - 1);

    const cramRetPct = Math.exp(-daysAfter / stabilityCram) * 100;
    const spacedRetPct = Math.exp(-daysAfter / stabilitySpaced) * 100;
    const ratio = spacedRetPct / Math.max(0.01, cramRetPct);

    const maxPlotDays = Math.max(60, Math.ceil(daysAfter));
    const ptsCram: Array<[number, number]> = [];
    const ptsSpaced: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const d = (i / 40) * maxPlotDays;
      const x = 68 + (d / maxPlotDays) * 470;
      ptsCram.push([x, H - 55 - Math.exp(-d / stabilityCram) * 210]);
      ptsSpaced.push([x, H - 55 - Math.exp(-d / stabilitySpaced) * 210]);
    }
    const curX = 68 + (daysAfter / maxPlotDays) * 470;
    const curY = H - 55 - (spacedRetPct / 100) * 210;

    return makeChartFrame(
      `Ghi nhớ R(t) = exp(-t/S): Ôn giãn cách ${sessions} phiên (xanh) vs Nhồi 10h (đỏ)`,
      ptsSpaced,
      '#16A34A',
      `Thời gian sau buổi học cuối (0 tới ${maxPlotDays} ngày)`,
      'Tỷ lệ kiến thức còn nhớ (%)',
      [
        { label: `Ghi nhớ khi ôn giãn cách (${sessions} phiên)`, value: spacedRetPct.toFixed(1), unit: '%' },
        { label: 'Ghi nhớ khi học nhồi 1 lần', value: cramRetPct.toFixed(2), unit: '%' },
        { label: 'Độ bền trí nhớ S (Giãn cách / Nhồi)', value: `${stabilitySpaced.toFixed(1)} / ${stabilityCram.toFixed(1)}`, unit: 'ngày' },
        { label: 'Tỷ lệ giữ lại vượt trội', value: sciStr(ratio), unit: 'lần' },
      ],
      `Sau ${daysAfter} ngày, học nhồi 1 phiên dài (S = ${stabilityCram.toFixed(1)} ngày) chỉ giữ lại ${cramRetPct.toFixed(2)}% ký ức, trong khi chia thành ${sessions} phiên giãn cách nâng độ bền lên ${stabilitySpaced.toFixed(1)} ngày và lưu giữ ${spacedRetPct.toFixed(1)}% lượng kiến thức.`,
      [
        { kind: 'polyline', points: ptsCram, stroke: '#DC2626', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#15803D' },
      ],
    );
  },

  // 89. Kleiber's Allometric BMR (~ M^0.75) & Fasting Survival
  'sim-wi-89': (p) => {
    const logMass = p.logMass ?? -2.7;
    const fatPct = p.fatFractionPct ?? 5;
    if (!Number.isFinite(logMass) || logMass < -4 || logMass > 6 || !Number.isFinite(fatPct) || fatPct <= 0 || fatPct > 50) {
      return outOfDomainFrame(
        'Định luật chuyển hóa Kleiber BMR ~ M^0,75',
        'Giá trị log10 khối lượng phải trong [-4, 6] và tỷ lệ dự trữ mỡ trong (0, 50]%.',
        [{ label: 'log10(M)', value: String(logMass) }],
      );
    }

    const calcAnimal = (lm: number) => {
      const mKg = Math.pow(10, lm);
      const bmrW = 3.4 * Math.pow(mKg, 0.75);
      const specificWKg = bmrW / mKg;
      const fieldW = 2.0 * bmrW;
      const reserveJ = mKg * (fatPct / 100) * 3.7e7;
      const survivalHours = reserveJ / fieldW / 3600;
      return { mKg, bmrW, specificWKg, survivalHours };
    };

    const cur = calcAnimal(logMass);
    const pts: Array<[number, number]> = [];
    const maxSurvDays = 140;
    for (let i = 0; i <= 35; i++) {
      const lm = -2.7 + (i / 35) * 6.4;
      const survDays = calcAnimal(lm).survivalHours / 24;
      pts.push([68 + ((lm + 2.7) / 6.4) * 470, H - 55 - Math.min(210, (survDays / maxSurvDays) * 210)]);
    }
    const curX = 68 + ((Math.max(-2.7, Math.min(3.7, logMass)) + 2.7) / 6.4) * 470;
    const curY = H - 55 - Math.min(210, ((cur.survivalHours / 24) / maxSurvDays) * 210);

    return makeChartFrame(
      'Thời gian nhịn ăn chịu đựng theo khối lượng cơ thể (từ chuột chù 2 g tới voi 5 tấn)',
      pts,
      '#9333EA',
      'Thang log10 khối lượng (-2,7: 2 g tới +3,7: 5.000 kg)',
      'Thời gian trụ được không ăn (ngày)',
      [
        { label: 'Khối lượng cơ thể M', value: cur.mKg < 1 ? `${(cur.mKg * 1000).toFixed(1)} g` : `${cur.mKg.toFixed(1)} kg`, unit: '' },
        { label: 'Công suất chuyển hóa cơ bản Kleiber', value: sciStr(cur.bmrW), unit: 'W' },
        { label: 'Nhịp đốt năng lượng riêng (BMR/kg)', value: cur.specificWKg.toFixed(2), unit: 'W/kg' },
        { label: 'Thời gian dự trữ năng lượng', value: cur.survivalHours < 48 ? `${cur.survivalHours.toFixed(1)} giờ` : `${(cur.survivalHours / 24).toFixed(1)} ngày`, unit: '' },
      ],
      `Theo định luật Kleiber (BMR ~ M^0,75), động vật càng nhỏ càng đốt năng lượng nhanh trên mỗi kg khối lượng (${cur.specificWKg.toFixed(2)} W/kg). Với ${fatPct}% dự trữ mỡ, sinh vật nặng ${cur.mKg < 1 ? (cur.mKg * 1000).toFixed(1) + ' g' : cur.mKg.toFixed(1) + ' kg'} chỉ trụ được ${cur.survivalHours < 48 ? cur.survivalHours.toFixed(1) + ' giờ' : (cur.survivalHours / 24).toFixed(1) + ' ngày'} nếu nhịn ăn.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 90. Seawater Irrigation Osmotic Shock (Van 't Hoff)
  'sim-wi-90': (p) => {
    const salinityPpt = p.salinityPpt ?? 35;
    const tempC = p.tempC ?? 25;
    if (!Number.isFinite(salinityPpt) || salinityPpt < 0 || salinityPpt > 100 || !Number.isFinite(tempC) || tempC <= -10 || tempC > 80) {
      return outOfDomainFrame(
        'Sốc thẩm thấu khi tưới cây bằng nước biển',
        'Độ mặn phải trong [0, 100] ppt và nhiệt độ đất trong (-10, 80] °C.',
        [{ label: 'Độ mặn', value: String(salinityPpt), unit: 'ppt' }],
      );
    }

    const rootTurgorMpa = 0.70; // typical glycophyte root cell osmotic/turgor threshold
    const tempK = tempC + 273.15;
    const calcOsmoticMpa = (ppt: number) => (1.82 * (ppt / 58.44) * 8.31446 * tempK) / 1000;

    const soilPiMpa = calcOsmoticMpa(salinityPpt);
    const netInflowGradientMpa = rootTurgorMpa - soilPiMpa;

    const maxPi = calcOsmoticMpa(45) * 1.1;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 35; i++) {
      const s = (i / 35) * 45;
      pts.push([68 + (s / 45) * 470, H - 55 - Math.min(210, (calcOsmoticMpa(s) / maxPi) * 210)]);
    }
    const turgorY = H - 55 - (rootTurgorMpa / maxPi) * 210;
    const curX = 68 + (Math.min(45, salinityPpt) / 45) * 470;
    const curY = H - 55 - Math.min(210, (soilPiMpa / maxPi) * 210);

    return makeChartFrame(
      "Áp suất thẩm thấu Van 't Hoff Pi = iMRT theo độ mặn nước tưới",
      pts,
      '#0284C7',
      'Độ mặn nước tưới (0 ppt nước ngọt tới 45 ppt)',
      'Áp suất thẩm thấu dung dịch đất (MPa)',
      [
        { label: 'Áp suất thẩm thấu nước tưới Pi', value: soilPiMpa.toFixed(2), unit: 'MPa' },
        { label: 'Áp suất thẩm thấu rễ cây ngọt', value: rootTurgorMpa.toFixed(2), unit: 'MPa' },
        { label: 'Chênh lệch hút nước vào rễ', value: netInflowGradientMpa.toFixed(2), unit: 'MPa' },
        { label: 'Hướng dòng nước qua màng rễ', value: netInflowGradientMpa >= 0 ? 'Rễ hút nước bình thường' : 'Rút ngược nước khỏi rễ (héo chết)', unit: '' },
      ],
      netInflowGradientMpa < 0
        ? `Nước mặn ${salinityPpt} ppt ở ${tempC} °C tạo áp suất thẩm thấu ${soilPiMpa.toFixed(2)} MPa, vượt xa ngưỡng ${rootTurgorMpa.toFixed(2)} MPa của tế bào rễ cây thường. Dòng thẩm thấu đảo chiều hút cạn nước khỏi rễ.`
        : `Ở độ mặn thấp ${salinityPpt} ppt, áp suất thẩm thấu ngoài đất (${soilPiMpa.toFixed(2)} MPa) vẫn nhỏ hơn nội bào rễ (${rootTurgorMpa.toFixed(2)} MPa) nên cây tiếp tục hút được nước.`,
      [
        { kind: 'line', x1: 68, y1: turgorY, x2: 538, y2: turgorY, stroke: '#16A34A', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: 535, y: turgorY - 5, text: 'Ngưỡng tế bào rễ (~0,70 MPa)', align: 'right', size: 10, color: '#15803D' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: netInflowGradientMpa < 0 ? '#DC2626' : '#15803D' },
      ],
    );
  },

  // 91. Bacterial Doubling in Food Danger Zone
  'sim-wi-91': (p) => {
    const tempC = p.tempC ?? 32;
    const hoursOut = p.hoursOut ?? 6;
    if (!Number.isFinite(tempC) || tempC < -20 || tempC > 70 || !Number.isFinite(hoursOut) || hoursOut < 0 || hoursOut > 72) {
      return outOfDomainFrame(
        'Nhân đôi vi khuẩn trong vùng nhiệt độ nguy hiểm',
        'Nhiệt độ phải trong [-20, 70] °C và thời gian trong [0, 72] giờ.',
        [{ label: 'Nhiệt độ / Giờ', value: `${tempC} °C / ${hoursOut} h` }],
      );
    }

    const n0 = 1000;
    const isThermalInactivation = tempC >= 57;
    const doublingTimeMin = (tc: number): number => {
      if (tc <= 4) return 1200;
      if (tc >= 57) return 1200;
      const ratePerMin =
        (1 / 20) * Math.pow((tc - 4) / 33, 1.6) * (tc > 37 ? Math.exp(-0.08 * (tc - 37)) : 1);
      return 1 / Math.max(1 / 1200, ratePerMin);
    };

    const tDoubleMin = doublingTimeMin(tempC);
    const doublings = isThermalInactivation ? 0 : (hoursOut * 60) / tDoubleMin;
    const cfu = isThermalInactivation ? Math.max(1, n0 * Math.pow(0.5, hoursOut * (tempC >= 60 ? 6 : 2))) : n0 * Math.pow(2, doublings);

    const maxLogCfu = 10;
    const pts: Array<[number, number]> = [];
    const maxPlotH = Math.max(10, hoursOut);
    for (let i = 0; i <= 40; i++) {
      const h = (i / 40) * maxPlotH;
      const cfuAtH = isThermalInactivation ? Math.max(1, n0 * Math.pow(0.5, h * (tempC >= 60 ? 6 : 2))) : n0 * Math.pow(2, (h * 60) / tDoubleMin);
      const logVal = Math.max(0, Math.log10(cfuAtH));
      const normY = Math.max(0, Math.min(1, (logVal - 3) / (maxLogCfu - 3)));
      pts.push([68 + (h / maxPlotH) * 470, H - 55 - normY * 210]);
    }
    const dangerLogY = H - 55 - ((5 - 3) / (maxLogCfu - 3)) * 210;
    const curX = 68 + (hoursOut / maxPlotH) * 470;
    const curNormY = Math.max(0, Math.min(1, (Math.log10(cfu) - 3) / (maxLogCfu - 3)));
    const curY = H - 55 - curNormY * 210;

    return makeChartFrame(
      isThermalInactivation
        ? `Ức chế nhiệt vi khuẩn ở ${tempC} °C (trên ngưỡng tăng trưởng)`
        : `Bùng nổ vi khuẩn ở ${tempC} °C (chu kỳ nhân đôi ${tDoubleMin.toFixed(0)} phút)`,
      pts,
      isThermalInactivation ? '#0284C7' : '#DC2626',
      `Thời gian để thực phẩm ngoài nhiệt độ kiểm soát (0 tới ${maxPlotH} giờ)`,
      'Quy mô log10 mật độ vi khuẩn (CFU)',
      [
        { label: 'Thời gian nhân đôi thế hệ', value: isThermalInactivation ? 'Ngừng phân chia (>57 °C)' : tDoubleMin.toFixed(1), unit: isThermalInactivation ? '' : 'phút' },
        { label: 'Số lần nhân đôi tích lũy', value: doublings.toFixed(1), unit: 'lần' },
        { label: 'Mật độ vi khuẩn (khởi đầu 1.000)', value: sciStr(cfu), unit: 'CFU' },
        { label: 'Mức độ an toàn thực phẩm', value: isThermalInactivation ? 'Trên ngưỡng tăng trưởng (diệt khuẩn nhiệt)' : (hoursOut <= 2 && cfu < 1e5 ? 'Còn ngưỡng an toàn (<2h)' : 'Nguy cơ ngộ độc cao'), unit: '' },
      ],
      isThermalInactivation
        ? `Ở ${tempC} °C vượt trên vùng tăng trưởng sinh dưỡng (4 đến 57 °C), vi khuẩn ngừng phân đôi và bắt đầu bị bất hoạt nhiệt (${sciStr(cfu)} CFU còn sống), nhưng độc tố bền nhiệt đã tiết ra trước đó vẫn không bị phá hủy.`
        : `Ở ${tempC} °C trong vùng nguy hiểm (4 đến 60 °C), vi khuẩn nhân đôi mỗi ${tDoubleMin.toFixed(1)} phút. Sau ${hoursOut.toFixed(1)} giờ, từ 1.000 tế bào ban đầu tăng qua ${doublings.toFixed(1)} thế hệ thành ${sciStr(cfu)} CFU.`,
      [
        { kind: 'line', x1: 68, y1: dangerLogY, x2: 538, y2: dangerLogY, stroke: '#EA580C', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: dangerLogY - 5, text: 'Ngưỡng rủi ro 10^5 CFU', align: 'right', size: 10, color: '#C2410C' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 92. Richardson Coastline Fractal Paradox
  'sim-wi-92': (p) => {
    const fractalDim = p.fractalDim ?? 1.25;
    const deltaKm = p.deltaKm ?? 1.0;
    if (!Number.isFinite(fractalDim) || fractalDim < 1 || fractalDim >= 2 || !Number.isFinite(deltaKm) || deltaKm <= 0) {
      return outOfDomainFrame(
        'Nghịch lý đường bờ biển Richardson',
        'Chiều fractal D phải trong [1, 2) và thước đo delta phải dương.',
        [{ label: 'Chiều fractal D', value: String(fractalDim) }],
      );
    }

    const baseL100Km = 2400; // Great Britain coastline at 100 km ruler
    const lengthAt = (dKm: number) => baseL100Km * Math.pow(dKm / 100, 1 - fractalDim);
    const curLengthKm = lengthAt(deltaKm);
    const ratioVs100Km = curLengthKm / baseL100Km;
    const lAt1mKm = lengthAt(0.001);

    // Log-log Richardson plot from log10(delta) = 2 (100 km) down to -3 (0.001 km)
    const pts: Array<[number, number]> = [];
    const minLogL = Math.log10(2000);
    const maxLogL = Math.log10(Math.max(100000, lAt1mKm * 1.2));
    for (let i = 0; i <= 30; i++) {
      const logD = 2 - (i / 30) * 5; // 2 down to -3
      const lVal = lengthAt(Math.pow(10, logD));
      const x = 68 + (i / 30) * 470;
      const y = H - 55 - Math.min(210, ((Math.log10(lVal) - minLogL) / (maxLogL - minLogL)) * 210);
      pts.push([x, y]);
    }
    const curLogD = Math.max(-3, Math.min(2, Math.log10(deltaKm)));
    const curX = 68 + ((2 - curLogD) / 5) * 470;
    const curY = H - 55 - Math.min(210, ((Math.log10(curLengthKm) - minLogL) / (maxLogL - minLogL)) * 210);

    return makeChartFrame(
      `Nghịch lý đường bờ biển Richardson (D = ${fractalDim.toFixed(2)}): L(delta) = L0 * delta^(1-D)`,
      pts,
      '#0D9488',
      'Thu nhỏ thước đo từ 100 km (trái) xuống 1 m = 0,001 km (phải)',
      'Độ dài đo được log10(L km)',
      [
        { label: `Độ dài bờ biển ở thước ${deltaKm} km`, value: Math.round(curLengthKm).toString(), unit: 'km' },
        { label: 'Hệ số phóng đại so với thước 100 km', value: ratioVs100Km.toFixed(2), unit: 'x' },
        { label: 'Độ dài khi thu thước về 1 m (0,001 km)', value: Math.round(lAt1mKm).toString(), unit: 'km' },
        { label: 'Số mũ phân kỳ (1 - D)', value: (1 - fractalDim).toFixed(2), unit: '' },
      ],
      `Với chiều fractal D = ${fractalDim.toFixed(2)}, đường bờ dài ${baseL100Km} km khi đo bằng thước 100 km sẽ tăng lên ${Math.round(curLengthKm).toLocaleString('en-US')} km ở thước ${deltaKm} km (gấp ${ratioVs100Km.toFixed(2)}x) và vọt lên ${Math.round(lAt1mKm).toLocaleString('en-US')} km khi thu thước xuống 1 m.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 93. Compound Growth Rate Divergence (e.g. 2% vs 7% over 40 years)
  'sim-wi-93': (p) => {
    const rateLowPct = p.rateLowPct ?? 2;
    const rateHighPct = p.rateHighPct ?? 7;
    const years = Math.round(p.years ?? 40);
    if (
      !Number.isFinite(rateLowPct) ||
      rateLowPct < 0 ||
      !Number.isFinite(rateHighPct) ||
      rateHighPct < 0 ||
      !Number.isFinite(years) ||
      years <= 0 ||
      years > 200
    ) {
      return outOfDomainFrame(
        'Phân kỳ tăng trưởng kép dài hạn',
        'Tốc độ tăng trưởng phải không âm và số năm nằm trong (0, 200].',
        [{ label: 'Số năm', value: String(years), unit: 'năm' }],
      );
    }

    const multLow = Math.pow(1 + rateLowPct / 100, years);
    const multHigh = Math.pow(1 + rateHighPct / 100, years);
    const divergenceRatio = multHigh / Math.max(1e-9, multLow);

    const maxPlotM = Math.max(5, multHigh * 1.08);
    const ptsHigh: Array<[number, number]> = [];
    const ptsLow: Array<[number, number]> = [];
    for (let y = 0; y <= years; y++) {
      const x = 68 + (y / years) * 470;
      ptsHigh.push([x, H - 55 - Math.min(210, (Math.pow(1 + rateHighPct / 100, y) / maxPlotM) * 210)]);
      ptsLow.push([x, H - 55 - Math.min(210, (Math.pow(1 + rateLowPct / 100, y) / maxPlotM) * 210)]);
    }

    return makeChartFrame(
      `Phân kỳ tăng trưởng kép sau ${years} năm: ${rateHighPct}%/năm (xanh) vs ${rateLowPct}%/năm (xám)`,
      ptsHigh,
      '#16A34A',
      `Thời gian tích lũy (0 tới ${years} năm)`,
      'Hệ số nhân tài sản / GDP (lần)',
      [
        { label: `Hệ số nhân ở ${rateLowPct}%/năm`, value: multLow.toFixed(3), unit: 'x' },
        { label: `Hệ số nhân ở ${rateHighPct}%/năm`, value: multHigh.toFixed(3), unit: 'x' },
        { label: 'Tỷ số phân kỳ (Cao / Thấp)', value: divergenceRatio.toFixed(2), unit: 'x' },
        { label: 'Chu kỳ nhân đôi (70 / r)', value: `${(70 / Math.max(0.1, rateHighPct)).toFixed(1)} / ${(70 / Math.max(0.1, rateLowPct)).toFixed(1)}`, unit: 'năm' },
      ],
      `Chỉ chênh ${rateHighPct - rateLowPct}% mỗi năm nhưng sau ${years} năm, mức ${rateHighPct}%/năm nhân quy mô lên ${multHigh.toFixed(3)}x trong khi mức ${rateLowPct}%/năm chỉ đạt ${multLow.toFixed(3)}x (tạo khoảng cách ${divergenceRatio.toFixed(2)} lần).`,
      [
        { kind: 'polyline', points: ptsLow, stroke: '#64748B', strokeWidth: 2.2 },
        { kind: 'circle', x: 538, y: H - 55 - Math.min(210, (multHigh / maxPlotM) * 210), r: 5.5, fill: '#15803D' },
        { kind: 'circle', x: 538, y: H - 55 - Math.min(210, (multLow / maxPlotM) * 210), r: 5, fill: '#475569' },
      ],
    );
  },

  // 94. Chaotic Double Pendulum (RK4) Sensitivity to Initial Conditions
  'sim-wi-94': (p, t) => {
    const theta1Deg = p.theta1Deg ?? 125;
    const deltaDeg = p.deltaThetaDeg ?? 0.01;
    if (
      !Number.isFinite(theta1Deg) ||
      theta1Deg < -180 ||
      theta1Deg > 180 ||
      !Number.isFinite(deltaDeg) ||
      deltaDeg <= 0 ||
      deltaDeg > 45
    ) {
      return outOfDomainFrame(
        'Con lắc kép hỗn loạn và hiệu ứng cánh bướm',
        'Góc ban đầu phải trong [-180, 180] độ và sai khác delta_theta trong (0, 45] độ.',
        [{ label: 'Sai khác ban đầu', value: String(deltaDeg), unit: 'độ' }],
      );
    }

    const sim = simulateDoublePendulumPair(theta1Deg, deltaDeg);
    const animT = t % sim.totalSec;
    let cur = sim.history[0]!;
    for (const h of sim.history) {
      if (h.t <= animT) cur = h;
    }

    // Left: dual pendulum visualization
    const px = 140;
    const py = 148;
    const lPx = 62;
    const x1A = px + lPx * Math.sin(cur.th1A);
    const y1A = py + lPx * Math.cos(cur.th1A);
    const x2A = x1A + lPx * Math.sin(cur.th2A);
    const y2A = y1A + lPx * Math.cos(cur.th2A);

    const x1B = px + lPx * Math.sin(cur.th1B);
    const y1B = py + lPx * Math.cos(cur.th1B);
    const x2B = x1B + lPx * Math.sin(cur.th2B);
    const y2B = y1B + lPx * Math.cos(cur.th2B);

    // Right: Lyapunov angular divergence curve over 16s
    const divPts: Array<[number, number]> = sim.history.map((h) => [
      290 + (h.t / sim.totalSec) * 260,
      290 - Math.min(200, (h.diffDeg / 180) * 200),
    ]);
    const divCurX = 290 + (cur.t / sim.totalSec) * 260;
    const divCurY = 290 - Math.min(200, (cur.diffDeg / 180) * 200);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'text', x: W / 2, y: 26, text: `Con lắc kép hỗn loạn (RK4): Hai quỹ đạo lệch nhau ${deltaDeg} độ`, align: 'center', size: 14, color: '#0F172A' },
        { kind: 'circle', x: px, y: py, r: 4, fill: '#0F172A' },
        { kind: 'line', x1: px, y1: py, x2: x1A, y2: y1A, stroke: '#2563EB', strokeWidth: 2.5 },
        { kind: 'line', x1: x1A, y1: y1A, x2: x2A, y2: y2A, stroke: '#2563EB', strokeWidth: 2.5 },
        { kind: 'circle', x: x1A, y: y1A, r: 5.5, fill: '#2563EB' },
        { kind: 'circle', x: x2A, y: y2A, r: 6.5, fill: '#1D4ED8' },
        { kind: 'line', x1: px, y1: py, x2: x1B, y2: y1B, stroke: '#DC2626', strokeWidth: 2.0 },
        { kind: 'line', x1: x1B, y1: y1B, x2: x2B, y2: y2B, stroke: '#DC2626', strokeWidth: 2.0 },
        { kind: 'circle', x: x1B, y: y1B, r: 4.5, fill: '#EF4444' },
        { kind: 'circle', x: x2B, y: y2B, r: 5.5, fill: '#B91C1C' },
        { kind: 'text', x: px, y: 315, text: 'Xanh: góc theta0 | Đỏ: theta0 + delta', align: 'center', size: 10, color: '#475569' },
        { kind: 'line', x1: 290, y1: 290, x2: 550, y2: 290, stroke: '#94A3B8', strokeWidth: 1.5 },
        { kind: 'line', x1: 290, y1: 90, x2: 290, y2: 290, stroke: '#94A3B8', strokeWidth: 1.5 },
        { kind: 'polyline', points: divPts, stroke: '#7C3AED', strokeWidth: 2.4 },
        { kind: 'circle', x: divCurX, y: divCurY, r: 5, fill: '#DC2626' },
        { kind: 'text', x: 420, y: 315, text: 'Phân kỳ Lyapunov |Δtheta2(t)| trong 16 giây', align: 'center', size: 10, color: '#475569' },
      ],
      readouts: [
        { label: 'Độ lệch góc tại thời điểm t', value: cur.diffDeg.toFixed(2), unit: 'độ' },
        { label: 'Độ lệch cực đại trong 16 giây', value: sim.maxDiffDeg.toFixed(1), unit: 'độ' },
        { label: 'Thời điểm bắt đầu tách pha (>15 độ)', value: sim.divergeTimeSec !== null ? sim.divergeTimeSec.toFixed(2) : '> 16.0', unit: 'giây' },
        { label: 'Sai khác góc ban đầu', value: deltaDeg.toString(), unit: 'độ' },
      ],
      interpretation: `Hai con lắc kép xuất phát gần như trùng khớp (chênh ${deltaDeg} độ quanh ${theta1Deg} độ) dao động đồng bộ ở nhịp đầu, nhưng hỗn loạn Lyapunov làm chúng tách lệch tới cực đại ${sim.maxDiffDeg.toFixed(1)} độ${sim.divergeTimeSec !== null ? ' (vượt ngưỡng 15 độ từ giây ' + sim.divergeTimeSec.toFixed(2) + ')' : ''}.`,
    };
  },

  // 95. Unloaded Suspension Cable Catenary vs Loaded Deck Parabola
  'sim-wi-95': (p) => {
    const spanM = p.spanM ?? 1200;
    const sagPct = p.sagRatioPct ?? 10;
    if (!Number.isFinite(spanM) || spanM <= 0 || !Number.isFinite(sagPct) || sagPct <= 0 || sagPct > 35) {
      return outOfDomainFrame(
        'Đường dây võng Catenary vs Parabol cầu treo',
        'Nhịp cầu phải dương và tỷ số võng f/L phải trong (0, 35]%.',
        [{ label: 'Tỷ số võng', value: String(sagPct), unit: '%' }],
      );
    }

    const halfL = spanM / 2;
    const fSag = spanM * (sagPct / 100);
    const aParam = (halfL * halfL) / (2 * fSag);

    const yParabola = (x: number) => (x * x) / (2 * aParam);
    const yCatenary = (x: number) => aParam * (Math.cosh(x / aParam) - 1);

    const catEnd = yCatenary(halfL);
    const paraEnd = yParabola(halfL);
    const maxDiffM = catEnd - paraEnd;
    const midQuarterDiffM = yCatenary(halfL * 0.5) - yParabola(halfL * 0.5);

    const maxPlotY = Math.max(50, catEnd * 1.1);
    const ptsCat: Array<[number, number]> = [];
    const ptsPara: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const xPhys = -halfL + (i / 40) * spanM;
      const sx = 68 + (i / 40) * 470;
      ptsCat.push([sx, H - 55 - Math.min(210, (yCatenary(xPhys) / maxPlotY) * 210)]);
      ptsPara.push([sx, H - 55 - Math.min(210, (yParabola(xPhys) / maxPlotY) * 210)]);
    }

    return makeChartFrame(
      `Catenary không tải a*(cosh(x/a)-1) (cam) vs Parabol có tải x^2/(2a) (xanh)`,
      ptsCat,
      '#EA580C',
      `Tọa độ dọc nhịp cầu (-${halfL} m tới +${halfL} m)`,
      'Độ cao cáp tính từ điểm võng giữa cầu (m)',
      [
        { label: 'Chênh lệch độ cao tại tháp trụ', value: maxDiffM.toFixed(2), unit: 'm' },
        { label: 'Chênh lệch tại điểm phần tư nhịp (L/4)', value: midQuarterDiffM.toFixed(3), unit: 'm' },
        { label: 'Tham số độ cong đặc trưng a', value: Math.round(aParam).toString(), unit: 'm' },
        { label: 'Độ võng thiết kế parabol f', value: fSag.toFixed(1), unit: 'm' },
      ],
      `Với nhịp chính ${spanM} m và độ võng ${sagPct}% (a = ${Math.round(aParam)} m), dây cáp treo tự do uốn theo hàm cosh (catenary) dâng cao hơn parabol x^2/(2a) của mặt cầu chịu tải đều một khoảng ${maxDiffM.toFixed(2)} m tại tháp trụ.`,
      [
        { kind: 'polyline', points: ptsPara, stroke: '#2563EB', strokeWidth: 2.2 },
        { kind: 'circle', x: 303, y: H - 55, r: 4.5, fill: '#0F172A' },
      ],
    );
  },

  // 96. 100 km/h Rigid Wall Crash vs Head-On Collision of Two Identical Cars
  'sim-wi-96': (p) => {
    const speedKmh = p.speedKmh ?? 100;
    const massKg = p.carMassKg ?? 1500;
    const scenario = Math.round(p.scenarioMode ?? 0);
    if (!Number.isFinite(speedKmh) || speedKmh <= 0 || !Number.isFinite(massKg) || massKg <= 0 || scenario < 0 || scenario > 2) {
      return outOfDomainFrame(
        'Va chạm trực diện hai xe vs Đâm vào tường cứng',
        'Vận tốc, khối lượng xe phải dương và kịch bản nằm trong [0, 2].',
        [{ label: 'Vận tốc v', value: String(speedKmh), unit: 'km/h' }],
      );
    }

    const vMs = speedKmh / 3.6;
    const energyPerCarKj = (0.5 * massKg * vMs * vMs) / 1000;
    const totalSystemKj = scenario === 1 ? energyPerCarKj : 2 * energyPerCarKj;
    const crushEquivWallKmh = speedKmh;
    const naiveDoubleMythKj = (0.5 * massKg * Math.pow(2 * vMs, 2)) / 1000;

    const bars = [
      { label: '1 xe đâm tường', val: energyPerCarKj, color: '#2563EB' },
      { label: 'Mỗi xe khi đâm đối đầu', val: energyPerCarKj, color: '#16A34A' },
      { label: 'Ngộ nhận tốc độ 2v', val: naiveDoubleMythKj, color: '#DC2626' },
    ];
    const maxVal = naiveDoubleMythKj * 1.15;
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 26, text: `Năng lượng biến dạng mỗi xe ở ${speedKmh} km/h (${massKg} kg)`, align: 'center', size: 14, color: '#0F172A' },
      { kind: 'line', x1: 80, y1: 270, x2: 520, y2: 270, stroke: '#94A3B8', strokeWidth: 1.5 },
    ];
    bars.forEach((b, idx) => {
      const barH = (b.val / maxVal) * 180;
      const bx = 115 + idx * 135;
      const by = 270 - barH;
      shapes.push({ kind: 'rect', x: bx, y: by, w: 72, h: barH, fill: b.color, stroke: '#0F172A', strokeWidth: 1.5 });
      shapes.push({ kind: 'text', x: bx + 36, y: by - 8, text: `${b.val.toFixed(1)} kJ`, align: 'center', size: 10, color: '#0F172A' });
      shapes.push({ kind: 'text', x: bx + 36, y: 290, text: b.label, align: 'center', size: 10, color: '#334155' });
    });
    shapes.push({
      kind: 'text',
      x: W / 2,
      y: 325,
      text: 'Mặt phẳng va chạm hai xe đối xứng đứng yên như tường cứng (E mỗi xe = 0,5 m v^2)',
      align: 'center',
      size: 11,
      color: '#15803D',
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Năng lượng biến dạng mỗi xe', value: energyPerCarKj.toFixed(1), unit: 'kJ' },
        { label: 'Tổng động năng hệ va chạm', value: totalSystemKj.toFixed(1), unit: 'kJ' },
        { label: 'Tốc độ đâm tường tương đương mỗi xe', value: crushEquivWallKmh.toFixed(0), unit: 'km/h' },
        { label: 'Mức thổi phồng của ngộ nhận 2v', value: '4.00', unit: 'x năng lượng' },
      ],
      interpretation:
        scenario === 1
          ? `Một xe khối lượng ${massKg} kg lao vào tường bê tông cứng ở ${speedKmh} km/h giải phóng đúng ${energyPerCarKj.toFixed(1)} kJ động năng biến dạng, bằng hệt phần năng lượng mỗi xe chịu khi đâm trực diện hai xe giống nhau ở ${speedKmh} km/h.`
          : `Hai xe giống hệt nhau lao đối đầu cùng ${speedKmh} km/h có tổng động năng gấp đôi (${(2 * energyPerCarKj).toFixed(1)} kJ), nhưng chia đều cho 2 khung xe biến dạng nên mỗi xe chỉ hấp thụ đúng ${energyPerCarKj.toFixed(1)} kJ (tương đương đâm tường ở ${speedKmh} km/h, không phải ${2 * speedKmh} km/h).`,
    };
  },

  // 97. 10,000-Tonne Freight Train Emergency Braking Distance
  'sim-wi-97': (p) => {
    const speedKmh = p.speedKmh ?? 80;
    const mu = p.railFriction ?? 0.12;
    if (!Number.isFinite(speedKmh) || speedKmh <= 0 || !Number.isFinite(mu) || mu <= 0 || mu > 1) {
      return outOfDomainFrame(
        'Quãng đường phanh khẩn cấp tàu hàng 10.000 tấn',
        'Vận tốc tàu phải dương và hệ số ma sát mu phải trong (0, 1].',
        [{ label: 'Hệ số ma sát mu', value: String(mu) }],
      );
    }

    const g = 9.81;
    const trainMassKg = 1e7; // 10,000 tonnes
    const vMs = speedKmh / 3.6;
    const keMj = (0.5 * trainMassKg * vMs * vMs) / 1e6;

    // Ideal all-wheel friction limit d = v^2 / (2 * mu * g)
    const dIdealM = (vMs * vMs) / (2 * mu * g);
    // Heavy-haul freight train: braking ratio ~20% of weight + ~8s pneumatic pipe lag
    const freightBrakeRatio = 0.20;
    const pneumaticLagSec = 8;
    const aFreight = mu * freightBrakeRatio * g;
    const dFreightM = vMs * pneumaticLagSec + (vMs * vMs) / (2 * aFreight);
    const stopTimeSec = pneumaticLagSec + vMs / aFreight;

    const maxPlotKm = Math.max(2.5, (120 / 3.6) ** 2 / (2 * 0.08 * freightBrakeRatio * g) / 1000 * 1.15);
    const ptsFreight: Array<[number, number]> = [];
    const ptsIdeal: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const spd = 20 + (i / 30) * 100;
      const v = spd / 3.6;
      const dfKm = (v * pneumaticLagSec + (v * v) / (2 * aFreight)) / 1000;
      const diKm = (v * v) / (2 * mu * g) / 1000;
      const x = 68 + ((spd - 20) / 100) * 470;
      ptsFreight.push([x, H - 55 - Math.min(210, (dfKm / maxPlotKm) * 210)]);
      ptsIdeal.push([x, H - 55 - Math.min(210, (diKm / maxPlotKm) * 210)]);
    }
    const oneKmY = H - 55 - (1.0 / maxPlotKm) * 210;
    const curX = 68 + ((Math.max(20, Math.min(120, speedKmh)) - 20) / 100) * 470;
    const curY = H - 55 - Math.min(210, ((dFreightM / 1000) / maxPlotKm) * 210);

    return makeChartFrame(
      `Quãng đường dừng tàu 10.000 tấn (mu = ${mu.toFixed(2)}): Thực tế (đỏ) vs Lý thuyết bám (xanh)`,
      ptsFreight,
      '#DC2626',
      'Vận tốc đoàn tàu (20 km/h tới 120 km/h)',
      'Quãng đường dừng khẩn cấp (km)',
      [
        { label: 'Quãng đường dừng thực tế tàu hàng', value: (dFreightM / 1000).toFixed(2), unit: 'km' },
        { label: 'Giới hạn lý thuyết v^2/(2*mu*g)', value: Math.round(dIdealM).toString(), unit: 'm' },
        { label: 'Động năng cần tiêu tán thành nhiệt', value: Math.round(keMj).toString(), unit: 'MJ' },
        { label: 'Tổng thời gian hãm dừng hẳn', value: stopTimeSec.toFixed(1), unit: 'giây' },
      ],
      `Tàu hàng 10.000 tấn chạy ${speedKmh} km/h mang động năng ${Math.round(keMj).toLocaleString('en-US')} MJ. Dù công thức lý thuyết v^2/(2*mu*g) cho ${Math.round(dIdealM)} m, trễ khí nén 8 giây và giới hạn lực hãm 20% bám thép đẩy quãng đường dừng thực tế lên ${(dFreightM / 1000).toFixed(2)} km (${Math.round(dFreightM)} m).`,
      [
        { kind: 'polyline', points: ptsIdeal, stroke: '#2563EB', strokeWidth: 2.0 },
        { kind: 'line', x1: 68, y1: oneKmY, x2: 538, y2: oneKmY, stroke: '#EA580C', strokeWidth: 1.3, dashed: true },
        { kind: 'text', x: 535, y: oneKmY - 5, text: 'Mốc 1,00 km', align: 'right', size: 10, color: '#C2410C' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 98. Dutch Disease Commodity Export Boom vs Sovereign Wealth Fund Buffer
  'sim-wi-98': (p) => {
    const commSharePct = p.commoditySharePct ?? 70;
    const swfSavePct = p.sovereignFundSavePct ?? 10;
    if (
      !Number.isFinite(commSharePct) ||
      commSharePct < 0 ||
      commSharePct > 100 ||
      !Number.isFinite(swfSavePct) ||
      swfSavePct < 0 ||
      swfSavePct > 100
    ) {
      return outOfDomainFrame(
        'Căn bệnh Hà Lan và quỹ đầu tư quốc gia',
        'Tỷ trọng xuất khẩu và tỷ lệ trích quỹ SWF phải trong [0, 100]%.',
        [{ label: 'Tỷ lệ trích SWF', value: String(swfSavePct), unit: '%' }],
      );
    }

    const calcEcon = (cPct: number, sPct: number) => {
      const unsterilized = (cPct / 100) * (1 - sPct / 100);
      const rerApprecPct = 55 * Math.pow(unsterilized, 1.15);
      const mfgIndex = Math.max(15, 100 * Math.pow(1 + rerApprecPct / 100, -1.25));
      const swf10YrGdpPct = 10 * 0.30 * (cPct / 100) * (sPct / 100) * 100;
      return { rerApprecPct, mfgIndex, swf10YrGdpPct };
    };

    const cur = calcEcon(commSharePct, swfSavePct);
    const ptsMfg: Array<[number, number]> = [];
    const ptsRer: Array<[number, number]> = [];
    for (let i = 0; i <= 32; i++) {
      const s = (i / 32) * 80;
      const e = calcEcon(commSharePct, s);
      const x = 68 + (s / 80) * 470;
      ptsMfg.push([x, H - 55 - (e.mfgIndex / 110) * 210]);
      ptsRer.push([x, H - 55 - Math.min(210, (e.rerApprecPct / 110) * 210)]);
    }
    const curX = 68 + (Math.min(80, swfSavePct) / 80) * 470;
    const curY = H - 55 - (cur.mfgIndex / 110) * 210;

    return makeChartFrame(
      `Căn bệnh Hà Lan (tài nguyên ${commSharePct}%): Năng lực sản xuất (xanh) vs Lên giá thực (đỏ)`,
      ptsMfg,
      '#16A34A',
      'Tỷ lệ trích nguồn thu vào quỹ ổn định quốc gia SWF (0% tới 80%)',
      'Chỉ số sản xuất công nghiệp (gốc 100)',
      [
        { label: 'Chỉ số sản xuất phi tài nguyên', value: cur.mfgIndex.toFixed(1), unit: '/ 100' },
        { label: 'Mức tăng tỷ giá thực nội tệ', value: `+${cur.rerApprecPct.toFixed(1)}`, unit: '%' },
        { label: 'Mức suy giảm lấn át công nghiệp', value: (100 - cur.mfgIndex).toFixed(1), unit: '%' },
        { label: 'Quy mô quỹ SWF tích lũy 10 năm', value: cur.swf10YrGdpPct.toFixed(1), unit: '% GDP' },
      ],
      `Khi xuất khẩu tài nguyên chiếm ${commSharePct}% và chỉ trích ${swfSavePct}% vào quỹ đầu tư quốc gia, dòng ngoại tệ ồ ạt đẩy tỷ giá thực tăng +${cur.rerApprecPct.toFixed(1)}%, khiến chỉ số công nghiệp chế tạo thu hẹp còn ${cur.mfgIndex.toFixed(1)}/100 (ngược lại nếu trích 80% như mô hình Na Uy, sản xuất được bảo vệ rõ rệt).`,
      [
        { kind: 'polyline', points: ptsRer, stroke: '#DC2626', strokeWidth: 2.0 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#15803D' },
      ],
    );
  },

  // 99. Drawing 1 Gram of Gold into Ultra-Thin Wire
  'sim-wi-99': (p) => {
    const massG = p.goldMassGrams ?? 1;
    const diaUm = p.wireDiameterUm ?? 1;
    if (!Number.isFinite(massG) || massG <= 0 || !Number.isFinite(diaUm) || diaUm <= 0) {
      return outOfDomainFrame(
        'Độ dẻo kỷ lục của 1 gam vàng nguyên chất',
        'Khối lượng vàng và đường kính sợi phải dương.',
        [{ label: 'Đường kính sợi', value: String(diaUm), unit: 'um' }],
      );
    }

    const rhoGcm3 = 19.32;
    const volM3 = (massG / rhoGcm3) * 1e-6;
    const radiusM = (diaUm * 1e-6) / 2;
    const areaM2 = Math.PI * radiusM * radiusM;
    const lengthM = volM3 / areaM2;
    const lengthKm = lengthM / 1000;
    const foilAreaM2 = volM3 / 1e-7; // 0.1 um gold leaf

    const maxKm = (volM3 / (Math.PI * Math.pow(0.5e-6, 2))) / 1000;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const d = 1 + (i / 40) * 49;
      const r = (d * 1e-6) / 2;
      const lKm = volM3 / (Math.PI * r * r) / 1000;
      pts.push([68 + ((d - 1) / 49) * 470, H - 55 - Math.min(210, (lKm / maxKm) * 210)]);
    }
    const curX = 68 + ((Math.max(1, Math.min(50, diaUm)) - 1) / 49) * 470;
    const curY = H - 55 - Math.min(210, (lengthKm / maxKm) * 210);

    return makeChartFrame(
      `Chiều dài sợi kéo từ ${massG} g vàng (rho = 19,32 g/cm³) theo đường kính d`,
      pts,
      '#CA8A04',
      'Đường kính sợi vàng kéo dãn d (1 um tới 50 um)',
      'Chiều dài sợi vàng (km)',
      [
        { label: 'Chiều dài sợi vàng kéo được', value: lengthKm.toFixed(2), unit: 'km' },
        { label: 'Thể tích khối vàng', value: (massG / rhoGcm3).toFixed(4), unit: 'cm³' },
        { label: 'Diện tích nếu dát lá mỏng 100 nm', value: foilAreaM2.toFixed(3), unit: 'm²' },
        { label: 'Tỷ lệ độ dày so với sợi tóc (70 um)', value: (70 / diaUm).toFixed(1), unit: 'lần mảnh hơn' },
      ],
      `Bảo toàn thể tích V = m/rho (${(massG / rhoGcm3).toFixed(4)} cm³), kéo ${massG} g vàng thành sợi đường kính ${diaUm} um tạo ra sợi dây dài tới ${lengthKm.toFixed(2)} km (mảnh hơn sợi tóc ${(70 / diaUm).toFixed(1)} lần), hoặc dát thành ${foilAreaM2.toFixed(3)} m² lá vàng 100 nm.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#A16207' }],
    );
  },

  // 100. 3x3x3 Rubik's Cube State Space vs Random Walk vs CFOP / God's Algorithm
  'sim-wi-100': (p) => {
    const movesPerSec = p.movesPerSec ?? 1;
    const cfopMoves = p.cfopAvgMoves ?? 55;
    if (!Number.isFinite(movesPerSec) || movesPerSec <= 0 || !Number.isFinite(cfopMoves) || cfopMoves < 20) {
      return outOfDomainFrame(
        'Không gian trạng thái khối Rubik 3x3x3',
        'Tốc độ xoay phải dương và số bước thuật toán cấu trúc phải >= 20.',
        [{ label: 'Tốc độ xoay', value: String(movesPerSec), unit: 'lượt/s' }],
      );
    }

    const rubikStates = 4.3252003274489856e19; // 43,252,003,274,489,856,000
    const secPerYear = 365.25 * 86400;
    const universeAgeYears = 13.8e9;
    const godsNumber = 20;

    const blindSec = rubikStates / movesPerSec;
    const blindYears = blindSec / secPerYear;
    const universeAges = blindYears / universeAgeYears;
    const cfopTimeSec = cfopMoves / movesPerSec;
    const godTimeSec = godsNumber / movesPerSec;

    const bars = [
      { label: 'Thần số (20 bước)', logSec: Math.log10(Math.max(1e-3, godTimeSec)), color: '#16A34A', text: `${godTimeSec.toFixed(2)} s` },
      { label: `CFOP (${cfopMoves} bước)`, logSec: Math.log10(Math.max(1e-3, cfopTimeSec)), color: '#0284C7', text: `${cfopTimeSec.toFixed(2)} s` },
      { label: 'Tuổi Vũ trụ', logSec: Math.log10(universeAgeYears * secPerYear), color: '#D97706', text: '13,8 tỷ năm' },
      { label: 'Xoay mù ngẫu nhiên', logSec: Math.log10(blindSec), color: '#DC2626', text: `${sciStr(blindYears)} năm` },
    ];

    const minLog = -3;
    const maxLog = 21;
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 26, text: 'Thang log thời gian giải Rubik 3x3x3 (43,25 tỷ tỷ trạng thái)', align: 'center', size: 14, color: '#0F172A' },
      { kind: 'line', x1: 70, y1: 270, x2: 530, y2: 270, stroke: '#94A3B8', strokeWidth: 1.5 },
    ];
    bars.forEach((b, idx) => {
      const frac = Math.max(0.05, Math.min(1, (b.logSec - minLog) / (maxLog - minLog)));
      const barH = frac * 185;
      const bx = 92 + idx * 112;
      const by = 270 - barH;
      shapes.push({ kind: 'rect', x: bx, y: by, w: 66, h: barH, fill: b.color, stroke: '#0F172A', strokeWidth: 1.5 });
      shapes.push({ kind: 'text', x: bx + 33, y: by - 8, text: b.text, align: 'center', size: 10, color: '#0F172A' });
      shapes.push({ kind: 'text', x: bx + 33, y: 290, text: b.label, align: 'center', size: 10, color: '#334155' });
    });
    shapes.push({
      kind: 'text',
      x: W / 2,
      y: 326,
      text: `Với ${movesPerSec} lượt/s, bước đi ngẫu nhiên cần gấp ${universeAges.toFixed(1)} lần tuổi Vũ trụ`,
      align: 'center',
      size: 11,
      color: '#991B1B',
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Tổng trạng thái hợp lệ Rubik 3x3x3', value: '4.3252e19', unit: 'trạng thái' },
        { label: 'Thời gian giải ngẫu nhiên trung bình', value: sciStr(blindYears), unit: 'năm' },
        { label: 'Số lần vượt tuổi Vũ trụ (13,8 tỷ năm)', value: universeAges.toFixed(2), unit: 'lần' },
        { label: `Thời gian thuật toán CFOP / God (${godsNumber})`, value: `${cfopTimeSec.toFixed(2)} s / ${godTimeSec.toFixed(2)} s`, unit: '' },
      ],
      interpretation: `Khối Rubik 3x3x3 có đúng 43.252.003.274.489.856.000 trạng thái. Dù xoay liên tục ${movesPerSec} bước/giây, thử ngẫu nhiên mất trung bình ${sciStr(blindYears)} năm (gấp ${universeAges.toFixed(2)} lần tuổi Vũ trụ 13,8 tỷ năm), trong khi thuật toán cấu trúc CFOP (${cfopMoves} bước) hay Thần số (${godsNumber} bước) giải xong chỉ trong vài giây.`,
    };
  },
};
