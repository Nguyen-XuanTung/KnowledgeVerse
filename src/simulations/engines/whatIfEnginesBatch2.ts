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

function stullWetBulbC(dryTempC: number, rhPct: number): number {
  return (
    dryTempC * Math.atan(0.151977 * Math.sqrt(rhPct + 8.313659)) +
    Math.atan(dryTempC + rhPct) -
    Math.atan(rhPct - 1.676331) +
    0.00391838 * Math.pow(rhPct, 1.5) * Math.atan(0.023101 * rhPct) -
    4.686035
  );
}

function simulateCoolingCurve(heatCapacityJPerM2K: number, daysTotal: number): number[] {
  const sigma = 5.670374e-8;
  const emissivity = 0.9;
  const tSpaceK = 2.7;
  const dtSec = 86400 / 4; // 6-hour substeps for numerical stability
  const stepsPerDay = 4;
  let tempK = 288.15; // 15 C baseline
  const tempsC: number[] = [tempK - 273.15];
  for (let d = 1; d <= daysTotal; d++) {
    for (let s = 0; s < stepsPerDay; s++) {
      const flux = emissivity * sigma * (Math.pow(tempK, 4) - Math.pow(tSpaceK, 4));
      tempK = Math.max(tSpaceK, tempK - (flux / heatCapacityJPerM2K) * dtSec);
    }
    tempsC.push(tempK - 273.15);
  }
  return tempsC;
}

export const whatIfEnginesBatch2: Record<string, SimComputeFn> = {
  // 31. Atmosphere & Ocean Inertia if Earth Suddenly Stops Rotating
  'sim-wi-31': (p, t) => {
    const latDeg = p.latitudeDeg ?? 21;
    if (!Number.isFinite(latDeg) || latDeg < -90 || latDeg > 90) {
      return outOfDomainFrame(
        'Quán tính khí quyển khi Trái Đất ngừng tự quay',
        'Vĩ độ phải nằm trong đoạn từ -90 đến 90 độ.',
        [{ label: 'Vĩ độ nhập', value: String(latDeg), unit: 'độ' }],
      );
    }
    const absLat = Math.abs(latDeg);
    const rad = (absLat * Math.PI) / 180;
    const vMs = absLat === 90 ? 0 : 465 * Math.cos(rad);
    const vKmh = vMs * 3.6;
    const mach = vMs / 340;
    const dynPressureKpa = (0.5 * 1.225 * vMs * vMs) / 1000;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const phi = (i / 30) * 90;
      const v = 465 * Math.cos((phi * Math.PI) / 180);
      pts.push([68 + (phi / 90) * 470, H - 55 - (v / 465) * 210]);
    }
    const curX = 68 + (absLat / 90) * 470;
    const curY = H - 55 - (vMs / 465) * 210;
    const gustOffset = ((t * (12 + vMs * 0.15)) % 90);
    const extraShapes: SimShape[] = [
      { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626', stroke: '#991B1B' },
      { kind: 'line', x1: 420 + gustOffset * 0.4, y1: 86, x2: 465 + gustOffset * 0.4, y2: 86, stroke: '#0284C7', strokeWidth: 2.5 },
      { kind: 'text', x: 485, y: 106, text: `Gió quán tính: ${Math.round(vKmh)} km/h`, align: 'center', size: 11, color: '#0369A1' },
    ];

    return makeChartFrame(
      'Vận tốc tiếp tuyến khí quyển theo vĩ độ khi Trái Đất dừng quay',
      pts,
      '#1D4ED8',
      'Vĩ độ |phi| (độ, từ xích đạo 0 tới cực 90)',
      'Vận tốc gió quán tính (m/s)',
      [
        { label: 'Vận tốc tiếp tuyến (465 cos phi)', value: vMs.toFixed(1), unit: 'm/s' },
        { label: 'Tốc độ gió tương đương', value: Math.round(vKmh).toString(), unit: 'km/h' },
        { label: 'Số Mach khí quyển', value: mach.toFixed(2), unit: 'Mach' },
        { label: 'Áp suất động gió', value: dynPressureKpa.toFixed(1), unit: 'kPa' },
      ],
      vMs < 30
        ? `Ở vĩ độ ${absLat} độ gần cực, vận tốc tiếp tuyến chỉ còn ${vMs.toFixed(1)} m/s (${Math.round(vKmh)} km/h), tránh được siêu bão quán tính vùng nhiệt đới.`
        : `Tại vĩ độ ${absLat} độ, khí quyển và đại dương vẫn giữ quán tính chuyển động về phía đông với tốc độ ${vMs.toFixed(1)} m/s (~${Math.round(vKmh)} km/h, Mach ${mach.toFixed(2)}), tạo áp suất động ${dynPressureKpa.toFixed(1)} kPa quét sạch bề mặt.`,
      extraShapes,
    );
  },

  // 32. Earth Cooling After Sunlight Stops (Stefan-Boltzmann + Land vs Ocean Thermal Inertia)
  'sim-wi-32': (p) => {
    const days = p.daysSinceDark ?? 30;
    const surfaceType = p.surfaceType ?? 0; // 0: Land, 1: Ocean
    if (!Number.isFinite(days) || days < 0 || days > 3650) {
      return outOfDomainFrame(
        'Nhiệt độ bề mặt Trái Đất sau khi Mặt Trời tắt sáng',
        'Số ngày sau khi tắt nắng phải nằm trong đoạn 0 đến 3650 ngày.',
        [{ label: 'Số ngày nhập', value: String(days), unit: 'ngày' }],
      );
    }

    const maxDay = Math.max(180, Math.ceil(days));
    const landCurve = simulateCoolingCurve(1.2e7, maxDay);
    const oceanCurve = simulateCoolingCurve(2.5e8, maxDay);
    const idx = Math.min(maxDay, Math.round(days));
    const landTempC = landCurve[idx] ?? 15;
    const oceanTempC = oceanCurve[idx] ?? 15;
    const activeTempC = surfaceType >= 0.5 ? oceanTempC : landTempC;
    const activeTempK = activeTempC + 273.15;
    const fluxWm2 = 0.9 * 5.670374e-8 * Math.pow(activeTempK, 4);

    const ptsLand: Array<[number, number]> = [];
    const ptsOcean: Array<[number, number]> = [];
    const stepCount = 36;
    for (let i = 0; i <= stepCount; i++) {
      const d = Math.round((i / stepCount) * maxDay);
      const x = 68 + (i / stepCount) * 470;
      const tLand = landCurve[d] ?? 15;
      const tOcean = oceanCurve[d] ?? 15;
      const yLand = H - 55 - ((tLand + 160) / 190) * 210;
      const yOcean = H - 55 - ((tOcean + 160) / 190) * 210;
      ptsLand.push([x, Math.max(54, Math.min(H - 55, yLand))]);
      ptsOcean.push([x, Math.max(54, Math.min(H - 55, yOcean))]);
    }
    const zeroY = H - 55 - (160 / 190) * 210;
    const markerX = 68 + (idx / maxDay) * 470;
    const markerY = Math.max(54, Math.min(H - 55, H - 55 - ((activeTempC + 160) / 190) * 210));

    return makeChartFrame(
      'Bức xạ lạnh đi Stefan-Boltzmann: Lục địa (cam) vs Đại dương (xanh)',
      surfaceType >= 0.5 ? ptsOcean : ptsLand,
      surfaceType >= 0.5 ? '#1D4ED8' : '#EA580C',
      `Số ngày tắt nắng (0 tới ${maxDay} ngày)`,
      'Nhiệt độ bề mặt (độ C)',
      [
        { label: 'Nhiệt độ lục địa', value: landTempC.toFixed(1), unit: '°C' },
        { label: 'Nhiệt độ đại dương', value: oceanTempC.toFixed(1), unit: '°C' },
        { label: 'Nhiệt độ tuyệt đối vùng chọn', value: activeTempK.toFixed(1), unit: 'K' },
        { label: 'Công suất bức xạ thoát', value: fluxWm2.toFixed(1), unit: 'W/m²' },
      ],
      `Sau ${idx} ngày không có ánh sáng Mặt Trời, lục địa tụt xuống ${landTempC.toFixed(1)} °C do nhiệt dung thấp, trong khi đại dương vẫn giữ mức ${oceanTempC.toFixed(1)} °C nhờ quán tính nhiệt lớn.`,
      [
        { kind: 'polyline', points: surfaceType >= 0.5 ? ptsLand : ptsOcean, stroke: surfaceType >= 0.5 ? '#EA580C' : '#1D4ED8', strokeWidth: 2.0 },
        { kind: 'line', x1: 68, y1: zeroY, x2: 538, y2: zeroY, stroke: '#64748B', strokeWidth: 1, dashed: true },
        { kind: 'text', x: 540, y: zeroY - 4, text: '0 °C', align: 'right', size: 10, color: '#475569' },
        { kind: 'circle', x: markerX, y: markerY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 33. Gravity in D Spatial Dimensions (1/r^(D-1) & Bertrand's Theorem)
  'sim-wi-33': (p, t) => {
    const dim = p.dimensions ?? 3;
    const ecc = p.eccentricity ?? 0.2;
    if (!Number.isFinite(dim) || dim < 2 || dim > 5 || !Number.isFinite(ecc) || ecc < 0 || ecc >= 0.9) {
      return outOfDomainFrame(
        'Quỹ đạo hấp dẫn trong không gian D chiều',
        'Số chiều D phải từ 2 đến 5 và độ lệch tâm nhiễu nằm trong [0, 0.9).',
        [{ label: 'Số chiều D', value: String(dim), unit: '' }],
      );
    }

    const mu = 1.0;
    const r0 = 1.0;
    const vTangential = Math.sqrt(mu * Math.pow(r0, 2 - dim)) * (1 + ecc * 0.45);
    let state = [r0, 0, 0, vTangential];
    const dt = 0.015;
    const maxSteps = 520;
    const pts: Array<[number, number]> = [];
    let collapsed = false;
    let escaped = false;
    const cx = 300;
    const cy = 185;
    const pxScale = 95;

    for (let i = 0; i < maxSteps; i++) {
      const [x, y] = state;
      const r = Math.hypot(x!, y!);
      if (r < 0.08) {
        collapsed = true;
        break;
      }
      if (r > 2.3) {
        escaped = true;
        break;
      }
      pts.push([cx + x! * pxScale, cy - y! * pxScale]);
      state = rk4Step(state, dt, (s) => {
        const sx = s[0]!;
        const sy = s[1]!;
        const vx = s[2]!;
        const vy = s[3]!;
        const rad = Math.max(0.05, Math.hypot(sx, sy));
        const invR = Math.pow(rad, -dim);
        return [vx, vy, -mu * sx * invR, -mu * sy * invR];
      });
    }

    const animIdx = pts.length > 0 ? Math.floor((t * 35) % pts.length) : 0;
    const bodyPt = pts[animIdx] ?? [cx + pxScale, cy];
    const isStableClosed = Math.abs(dim - 3) < 0.01;
    const stabilityText = isStableClosed
      ? 'Ổn định, quỹ đạo elip khép kín (Định lý Bertrand)'
      : dim < 2.5
        ? 'Giới hạn nhưng không khép kín (tiến động hoa thị)'
        : collapsed
          ? 'Mất ổn định, xoắn ốc rơi vào tâm hấp dẫn'
          : 'Mất ổn định, thoát ly hoặc suy sụp quỹ đạo';

    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: `Trọng trường 1/r^(${dim - 1}) trong không gian ${dim} chiều`, align: 'center', size: 14, color: '#0F172A' },
      { kind: 'circle', x: cx, y: cy, r: 12, fill: '#F59E0B', stroke: '#B45309', label: 'Sao' },
      ...(pts.length > 1 ? [{ kind: 'polyline' as const, points: pts, stroke: isStableClosed ? '#16A34A' : '#DC2626', strokeWidth: 2 }] : []),
      { kind: 'circle', x: bodyPt[0], y: bodyPt[1], r: 6, fill: '#2563EB', stroke: '#1E3A8A' },
      { kind: 'text', x: W / 2, y: 342, text: stabilityText, align: 'center', size: 11, color: '#334155' },
    ];

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số chiều không gian D', value: String(dim), unit: 'chiều' },
        { label: 'Quy luật lực hấp dẫn', value: `1 / r^${dim - 1}`, unit: '' },
        { label: 'Trạng thái quỹ đạo', value: isStableClosed ? 'Elip đóng ổn định' : collapsed ? 'Xoắn sập vào tâm' : escaped ? 'Thoát ly vô cực' : 'Hoa thị tiến động', unit: '' },
      ],
      interpretation: isStableClosed
        ? `Ở đúng D = 3 chiều, lực hấp dẫn 1/r^2 tạo hố thế năng hiệu dụng có cực tiểu bền, giúp hành tinh chuyển động theo quỹ đạo elip khép kín vĩnh viễn.`
        : `Khi đổi sang D = ${dim} chiều (lực 1/r^${dim - 1}), điều kiện định lý Bertrand bị phá vỡ: ${stabilityText.toLowerCase()}.`,
    };
  },

  // 34. Falling Coin Terminal Velocity: Air Drag vs Vacuum
  'sim-wi-34': (p, t) => {
    const heightM = p.dropHeightM ?? 380;
    const rho = p.airDensity ?? 1.225;
    const cd = p.dragCoeff ?? 1.1;
    if (!Number.isFinite(heightM) || heightM <= 0 || !Number.isFinite(rho) || rho < 0 || !Number.isFinite(cd) || cd <= 0) {
      return outOfDomainFrame(
        'Vận tốc giới hạn đồng xu rơi: Không khí vs Chân không',
        'Độ cao phải dương, mật độ không khí không âm và hệ số cản dương.',
        [{ label: 'Độ cao nhập', value: String(heightM), unit: 'm' }],
      );
    }

    const g = 9.81;
    const massKg = 0.0025;
    const areaM2 = Math.PI * Math.pow(0.019 / 2, 2);
    const vVacuum = Math.sqrt(2 * g * heightM);
    const hasAir = rho > 0;
    const vTerminal = hasAir ? Math.sqrt((2 * massKg * g) / (rho * cd * areaM2)) : vVacuum;
    const vAir = hasAir
      ? vTerminal * Math.sqrt(1 - Math.exp((-2 * g * heightM) / (vTerminal * vTerminal)))
      : vVacuum;
    const keAirJ = 0.5 * massKg * vAir * vAir;

    const ptsAir: Array<[number, number]> = [];
    const ptsVac: Array<[number, number]> = [];
    const maxV = Math.max(vVacuum, 20);
    for (let i = 0; i <= 30; i++) {
      const h = (i / 30) * heightM;
      const vv = Math.sqrt(2 * g * h);
      const va = hasAir
        ? vTerminal * Math.sqrt(1 - Math.exp((-2 * g * h) / (vTerminal * vTerminal)))
        : vv;
      const x = 68 + (i / 30) * 470;
      ptsVac.push([x, H - 55 - (vv / maxV) * 210]);
      ptsAir.push([x, H - 55 - (va / maxV) * 210]);
    }

    const fallFrac = (t * 0.25) % 1;
    const curX = 68 + fallFrac * 470;
    const curH = fallFrac * heightM;
    const curVa = hasAir
      ? vTerminal * Math.sqrt(1 - Math.exp((-2 * g * curH) / (vTerminal * vTerminal)))
      : Math.sqrt(2 * g * curH);
    const curY = H - 55 - (curVa / maxV) * 210;

    return makeChartFrame(
      'Vận tốc đồng xu rơi theo độ cao: Chân không (xám) vs Không khí (xanh)',
      ptsAir,
      '#0284C7',
      `Quãng đường rơi h (0 tới ${heightM} m)`,
      'Vận tốc (m/s)',
      [
        { label: 'Vận tốc chạm đất (không khí)', value: vAir.toFixed(1), unit: 'm/s' },
        { label: 'Vận tốc chạm đất (chân không)', value: vVacuum.toFixed(1), unit: 'm/s' },
        { label: 'Vận tốc giới hạn lý thuyết', value: hasAir ? vTerminal.toFixed(1) : 'Không giới hạn', unit: hasAir ? 'm/s' : '' },
        { label: 'Động năng va chạm (không khí)', value: keAirJ.toFixed(2), unit: 'J' },
      ],
      hasAir
        ? `Thả từ ${heightM} m trong không khí, đồng xu bão hòa sớm ở vận tốc giới hạn ${vTerminal.toFixed(1)} m/s (${(vAir * 3.6).toFixed(0)} km/h), mang động năng chỉ ${keAirJ.toFixed(2)} J thay vì ${vVacuum.toFixed(1)} m/s như trong chân không.`
        : `Khi mật độ không khí bằng 0 (chân không), đồng xu tăng tốc tự do tới ${vVacuum.toFixed(1)} m/s mà không có vận tốc giới hạn.`,
      [
        { kind: 'polyline', points: ptsVac, stroke: '#94A3B8', strokeWidth: 2 },
        { kind: 'circle', x: curX, y: curY, r: 5, fill: '#F59E0B', stroke: '#B45309' },
      ],
    );
  },

  // 35. Fick Diffusion Scaling t ~ L^2 / (2D) for Giant Scaled Cell
  'sim-wi-35': (p) => {
    const sizeLogUm = p.sizeLog10Um ?? 1; // 10^1 = 10 um -> 10^5 = 10 cm
    const diffUm2PerS = p.diffusivityUm2PerS ?? 1000;
    if (!Number.isFinite(sizeLogUm) || sizeLogUm < 0 || sizeLogUm > 6 || !Number.isFinite(diffUm2PerS) || diffUm2PerS <= 0) {
      return outOfDomainFrame(
        'Thời gian khuếch tán Fick theo kích thước tế bào',
        'Hệ số khuếch tán D phải dương và log10(L_um) nằm trong [0, 6].',
        [{ label: 'log10(L_um)', value: String(sizeLogUm), unit: '' }],
      );
    }

    const radiusUm = Math.pow(10, sizeLogUm);
    const radiusCm = radiusUm / 10000;
    const diffTimeSec = (radiusUm * radiusUm) / (2 * diffUm2PerS);
    const areaToVolPerMm = 3 / (radiusUm / 1000);

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 25; i++) {
      const pLog = (i / 25) * 5;
      const rU = Math.pow(10, pLog);
      const tS = (rU * rU) / (2 * diffUm2PerS);
      const logT = Math.log10(Math.max(1e-4, tS));
      const y = H - 55 - ((logT + 3) / 10) * 210;
      pts.push([68 + (pLog / 5) * 470, Math.max(54, Math.min(H - 55, y))]);
    }

    const curX = 68 + (Math.min(5, sizeLogUm) / 5) * 470;
    const curY = Math.max(54, Math.min(H - 55, H - 55 - ((Math.log10(Math.max(1e-4, diffTimeSec)) + 3) / 10) * 210));
    const timeDisplay =
      diffTimeSec < 60
        ? `${diffTimeSec.toFixed(3)} giây`
        : diffTimeSec < 3600
          ? `${(diffTimeSec / 60).toFixed(1)} phút`
          : diffTimeSec < 86400
            ? `${(diffTimeSec / 3600).toFixed(1)} giờ`
            : `${(diffTimeSec / 86400).toFixed(1)} ngày`;

    return makeChartFrame(
      'Định luật khuếch tán Fick t = L^2 / (2D) khi phóng đại tế bào (thang log)',
      pts,
      '#059669',
      'Thang kích thước log10(bán kính tính theo micromet)',
      'log10(thời gian khuếch tán giây)',
      [
        { label: 'Bán kính tế bào L', value: radiusUm < 1000 ? `${radiusUm.toFixed(1)} um` : `${radiusCm.toFixed(2)} cm`, unit: '' },
        { label: 'Thời gian khuếch tán t', value: sciStr(diffTimeSec), unit: 's' },
        { label: 'Quy đổi thời gian', value: timeDisplay, unit: '' },
        { label: 'Tỷ lệ diện tích / thể tích', value: sciStr(areaToVolPerMm), unit: 'mm^-1' },
      ],
      `Với bán kính L = ${radiusUm < 1000 ? `${radiusUm.toFixed(1)} um` : `${radiusCm.toFixed(2)} cm`}, oxy khuếch tán vào tâm mất ${timeDisplay}. Vì thời gian tăng theo bình phương khoảng cách L^2, tế bào kích thước nhiều centimet sẽ ngạt trước khi chất dinh dưỡng tới nhân.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 36. AMOC Weakening & North Atlantic Heat Transport Shift
  'sim-wi-36': (p) => {
    const fwSv = p.freshwaterSv ?? 0.1;
    const tempGradC = p.thermalContrastC ?? 20;
    if (!Number.isFinite(fwSv) || fwSv < 0 || !Number.isFinite(tempGradC) || tempGradC <= 0) {
      return outOfDomainFrame(
        'Suy yếu AMOC và dịch chuyển truyền nhiệt Bắc Đại Tây Dương',
        'Lưu lượng nước ngọt phải không âm và chênh lệch nhiệt độ phải dương.',
        [{ label: 'Nước ngọt (Sv)', value: String(fwSv), unit: 'Sv' }],
      );
    }

    const basePsiSv = 18 * (tempGradC / 20);
    const critSv = 0.35 * (tempGradC / 20);
    const amocSv = fwSv >= critSv ? 0 : basePsiSv * Math.sqrt(1 - fwSv / critSv);
    // Q = rho * cp * Psi * deltaT (with 1 Sv = 10^6 m^3/s, rho*cp ~ 4.1e6 J/m^3/K -> PW = 4.1e-3 * Psi_Sv * deltaT_eff)
    const heatTransportPw = 4.1e-3 * amocSv * (tempGradC * 0.8);
    const baseHeatPw = 4.1e-3 * basePsiSv * (tempGradC * 0.8);
    const naTempShiftC = -6.5 * (1 - amocSv / Math.max(1e-6, basePsiSv));

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const f = (i / 30) * 0.6;
      const psi = f >= critSv ? 0 : basePsiSv * Math.sqrt(1 - f / critSv);
      const qPw = 4.1e-3 * psi * (tempGradC * 0.8);
      pts.push([68 + (f / 0.6) * 470, H - 55 - Math.min(210, (qPw / 1.8) * 210)]);
    }
    const curX = 68 + (Math.min(0.6, fwSv) / 0.6) * 470;
    const curY = H - 55 - Math.min(210, (heatTransportPw / 1.8) * 210);

    return makeChartFrame(
      'Truyền nhiệt đại dương AMOC theo lượng nước ngọt băng tan (Sv)',
      pts,
      '#0284C7',
      'Lượng nước ngọt bổ sung (Sv = triệu m³/s)',
      'Công suất truyền nhiệt (PW)',
      [
        { label: 'Lưu lượng hoàn lưu AMOC', value: amocSv.toFixed(1), unit: 'Sv' },
        { label: 'Truyền nhiệt Bắc Đại Tây Dương', value: heatTransportPw.toFixed(2), unit: 'PW' },
        { label: 'Biến thiên nhiệt Tây Bắc Âu', value: naTempShiftC.toFixed(1), unit: '°C' },
        { label: 'Ngưỡng tới hạn sụp đổ', value: critSv.toFixed(2), unit: 'Sv' },
      ],
      amocSv === 0
        ? `Khi nước ngọt đạt ${fwSv.toFixed(2)} Sv (vượt ngưỡng ${critSv.toFixed(2)} Sv), hoàn lưu AMOC tắt hẳn, làm hụt ${baseHeatPw.toFixed(2)} PW nhiệt lượng và kéo nhiệt độ khu vực Bắc Đại Tây Dương giảm khoảng ${Math.abs(naTempShiftC).toFixed(1)} °C.`
        : `Với ${fwSv.toFixed(2)} Sv nước ngọt, dòng AMOC duy trì ${amocSv.toFixed(1)} Sv và truyền ${heatTransportPw.toFixed(2)} PW nhiệt lên bắc (lệch ${naTempShiftC.toFixed(1)} °C so với mức cơ sở).`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 37. Thin Lens Losing Refraction When Refractive Indices Converge
  'sim-wi-37': (p) => {
    const nLens = p.nLens ?? 1.4;
    const nMed = p.nMedium ?? 1.33;
    const rCm = p.curvatureRcm ?? 2.0;
    if (!Number.isFinite(nLens) || nLens <= 0 || !Number.isFinite(nMed) || nMed <= 0 || !Number.isFinite(rCm) || rCm <= 0) {
      return outOfDomainFrame(
        'Thấu kính mất khúc xạ khi chiết suất tiệm cận nhau',
        'Chiết suất môi trường, thủy tinh thể và bán kính cong phải đều dương.',
        [{ label: 'Chiết suất thấu kính', value: String(nLens), unit: '' }],
      );
    }

    const powerDiopter = (nLens / nMed - 1) * (2 / (rCm / 100));
    const hasFocus = Math.abs(powerDiopter) > 1e-6;
    const focalCm = hasFocus ? 100 / powerDiopter : 0;
    const rayH = 42;
    const deflectionDeg = hasFocus ? (Math.atan((rayH * 0.04) / Math.abs(focalCm / 100)) * 180) / Math.PI : 0;

    const lensX = 250;
    const cy = 185;
    const focusScreenX = hasFocus ? Math.max(300, Math.min(540, lensX + focalCm * 6)) : 540;
    const shapes: SimShape[] = [
      { kind: 'text', x: W / 2, y: 24, text: 'Đường truyền tia sáng qua thấu kính mỏng khi đổi chiết suất môi trường', align: 'center', size: 13, color: '#0F172A' },
      { kind: 'line', x1: 60, y1: cy, x2: 550, y2: cy, stroke: '#94A3B8', strokeWidth: 1, dashed: true },
      { kind: 'rect', x: lensX - 8, y: cy - 72, w: 16, h: 144, fill: '#DBEAFE', stroke: '#2563EB', strokeWidth: 2 },
    ];

    for (const dy of [-rayH, rayH]) {
      shapes.push({ kind: 'line', x1: 70, y1: cy + dy, x2: lensX, y2: cy + dy, stroke: '#F59E0B', strokeWidth: 2.2 });
      if (!hasFocus) {
        shapes.push({ kind: 'line', x1: lensX, y1: cy + dy, x2: 540, y2: cy + dy, stroke: '#F59E0B', strokeWidth: 2.2 });
      } else if (powerDiopter > 0) {
        const slope = -dy / Math.max(25, focalCm * 6);
        const endX = 540;
        const endY = cy + dy + slope * (endX - lensX);
        shapes.push({ kind: 'line', x1: lensX, y1: cy + dy, x2: endX, y2: Math.max(45, Math.min(325, endY)), stroke: '#EA580C', strokeWidth: 2.2 });
      } else {
        const slope = dy / Math.max(25, Math.abs(focalCm) * 6);
        const endX = 540;
        const endY = cy + dy + slope * (endX - lensX);
        shapes.push({ kind: 'line', x1: lensX, y1: cy + dy, x2: endX, y2: Math.max(45, Math.min(325, endY)), stroke: '#DC2626', strokeWidth: 2.2 });
      }
    }

    if (hasFocus && powerDiopter > 0 && lensX + focalCm * 6 <= 545) {
      shapes.push({ kind: 'circle', x: focusScreenX, y: cy, r: 5, fill: '#DC2626', label: 'Tiêu điểm F' });
    }

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Tỷ số chiết suất n_kính / n_mt', value: (nLens / nMed).toFixed(3), unit: '' },
        { label: 'Độ tụ thấu kính D', value: powerDiopter.toFixed(2), unit: 'dp' },
        { label: 'Tiêu cự f', value: hasFocus ? focalCm.toFixed(1) : 'Không hội tụ (tiêu cự vô hạn)', unit: hasFocus ? 'cm' : '' },
        { label: 'Góc lệch tia biên', value: deflectionDeg.toFixed(2), unit: 'độ' },
      ],
      interpretation: !hasFocus
        ? `Khi chiết suất môi trường (${nMed.toFixed(2)}) bằng đúng thủy tinh thể (${nLens.toFixed(2)}), tia sáng truyền thẳng không khúc xạ và độ tụ bằng 0 dp.`
        : powerDiopter < 0
          ? `Môi trường (${nMed.toFixed(2)}) chiết quang hơn thủy tinh thể (${nLens.toFixed(2)}), khiến thấu kính lồi bị đảo tính chất thành phân kỳ (${powerDiopter.toFixed(2)} dp).`
          : `Với chênh lệch chiết suất n_kính/n_mt = ${(nLens / nMed).toFixed(3)}, thấu kính có độ tụ ${powerDiopter.toFixed(2)} dp và hội tụ tại tiêu cự ${focalCm.toFixed(1)} cm.`,
    };
  },

  // 38. Sound Amplification of Multiple 80 dB Voices & 1/r^2 Attenuation
  'sim-wi-38': (p) => {
    const count = p.speakerCount ?? 10;
    const baseDb = p.baseDb ?? 80;
    const distM = p.distanceM ?? 5;
    if (!Number.isFinite(count) || count < 1 || !Number.isFinite(distM) || distM <= 0 || !Number.isFinite(baseDb)) {
      return outOfDomainFrame(
        'Cộng gộp mức âm thanh decibel và suy giảm 1/r^2',
        'Số nguồn phát phải >= 1 và khoảng cách phải dương.',
        [{ label: 'Số người nói', value: String(count), unit: 'người' }],
      );
    }

    const totalAt1mDb = baseDb + 10 * Math.log10(count);
    const levelAtDistDb = totalAt1mDb - 20 * Math.log10(distM);
    const intensityWm2 = 1e-12 * Math.pow(10, levelAtDistDb / 10);
    const loudnessRatio = Math.pow(2, (levelAtDistDb - baseDb) / 10);

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const n = Math.pow(10, (i / 30) * 3); // 1 to 1000 speakers
      const lvl = baseDb + 10 * Math.log10(n) - 20 * Math.log10(distM);
      const y = H - 55 - Math.max(0, Math.min(210, ((lvl - 30) / 90) * 210));
      pts.push([68 + (i / 30) * 470, y]);
    }
    const curX = 68 + (Math.min(3, Math.log10(count)) / 3) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((levelAtDistDb - 30) / 90) * 210));
    const safeLineY = H - 55 - ((85 - 30) / 90) * 210;

    return makeChartFrame(
      'Cộng gộp âm thanh không kết hợp L = L0 + 10 log10(N) - 20 log10(r)',
      pts,
      '#7C3AED',
      'Số nguồn nói N (thang log từ 1 tới 1000 người)',
      'Mức cường độ âm (dB)',
      [
        { label: 'Mức âm tại 1 m', value: totalAt1mDb.toFixed(1), unit: 'dB' },
        { label: `Mức âm tại ${distM} m`, value: levelAtDistDb.toFixed(1), unit: 'dB' },
        { label: 'Cường độ vật lý I', value: sciStr(intensityWm2), unit: 'W/m²' },
        { label: 'Độ to cảm nhận so với 1 người ở 1 m', value: loudnessRatio.toFixed(2), unit: 'lần' },
      ],
      `${count} người cùng phát mức ${baseDb} dB chỉ cộng thêm ${(10 * Math.log10(count)).toFixed(1)} dB do thang logarit. Tại khoảng cách ${distM} m, suy giảm bình phương nghịch đảo đưa mức nghe về ${levelAtDistDb.toFixed(1)} dB.`,
      [
        { kind: 'line', x1: 68, y1: safeLineY, x2: 538, y2: safeLineY, stroke: '#DC2626', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: safeLineY - 5, text: 'Ngưỡng hại thính giác 85 dB', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 39. Wet-Bulb Temperature (Stull 2011) & 35 C Physiological Limit
  'sim-wi-39': (p) => {
    const dryC = p.dryTempC ?? 38;
    const rhPct = p.relHumidityPct ?? 65;
    if (!Number.isFinite(dryC) || dryC < -40 || dryC > 70 || !Number.isFinite(rhPct) || rhPct < 5 || rhPct > 100) {
      return outOfDomainFrame(
        'Nhiệt độ bầu ướt Wet-Bulb và ngưỡng sinh lý 35 °C',
        'Nhiệt độ khô nằm trong [-40, 70] °C và độ ẩm tương đối từ 5% đến 100%.',
        [{ label: 'Độ ẩm nhập', value: String(rhPct), unit: '%' }],
      );
    }

    const wetBulbC = stullWetBulbC(dryC, rhPct);
    const marginC = wetBulbC - 35;
    const riskStatus =
      wetBulbC >= 35
        ? 'Vượt ngưỡng sinh tồn 35 °C'
        : wetBulbC >= 31
          ? 'Nguy hiểm cực độ'
          : wetBulbC >= 27
            ? 'Cảnh báo sốc nhiệt'
            : 'Trong ngưỡng tản nhiệt';

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const rh = 5 + (i / 30) * 95;
      const tw = stullWetBulbC(dryC, rh);
      const y = H - 55 - Math.max(0, Math.min(210, ((tw - 5) / 45) * 210));
      pts.push([68 + ((rh - 5) / 95) * 470, y]);
    }
    const threshY = H - 55 - ((35 - 5) / 45) * 210;
    const curX = 68 + ((rhPct - 5) / 95) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((wetBulbC - 5) / 45) * 210));

    return makeChartFrame(
      `Nhiệt độ bầu ướt theo độ ẩm tại nhiệt độ khô ${dryC.toFixed(1)} °C`,
      pts,
      wetBulbC >= 35 ? '#DC2626' : '#EA580C',
      'Độ ẩm tương đối RH (%)',
      'Nhiệt độ bầu ướt Tw (°C)',
      [
        { label: 'Nhiệt độ bầu ướt Tw', value: wetBulbC.toFixed(2), unit: '°C' },
        { label: 'Chênh lệch so với ngưỡng 35 °C', value: `${marginC >= 0 ? '+' : ''}${marginC.toFixed(2)}`, unit: '°C' },
        { label: 'Trạng thái sinh lý', value: riskStatus, unit: '' },
      ],
      wetBulbC >= 35
        ? `Tại ${dryC.toFixed(1)} °C và độ ẩm ${rhPct}%, nhiệt độ bầu ướt đạt ${wetBulbC.toFixed(2)} °C (vượt 35 °C). Mồ hôi không thể bay hơi làm mát da, cơ thể người đối mặt nguy cơ tử vong nhiệt chỉ sau vài giờ dù ở trong bóng râm.`
        : `Tại ${dryC.toFixed(1)} °C và độ ẩm ${rhPct}%, nhiệt độ bầu ướt là ${wetBulbC.toFixed(2)} °C (thấp hơn ngưỡng giới hạn 35 °C là ${Math.abs(marginC).toFixed(2)} °C).`,
      [
        { kind: 'line', x1: 68, y1: threshY, x2: 538, y2: threshY, stroke: '#DC2626', strokeWidth: 1.6, dashed: true },
        { kind: 'text', x: 535, y: threshY - 5, text: 'Ngưỡng giới hạn sinh lý 35 °C', align: 'right', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },

  // 40. Capillary Length & Oxygen Delivery Efficiency (Poiseuille Law)
  'sim-wi-40': (p) => {
    const rUm = p.capillaryRadiusUm ?? 3.5;
    const etaMpas = p.viscosityMpas ?? 3.5;
    const lenUm = p.capillaryLengthUm ?? 600;
    if (!Number.isFinite(rUm) || rUm <= 0 || !Number.isFinite(etaMpas) || etaMpas <= 0 || !Number.isFinite(lenUm) || lenUm <= 0) {
      return outOfDomainFrame(
        'Lưu lượng mao mạch và tải oxy theo định luật Poiseuille',
        'Bán kính mao mạch, độ nhớt máu và chiều dài mao mạch phải đều dương.',
        [{ label: 'Bán kính r', value: String(rUm), unit: 'um' }],
      );
    }

    const deltaPPa = 2666; // ~20 mmHg capillary pressure drop
    const rM = rUm * 1e-6;
    const etaPas = etaMpas * 1e-3;
    const lenM = lenUm * 1e-6;
    const flowM3s = (Math.PI * deltaPPa * Math.pow(rM, 4)) / (8 * etaPas * lenM);
    const flowPlPerS = flowM3s * 1e15;
    const velMmPerS = (flowM3s / (Math.PI * rM * rM)) * 1000;
    const transitSec = lenUm / (velMmPerS * 1000);
    // Oxygen delivery index normalized to baseline (r=3.5 um, eta=3.5 mPas, L=600 um)
    const baseFlow = (Math.PI * deltaPPa * Math.pow(3.5e-6, 4)) / (8 * 3.5e-3 * 600e-6);
    const relOxygenPct = (flowM3s / baseFlow) * 100;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const rTest = 2.0 + (i / 30) * 6.0;
      const qTest = ((Math.PI * deltaPPa * Math.pow(rTest * 1e-6, 4)) / (8 * etaPas * lenM)) * 1e15;
      pts.push([68 + ((rTest - 2.0) / 6.0) * 470, H - 55 - Math.min(210, (qTest / 200) * 210)]);
    }
    const curX = 68 + (Math.max(0, Math.min(6, rUm - 2.0)) / 6.0) * 470;
    const curY = H - 55 - Math.min(210, (flowPlPerS / 200) * 210);

    return makeChartFrame(
      'Lưu lượng máu Poiseuille Q ~ r^4 / (eta * L) trong vi tuần hoàn',
      pts,
      '#DC2626',
      'Bán kính lòng mao mạch r (micromet)',
      'Lưu lượng máu (pL/s)',
      [
        { label: 'Lưu lượng mao mạch Q', value: flowPlPerS.toFixed(1), unit: 'pL/s' },
        { label: 'Vận tốc dòng máu', value: velMmPerS.toFixed(2), unit: 'mm/s' },
        { label: 'Thời gian qua mao mạch', value: transitSec.toFixed(2), unit: 's' },
        { label: 'Hiệu suất cấp oxy tương đối', value: relOxygenPct.toFixed(0), unit: '%' },
      ],
      `Với bán kính r = ${rUm.toFixed(1)} um (so với hồng cầu ~3.75 um), độ nhớt ${etaMpas.toFixed(1)} mPa.s và chiều dài ${lenUm} um, lưu lượng đạt ${flowPlPerS.toFixed(1)} pL/s (tải oxy bằng ${relOxygenPct.toFixed(0)}% chuẩn sinh lý).`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' }],
    );
  },

  // 41. Polyphasic vs Monophasic Sleep (Two-Process Model: Process S & Process C)
  'sim-wi-41': (p) => {
    const mode = Math.round(p.sleepMode ?? 0);
    const shiftH = p.circadianShiftHours ?? 0;
    if (!Number.isFinite(mode) || mode < 0 || mode > 3 || !Number.isFinite(shiftH) || shiftH < -12 || shiftH > 12) {
      return outOfDomainFrame(
        'Mô hình hai quá trình Process S và Process C cho giấc ngủ đa pha',
        'Chế độ ngủ từ 0 đến 3 và lệch pha sinh học trong [-12, 12] giờ.',
        [{ label: 'Chế độ ngủ', value: String(mode), unit: '' }],
      );
    }

    const isAsleep = (hour: number): boolean => {
      const h = ((hour % 24) + 24) % 24;
      if (mode === 0) return h >= 23 || h < 7; // 8h monophasic
      if (mode === 1) return (h >= 0 && h < 6) || (h >= 13.5 && h < 15); // 7.5h biphasic
      if (mode === 2) return h % 6 < 1.5; // 6h polyphasic (4 x 1.5h)
      return h % 4 < 0.3333; // 2h extreme Uberman (6 x 20m)
    };

    const dt = 0.25;
    const tauWake = 18.2;
    const tauSleep = 4.2;
    let sVal = 0.45;
    // Converge 3 days to steady cycle
    for (let day = 0; day < 3; day++) {
      for (let step = 0; step < 96; step++) {
        const hr = step * dt;
        sVal = isAsleep(hr) ? sVal * Math.exp(-dt / tauSleep) : 1 - (1 - sVal) * Math.exp(-dt / tauWake);
      }
    }

    const ptsS: Array<[number, number]> = [];
    const ptsC: Array<[number, number]> = [];
    let sleepHours = 0;
    let wakePressureSum = 0;
    let wakeSteps = 0;
    let circadianConflictHours = 0;

    for (let step = 0; step <= 96; step++) {
      const hr = step * dt;
      const asleep = isAsleep(hr);
      const cVal = 0.5 + 0.22 * Math.cos(((2 * Math.PI) * (hr - 15 - shiftH)) / 24);
      if (step < 96) {
        if (asleep) {
          sleepHours += dt;
          if (cVal > 0.56) circadianConflictHours += dt;
        } else {
          wakePressureSum += sVal;
          wakeSteps += 1;
        }
      }
      const x = 68 + (hr / 24) * 470;
      ptsS.push([x, H - 55 - sVal * 210]);
      ptsC.push([x, H - 55 - cVal * 210]);
      if (step < 96) {
        sVal = asleep ? sVal * Math.exp(-dt / tauSleep) : 1 - (1 - sVal) * Math.exp(-dt / tauWake);
      }
    }

    const avgWakeS = wakeSteps > 0 ? wakePressureSum / wakeSteps : 0;
    const modeNames = ['Đơn pha 8 giờ', 'Hai pha (6h + 1.5h)', 'Đa pha (4 x 1.5h)', 'Cực đoan (6 x 20 phút)'];
    const sustainable = sleepHours >= 7 && circadianConflictHours <= 1.5;

    return makeChartFrame(
      `Chu kỳ 24 giờ: Áp lực ngủ S (đỏ) vs Nhịp sinh học C (xanh) | ${modeNames[mode]}`,
      ptsS,
      '#DC2626',
      'Giờ trong ngày (0h tới 24h)',
      'Mức tích lũy adenosine S / Ngưỡng C',
      [
        { label: 'Tổng thời gian ngủ/ngày', value: sleepHours.toFixed(1), unit: 'giờ' },
        { label: 'Áp lực ngủ S trung bình khi thức', value: (avgWakeS * 100).toFixed(0), unit: '%' },
        { label: 'Giờ ngủ nghịch pha sinh học C', value: circadianConflictHours.toFixed(1), unit: 'giờ' },
        { label: 'Tính bền vững dài hạn', value: sustainable ? 'Ổn định' : 'Thiếu hụt mạn tính', unit: '' },
      ],
      `${modeNames[mode]} cung cấp ${sleepHours.toFixed(1)} giờ ngủ mỗi ngày với áp lực adenosine trung bình lúc thức là ${(avgWakeS * 100).toFixed(0)}%${circadianConflictHours > 0 ? `, đồng thời có ${circadianConflictHours.toFixed(1)} giờ ngủ lệch vào pha tỉnh táo của nhịp sinh học C.` : '.'}`,
      [{ kind: 'polyline', points: ptsC, stroke: '#2563EB', strokeWidth: 2.2 }],
    );
  },

  // 42. Human Eye Cone Spectral Sensitivity (S/M/L) 400-700 nm
  'sim-wi-42': (p) => {
    const lambda = p.wavelengthNm ?? 550;
    const cones = Math.round(p.conesMode ?? 3);
    if (!Number.isFinite(lambda) || lambda < 350 || lambda > 780 || !Number.isFinite(cones) || cones < 1 || cones > 4) {
      return outOfDomainFrame(
        'Phổ kích thích tế bào nón mắt người (S, M, L)',
        'Bước sóng phải nằm trong [350, 780] nm và số loại nón từ 1 đến 4.',
        [{ label: 'Bước sóng', value: String(lambda), unit: 'nm' }],
      );
    }

    const gauss = (x: number, mu: number, sig: number) => Math.exp(-0.5 * Math.pow((x - mu) / sig, 2));
    const sResp = cones >= 2 ? gauss(lambda, 420, 26) : 0;
    const mResp = gauss(lambda, 534, 38);
    const lResp = cones >= 3 ? gauss(lambda, 564, 42) : 0;
    const cone4Resp = cones === 4 ? gauss(lambda, 478, 25) : 0;

    const ptsS: Array<[number, number]> = [];
    const ptsM: Array<[number, number]> = [];
    const ptsL: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const wl = 380 + (i / 40) * 360;
      const x = 68 + (i / 40) * 470;
      ptsS.push([x, H - 55 - gauss(wl, 420, 26) * 200]);
      ptsM.push([x, H - 55 - gauss(wl, 534, 38) * 200]);
      ptsL.push([x, H - 55 - gauss(wl, 564, 42) * 200]);
    }
    const curX = 68 + ((Math.max(380, Math.min(740, lambda)) - 380) / 360) * 470;
    const hueName =
      cones === 1
        ? 'Thang độ xám (đơn sắc)'
        : lambda < 450
          ? 'Tím / Chàm'
          : lambda < 495
            ? 'Xanh lam'
            : lambda < 570
              ? 'Xanh lục'
              : lambda < 590
                ? 'Vàng'
                : lambda < 620
                  ? 'Cam'
                  : 'Đỏ';

    const extraShapes: SimShape[] = [
      ...(cones >= 2 ? [{ kind: 'polyline' as const, points: ptsS, stroke: '#2563EB', strokeWidth: 2.2 }] : []),
      ...(cones >= 3 ? [{ kind: 'polyline' as const, points: ptsL, stroke: '#DC2626', strokeWidth: 2.2 }] : []),
      { kind: 'line', x1: curX, y1: 54, x2: curX, y2: H - 55, stroke: '#0F172A', strokeWidth: 1.6, dashed: true },
    ];

    return makeChartFrame(
      'Độ nhạy phổ tế bào nón S (420nm), M (534nm), L (564nm)',
      ptsM,
      '#16A34A',
      'Bước sóng ánh sáng (380 tới 740 nm)',
      'Độ nhạy chuẩn hóa (0 tới 1)',
      [
        { label: 'Đáp ứng nón S (lam)', value: (sResp * 100).toFixed(1), unit: '%' },
        { label: 'Đáp ứng nón M (lục)', value: (mResp * 100).toFixed(1), unit: '%' },
        { label: 'Đáp ứng nón L (đỏ)', value: (lResp * 100).toFixed(1), unit: '%' },
        { label: cones === 4 ? 'Đáp ứng nón thứ 4' : 'Cảm nhận màu sắc', value: cones === 4 ? `${(cone4Resp * 100).toFixed(1)}%` : hueName, unit: '' },
      ],
      `Ở bước sóng ${lambda} nm với ${cones} loại tế bào nón hoạt động, bộ ba tỷ lệ kích thích (S=${(sResp * 100).toFixed(0)}%, M=${(mResp * 100).toFixed(0)}%, L=${(lResp * 100).toFixed(0)}%) được não bộ giải mã thành vùng màu ${hueName.toLowerCase()}.`,
      extraShapes,
    );
  },

  // 43. Normalized Jump Height & Muscle Work vs Animal Body Mass (Flea to Elephant)
  'sim-wi-43': (p) => {
    const logMass = p.bodyMassLog10Kg ?? 1.8;
    const gravG = p.gravityG ?? 1.0;
    if (!Number.isFinite(logMass) || logMass < -7 || logMass > 5 || !Number.isFinite(gravG) || gravG <= 0) {
      return outOfDomainFrame(
        'Độ cao nhảy chuẩn hóa và khối lượng động vật',
        'log10(khối lượng) phải nằm trong [-7, 5] và trọng trường phải dương.',
        [{ label: 'log10(m)', value: String(logMass), unit: '' }],
      );
    }

    const computeJump = (lm: number) => {
      const mKg = Math.pow(10, lm);
      const bodyLenM = 0.25 * Math.pow(mKg, 1 / 3);
      const specEnergyJPerKg = 5.5; // Borelli constant muscle energy density
      // Air drag penalty for sub-gram insects and structural bone limit above 500 kg
      const dragFactor = 1 / (1 + Math.pow(1e-4 / mKg, 0.35));
      const boneFactor = 1 / (1 + Math.pow(mKg / 1200, 1.4));
      const jumpHeightM = (specEnergyJPerKg / (9.81 * gravG)) * dragFactor * boneFactor;
      const bodyHeights = jumpHeightM / bodyLenM;
      const muscleEnergyJ = specEnergyJPerKg * mKg;
      return { mKg, bodyLenM, jumpHeightM, bodyHeights, muscleEnergyJ };
    };

    const cur = computeJump(logMass);
    const ptsAbs: Array<[number, number]> = [];
    const ptsNorm: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const lm = -6 + (i / 30) * 9.7;
      const val = computeJump(lm);
      const x = 68 + (i / 30) * 470;
      ptsAbs.push([x, H - 55 - Math.min(210, val.jumpHeightM * 180)]);
      const logNorm = Math.log10(Math.max(0.01, val.bodyHeights));
      ptsNorm.push([x, H - 55 - Math.max(0, Math.min(210, ((logNorm + 2) / 4.5) * 210))]);
    }
    const curX = 68 + ((Math.max(-6, Math.min(3.7, logMass)) + 6) / 9.7) * 470;
    const curY = H - 55 - Math.min(210, cur.jumpHeightM * 180);

    return makeChartFrame(
      'Định luật Borelli: Độ cao nhảy tuyệt đối (xanh) vs chuẩn hóa thân (cam)',
      ptsAbs,
      '#0284C7',
      'Khối lượng log10(kg): -6 (bọ chét) -> 1.8 (người) -> 3.7 (voi)',
      'Độ cao nhảy (m) / log tỷ số thân',
      [
        { label: 'Khối lượng cơ thể', value: sciStr(cur.mKg), unit: 'kg' },
        { label: 'Độ cao nhảy tuyệt đối', value: cur.jumpHeightM.toFixed(2), unit: 'm' },
        { label: 'Độ cao chuẩn hóa (lần chiều dài thân)', value: sciStr(cur.bodyHeights), unit: 'lần thân' },
        { label: 'Năng lượng cơ bắp mỗi cú bật', value: sciStr(cur.muscleEnergyJ), unit: 'J' },
      ],
      `Ở khối lượng ${sciStr(cur.mKg)} kg tại ${gravG} g, động vật bật cao khoảng ${cur.jumpHeightM.toFixed(2)} m, tương đương ${sciStr(cur.bodyHeights)} lần chiều dài cơ thể (năng lượng cơ ~${sciStr(cur.muscleEnergyJ)} J).`,
      [
        { kind: 'polyline', points: ptsNorm, stroke: '#EA580C', strokeWidth: 2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 44. Photosynthesis Under Stomatal Dust Blocking & Sunlight Intensity
  'sim-wi-44': (p) => {
    const dustPct = p.dustCoverPct ?? 20;
    const lightWm2 = p.sunlightWm2 ?? 600;
    if (!Number.isFinite(dustPct) || dustPct < 0 || dustPct > 100 || !Number.isFinite(lightWm2) || lightWm2 < 0) {
      return outOfDomainFrame(
        'Quang hợp theo mức che bụi khí khổng và cường độ nắng',
        'Tỷ lệ che bụi phải trong [0, 100]% và cường độ nắng không âm.',
        [{ label: 'Che bụi (%)', value: String(dustPct), unit: '%' }],
      );
    }

    const netPhoto = (dust: number, irr: number): number => {
      const pMax = 28;
      const kI = 220;
      const rDark = 1.5;
      const pLight = (pMax * irr) / (irr + kI);
      const pStomata = pMax * (1 - dust / 100);
      const theta = 0.85;
      const sumP = pLight + pStomata;
      const disc = Math.max(0, sumP * sumP - 4 * theta * pLight * pStomata);
      const gross = sumP > 0 ? (sumP - Math.sqrt(disc)) / (2 * theta) : 0;
      return gross - rDark;
    };

    const curNet = netPhoto(dustPct, lightWm2);
    const cleanNet = netPhoto(0, lightWm2);
    const leafTempDeltaC = 3.5 * (dustPct / 100) * (lightWm2 / 1000);

    const ptsClean: Array<[number, number]> = [];
    const ptsDusty: Array<[number, number]> = [];
    for (let i = 0; i <= 30; i++) {
      const irr = (i / 30) * 1000;
      const x = 68 + (i / 30) * 470;
      ptsClean.push([x, H - 55 - Math.max(0, ((netPhoto(0, irr) + 2) / 28) * 210)]);
      ptsDusty.push([x, H - 55 - Math.max(0, ((netPhoto(dustPct, irr) + 2) / 28) * 210)]);
    }
    const curX = 68 + (Math.min(1000, lightWm2) / 1000) * 470;
    const curY = H - 55 - Math.max(0, ((curNet + 2) / 28) * 210);

    return makeChartFrame(
      'Cường độ quang hợp ròng: Lá sạch (xanh nhạt) vs Lá phủ bụi (xanh đậm)',
      ptsDusty,
      '#15803D',
      'Cường độ ánh sáng Mặt Trời (W/m²)',
      'Quang hợp ròng (umol CO2 / m² / s)',
      [
        { label: 'Quang hợp ròng hiện tại', value: curNet.toFixed(1), unit: 'umol/m²/s' },
        { label: 'So với lá sạch cùng nắng', value: cleanNet > 0 ? `${((curNet / cleanNet) * 100).toFixed(0)}` : '0', unit: '%' },
        { label: 'Độ mở khí khổng hữu hiệu', value: (100 - dustPct).toFixed(0), unit: '%' },
        { label: 'Tăng nhiệt độ lá do tắc thoát hơi', value: `+${leafTempDeltaC.toFixed(2)}`, unit: '°C' },
      ],
      curNet <= 0
        ? `Với ${dustPct}% khí khổng bị bít tắc hoặc nắng quá yếu (${lightWm2} W/m²), hô hấp tế bào vượt quang hợp (ròng ${curNet.toFixed(1)} umol/m²/s), khiến lá tiêu hao dự trữ cacbon.`
        : `Khi bụi che ${dustPct}% khí khổng dưới nắng ${lightWm2} W/m², khuếch tán CO2 giảm làm quang hợp ròng đạt ${curNet.toFixed(1)} umol/m²/s và lá nóng thêm ${leafTempDeltaC.toFixed(2)} °C.`,
      [
        { kind: 'polyline', points: ptsClean, stroke: '#86EFAC', strokeWidth: 2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 45. DNA Replication Error Accumulation & Eigen Error Catastrophe
  'sim-wi-45': (p) => {
    const lenBases = p.genomeLengthBases ?? 10000;
    const muLog10 = p.mutationRateLog10 ?? -4;
    const sigma = p.selectiveAdvantage ?? 3.0;
    if (!Number.isFinite(lenBases) || lenBases <= 0 || !Number.isFinite(muLog10) || !Number.isFinite(sigma) || sigma <= 1) {
      return outOfDomainFrame(
        'Ngưỡng thảm họa sai số Eigen trong sao chép DNA',
        'Độ dài bộ gen phải dương và lợi thế chọn lọc sigma phải lớn hơn 1.',
        [{ label: 'Độ dài gen', value: String(lenBases), unit: 'base' }],
      );
    }

    const mu = Math.pow(10, muLog10);
    const errorsPerGen = mu * lenBases;
    const fidelityQ = Math.pow(Math.max(0, 1 - mu), lenBases);
    const critErrors = Math.log(sigma);
    const masterFrac = sigma * fidelityQ > 1 ? (sigma * fidelityQ - 1) / (sigma - 1) : 0;
    const maxViableLen = Math.floor(critErrors / mu);

    const pts: Array<[number, number]> = [];
    const maxPlotU = Math.max(2.5, critErrors * 2);
    for (let i = 0; i <= 35; i++) {
      const u = (i / 35) * maxPlotU;
      const q = Math.exp(-u);
      const xMaster = sigma * q > 1 ? (sigma * q - 1) / (sigma - 1) : 0;
      pts.push([68 + (u / maxPlotU) * 470, H - 55 - xMaster * 210]);
    }
    const cliffX = 68 + (critErrors / maxPlotU) * 470;
    const curX = 68 + (Math.min(maxPlotU, errorsPerGen) / maxPlotU) * 470;
    const curY = H - 55 - masterFrac * 210;

    return makeChartFrame(
      'Tỷ lệ giữ nguyên trình tự gốc theo số đột biến mỗi lần sao chép (mu * L)',
      pts,
      '#7C3AED',
      'Số sai số trung bình mỗi thế hệ (mu * L)',
      'Tỷ lệ bản sao chuẩn giữ được',
      [
        { label: 'Số lỗi trung bình / lần sao chép', value: sciStr(errorsPerGen), unit: 'lỗi/gen' },
        { label: 'Độ trung thực sao chép Q', value: (fidelityQ * 100).toFixed(2), unit: '%' },
        { label: 'Tỷ lệ bản gốc tồn tại', value: (masterFrac * 100).toFixed(1), unit: '%' },
        { label: 'Độ dài bộ gen tối đa cho phép', value: sciStr(maxViableLen), unit: 'base' },
      ],
      masterFrac === 0
        ? `Vượt ngưỡng Eigen (mu * L = ${errorsPerGen.toFixed(2)} >= ln(${sigma}) = ${critErrors.toFixed(2)}): thảm họa sai số xảy ra, thông tin di truyền gốc tan rã hoàn toàn khỏi quần thể.`
        : `Với ${errorsPerGen.toFixed(2)} lỗi/gen (dưới ngưỡng tới hạn ${critErrors.toFixed(2)}), hệ còn giữ được ${(masterFrac * 100).toFixed(1)}% bản gốc và bộ gen tối đa bền vững là ${sciStr(maxViableLen)} base.`,
      [
        { kind: 'line', x1: cliffX, y1: 54, x2: cliffX, y2: H - 55, stroke: '#DC2626', strokeWidth: 1.5, dashed: true },
        { kind: 'text', x: cliffX + 4, y: 70, text: `Ngưỡng Eigen: ${critErrors.toFixed(2)}`, align: 'left', size: 10, color: '#DC2626' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 46. Pi Rounding Error Across Planetary / Voyager Orbits
  'sim-wi-46': (p) => {
    const mode = Math.round(p.piPrecisionMode ?? 0);
    const radiusBkm = p.orbitRadiusBillionKm ?? 4.5;
    if (!Number.isFinite(mode) || mode < 0 || mode > 4 || !Number.isFinite(radiusBkm) || radiusBkm <= 0) {
      return outOfDomainFrame(
        'Sai số làm tròn số Pi trên quy mô quỹ đạo vũ trụ',
        'Mức làm tròn từ 0 đến 4 và bán kính quỹ đạo phải dương.',
        [{ label: 'Bán kính R', value: String(radiusBkm), unit: 'tỷ km' }],
      );
    }

    // Exact |pi_approx - pi_true| constants so 15-digit IEEE-754 retains its true 2.385e-16 truncation residual
    const piOptions = [
      { label: '3.14 (2 số lẻ)', deltaPi: Math.abs(3.14 - Math.PI) },
      { label: '3.1416 (4 số lẻ)', deltaPi: Math.abs(3.1416 - Math.PI) },
      { label: '3.14159 (5 số lẻ)', deltaPi: Math.abs(3.14159 - Math.PI) },
      { label: '3.1415926536 (10 số lẻ)', deltaPi: Math.abs(3.1415926536 - Math.PI) },
      { label: '15 chữ số lẻ (chuẩn JPL)', deltaPi: 2.384626433832795e-16 },
    ];
    const selected = piOptions[mode]!;
    const radiusM = radiusBkm * 1e12;
    const exactCircKm = 2 * Math.PI * radiusBkm * 1e9;
    const circErrorM = 2 * selected.deltaPi * radiusM;
    const circErrorKm = circErrorM / 1000;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i < piOptions.length; i++) {
      const errM = 2 * piOptions[i]!.deltaPi * radiusM;
      const logErr = Math.log10(Math.max(1e-6, errM));
      const x = 95 + (i / 4) * 420;
      const y = H - 55 - Math.max(0, Math.min(210, ((logErr + 5) / 17) * 210));
      pts.push([x, y]);
    }

    const errReadable =
      circErrorM < 0.01
        ? `${(circErrorM * 1000).toFixed(2)} mm`
        : circErrorM < 1000
          ? `${circErrorM.toFixed(2)} m`
          : `${sciStr(circErrorKm)} km`;

    return makeChartFrame(
      `Sai số chu vi quỹ đạo 2 pi R theo mức làm tròn Pi (R = ${radiusBkm} tỷ km)`,
      pts,
      '#2563EB',
      'Mức độ chính xác số Pi (từ 2 tới 15 chữ số lẻ)',
      'log10(sai số chu vi tính theo mét)',
      [
        { label: 'Giá trị Pi sử dụng', value: selected.label, unit: '' },
        { label: 'Sai số tuyệt đối |delta Pi|', value: sciStr(selected.deltaPi), unit: '' },
        { label: 'Chu vi quỹ đạo đúng', value: sciStr(exactCircKm), unit: 'km' },
        { label: 'Sai số chu vi quỹ đạo', value: errReadable, unit: '' },
      ],
      `Trên quỹ đạo bán kính ${radiusBkm} tỷ km, dùng ${selected.label} gây sai số chu vi ${errReadable}. Chỉ cần 15 chữ số lẻ của Pi là sai lệch xuống tới cỡ milimet ngay cả ở rìa Hệ Mặt Trời.`,
      [{ kind: 'circle', x: pts[mode]![0], y: pts[mode]![1], r: 6, fill: '#DC2626' }],
    );
  },

  // 47. Generalized Monty Hall (N Doors from 3 to 20, Host Opens N-2 Wrong Doors)
  'sim-wi-47': (p) => {
    const nDoors = Math.round(p.doorCount ?? 3);
    const trials = Math.round(p.trials ?? 1000);
    const seed = Math.round(p.seed ?? 42);
    if (!Number.isFinite(nDoors) || nDoors < 3 || nDoors > 50 || !Number.isFinite(trials) || trials < 10) {
      return outOfDomainFrame(
        'Nghịch lý Monty Hall mở rộng với N cánh cửa',
        'Số cánh cửa N phải từ 3 đến 50 và số lượt mô phỏng >= 10.',
        [{ label: 'Số cửa N', value: String(nDoors), unit: 'cửa' }],
      );
    }

    const pStayTheory = 1 / nDoors;
    const pSwitchTheory = (nDoors - 1) / nDoors;
    const rng = createSeededRng(seed + nDoors * 131 + trials);
    let switchWins = 0;
    for (let i = 0; i < trials; i++) {
      const carDoor = Math.floor(rng() * nDoors);
      const firstPick = Math.floor(rng() * nDoors);
      if (firstPick !== carDoor) {
        // Host opens N - 2 goat doors, leaving only the car door as the switch target
        switchWins += 1;
      }
    }
    const switchSimPct = (switchWins / trials) * 100;

    const ptsSwitch: Array<[number, number]> = [];
    const ptsStay: Array<[number, number]> = [];
    for (let n = 3; n <= 20; n++) {
      const x = 68 + ((n - 3) / 17) * 470;
      ptsSwitch.push([x, H - 55 - ((n - 1) / n) * 210]);
      ptsStay.push([x, H - 55 - (1 / n) * 210]);
    }
    const curX = 68 + ((Math.min(20, nDoors) - 3) / 17) * 470;

    return makeChartFrame(
      `Monty Hall ${nDoors} cửa (mở ${nDoors - 2} cửa sai): Đổi cửa (xanh) vs Giữ nguyên (cam)`,
      ptsSwitch,
      '#16A34A',
      'Tổng số cánh cửa N (3 tới 20 cửa)',
      'Xác suất thắng (%)',
      [
        { label: 'Xác suất lý thuyết đổi cửa (N-1)/N', value: (pSwitchTheory * 100).toFixed(2), unit: '%' },
        { label: 'Xác suất lý thuyết giữ cửa 1/N', value: (pStayTheory * 100).toFixed(2), unit: '%' },
        { label: `Monte Carlo đổi cửa (${trials} lượt)`, value: switchSimPct.toFixed(1), unit: '%' },
        { label: 'Hệ số lợi thế khi đổi cửa', value: `${nDoors - 1}`, unit: 'lần' },
      ],
      `Với N = ${nDoors} cửa và người dẫn mở ${nDoors - 2} cửa dê, xác suất thắng khi giữ nguyên chỉ là ${(pStayTheory * 100).toFixed(2)}% (1/${nDoors}), còn đổi sang cửa cuối cùng thắng tới ${(pSwitchTheory * 100).toFixed(2)}% (${nDoors - 1}/${nDoors}, gấp ${nDoors - 1} lần).`,
      [
        { kind: 'polyline', points: ptsStay, stroke: '#EA580C', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: H - 55 - pSwitchTheory * 210, r: 5.5, fill: '#15803D' },
        { kind: 'circle', x: curX, y: H - 55 - pStayTheory * 210, r: 5.5, fill: '#C2410C' },
      ],
    );
  },

  // 48. Exponential Paper Folding d0 * 2^n Beyond the Moon & Material Limit
  'sim-wi-48': (p) => {
    const folds = Math.round(p.folds ?? 20);
    const d0Mm = p.thicknessMm ?? 0.1;
    if (!Number.isFinite(folds) || folds < 0 || folds > 80 || !Number.isFinite(d0Mm) || d0Mm <= 0) {
      return outOfDomainFrame(
        'Gấp đôi tờ giấy theo cấp số nhân d0 * 2^n',
        'Số lần gấp phải trong [0, 80] và độ dày ban đầu phải dương.',
        [{ label: 'Số lần gấp', value: String(folds), unit: 'lần' }],
      );
    }

    const d0M = d0Mm * 1e-3;
    const thicknessM = d0M * Math.pow(2, folds);
    const moonDistM = 384400000;
    const moonRatio = thicknessM / moonDistM;
    // Gallivan minimum single-direction paper length formula: L = (pi * d0 / 6) * (2^n + 4) * (2^n - 1)
    const minLenM = ((Math.PI * d0M) / 6) * (Math.pow(2, folds) + 4) * (Math.pow(2, folds) - 1);

    const pts: Array<[number, number]> = [];
    for (let n = 0; n <= 50; n += 2) {
      const th = d0M * Math.pow(2, n);
      const logTh = Math.log10(th);
      const y = H - 55 - Math.max(0, Math.min(210, ((logTh + 4) / 16) * 210));
      pts.push([68 + (n / 50) * 470, y]);
    }
    const moonY = H - 55 - ((Math.log10(moonDistM) + 4) / 16) * 210;
    const curX = 68 + (Math.min(50, folds) / 50) * 470;
    const curY = H - 55 - Math.max(0, Math.min(210, ((Math.log10(thicknessM) + 4) / 16) * 210));

    const thickStr =
      thicknessM < 1
        ? `${(thicknessM * 1000).toFixed(1)} mm`
        : thicknessM < 1000
          ? `${thicknessM.toFixed(1)} m`
          : `${sciStr(thicknessM / 1000)} km`;

    return makeChartFrame(
      'Độ dày gấp giấy cấp số nhân d = d0 * 2^n (thang log10 mét)',
      pts,
      '#0D9488',
      'Số lần gấp đôi n (0 tới 50 lần)',
      'log10(độ dày tính theo mét)',
      [
        { label: 'Độ dày sau khi gấp', value: thickStr, unit: '' },
        { label: 'Tỷ số so với khoảng cách Mặt Trăng', value: moonRatio >= 0.01 ? moonRatio.toFixed(2) : sciStr(moonRatio), unit: 'lần' },
        { label: 'Chiều dài giấy tối thiểu (Gallivan)', value: sciStr(minLenM), unit: 'm' },
        { label: 'Giới hạn cơ học thực tế (tờ A4)', value: folds <= 7 ? 'Trong giới hạn gấp' : 'Vượt giới hạn vật liệu', unit: '' },
      ],
      thicknessM >= moonDistM
        ? `Sau ${folds} lần gấp từ độ dày ${d0Mm} mm, chồng giấy cao ${thickStr} (${moonRatio.toFixed(2)} lần khoảng cách tới Mặt Trăng), nhưng đòi hỏi dải giấy dài ít nhất ${sciStr(minLenM)} m do ứng suất uốn.`
        : `Ở lần gấp thứ ${folds}, độ dày tăng lên ${thickStr}. Với tờ A4 thông thường, lực uốn nén ở nếp gấp chặn đứng khả năng gấp thực tế quanh 7 đến 8 lần.`,
      [
        { kind: 'line', x1: 68, y1: moonY, x2: 538, y2: moonY, stroke: '#2563EB', strokeWidth: 1.4, dashed: true },
        { kind: 'text', x: 535, y: moonY - 5, text: 'Mặt Trăng (384.400 km)', align: 'right', size: 10, color: '#2563EB' },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' },
      ],
    );
  },

  // 49. Darcy-Weisbach Friction Loss When Reducing Pipe Diameter (deltaP ~ 1/D^5)
  'sim-wi-49': (p) => {
    const diamCm = p.diameterCm ?? 20;
    const flowLps = p.flowLps ?? 50;
    const lenKm = p.lengthKm ?? 1.0;
    if (!Number.isFinite(diamCm) || diamCm <= 0 || !Number.isFinite(flowLps) || flowLps < 0 || !Number.isFinite(lenKm) || lenKm < 0) {
      return outOfDomainFrame(
        'Tổn thất ma sát đường ống Darcy-Weisbach theo đường kính D',
        'Đường kính ống phải dương; lưu lượng và chiều dài phải không âm.',
        [{ label: 'Đường kính D', value: String(diamCm), unit: 'cm' }],
      );
    }

    const fDarcy = 0.02;
    const rho = 1000;
    const diamM = diamCm / 100;
    const qM3s = flowLps / 1000;
    const lenM = lenKm * 1000;
    const velMs = (4 * qM3s) / (Math.PI * diamM * diamM);
    const deltaPPa = (8 * fDarcy * rho * lenM * qM3s * qM3s) / (Math.PI * Math.PI * Math.pow(diamM, 5));
    const deltaPKpa = deltaPPa / 1000;
    const headLossM = deltaPPa / (rho * 9.81);
    const pumpPowerKw = (deltaPPa * qM3s) / 1000;

    const pts: Array<[number, number]> = [];
    const refKpa = ((8 * fDarcy * rho * lenM * qM3s * qM3s) / (Math.PI * Math.PI * Math.pow(0.2, 5))) / 1000;
    const scaleTopKpa = Math.max(500, refKpa * 8);
    for (let i = 0; i <= 30; i++) {
      const dCm = 8 + (i / 30) * 52;
      const dM = dCm / 100;
      const dpKpa = ((8 * fDarcy * rho * lenM * qM3s * qM3s) / (Math.PI * Math.PI * Math.pow(dM, 5))) / 1000;
      pts.push([68 + ((dCm - 8) / 52) * 470, H - 55 - Math.min(210, (dpKpa / scaleTopKpa) * 210)]);
    }
    const curX = 68 + (Math.max(0, Math.min(52, diamCm - 8)) / 52) * 470;
    const curY = H - 55 - Math.min(210, (deltaPKpa / scaleTopKpa) * 210);

    return makeChartFrame(
      'Tổn thất áp suất Darcy-Weisbach tỷ lệ nghịch D^5 tại cùng lưu lượng',
      pts,
      '#0369A1',
      'Đường kính trong đường ống D (cm)',
      'Tổn thất áp suất delta P (kPa)',
      [
        { label: 'Tổn thất áp suất delta P', value: deltaPKpa >= 1000 ? sciStr(deltaPKpa) : deltaPKpa.toFixed(1), unit: 'kPa' },
        { label: 'Tổn thất cột áp thủy lực', value: headLossM.toFixed(1), unit: 'm nước' },
        { label: 'Vận tốc dòng chảy', value: velMs.toFixed(2), unit: 'm/s' },
        { label: 'Công suất bơm bù ma sát', value: pumpPowerKw.toFixed(2), unit: 'kW' },
      ],
      `Ở đường kính ${diamCm} cm với lưu lượng ${flowLps} lít/s trên ${lenKm} km ống, tổn thất ma sát là ${deltaPKpa.toFixed(1)} kPa (công suất bơm ${pumpPowerKw.toFixed(2)} kW). Vì delta P tỷ lệ 1/D^5, giảm một nửa đường kính làm ma sát tăng vọt gấp 32 lần.`,
      [{ kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#DC2626' }],
    );
  },

  // 50. Induced Demand & Urban Highway Lane Expansion Paradox
  'sim-wi-50': (p) => {
    const lanes = Math.round(p.lanesPerDir ?? 3);
    const elasticity = p.elasticity ?? 0.8;
    const baseDemandK = p.baseDemandK ?? 6;
    if (!Number.isFinite(lanes) || lanes < 1 || lanes > 20 || !Number.isFinite(elasticity) || elasticity < 0 || elasticity > 1.5 || !Number.isFinite(baseDemandK) || baseDemandK <= 0) {
      return outOfDomainFrame(
        'Cầu cảm ứng và nghịch lý mở rộng làn đường đô thị',
        'Số làn phải từ 1 đến 20, độ co giãn từ 0 đến 1.5 và nhu cầu gốc dương.',
        [{ label: 'Số làn mỗi chiều', value: String(lanes), unit: 'làn' }],
      );
    }

    const capPerLane = 1800;
    const tFreeMin = 20;
    const baseLanes = 2;
    const computeTravel = (nLanes: number, eps: number) => {
      const cap = nLanes * capPerLane;
      const demand = baseDemandK * 1000 * Math.pow(nLanes / baseLanes, eps);
      const vc = demand / cap;
      const travelMin = tFreeMin * (1 + 0.15 * Math.pow(vc, 4));
      return { cap, demand, vc, travelMin };
    };

    const induced = computeTravel(lanes, elasticity);
    const fixed = computeTravel(lanes, 0);

    const ptsInduced: Array<[number, number]> = [];
    const ptsFixed: Array<[number, number]> = [];
    for (let n = 2; n <= 8; n++) {
      const x = 68 + ((n - 2) / 6) * 470;
      const ind = computeTravel(n, elasticity);
      const fix = computeTravel(n, 0);
      ptsInduced.push([x, H - 55 - Math.min(210, ((ind.travelMin - 15) / 65) * 210)]);
      ptsFixed.push([x, H - 55 - Math.min(210, ((fix.travelMin - 15) / 65) * 210)]);
    }
    const curX = 68 + ((Math.max(2, Math.min(8, lanes)) - 2) / 6) * 470;
    const curY = H - 55 - Math.min(210, ((induced.travelMin - 15) / 65) * 210);

    return makeChartFrame(
      'Thời gian di chuyển: Cầu cảm ứng thực tế (đỏ) vs Giả định cầu cố định (xanh)',
      ptsInduced,
      '#DC2626',
      'Số làn xe mỗi chiều (từ 2 tới 8 làn)',
      'Thời gian đi qua tuyến 20 km (phút)',
      [
        { label: 'Lưu lượng xe phát sinh mới', value: Math.round(induced.demand - fixed.demand).toLocaleString('vi-VN'), unit: 'xe/giờ' },
        { label: 'Tỷ số nghẽn V/C (cầu cảm ứng)', value: induced.vc.toFixed(2), unit: '' },
        { label: 'Thời gian đi lại (cầu cảm ứng)', value: induced.travelMin.toFixed(1), unit: 'phút' },
        { label: 'Thời gian đi lại (nếu cầu cố định)', value: fixed.travelMin.toFixed(1), unit: 'phút' },
      ],
      elasticity >= 0.7
        ? `Khi mở lên ${lanes} làn với độ co giãn cầu cảm ứng ${elasticity.toFixed(2)}, đường rộng kéo thêm ${Math.round(induced.demand - fixed.demand).toLocaleString('vi-VN')} xe/giờ gia nhập tuyến, giữ thời gian di chuyển ở mức ${induced.travelMin.toFixed(1)} phút thay vì giảm về ${fixed.travelMin.toFixed(1)} phút như kỳ vọng tĩnh.`
        : `Ở mức độ co giãn thấp (${elasticity.toFixed(2)}), lượng xe phát sinh thêm ít hơn nên mở ${lanes} làn giúp giảm thời gian di chuyển xuống còn ${induced.travelMin.toFixed(1)} phút.`,
      [
        { kind: 'polyline', points: ptsFixed, stroke: '#2563EB', strokeWidth: 2.2 },
        { kind: 'circle', x: curX, y: curY, r: 5.5, fill: '#991B1B' },
      ],
    );
  },
};
