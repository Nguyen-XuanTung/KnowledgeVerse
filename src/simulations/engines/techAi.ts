import { createSeededRng } from '../core/mathCore.ts';
import type { SimComputeFn, SimShape } from '../types.ts';

const W = 600;
const H = 360;

export const techAiEngines: Record<string, SimComputeFn> = {
  // 52. Logic Gates (AND / OR / XOR / NAND)
  'sim-52': (p) => {
    const A = Math.round(p.inputA ?? 1) ? 1 : 0;
    const B = Math.round(p.inputB ?? 0) ? 1 : 0;
    const gateIdx = Math.round(p.gateType ?? 2); // 0 AND, 1 OR, 2 XOR, 3 NAND
    const names = ['AND', 'OR', 'XOR', 'NAND'];
    const out =
      gateIdx === 0 ? A & B : gateIdx === 1 ? A | B : gateIdx === 2 ? A ^ B : (A & B) ^ 1;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'circle', x: 130, y: 120, r: 24, fill: A ? '#1D4ED8' : '#E2E8F0', label: `A=${A}` },
        { kind: 'circle', x: 130, y: 230, r: 24, fill: B ? '#1D4ED8' : '#E2E8F0', label: `B=${B}` },
        { kind: 'line', x1: 154, y1: 120, x2: 260, y2: 155, stroke: A ? '#1D4ED8' : '#94A3B8', strokeWidth: 3 },
        { kind: 'line', x1: 154, y1: 230, x2: 260, y2: 195, stroke: B ? '#1D4ED8' : '#94A3B8', strokeWidth: 3 },
        { kind: 'rect', x: 260, y: 130, w: 110, h: 90, fill: '#F8FAFC', stroke: '#1E293B', label: names[gateIdx] },
        { kind: 'line', x1: 370, y1: 175, x2: 455, y2: 175, stroke: out ? '#15803D' : '#94A3B8', strokeWidth: 3 },
        { kind: 'circle', x: 480, y: 175, r: 26, fill: out ? '#15803D' : '#E2E8F0', label: `OUT=${out}` },
      ],
      readouts: [
        { label: 'Cổng logic', value: names[gateIdx] ?? 'XOR' },
        { label: 'Đầu vào (A, B)', value: `(${A}, ${B})` },
        { label: 'Đầu ra logic', value: String(out) },
      ],
      interpretation: 'Hàng tỷ transistor trong CPU liên kết tạo thành các cổng logic cơ bản như NAND, AND, XOR để thực hiện mọi phép tính số học và điều khiển.',
    };
  },

  // 53. Binary Numbers Explorer
  'sim-53': (p) => {
    const dec = Math.min(255, Math.max(0, Math.round(p.decimalValue ?? 42)));
    const bits = dec.toString(2).padStart(8, '0').split('');
    const shapes: SimShape[] = bits.map((bit, idx) => ({
      kind: 'rect',
      x: 52 + idx * 63,
      y: 120,
      w: 54,
      h: 72,
      fill: bit === '1' ? '#1D4ED8' : '#F1F5F9',
      stroke: '#475569',
      label: `${bit} (2^${7 - idx})`,
    }));

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Giá trị thập phân', value: String(dec) },
        { label: 'Biểu diễn nhị phân 8-bit', value: bits.join('') },
        { label: 'Hệ thập lục phân (Hex)', value: `0x${dec.toString(16).toUpperCase().padStart(2, '0')}` },
      ],
      interpretation: 'Mỗi vị trí bit ứng với một lũy thừa của 2 từ 2^7 (128) xuống 2^0 (1); máy tính dùng hai mức điện áp để biểu diễn 0 và 1 ổn định trước nhiễu.',
    };
  },

  // 54. Sorting Algorithms Step Visualizer (Bubble vs Insertion)
  'sim-54': (p) => {
    const stepLimit = Math.round(p.step ?? 10);
    const seed = Math.round(p.seed ?? 54);
    const rng = createSeededRng(seed);
    const arr = Array.from({ length: 10 }, () => 15 + Math.floor(rng() * 80));
    let comparisons = 0;
    let swaps = 0;

    outer: for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - 1 - i; j++) {
        comparisons++;
        if (arr[j]! > arr[j + 1]!) {
          const tmp = arr[j]!;
          arr[j] = arr[j + 1]!;
          arr[j + 1] = tmp;
          swaps++;
        }
        if (comparisons >= stepLimit) break outer;
      }
    }

    const shapes: SimShape[] = arr.map((val, i) => ({
      kind: 'rect',
      x: 55 + i * 50,
      y: 280 - val * 2,
      w: 38,
      h: val * 2,
      fill: '#2563EB',
      label: String(val),
    }));

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số phép so sánh đã chạy', value: String(comparisons) },
        { label: 'Số lần hoán đổi', value: String(swaps) },
      ],
      interpretation: 'Thuật toán sắp xếp nổi bọt dễ hiểu nhưng tốn O(n^2) phép so sánh trong trường hợp xấu, chậm hơn nhiều so với Merge Sort O(n log n) khi dữ liệu lớn.',
    };
  },

  // 55. Graph Pathfinding (Grid BFS / Shortest Path)
  'sim-55': (p) => {
    const wallDensity = Math.round(p.obstacleMode ?? 1);
    const rows = 5;
    const cols = 8;
    const walls = new Set(wallDensity === 0 ? [] : ['1,2', '2,2', '3,2', '2,5', '3,5']);
    const start = '2,0';
    const goal = '2,7';
    const queue: string[] = [start];
    const prev = new Map<string, string | null>([[start, null]]);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur === goal) break;
      const [r, c] = cur.split(',').map(Number) as [number, number];
      for (const [dr, dc] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
        const nr = r + dr;
        const nc = c + dc;
        const key = `${nr},${nc}`;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !walls.has(key) && !prev.has(key)) {
          prev.set(key, cur);
          queue.push(key);
        }
      }
    }

    const path = new Set<string>();
    let cur: string | null | undefined = prev.has(goal) ? goal : null;
    while (cur) {
      path.add(cur);
      cur = prev.get(cur);
    }

    const shapes: SimShape[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r},${c}`;
        const fill = walls.has(key)
          ? '#334155'
          : key === start
            ? '#15803D'
            : key === goal
              ? '#DC2626'
              : path.has(key)
                ? '#60A5FA'
                : prev.has(key)
                  ? '#EFF6FF'
                  : '#FFFFFF';
        shapes.push({ kind: 'rect', x: 75 + c * 56, y: 55 + r * 48, w: 50, h: 42, fill, stroke: '#94A3B8' });
      }
    }

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số ô đã duyệt (BFS)', value: String(prev.size) },
        { label: 'Độ dài đường đi ngắn nhất', value: path.size > 0 ? String(path.size - 1) : 'Không có đường', unit: 'bước' },
      ],
      interpretation: 'Tìm kiếm theo chiều rộng (BFS) mở rộng đồng đều theo từng lớp khoảng cách nên đảm bảo tìm được đường ít bước nhất trên đồ thị không trọng số.',
    };
  },

  // 56. Network Packet Transmission & Congestion
  'sim-56': (p) => {
    const distanceKm = p.distanceKm ?? 5000;
    const bandwidthMbps = p.bandwidthMbps ?? 50;
    const packetLossPct = p.lossPct ?? 2;
    // Speed of light in fiber ~ 200,000 km/s
    const propDelayMs = (distanceKm / 200_000) * 1000;
    const packetBytes = 1500;
    const txDelayMs = ((packetBytes * 8) / (bandwidthMbps * 1e6)) * 1000;
    const effectiveThroughput = bandwidthMbps * Math.max(0.1, 1 - packetLossPct / 20);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 50, y: 130, w: 100, h: 70, fill: '#DBEAFE', stroke: '#1D4ED8', label: 'Máy gửi' },
        { kind: 'rect', x: 250, y: 130, w: 100, h: 70, fill: '#FEF3C7', stroke: '#D97706', label: 'Bộ định tuyến' },
        { kind: 'rect', x: 450, y: 130, w: 100, h: 70, fill: '#DCFCE7', stroke: '#15803D', label: 'Máy nhận' },
        { kind: 'line', x1: 150, y1: 165, x2: 250, y2: 165, stroke: '#2563EB', strokeWidth: 3 },
        { kind: 'line', x1: 350, y1: 165, x2: 450, y2: 165, stroke: '#2563EB', strokeWidth: 3 },
      ],
      readouts: [
        { label: 'Độ trễ lan truyền (cáp quang)', value: propDelayMs.toFixed(1), unit: 'ms' },
        { label: 'Độ trễ truyền gói 1500B', value: txDelayMs.toFixed(3), unit: 'ms' },
        { label: 'Thông lượng hiệu dụng ước tính', value: effectiveThroughput.toFixed(1), unit: 'Mbps' },
      ],
      interpretation: 'Băng thông cao không giảm được độ trễ lan truyền vật lý do giới hạn tốc độ ánh sáng trong sợi quang, còn mất gói làm TCP phải giảm tốc độ gửi.',
    };
  },

  // 57. Gradient Descent Optimization
  'sim-57': (p) => {
    const lr = p.learningRate ?? 0.2;
    const steps = Math.round(p.steps ?? 12);
    // f(x) = (x - 1)^2 + 0.5
    let x = -3.2;
    const trajectory: Array<[number, number]> = [];
    for (let s = 0; s <= steps; s++) {
      const y = (x - 1) ** 2 + 0.5;
      trajectory.push([60 + ((x + 4) / 8) * 480, H - 50 - Math.min(230, y * 12)]);
      const grad = 2 * (x - 1);
      x = Math.max(-4, Math.min(4, x - lr * grad));
    }

    const curve: Array<[number, number]> = [];
    for (let xv = -4; xv <= 4; xv += 0.2) {
      const yv = (xv - 1) ** 2 + 0.5;
      curve.push([60 + ((xv + 4) / 8) * 480, H - 50 - Math.min(230, yv * 12)]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: curve, stroke: '#94A3B8', strokeWidth: 2 },
        { kind: 'polyline', points: trajectory, stroke: '#DC2626', strokeWidth: 2 },
        ...trajectory.map(([px, py]) => ({ kind: 'circle' as const, x: px, y: py, r: 4, fill: '#1D4ED8' })),
      ],
      readouts: [
        { label: 'Tốc độ học (learning rate η)', value: lr.toFixed(2) },
        { label: 'Vị trí x sau tối ưu', value: x.toFixed(3), unit: '(đích x*=1.000)' },
        { label: 'Giá trị hàm mất mát', value: ((x - 1) ** 2 + 0.5).toFixed(4) },
      ],
      interpretation: 'Nếu tốc độ học quá nhỏ thuật toán đi rất chậm; nếu quá lớn (ví dụ > 1.0 ở hàm này) bước nhảy vượt qua đáy cực tiểu và phân kỳ.',
    };
  },

  // 58. Neural Network Playground (2-layer MLP vs single-layer Perceptron on XOR)
  'sim-58': (p) => {
    const hiddenUnits = Math.round(p.hiddenUnits ?? 2);
    const w1 = p.weight1 ?? 1.5;
    const w2 = p.weight2 ?? 1.5;
    const bias = p.bias ?? -1.0;
    const x1 = p.input1 ?? 1.0;
    const x2 = p.input2 ?? 0.0;
    const sigmoidFn = (v: number) => 1 / (1 + Math.exp(-v));

    const evalPoint = (a: number, b: number) => {
      if (hiddenUnits <= 1) {
        const z = w1 * a + w2 * b + bias;
        return { z, y: sigmoidFn(z) };
      }
      // 2-neuron hidden layer for XOR: h1 = OR(a, b), h2 = AND(a, b), out = h1 AND NOT h2
      const h1 = sigmoidFn(6 * (a + b - 0.5));
      const h2 = sigmoidFn(6 * (a + b - 1.5));
      const z = 8 * (h1 - h2 - 0.5) + 0.1 * (w1 + w2) * 0;
      return { z, y: sigmoidFn(z) };
    };

    const xorCases: Array<[number, number, number]> = [
      [0, 0, 0],
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
    ];
    let correct = 0;
    for (const [ax, bx, expected] of xorCases) {
      const pred = evalPoint(ax, bx).y >= 0.5 ? 1 : 0;
      if (pred === expected) correct++;
    }
    const xorAccPct = (correct / 4) * 100;
    const selected = evalPoint(x1, x2);

    const shapes: SimShape[] = [
      { kind: 'circle', x: 110, y: 110, r: 24, fill: '#DBEAFE', stroke: '#1D4ED8', label: `x1=${x1.toFixed(1)}` },
      { kind: 'circle', x: 110, y: 230, r: 24, fill: '#DBEAFE', stroke: '#1D4ED8', label: `x2=${x2.toFixed(1)}` },
    ];
    if (hiddenUnits >= 2) {
      shapes.push(
        { kind: 'line', x1: 134, y1: 110, x2: 270, y2: 110, stroke: '#15803D', strokeWidth: 2 },
        { kind: 'line', x1: 134, y1: 230, x2: 270, y2: 110, stroke: '#15803D', strokeWidth: 2 },
        { kind: 'line', x1: 134, y1: 110, x2: 270, y2: 230, stroke: '#15803D', strokeWidth: 2 },
        { kind: 'line', x1: 134, y1: 230, x2: 270, y2: 230, stroke: '#15803D', strokeWidth: 2 },
        { kind: 'circle', x: 295, y: 110, r: 25, fill: '#FEF3C7', stroke: '#D97706', label: 'h1 (OR)' },
        { kind: 'circle', x: 295, y: 230, r: 25, fill: '#FEF3C7', stroke: '#D97706', label: 'h2 (AND)' },
        { kind: 'line', x1: 320, y1: 110, x2: 445, y2: 170, stroke: '#15803D', strokeWidth: 3 },
        { kind: 'line', x1: 320, y1: 230, x2: 445, y2: 170, stroke: '#DC2626', strokeWidth: 3 },
      );
    } else {
      shapes.push(
        { kind: 'line', x1: 134, y1: 110, x2: 280, y2: 170, stroke: w1 >= 0 ? '#15803D' : '#DC2626', strokeWidth: Math.min(5, 1 + Math.abs(w1)) },
        { kind: 'line', x1: 134, y1: 230, x2: 280, y2: 170, stroke: w2 >= 0 ? '#15803D' : '#DC2626', strokeWidth: Math.min(5, 1 + Math.abs(w2)) },
        { kind: 'circle', x: 310, y: 170, r: 28, fill: '#FEF3C7', stroke: '#D97706', label: `z=${selected.z.toFixed(2)}` },
        { kind: 'line', x1: 338, y1: 170, x2: 445, y2: 170, stroke: '#475569', strokeWidth: 2 },
      );
    }
    shapes.push({
      kind: 'circle',
      x: 475,
      y: 170,
      r: 28,
      fill: selected.y >= 0.5 ? '#15803D' : '#94A3B8',
      label: `y=${selected.y.toFixed(2)}`,
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Kiến trúc mạng', value: hiddenUnits >= 2 ? 'MLP 2 lớp (2 nơ ron ẩn)' : 'Perceptron đơn (1 lớp)' },
        { label: 'Độ chính xác bảng chân trị XOR', value: xorAccPct.toFixed(0), unit: '%' },
        { label: 'Đầu ra tại (x1, x2)', value: selected.y.toFixed(3) },
      ],
      interpretation:
        hiddenUnits >= 2
          ? 'Với 2 nơ ron ẩn, mạng MLP biến đổi không gian biểu diễn để tách chính xác 100% cả 4 điểm của hàm XOR phi tuyến.'
          : 'Một perceptron 1 lớp chỉ tạo được siêu phẳng tuyến tính nên đạt tối đa 75% (3/4 trường hợp) trên bài toán XOR.',
    };
  },

  // 59. K-Means Clustering
  'sim-59': (p) => {
    const k = Math.min(4, Math.max(2, Math.round(p.clusters ?? 3)));
    const iters = Math.round(p.iterations ?? 4);
    const rng = createSeededRng(59);
    const pts: Array<[number, number]> = [];
    const centersTrue = [
      [0.25, 0.3],
      [0.75, 0.35],
      [0.5, 0.78],
    ];
    for (let i = 0; i < 36; i++) {
      const c = centersTrue[i % 3]!;
      pts.push([c[0]! + (rng() - 0.5) * 0.24, c[1]! + (rng() - 0.5) * 0.24]);
    }
    let centroids: Array<[number, number]> = Array.from({ length: k }, (_, idx) => [
      0.2 + (idx / Math.max(1, k - 1)) * 0.6,
      0.2 + (idx % 2) * 0.5,
    ]);
    let assignments = Array<number>(pts.length).fill(0);

    for (let it = 0; it < iters; it++) {
      assignments = pts.map(([px, py]) => {
        let best = 0;
        let bestD = Infinity;
        centroids.forEach(([cx, cy], ci) => {
          const d = (px - cx) ** 2 + (py - cy) ** 2;
          if (d < bestD) {
            bestD = d;
            best = ci;
          }
        });
        return best;
      });
      centroids = centroids.map((old, ci) => {
        const members = pts.filter((_, idx) => assignments[idx] === ci);
        if (members.length === 0) return old;
        const mx = members.reduce((s, m) => s + m[0], 0) / members.length;
        const my = members.reduce((s, m) => s + m[1], 0) / members.length;
        return [mx, my];
      });
    }

    const palette = ['#1D4ED8', '#15803D', '#D97706', '#7C3AED'];
    const shapes: SimShape[] = [
      ...pts.map(([px, py], idx) => ({
        kind: 'circle' as const,
        x: 60 + px * 480,
        y: 300 - py * 240,
        r: 5,
        fill: palette[assignments[idx]! % palette.length],
      })),
      ...centroids.map(([cx, cy], ci) => ({
        kind: 'circle' as const,
        x: 60 + cx * 480,
        y: 300 - cy * 240,
        r: 10,
        fill: '#FFFFFF',
        stroke: palette[ci % palette.length],
        strokeWidth: 3,
      })),
    ];

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Số cụm K', value: String(k) },
        { label: 'Số vòng lặp cập nhật tâm cụm', value: String(iters) },
      ],
      interpretation: 'K-Means luân phiên gán từng điểm về tâm cụm gần nhất rồi tính lại vị trí trung bình của các điểm trong mỗi cụm.',
    };
  },

  // 60. Decision Boundary Classifier
  'sim-60': (p) => {
    const slope = p.boundarySlope ?? -0.8;
    const intercept = p.boundaryIntercept ?? 0.9;
    const rng = createSeededRng(60);
    const shapes: SimShape[] = [];
    let correct = 0;

    for (let i = 0; i < 30; i++) {
      const x = rng();
      const y = rng();
      const trueLabel = x + y > 1.0 ? 1 : 0;
      const predLabel = y > slope * x + intercept ? 1 : 0;
      if (trueLabel === predLabel) correct++;
      shapes.push({
        kind: 'circle',
        x: 110 + x * 380,
        y: 290 - y * 230,
        r: 5.5,
        fill: trueLabel === 1 ? '#1D4ED8' : '#D97706',
        stroke: trueLabel === predLabel ? undefined : '#DC2626',
        strokeWidth: 2,
      });
    }

    shapes.push({
      kind: 'line',
      x1: 110,
      y1: 290 - Math.min(1, Math.max(0, intercept)) * 230,
      x2: 490,
      y2: 290 - Math.min(1, Math.max(0, slope + intercept)) * 230,
      stroke: '#111827',
      strokeWidth: 2.5,
    });

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Độ chính xác phân loại', value: ((correct / 30) * 100).toFixed(1), unit: '%' },
        { label: 'Đường ranh giới tuyến tính', value: `x2 = ${slope.toFixed(2)}·x1 + ${intercept.toFixed(2)}` },
      ],
      interpretation: 'Bộ phân loại tuyến tính phân chia không gian đặc trưng bằng một đường thẳng (hoặc siêu phẳng); dữ liệu không tách tuyến tính cần biến đổi phi tuyến.',
    };
  },
};
