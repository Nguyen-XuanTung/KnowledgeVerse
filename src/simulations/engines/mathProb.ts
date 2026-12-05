import { createSeededRng, normalCdf, normalPdf } from '../core/mathCore.ts';
import type { SimComputeFn, SimShape } from '../types.ts';

const W = 600;
const H = 360;

export function birthdayExactProbability(nPeople: number, daysInYear = 365): number {
  if (nPeople <= 1) return 0;
  if (nPeople > daysInYear) return 1;
  let probDistinct = 1;
  for (let i = 0; i < nPeople; i++) {
    probDistinct *= (daysInYear - i) / daysInYear;
  }
  return 1 - probDistinct;
}

export const mathProbEngines: Record<string, SimComputeFn> = {
  // 36. Birthday Paradox (Exact + Seeded Monte Carlo)
  'sim-36': (p) => {
    const n = Math.round(p.peopleCount ?? 23);
    const trials = Math.round(p.trials ?? 1000);
    const seed = Math.round(p.seed ?? 42);
    const exactProb = birthdayExactProbability(n, 365);

    const rng = createSeededRng(seed);
    let hits = 0;
    for (let t = 0; t < trials; t++) {
      const seen = new Set<number>();
      let dup = false;
      for (let i = 0; i < n; i++) {
        const day = Math.floor(rng() * 365);
        if (seen.has(day)) {
          dup = true;
          break;
        }
        seen.add(day);
      }
      if (dup) hits++;
    }
    const simProb = hits / trials;

    const curvePts: Array<[number, number]> = [];
    for (let k = 1; k <= 60; k++) {
      curvePts.push([60 + ((k - 1) / 59) * 480, H - 50 - birthdayExactProbability(k) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50 - 0.5 * 230, x2: 540, y2: H - 50 - 0.5 * 230, stroke: '#94A3B8', dashed: true },
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: curvePts, stroke: '#1D4ED8', strokeWidth: 2.5 },
        { kind: 'circle', x: 60 + ((n - 1) / 59) * 480, y: H - 50 - exactProb * 230, r: 7, fill: '#DC2626', label: `${n} người` },
      ],
      readouts: [
        { label: 'Xác suất lý thuyết (365 ngày đều nhau)', value: (exactProb * 100).toFixed(2), unit: '%' },
        { label: `Mô phỏng Monte Carlo (${trials} lần, seed=${seed})`, value: (simProb * 100).toFixed(2), unit: '%' },
        { label: 'Số cặp so sánh n(n-1)/2', value: String((n * (n - 1)) / 2), unit: 'cặp' },
      ],
      interpretation: 'Với 23 người có 253 cặp so sánh độc lập chứ không chỉ 22 lần so sánh với riêng bạn, nên xác suất trùng vượt mốc 50% (50.73%).',
    };
  },

  // 37. Monty Hall Problem
  'sim-37': (p) => {
    const trials = Math.round(p.trials ?? 1000);
    const seed = Math.round(p.seed ?? 7);
    const rng = createSeededRng(seed);
    let stayWins = 0;
    let switchWins = 0;
    for (let i = 0; i < trials; i++) {
      const prize = Math.floor(rng() * 3);
      const pick = Math.floor(rng() * 3);
      if (pick === prize) stayWins++;
      else switchWins++;
    }
    const stayRate = stayWins / trials;
    const switchRate = switchWins / trials;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 130, y: 270 - stayRate * 200, w: 120, h: stayRate * 200, fill: '#94A3B8', label: `Giữ nguyên ${(stayRate * 100).toFixed(1)}%` },
        { kind: 'rect', x: 350, y: 270 - switchRate * 200, w: 120, h: switchRate * 200, fill: '#1D4ED8', label: `Đổi cửa ${(switchRate * 100).toFixed(1)}%` },
        { kind: 'line', x1: 80, y1: 270, x2: 520, y2: 270, stroke: '#475569' },
      ],
      readouts: [
        { label: 'Tỷ lệ thắng khi giữ nguyên', value: (stayRate * 100).toFixed(1), unit: '%' },
        { label: 'Tỷ lệ thắng khi đổi cửa', value: (switchRate * 100).toFixed(1), unit: '%' },
      ],
      interpretation: 'Người dẫn chương trình luôn mở cửa có dê, nên 2/3 xác suất ban đầu nằm ngoài lựa chọn đầu được dồn hết sang cửa còn lại khi bạn đổi.',
    };
  },

  // 38. Coin Toss & Empirical Frequency
  'sim-38': (p) => {
    const n = Math.round(p.flips ?? 200);
    const bias = p.headsProb ?? 0.5;
    const seed = Math.round(p.seed ?? 11);
    const rng = createSeededRng(seed);
    let heads = 0;
    const pts: Array<[number, number]> = [];
    for (let i = 1; i <= n; i++) {
      if (rng() < bias) heads++;
      pts.push([60 + (i / n) * 480, H - 50 - (heads / i) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50 - bias * 230, x2: 540, y2: H - 50 - bias * 230, stroke: '#DC2626', dashed: true },
        { kind: 'polyline', points: pts, stroke: '#1D4ED8', strokeWidth: 2 },
      ],
      readouts: [
        { label: 'Số lần ra mặt ngửa', value: `${heads} / ${n}` },
        { label: 'Tần suất thực nghiệm', value: ((heads / n) * 100).toFixed(2), unit: '%' },
      ],
      interpretation: 'Ở những lần tung đầu tiên, tỷ lệ dao động mạnh; khi số phép thử tăng lên, tần suất hội tụ dần về xác suất lý thuyết.',
    };
  },

  // 39. Law of Large Numbers (Die Rolling)
  'sim-39': (p) => {
    const n = Math.round(p.rolls ?? 500);
    const seed = Math.round(p.seed ?? 99);
    const rng = createSeededRng(seed);
    let sum = 0;
    const pts: Array<[number, number]> = [];
    for (let i = 1; i <= n; i++) {
      sum += 1 + Math.floor(rng() * 6);
      const mean = sum / i;
      pts.push([60 + (i / n) * 480, H - 50 - ((mean - 1) / 5) * 230]);
    }
    const avg = sum / n;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50 - (2.5 / 5) * 230, x2: 540, y2: H - 50 - (2.5 / 5) * 230, stroke: '#15803D', dashed: true },
        { kind: 'polyline', points: pts, stroke: '#2563EB', strokeWidth: 2 },
      ],
      readouts: [
        { label: 'Trung bình mẫu hiện tại', value: avg.toFixed(3) },
        { label: 'Kỳ vọng lý thuyết (xúc xắc 6 mặt)', value: '3.500' },
      ],
      interpretation: 'Đường trung bình mẫu tiến sát 3.5 khi số lần gieo tăng, dù từng lần gieo vẫn hoàn toàn ngẫu nhiên.',
    };
  },

  // 40. Central Limit Theorem
  'sim-40': (p) => {
    const sampleSize = Math.round(p.sampleSize ?? 12);
    const trials = Math.round(p.trials ?? 1200);
    const rng = createSeededRng(40);
    const bins = Array<number>(15).fill(0);
    for (let t = 0; t < trials; t++) {
      let s = 0;
      for (let i = 0; i < sampleSize; i++) s += rng();
      const mean = s / sampleSize;
      const b = Math.min(14, Math.max(0, Math.floor(mean * 15)));
      bins[b]!++;
    }
    const maxBin = Math.max(1, ...bins);
    const shapes: SimShape[] = bins.map((count, i) => ({
      kind: 'rect',
      x: 60 + i * 32,
      y: H - 50 - (count / maxBin) * 220,
      w: 28,
      h: (count / maxBin) * 220,
      fill: '#3B82F6',
    }));

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Kích thước mỗi mẫu n', value: String(sampleSize) },
        { label: 'Độ lệch chuẩn lý thuyết của trung bình', value: (1 / Math.sqrt(12 * sampleSize)).toFixed(4) },
      ],
      interpretation: 'Dù biến gốc phân phối đều (hình chữ nhật), phân phối của trung bình mẫu nhanh chóng hội tụ về đường cong hình chuông khi n tăng.',
    };
  },

  // 41. Monte Carlo Pi Estimation
  'sim-41': (p) => {
    const pointsCount = Math.round(p.pointsCount ?? 800);
    const seed = Math.round(p.seed ?? 314);
    const rng = createSeededRng(seed);
    let inside = 0;
    const shapes: SimShape[] = [{ kind: 'rect', x: 180, y: 40, w: 240, h: 240, stroke: '#475569' }];
    const drawCap = Math.min(350, pointsCount);

    for (let i = 0; i < pointsCount; i++) {
      const x = rng();
      const y = rng();
      const inCircle = x * x + y * y <= 1;
      if (inCircle) inside++;
      if (i < drawCap) {
        shapes.push({
          kind: 'circle',
          x: 180 + x * 240,
          y: 280 - y * 240,
          r: 2.2,
          fill: inCircle ? '#1D4ED8' : '#CBD5E1',
        });
      }
    }
    const piEst = (4 * inside) / pointsCount;

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số điểm trong cung 1/4 tròn', value: `${inside} / ${pointsCount}` },
        { label: 'Ước lượng π', value: piEst.toFixed(4) },
        { label: 'Sai số so với π thật', value: Math.abs(piEst - Math.PI).toFixed(4) },
      ],
      interpretation: 'Tỷ lệ diện tích 1/4 hình tròn trên hình vuông đơn vị là π/4; gieo điểm ngẫu nhiên cho phép ước lượng tích phân khi khó giải giải tích.',
    };
  },

  // 42. Normal Distribution
  'sim-42': (p) => {
    const mean = p.mean ?? 0;
    const std = Math.max(0.4, p.std ?? 1);
    const xProbe = p.probeX ?? 1.0;
    const pts: Array<[number, number]> = [];
    for (let x = -5; x <= 5; x += 0.2) {
      const y = normalPdf(x, mean, std);
      pts.push([60 + ((x + 5) / 10) * 480, H - 50 - Math.min(240, y * 240)]);
    }
    const cdfVal = normalCdf(xProbe, mean, std);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: '#1D4ED8', strokeWidth: 2.5 },
        { kind: 'line', x1: 60 + ((xProbe + 5) / 10) * 480, y1: 60, x2: 60 + ((xProbe + 5) / 10) * 480, y2: H - 50, stroke: '#DC2626', dashed: true },
      ],
      readouts: [
        { label: 'Xác suất tích lũy P(X ≤ x)', value: (cdfVal * 100).toFixed(2), unit: '%' },
        { label: 'Điểm chuẩn Z = (x - μ)/σ', value: ((xProbe - mean) / std).toFixed(2) },
      ],
      interpretation: 'Khoảng 68.3% dữ liệu phân phối chuẩn nằm trong 1 độ lệch chuẩn quanh trung bình và 95.4% trong 2 độ lệch chuẩn.',
    };
  },

  // 43. Fractal (Koch Snowflake Iteration)
  'sim-43': (p) => {
    const depth = Math.min(4, Math.max(0, Math.round(p.depth ?? 2)));
    let pts: Array<[number, number]> = [
      [140, 250],
      [300, 50],
      [460, 250],
      [140, 250],
    ];
    for (let d = 0; d < depth; d++) {
      const next: Array<[number, number]> = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i]!;
        const [x2, y2] = pts[i + 1]!;
        const dx = (x2 - x1) / 3;
        const dy = (y2 - y1) / 3;
        const ax = x1 + dx;
        const ay = y1 + dy;
        const cx = x1 + 2 * dx;
        const cy = y1 + 2 * dy;
        const bx = ax + dx * 0.5 + dy * (Math.sqrt(3) / 2);
        const by = ay + dy * 0.5 - dx * (Math.sqrt(3) / 2);
        next.push([x1, y1], [ax, ay], [bx, by], [cx, cy]);
      }
      next.push(pts[pts.length - 1]!);
      pts = next;
    }
    const relPerimeter = Math.pow(4 / 3, depth);

    return {
      width: W,
      height: H,
      shapes: [{ kind: 'polyline', points: pts, stroke: '#1D4ED8', strokeWidth: 1.8 }],
      readouts: [
        { label: 'Bậc lặp Koch', value: String(depth) },
        { label: 'Số đoạn thẳng biên', value: String(pts.length - 1) },
        { label: 'Chu vi tương đối', value: `${relPerimeter.toFixed(2)} x L0` },
      ],
      interpretation: 'Mỗi bước chia ba mỗi cạnh và thay đoạn giữa bằng hai cạnh tam giác đều, làm chu vi tăng vô hạn dù diện tích vẫn bị chặn.',
    };
  },

  // 44. Linear Regression (Ordinary Least Squares)
  'sim-44': (p) => {
    const noise = p.noise ?? 0.6;
    const trueSlope = p.slope ?? 1.4;
    const rng = createSeededRng(44);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 18; i++) {
      const x = 0.5 + i * 0.5;
      const y = 1.5 + trueSlope * x + (rng() - 0.5) * noise * 4;
      pts.push([x, y]);
    }
    const n = pts.length;
    const mx = pts.reduce((a, b) => a + b[0], 0) / n;
    const my = pts.reduce((a, b) => a + b[1], 0) / n;
    const num = pts.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
    const den = pts.reduce((s, [x]) => s + (x - mx) ** 2, 0);
    const b1 = num / den;
    const b0 = my - b1 * mx;
    const ssTot = pts.reduce((s, [, y]) => s + (y - my) ** 2, 0);
    const ssRes = pts.reduce((s, [x, y]) => s + (y - (b0 + b1 * x)) ** 2, 0);
    const r2 = Math.max(0, 1 - ssRes / Math.max(1e-6, ssTot));

    const shapes: SimShape[] = [
      { kind: 'line', x1: 60, y1: H - 45, x2: 540, y2: H - 45, stroke: '#475569' },
      ...pts.map(([x, y]) => ({
        kind: 'circle' as const,
        x: 60 + (x / 10) * 480,
        y: H - 45 - Math.min(250, Math.max(5, (y / 20) * 240)),
        r: 4.5,
        fill: '#2563EB',
      })),
      {
        kind: 'line',
        x1: 60,
        y1: H - 45 - Math.min(250, Math.max(5, (b0 / 20) * 240)),
        x2: 540,
        y2: H - 45 - Math.min(250, Math.max(5, ((b0 + b1 * 10) / 20) * 240)),
        stroke: '#DC2626',
        strokeWidth: 2,
      },
    ];

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Phương trình hồi quy OLS', value: `y = ${b1.toFixed(2)}x + ${b0.toFixed(2)}` },
        { label: 'Hệ số xác định R²', value: r2.toFixed(3) },
      ],
      interpretation: 'Hồi quy tuyến tính tối thiểu hóa tổng bình phương sai số thẳng đứng; R² cao không chứng minh quan hệ nhân quả.',
    };
  },

  // 45. Game Theory (Iterated Prisoner's Dilemma)
  'sim-45': (p) => {
    const rounds = Math.round(p.rounds ?? 20);
    const myType = Math.round(p.playerStrategy ?? 0); // 0 tit-for-tat, 1 always defect, 2 always coop
    const oppType = Math.round(p.opponentStrategy ?? 0); // 0 always defect, 1 always coop, 2 tit-for-tat
    let myScore = 0;
    let oppScore = 0;
    let prevOppMove: 'C' | 'D' = 'C';
    let prevMyMove: 'C' | 'D' = 'C';

    for (let r = 0; r < rounds; r++) {
      const myMove: 'C' | 'D' = myType === 1 ? 'D' : myType === 2 ? 'C' : r === 0 ? 'C' : prevOppMove;
      const oppMove: 'C' | 'D' = oppType === 0 ? 'D' : oppType === 1 ? 'C' : r === 0 ? 'C' : prevMyMove;
      if (myMove === 'C' && oppMove === 'C') {
        myScore += 3;
        oppScore += 3;
      } else if (myMove === 'C' && oppMove === 'D') {
        oppScore += 5;
      } else if (myMove === 'D' && oppMove === 'C') {
        myScore += 5;
      } else {
        myScore += 1;
        oppScore += 1;
      }
      prevOppMove = oppMove;
      prevMyMove = myMove;
    }

    const myName = myType === 1 ? 'Luôn phản bội' : myType === 2 ? 'Luôn hợp tác' : 'Ăn miếng trả miếng';
    const oppName = oppType === 0 ? 'Luôn phản bội' : oppType === 1 ? 'Luôn hợp tác' : 'Ăn miếng trả miếng';

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 140, y: 270 - Math.min(200, myScore * 2), w: 120, h: Math.min(200, myScore * 2), fill: '#1D4ED8', label: `${myName} (${myScore})` },
        { kind: 'rect', x: 340, y: 270 - Math.min(200, oppScore * 2), w: 120, h: Math.min(200, oppScore * 2), fill: '#D97706', label: `${oppName} (${oppScore})` },
        { kind: 'line', x1: 80, y1: 270, x2: 520, y2: 270, stroke: '#475569' },
      ],
      readouts: [
        { label: `Điểm người chơi (${myName})`, value: String(myScore), unit: 'điểm' },
        { label: `Điểm đối phương (${oppName})`, value: String(oppScore), unit: 'điểm' },
        { label: 'Tổng điểm hai bên', value: String(myScore + oppScore), unit: 'điểm' },
      ],
      interpretation: 'Trong trò chơi lặp lại nhiều vòng, chiến lược Ăn miếng trả miếng khởi đầu bằng hợp tác và phản hồi tương xứng nước đi liền trước của đối phương, tránh bị khai thác kéo dài.',
    };
  },
};
