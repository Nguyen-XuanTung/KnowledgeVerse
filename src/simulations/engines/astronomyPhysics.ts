import { rk4Step } from '../core/mathCore.ts';
import type { SimComputeFn, SimShape } from '../types.ts';

const W = 600;
const H = 360;

export const astronomyPhysicsEngines: Record<string, SimComputeFn> = {
  // 1. Solar System & Orbits (Keplerian)
  'sim-01': (p, t) => {
    const a = p.semiMajorAu ?? 1.0;
    const e = Math.min(0.75, Math.max(0, p.eccentricity ?? 0.2));
    const periodYr = Math.pow(a, 1.5);
    const meanAnomaly = (t * 0.8) / periodYr;
    let E = meanAnomaly;
    for (let i = 0; i < 5; i++) E = meanAnomaly + e * Math.sin(E);
    const scale = 85;
    const cx = W / 2;
    const cy = H / 2;
    const xFocus = cx - a * e * scale * 0.5;
    const px = cx + a * (Math.cos(E) - e) * scale * 0.5 - a * e * scale * 0.2;
    const py = cy + a * Math.sqrt(1 - e * e) * Math.sin(E) * scale * 0.5;
    const rAu = a * (1 - e * Math.cos(E));
    const speedKms = 29.78 * Math.sqrt(2 / rAu - 1 / a);

    const orbitPts: Array<[number, number]> = [];
    for (let k = 0; k <= 64; k++) {
      const ang = (k / 64) * Math.PI * 2;
      orbitPts.push([
        cx + a * (Math.cos(ang) - e) * scale * 0.5 - a * e * scale * 0.2,
        cy + a * Math.sqrt(1 - e * e) * Math.sin(ang) * scale * 0.5,
      ]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'polyline', points: orbitPts, stroke: '#60A5FA', strokeWidth: 1.5 },
        { kind: 'circle', x: xFocus, y: cy, r: 16, fill: '#F59E0B', label: 'Sao trung tâm' },
        { kind: 'line', x1: xFocus, y1: cy, x2: px, y2: py, stroke: '#94A3B8', dashed: true },
        { kind: 'circle', x: px, y: py, r: 8, fill: '#1D4ED8', label: 'Hành tinh' },
      ],
      readouts: [
        { label: 'Chu kỳ quỹ đạo T', value: periodYr.toFixed(2), unit: 'năm' },
        { label: 'Khoảng cách r', value: rAu.toFixed(3), unit: 'AU' },
        { label: 'Tốc độ tức thời v', value: speedKms.toFixed(2), unit: 'km/s' },
      ],
      interpretation: 'Hành tinh chuyển động nhanh hơn khi ở điểm cận nhật và chậm lại ở điểm viễn nhật theo định luật II Kepler.',
    };
  },

  // 2. N-Body Gravitational Simulation (3-body RK4)
  'sim-02': (p, t) => {
    const m1 = p.massRatio ?? 1.0;
    const speed = p.initialSpeed ?? 1.0;
    let s1 = [-65, 0, 0, -0.75 * speed, 65, 0, 0, 0.75 * speed];
    const G = 4500 * m1;
    const dt = 0.08;
    const steps = Math.min(260, Math.floor((t % 14) * 18) + 1);
    const trail1: Array<[number, number]> = [];
    const trail2: Array<[number, number]> = [];

    for (let i = 0; i < steps; i++) {
      s1 = rk4Step(s1, dt, (s) => {
        const dx = s[4]! - s[0]!;
        const dy = s[5]! - s[1]!;
        const r2 = Math.max(400, dx * dx + dy * dy);
        const r3 = r2 * Math.sqrt(r2);
        const ax1 = (G * dx) / r3;
        const ay1 = (G * dy) / r3;
        return [s[2]!, s[3]!, ax1, ay1, s[6]!, s[7]!, -ax1 / m1, -ay1 / m1];
      });
      if (i % 2 === 0) {
        trail1.push([W / 2 + s1[0]!, H / 2 + s1[1]!]);
        trail2.push([W / 2 + s1[4]!, H / 2 + s1[5]!]);
      }
    }

    const shapes: SimShape[] = [];
    if (trail1.length > 1) shapes.push({ kind: 'polyline', points: trail1, stroke: '#3B82F6', strokeWidth: 1.5 });
    if (trail2.length > 1) shapes.push({ kind: 'polyline', points: trail2, stroke: '#F59E0B', strokeWidth: 1.5 });
    shapes.push(
      { kind: 'circle', x: W / 2 + s1[0]!, y: H / 2 + s1[1]!, r: 10, fill: '#2563EB', label: 'Vật 1' },
      { kind: 'circle', x: W / 2 + s1[4]!, y: H / 2 + s1[5]!, r: 7 + m1 * 3, fill: '#D97706', label: 'Vật 2' },
    );

    const sep = Math.hypot(s1[4]! - s1[0]!, s1[5]! - s1[1]!);
    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Khoảng cách tức thời', value: sep.toFixed(1), unit: 'đơn vị' },
        { label: 'Bước tích phân RK4', value: String(steps), unit: 'bước' },
      ],
      interpretation: 'Khi thay đổi vận tốc ban đầu hoặc tỷ lệ khối lượng, quỹ đạo chuyển từ elip ổn định sang xoắn hoặc thoát ly.',
    };
  },

  // 3. Moon Phases
  'sim-03': (p, t) => {
    const day = ((p.lunarDay ?? 7) + t * 0.4) % 29.53;
    const angle = (day / 29.53) * Math.PI * 2;
    const illum = ((1 - Math.cos(angle)) / 2) * 100;
    const mx = W / 2 + Math.cos(angle) * 105;
    const my = H / 2 - Math.sin(angle) * 105;
    const phaseName =
      day < 2 || day > 27.5
        ? 'Trăng non'
        : day < 6.5
          ? 'Trăng lưỡi liềm đầu tháng'
          : day < 8.5
            ? 'Trăng bán nguyệt đầu tháng'
            : day < 13.5
              ? 'Trăng khuyết đầu tháng'
              : day < 16
                ? 'Trăng tròn'
                : 'Trăng khuyết cuối tháng';

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'text', x: 55, y: 40, text: 'Tia sáng Mặt Trời →', color: '#F59E0B', size: 13 },
        { kind: 'line', x1: 20, y1: 110, x2: 110, y2: 110, stroke: '#F59E0B', strokeWidth: 2 },
        { kind: 'line', x1: 20, y1: 180, x2: 110, y2: 180, stroke: '#F59E0B', strokeWidth: 2 },
        { kind: 'line', x1: 20, y1: 250, x2: 110, y2: 250, stroke: '#F59E0B', strokeWidth: 2 },
        { kind: 'circle', x: W / 2, y: H / 2, r: 105, stroke: '#64748B', strokeWidth: 1 },
        { kind: 'circle', x: W / 2, y: H / 2, r: 24, fill: '#1D4ED8', label: 'Trái Đất' },
        { kind: 'circle', x: mx, y: my, r: 13, fill: '#E2E8F0', stroke: '#475569', label: 'Mặt Trăng' },
      ],
      readouts: [
        { label: 'Ngày âm lịch chu kỳ', value: day.toFixed(1), unit: '/ 29.5 ngày' },
        { label: 'Phần được chiếu sáng', value: illum.toFixed(0), unit: '%' },
        { label: 'Pha quan sát', value: phaseName },
      ],
      interpretation: 'Pha Mặt Trăng không do bóng Trái Đất che mà do góc nhìn từ Trái Đất tới nửa Mặt Trăng đang hướng về Mặt Trời.',
    };
  },

  // 4. Solar & Lunar Eclipse
  'sim-04': (p) => {
    const tiltDeg = p.orbitTiltDeg ?? 0;
    const mode = Math.round(p.eclipseMode ?? 0); // 0 solar, 1 lunar
    const yOffset = Math.sin((tiltDeg * Math.PI) / 180) * 65;
    const aligned = Math.abs(tiltDeg) <= 1.5;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'circle', x: 70, y: H / 2, r: 34, fill: '#F59E0B', label: 'Mặt Trời' },
        ...(mode === 0
          ? [
              { kind: 'circle' as const, x: 290, y: H / 2 + yOffset, r: 14, fill: '#CBD5E1', label: 'Mặt Trăng' },
              { kind: 'circle' as const, x: 470, y: H / 2, r: 30, fill: '#2563EB', label: 'Trái Đất' },
              { kind: 'line' as const, x1: 70, y1: H / 2 - 34, x2: 290, y2: H / 2 + yOffset - 14, stroke: '#F59E0B', dashed: true },
              { kind: 'line' as const, x1: 70, y1: H / 2 + 34, x2: 290, y2: H / 2 + yOffset + 14, stroke: '#F59E0B', dashed: true },
            ]
          : [
              { kind: 'circle' as const, x: 310, y: H / 2, r: 30, fill: '#2563EB', label: 'Trái Đất' },
              { kind: 'circle' as const, x: 490, y: H / 2 + yOffset, r: 14, fill: aligned ? '#B91C1C' : '#CBD5E1', label: 'Mặt Trăng' },
              { kind: 'line' as const, x1: 310, y1: H / 2 - 30, x2: 530, y2: H / 2 - 12, stroke: '#64748B', dashed: true },
              { kind: 'line' as const, x1: 310, y1: H / 2 + 30, x2: 530, y2: H / 2 + 12, stroke: '#64748B', dashed: true },
            ]),
      ],
      readouts: [
        { label: 'Chế độ', value: mode === 0 ? 'Nhật thực' : 'Nguyệt thực' },
        { label: 'Độ lệch mặt phẳng quỹ đạo', value: tiltDeg.toFixed(1), unit: 'độ' },
        { label: 'Trạng thái', value: aligned ? 'Xảy ra thực toàn phần/một phần' : 'Không thẳng hàng, không xảy ra thực' },
      ],
      interpretation: 'Quỹ đạo Mặt Trăng nghiêng khoảng 5.1 độ so với hoàng đạo nên không phải tháng nào cũng có nhật thực hay nguyệt thực.',
    };
  },

  // 5. Seasons on Earth
  'sim-05': (p) => {
    const tilt = p.axialTiltDeg ?? 23.4;
    const dayOfYear = p.dayOfYear ?? 172; // June solstice ~172
    const seasonAngle = ((dayOfYear - 80) / 365) * Math.PI * 2;
    const sunDeclination = tilt * Math.sin(seasonAngle);
    const lat = p.latitudeDeg ?? 21; // Hanoi ~21N
    const noonAltitude = 90 - Math.abs(lat - sunDeclination);
    const insolationRatio = Math.max(0.05, Math.sin((noonAltitude * Math.PI) / 180));

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'circle', x: 110, y: H / 2, r: 32, fill: '#F59E0B', label: 'Mặt Trời' },
        { kind: 'line', x1: 145, y1: H / 2, x2: 370, y2: H / 2, stroke: '#F59E0B', strokeWidth: 2 },
        { kind: 'circle', x: 420, y: H / 2, r: 58, fill: '#1D4ED8', stroke: '#93C5FD', label: 'Trái Đất' },
        {
          kind: 'line',
          x1: 420 - Math.sin((tilt * Math.PI) / 180) * 78,
          y1: H / 2 - Math.cos((tilt * Math.PI) / 180) * 78,
          x2: 420 + Math.sin((tilt * Math.PI) / 180) * 78,
          y2: H / 2 + Math.cos((tilt * Math.PI) / 180) * 78,
          stroke: '#EF4444',
          strokeWidth: 2.5,
        },
        { kind: 'text', x: 420, y: 46, text: `Độ nghiêng trục: ${tilt.toFixed(1)}°`, align: 'center', size: 13 },
      ],
      readouts: [
        { label: 'Góc cao Mặt Trời lúc trưa', value: noonAltitude.toFixed(1), unit: 'độ' },
        { label: 'Cường độ bức xạ tương đối', value: (insolationRatio * 100).toFixed(0), unit: '%' },
        { label: 'Xích vĩ Mặt Trời', value: sunDeclination.toFixed(1), unit: 'độ' },
      ],
      interpretation: 'Mùa sinh ra do trục quay Trái Đất nghiêng khoảng 23.4 độ làm thay đổi góc chiếu và độ dài ban ngày, không phải do khoảng cách tới Mặt Trời.',
    };
  },

  // 6. Special Relativity Time Dilation
  'sim-06': (p, t) => {
    const beta = Math.min(0.995, Math.max(0, p.velocityFractionC ?? 0.6));
    const gamma = 1 / Math.sqrt(1 - beta * beta);
    const earthSec = (t % 20) + 1;
    const shipSec = earthSec / gamma;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 40, y: 70, w: 230, h: 190, fill: '#EFF6FF', stroke: '#1D4ED8', label: 'Đồng hồ Trái Đất' },
        { kind: 'text', x: 155, y: 170, text: `${earthSec.toFixed(2)} s`, align: 'center', size: 28, color: '#1D4ED8' },
        { kind: 'rect', x: 330, y: 70, w: 230, h: 190, fill: '#F0FDF4', stroke: '#15803D', label: 'Đồng hồ trên tàu' },
        { kind: 'text', x: 445, y: 170, text: `${shipSec.toFixed(2)} s`, align: 'center', size: 28, color: '#15803D' },
        { kind: 'text', x: W / 2, y: 310, text: `Hệ số Lorentz gamma = ${gamma.toFixed(3)}`, align: 'center', size: 15 },
      ],
      readouts: [
        { label: 'Vận tốc v / c', value: beta.toFixed(3), unit: 'c' },
        { label: 'Hệ số Lorentz γ', value: gamma.toFixed(4) },
        { label: 'Thời gian tàu / Trái Đất', value: `${shipSec.toFixed(2)} / ${earthSec.toFixed(2)}`, unit: 's' },
      ],
      interpretation: 'Ở tốc độ thường nhật (v << c), γ gần như bằng 1. Khi v tiến gần c, đồng hồ trên tàu chạy chậm đi đáng kể so với người quan sát đứng yên.',
    };
  },

  // 7. Doppler Effect
  'sim-07': (p, t) => {
    const vs = Math.min(1.3, Math.max(0, p.sourceSpeedMach ?? 0.45));
    const cWave = 45;
    const vPx = vs * cWave;
    const xSrc = 120 + ((t * vPx) % 340);
    const shapes: SimShape[] = [];
    for (let k = 1; k <= 6; k++) {
      const age = k * 0.65;
      const emitX = xSrc - age * vPx;
      const r = age * cWave;
      shapes.push({ kind: 'circle', x: emitX, y: H / 2, r, stroke: '#3B82F6', strokeWidth: 1.5 });
    }
    shapes.push({ kind: 'circle', x: xSrc, y: H / 2, r: 8, fill: '#DC2626', label: 'Nguồn sóng' });
    const fAhead = vs < 0.99 ? 1 / (1 - vs) : Infinity;
    const fBehind = 1 / (1 + vs);

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số Mach (v / c_sóng)', value: vs.toFixed(2) },
        { label: 'Tần số phía trước f / f0', value: Number.isFinite(fAhead) ? fAhead.toFixed(2) : 'Sóng xung kích' },
        { label: 'Tần số phía sau f / f0', value: fBehind.toFixed(2) },
      ],
      interpretation: 'Các mặt sóng phía trước nguồn chuyển động bị nén lại làm tăng tần số (cao hơn), còn phía sau giãn ra làm giảm tần số.',
    };
  },

  // 8. Projectile Motion
  'sim-08': (p) => {
    const v0 = p.speed ?? 35;
    const angleDeg = p.angleDeg ?? 45;
    const kDrag = p.drag ?? 0.0;
    const g = 9.81;
    const rad = (angleDeg * Math.PI) / 180;
    let x = 0;
    let y = 0;
    let vx = v0 * Math.cos(rad);
    let vy = v0 * Math.sin(rad);
    const dt = 0.04;
    const pts: Array<[number, number]> = [[40, H - 40]];
    let maxH = 0;
    for (let i = 0; i < 400; i++) {
      const speed = Math.hypot(vx, vy);
      vx -= kDrag * speed * vx * dt;
      vy -= (g + kDrag * speed * vy) * dt;
      x += vx * dt;
      y += vy * dt;
      if (y > maxH) maxH = y;
      if (y < 0) break;
      pts.push([40 + x * 3.8, H - 40 - y * 3.8]);
    }
    const idealRange = (v0 * v0 * Math.sin(2 * rad)) / g;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 20, y1: H - 40, x2: W - 20, y2: H - 40, stroke: '#475569', strokeWidth: 2 },
        { kind: 'polyline', points: pts, stroke: '#1D4ED8', strokeWidth: 2.5 },
        { kind: 'circle', x: pts[pts.length - 1]![0], y: pts[pts.length - 1]![1], r: 6, fill: '#DC2626' },
      ],
      readouts: [
        { label: 'Tầm xa thực tế', value: x.toFixed(1), unit: 'm' },
        { label: 'Độ cao cực đại', value: maxH.toFixed(1), unit: 'm' },
        { label: 'Tầm xa chân không lý thuyết', value: idealRange.toFixed(1), unit: 'm' },
      ],
      interpretation: 'Không có lực cản không khí, góc 45 độ cho tầm xa lớn nhất. Khi có lực cản không khí, góc tối ưu dịch xuống dưới 45 độ.',
    };
  },

  // 9. Simple Pendulum (Exact Nonlinear ODE via RK4 vs Small-Angle)
  'sim-09': (p, t) => {
    const L = p.lengthM ?? 1.5;
    const theta0Deg = p.theta0Deg ?? 25;
    const g = p.gravity ?? 9.81;
    const theta0 = (theta0Deg * Math.PI) / 180;
    const smallAnglePeriod = 2 * Math.PI * Math.sqrt(L / g);

    // Exact period via Arithmetic-Geometric Mean (AGM) of (1, cos(theta0/2))
    let a = 1;
    let b = Math.cos(theta0 / 2);
    for (let i = 0; i < 6; i++) {
      const nextA = 0.5 * (a + b);
      const nextB = Math.sqrt(a * b);
      a = nextA;
      b = nextB;
    }
    const exactPeriod = smallAnglePeriod / Math.max(1e-6, a);

    // Keep phase integration bounded to 2 periods so frame runtime stays well under 0.1 ms
    const cycleSpan = 2 * exactPeriod;
    const tMod = ((t % cycleSpan) + cycleSpan) % cycleSpan;
    const subSteps = Math.max(1, Math.ceil(tMod / 0.01));
    const dt = tMod / subSteps;
    let state = [theta0, 0];
    for (let s = 0; s < subSteps; s++) {
      state = rk4Step(state, dt, ([th, om]) => [om ?? 0, -(g / L) * Math.sin(th ?? 0)]);
    }
    const theta = state[0] ?? theta0;
    const omegaSmall = Math.sqrt(g / L);
    const thetaSmall = theta0 * Math.cos(omegaSmall * tMod);
    const phaseDiffDeg = (Math.abs(theta - thetaSmall) * 180) / Math.PI;

    const pivotX = W / 2;
    const pivotY = 48;
    const pxLen = 120 + L * 45;
    const bx = pivotX + Math.sin(theta) * pxLen;
    const by = pivotY + Math.cos(theta) * pxLen;
    const sbx = pivotX + Math.sin(thetaSmall) * pxLen;
    const sby = pivotY + Math.cos(thetaSmall) * pxLen;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: pivotX - 60, y1: pivotY, x2: pivotX + 60, y2: pivotY, stroke: '#475569', strokeWidth: 3 },
        { kind: 'line', x1: pivotX, y1: pivotY, x2: pivotX, y2: pivotY + pxLen + 20, stroke: '#CBD5E1', dashed: true },
        { kind: 'line', x1: pivotX, y1: pivotY, x2: sbx, y2: sby, stroke: '#94A3B8', strokeWidth: 1.5, dashed: true },
        { kind: 'circle', x: sbx, y: sby, r: 12, fill: 'none', stroke: '#94A3B8', strokeWidth: 1.5, label: 'Góc nhỏ' },
        { kind: 'line', x1: pivotX, y1: pivotY, x2: bx, y2: by, stroke: '#1E293B', strokeWidth: 2 },
        { kind: 'circle', x: bx, y: by, r: 16, fill: '#1D4ED8', label: 'RK4 phi tuyến' },
      ],
      readouts: [
        { label: 'Chu kỳ góc nhỏ T0', value: smallAnglePeriod.toFixed(3), unit: 's' },
        { label: 'Chu kỳ phi tuyến chính xác (AGM)', value: exactPeriod.toFixed(3), unit: 's' },
        { label: 'Góc RK4 hiện tại', value: ((theta * 180) / Math.PI).toFixed(1), unit: 'độ' },
        { label: 'Độ lệch pha góc nhỏ vs RK4', value: phaseDiffDeg.toFixed(2), unit: 'độ' },
      ],
      interpretation: 'Công thức chu kỳ góc nhỏ bỏ qua thành phần phi tuyến sin(θ); tích phân RK4 nghiệm đúng cho thấy khi biên độ góc lớn, con lắc thực trễ pha dần so với mô hình tuyến tính.',
    };
  },

  // 10. 1D Collision & Momentum Conservation
  'sim-10': (p) => {
    const m1 = p.m1 ?? 2;
    const v1 = p.v1 ?? 4;
    const m2 = p.m2 ?? 4;
    const v2 = p.v2 ?? -1;
    const e = p.restitution ?? 1.0; // 1 elastic, 0 inelastic
    const v1After = (m1 * v1 + m2 * v2 + m2 * e * (v2 - v1)) / (m1 + m2);
    const v2After = (m1 * v1 + m2 * v2 + m1 * e * (v1 - v2)) / (m1 + m2);
    const pBefore = m1 * v1 + m2 * v2;
    const pAfter = m1 * v1After + m2 * v2After;
    const keBefore = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
    const keAfter = 0.5 * m1 * v1After * v1After + 0.5 * m2 * v2After * v2After;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'text', x: 40, y: 55, text: 'Trước va chạm', size: 13 },
        { kind: 'rect', x: 140, y: 75, w: 42 + m1 * 6, h: 42 + m1 * 6, fill: '#2563EB', label: `m1=${m1}kg` },
        { kind: 'rect', x: 380, y: 75, w: 42 + m2 * 6, h: 42 + m2 * 6, fill: '#D97706', label: `m2=${m2}kg` },
        { kind: 'text', x: 40, y: 205, text: 'Sau va chạm', size: 13 },
        { kind: 'rect', x: 140 + v1After * 14, y: 225, w: 42 + m1 * 6, h: 42 + m1 * 6, fill: '#1D4ED8', label: `v1'=${v1After.toFixed(2)}` },
        { kind: 'rect', x: 380 + v2After * 14, y: 225, w: 42 + m2 * 6, h: 42 + m2 * 6, fill: '#B45309', label: `v2'=${v2After.toFixed(2)}` },
      ],
      readouts: [
        { label: 'Tổng động lượng trước / sau', value: `${pBefore.toFixed(2)} / ${pAfter.toFixed(2)}`, unit: 'kg·m/s' },
        { label: 'Động năng trước / sau', value: `${keBefore.toFixed(2)} / ${keAfter.toFixed(2)}`, unit: 'J' },
        { label: 'Vận tốc sau v1\' | v2\'', value: `${v1After.toFixed(2)} | ${v2After.toFixed(2)}`, unit: 'm/s' },
      ],
      interpretation: 'Trong hệ cô lập, tổng động lượng luôn bảo toàn bất kể va chạm đàn hồi hay mềm, còn động năng chỉ bảo toàn khi e = 1.',
    };
  },

  // 11. Double-Slit Wave Interference
  'sim-11': (p) => {
    const lambdaNm = p.wavelengthNm ?? 550;
    const slitDistMm = p.slitSeparationMm ?? 0.25;
    const screenM = p.screenDistanceM ?? 1.5;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 120; i++) {
      const yMm = -15 + (i / 120) * 30;
      const sinTheta = (yMm * 1e-3) / screenM;
      const phase = (Math.PI * (slitDistMm * 1e-3) * sinTheta) / (lambdaNm * 1e-9);
      const intensity = Math.pow(Math.cos(phase), 2);
      pts.push([60 + i * 4, H - 50 - intensity * 210]);
    }
    const fringeWidthMm = ((lambdaNm * 1e-9 * screenM) / (slitDistMm * 1e-3)) * 1e3;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#64748B' },
        { kind: 'polyline', points: pts, stroke: '#2563EB', strokeWidth: 2.2 },
        { kind: 'text', x: W / 2, y: 38, text: 'Phân bố cường độ vân giao thoa trên màn hứng', align: 'center', size: 13 },
      ],
      readouts: [
        { label: 'Khoảng vân i', value: fringeWidthMm.toFixed(2), unit: 'mm' },
        { label: 'Bước sóng λ', value: String(lambdaNm), unit: 'nm' },
      ],
      interpretation: 'Bước sóng càng dài hoặc khoảng cách hai khe càng hẹp thì khoảng vân giao thoa trên màn càng rộng.',
    };
  },

  // 12. Light Refraction (Snell's Law)
  'sim-12': (p) => {
    const n1 = p.n1 ?? 1.0;
    const n2 = p.n2 ?? 1.5;
    const theta1Deg = p.incidenceDeg ?? 35;
    const sinTheta2 = (n1 / n2) * Math.sin((theta1Deg * Math.PI) / 180);
    const totalInternal = Math.abs(sinTheta2) > 1;
    const theta2Deg = totalInternal ? 90 : (Math.asin(sinTheta2) * 180) / Math.PI;
    const cx = W / 2;
    const cy = H / 2;
    const r1 = (theta1Deg * Math.PI) / 180;
    const r2 = (theta2Deg * Math.PI) / 180;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 20, y: cy, w: W - 40, h: cy - 20, fill: '#EFF6FF' },
        { kind: 'line', x1: 20, y1: cy, x2: W - 20, y2: cy, stroke: '#1E293B', strokeWidth: 2 },
        { kind: 'line', x1: cx, y1: 30, x2: cx, y2: H - 30, stroke: '#94A3B8', dashed: true },
        { kind: 'line', x1: cx - Math.sin(r1) * 130, y1: cy - Math.cos(r1) * 130, x2: cx, y2: cy, stroke: '#DC2626', strokeWidth: 2.5 },
        totalInternal
          ? { kind: 'line', x1: cx, y1: cy, x2: cx + Math.sin(r1) * 130, y2: cy - Math.cos(r1) * 130, stroke: '#DC2626', strokeWidth: 2.5 }
          : { kind: 'line', x1: cx, y1: cy, x2: cx + Math.sin(r2) * 130, y2: cy + Math.cos(r2) * 130, stroke: '#1D4ED8', strokeWidth: 2.5 },
      ],
      readouts: [
        { label: 'Góc tới θ1', value: theta1Deg.toFixed(1), unit: 'độ' },
        { label: 'Góc khúc xạ θ2', value: totalInternal ? 'Phản xạ toàn phần' : theta2Deg.toFixed(1), unit: totalInternal ? '' : 'độ' },
      ],
      interpretation: 'Khi ánh sáng đi từ môi trường chiết suất lớn sang nhỏ vượt quá góc giới hạn, toàn bộ tia sáng bị phản xạ trở lại.',
    };
  },

  // 13. Sky Color & Rayleigh Scattering (Kasten-Young Air Mass & Spectral Transmittance)
  'sim-13': (p) => {
    const sunElevDeg = Math.min(90, Math.max(1, p.sunElevationDeg ?? 55));
    const elRad = (sunElevDeg * Math.PI) / 180;
    // Kasten & Young (1989) optical air mass formula accurate down to low horizon angles
    const airMass = 1 / (Math.sin(elRad) + 0.50572 * Math.pow(sunElevDeg + 6.07995, -1.6364));
    const tau550 = 0.098;
    const t450 = Math.exp(-tau550 * Math.pow(550 / 450, 4) * airMass);
    const t550 = Math.exp(-tau550 * airMass);
    const t650 = Math.exp(-tau550 * Math.pow(550 / 650, 4) * airMass);
    const scatterRatioBlueToRed = Math.pow(650 / 450, 4);

    const skyR = Math.round(52 + (1 - t450) * 188);
    const skyG = Math.round(120 + t550 * 65);
    const skyB = Math.round(80 + t450 * 168);
    const skyColor = `rgb(${Math.min(255, skyR)}, ${Math.min(255, skyG)}, ${Math.min(255, skyB)})`;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 30, y: 30, w: W - 60, h: 220, fill: skyColor, stroke: '#CBD5E1', label: 'Màu bầu trời cảm nhận' },
        { kind: 'circle', x: 110 + (90 - sunElevDeg) * 3.2, y: 210 - sunElevDeg * 1.7, r: 22, fill: t650 > t450 * 1.6 ? '#EA580C' : '#FBBF24', label: 'Mặt Trời' },
        { kind: 'rect', x: 30, y: 250, w: W - 60, h: 70, fill: '#334155', label: 'Đường chân trời' },
      ],
      readouts: [
        { label: 'Độ dài đường truyền (Air Mass Kasten-Young)', value: airMass.toFixed(2), unit: 'x' },
        { label: 'Truyền thẳng 450nm (lam)', value: (t450 * 100).toFixed(1), unit: '%' },
        { label: 'Truyền thẳng 550nm (lục)', value: (t550 * 100).toFixed(1), unit: '%' },
        { label: 'Truyền thẳng 650nm (đỏ)', value: (t650 * 100).toFixed(1), unit: '%' },
        { label: 'Tỷ lệ tán xạ 450nm / 650nm', value: scatterRatioBlueToRed.toFixed(2), unit: 'lần' },
      ],
      interpretation: 'Cường độ tán xạ Rayleigh tỷ lệ nghịch với lũy thừa bậc 4 của bước sóng. Khi Mặt Trời xuống thấp, khối khí quyển Kasten-Young tăng mạnh làm thành phần bước sóng ngắn trên chùm tia truyền thẳng bị suy giảm mạnh hơn nhiều so với bước sóng dài, khiến ánh sáng tới trực tiếp ngả sắc cam đỏ lúc hoàng hôn dù một phần ánh sáng bước sóng ngắn vẫn tồn tại sau đa tán xạ.',
    };
  },

  // 14. Simple DC Circuit (Series vs Parallel)
  'sim-14': (p) => {
    const V = p.voltage ?? 12;
    const R1 = p.r1 ?? 4;
    const R2 = p.r2 ?? 6;
    const parallel = Math.round(p.parallelMode ?? 0) === 1;
    const Req = parallel ? (R1 * R2) / (R1 + R2) : R1 + R2;
    const I = V / Req;
    const P = V * I;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 120, y: 70, w: 360, h: 210, stroke: '#1E293B', strokeWidth: 2 },
        { kind: 'circle', x: 120, y: 175, r: 24, fill: '#FEF3C7', stroke: '#D97706', label: `${V}V` },
        { kind: 'rect', x: 240, y: 52, w: 90, h: 36, fill: '#EFF6FF', stroke: '#1D4ED8', label: `R1=${R1}Ω` },
        {
          kind: 'rect',
          x: parallel ? 240 : 370,
          y: parallel ? 262 : 52,
          w: 90,
          h: 36,
          fill: '#F0FDF4',
          stroke: '#15803D',
          label: `R2=${R2}Ω`,
        },
      ],
      readouts: [
        { label: 'Mắc mạch', value: parallel ? 'Song song' : 'Nối tiếp' },
        { label: 'Điện trở tương đương R_tđ', value: Req.toFixed(2), unit: 'Ω' },
        { label: 'Dòng điện mạch chính I', value: I.toFixed(2), unit: 'A' },
        { label: 'Công suất tiêu thụ P', value: P.toFixed(1), unit: 'W' },
      ],
      interpretation: 'Mắc song song làm giảm điện trở tương đương nên dòng tổng tăng và công suất lớn hơn so với mắc nối tiếp cùng hai điện trở.',
    };
  },

  // 15. Ohm's Law
  'sim-15': (p) => {
    const V = p.voltage ?? 9;
    const R = Math.max(0.5, p.resistance ?? 3);
    const I = V / R;
    const pts: Array<[number, number]> = [];
    for (let v = 0; v <= 24; v += 2) {
      const cur = v / R;
      pts.push([60 + (v / 24) * 460, H - 50 - Math.min(1, cur / 12) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 520, y2: H - 50, stroke: '#475569' },
        { kind: 'line', x1: 60, y1: 60, x2: 60, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: '#1D4ED8', strokeWidth: 2.5 },
        { kind: 'circle', x: 60 + (V / 24) * 460, y: H - 50 - Math.min(1, I / 12) * 230, r: 7, fill: '#DC2626', label: 'Điểm làm việc' },
        { kind: 'text', x: 290, y: H - 18, text: 'Hiệu điện thế U (V)', align: 'center', size: 12 },
      ],
      readouts: [
        { label: 'Cường độ dòng điện I = U / R', value: I.toFixed(3), unit: 'A' },
        { label: 'Công suất tỏa nhiệt P = U·I', value: (V * I).toFixed(2), unit: 'W' },
      ],
      interpretation: 'Với điện trở tuyến tính không đổi nhiệt độ, cường độ dòng điện tỷ lệ thuận với hiệu điện thế đặt vào hai đầu dây dẫn.',
    };
  },

  // 16. Heat Transfer (Fourier Conduction Bar)
  'sim-16': (p, t) => {
    const tHot = p.tHot ?? 100;
    const tCold = p.tCold ?? 20;
    const alpha = p.conductivity ?? 0.5;
    const tau = Math.max(0.1, t * alpha * 0.35);
    const bars: SimShape[] = [];
    for (let i = 0; i < 12; i++) {
      const xFrac = i / 11;
      const steady = tHot + (tCold - tHot) * xFrac;
      const temp = tCold + (steady - tCold) * (1 - Math.exp(-tau * (1.2 - xFrac * 0.4)));
      const ratio = Math.min(1, Math.max(0, (temp - 10) / 110));
      const r = Math.round(40 + ratio * 200);
      const b = Math.round(230 - ratio * 180);
      bars.push({
        kind: 'rect',
        x: 60 + i * 40,
        y: 120,
        w: 38,
        h: 90,
        fill: `rgb(${r}, 90, ${b})`,
        label: `${temp.toFixed(0)}°`,
      });
    }
    const flux = alpha * (tHot - tCold);

    return {
      width: W,
      height: H,
      shapes: bars,
      readouts: [
        { label: 'Chênh lệch nhiệt độ ΔT', value: (tHot - tCold).toFixed(1), unit: '°C' },
        { label: 'Thông lượng nhiệt tương đối', value: flux.toFixed(1), unit: 'W/m²' },
      ],
      interpretation: 'Nhiệt tự truyền từ vùng nhiệt độ cao sang vùng nhiệt độ thấp cho đến khi thiết lập trạng thái cân bằng tuyến tính hoặc đồng đều.',
    };
  },
};
