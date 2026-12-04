import { createSeededRng } from '../core/mathCore.ts';
import type { SimComputeFn, SimShape } from '../types.ts';

const W = 600;
const H = 360;

export const econFinanceEngines: Record<string, SimComputeFn> = {
  // 46. Supply & Demand Equilibrium
  'sim-46': (p) => {
    const demandShift = p.demandShift ?? 0;
    const supplyShift = p.supplyShift ?? 0;
    const tax = p.unitTax ?? 0;
    // Qd = 100 + demandShift - 2*P ; Qs = 10 + supplyShift + 2*(P - tax)
    const eqPrice = Math.max(2, (90 + demandShift - supplyShift + 2 * tax) / 4);
    const eqQty = Math.max(0, 100 + demandShift - 2 * eqPrice);

    const demPts: Array<[number, number]> = [
      [60, H - 50 - ((50 + demandShift * 0.5) / 60) * 230],
      [540, H - 50],
    ];
    const supPts: Array<[number, number]> = [
      [60, H - 50 - Math.max(0, (tax - supplyShift * 0.5) / 60) * 230],
      [540, H - 50 - Math.min(1, (45 + tax - supplyShift * 0.5) / 60) * 230],
    ];

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: demPts, stroke: '#1D4ED8', strokeWidth: 2.5 },
        { kind: 'polyline', points: supPts, stroke: '#D97706', strokeWidth: 2.5 },
        {
          kind: 'circle',
          x: 60 + Math.min(1, eqQty / 100) * 480,
          y: H - 50 - Math.min(1, eqPrice / 60) * 230,
          r: 7,
          fill: '#DC2626',
          label: `P*=${eqPrice.toFixed(1)}, Q*=${eqQty.toFixed(1)}`,
        },
      ],
      readouts: [
        { label: 'Giá cân bằng P*', value: eqPrice.toFixed(2), unit: 'đơn vị tiền' },
        { label: 'Sản lượng cân bằng Q*', value: eqQty.toFixed(1), unit: 'đơn vị' },
        { label: 'Thuế thu được (nếu có)', value: (tax * eqQty).toFixed(1), unit: 'đơn vị tiền' },
      ],
      interpretation: 'Khi cầu tăng hoặc cung giảm, giá cân bằng tăng lên. Thuế làm dịch đường cung lên trên và thu hẹp sản lượng giao dịch.',
    };
  },

  // 47. Compound Interest vs Simple Interest
  'sim-47': (p) => {
    const P = p.principal ?? 100;
    const r = (p.annualRatePct ?? 8) / 100;
    const years = Math.round(p.years ?? 25);
    const n = Math.round(p.compoundingPerYear ?? 1);

    const compPts: Array<[number, number]> = [];
    const simplePts: Array<[number, number]> = [];
    const finalComp = P * Math.pow(1 + r / n, n * years);
    const finalSimple = P * (1 + r * years);
    const maxY = Math.max(P * 2, finalComp * 1.1);

    for (let y = 0; y <= years; y++) {
      const cVal = P * Math.pow(1 + r / n, n * y);
      const sVal = P * (1 + r * y);
      compPts.push([60 + (y / Math.max(1, years)) * 480, H - 50 - (cVal / maxY) * 230]);
      simplePts.push([60 + (y / Math.max(1, years)) * 480, H - 50 - (sVal / maxY) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: simplePts, stroke: '#94A3B8', strokeWidth: 2 },
        { kind: 'polyline', points: compPts, stroke: '#15803D', strokeWidth: 2.8 },
      ],
      readouts: [
        { label: 'Tổng giá trị lãi kép', value: finalComp.toFixed(2), unit: 'triệu' },
        { label: 'Tổng giá trị lãi đơn', value: finalSimple.toFixed(2), unit: 'triệu' },
        { label: 'Thời gian gấp đôi ước tính (Quy tắc 72)', value: r > 0 ? (72 / (r * 100)).toFixed(1) : '∞', unit: 'năm' },
      ],
      interpretation: 'Lãi kép sinh lãi trên cả phần lãi đã tích lũy trước đó nên đường tăng trưởng cong dốc lên theo hàm mũ khi thời gian đủ dài.',
    };
  },

  // 48. Inflation & Quantity Equation MV = PY
  'sim-48': (p) => {
    const moneySupply = p.moneySupply ?? 100;
    const velocity = p.velocity ?? 2.0;
    const realOutputY = p.realOutput ?? 100;
    const priceLevel = (moneySupply * velocity) / Math.max(10, realOutputY);
    const baselinePrice = (100 * 2.0) / 100;
    const purchasingPower = (baselinePrice / priceLevel) * 100;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 90, y: 260 - Math.min(200, moneySupply * 0.8), w: 100, h: Math.min(200, moneySupply * 0.8), fill: '#1D4ED8', label: `Cung tiền M=${moneySupply}` },
        { kind: 'rect', x: 250, y: 260 - Math.min(200, realOutputY * 0.8), w: 100, h: Math.min(200, realOutputY * 0.8), fill: '#15803D', label: `Hàng hóa Y=${realOutputY}` },
        { kind: 'rect', x: 410, y: 260 - Math.min(200, priceLevel * 45), w: 100, h: Math.min(200, priceLevel * 45), fill: '#DC2626', label: `Mức giá P=${priceLevel.toFixed(2)}` },
        { kind: 'line', x1: 60, y1: 260, x2: 540, y2: 260, stroke: '#475569' },
      ],
      readouts: [
        { label: 'Mức giá cân bằng P = (M·V)/Y', value: priceLevel.toFixed(2) },
        { label: 'Sức mua tương đối so với gốc', value: purchasingPower.toFixed(1), unit: '%' },
      ],
      interpretation: 'Nếu lượng tiền lưu thông tăng nhanh hơn tốc độ tăng sản lượng hàng hóa thực và vòng quay tiền không giảm tương ứng, giá cả sẽ tăng và sức mua giảm.',
    };
  },

  // 49. Opportunity Cost & Production Possibility Frontier (PPF)
  'sim-49': (p) => {
    const allocA = Math.min(1, Math.max(0, p.allocationRatio ?? 0.5));
    const maxFood = 100;
    const maxTech = 80;
    const food = maxFood * Math.sqrt(allocA);
    const tech = maxTech * Math.sqrt(1 - allocA);
    const pts: Array<[number, number]> = [];
    for (let k = 0; k <= 30; k++) {
      const tRatio = k / 30;
      const f = maxFood * Math.sqrt(tRatio);
      const tc = maxTech * Math.sqrt(1 - tRatio);
      pts.push([60 + (f / maxFood) * 440, H - 50 - (tc / maxTech) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 520, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: '#0F766E', strokeWidth: 2.5 },
        { kind: 'circle', x: 60 + (food / maxFood) * 440, y: H - 50 - (tech / maxTech) * 230, r: 7, fill: '#DC2626' },
      ],
      readouts: [
        { label: 'Sản lượng Lương thực', value: food.toFixed(1), unit: 'đơn vị' },
        { label: 'Sản lượng Công nghệ', value: tech.toFixed(1), unit: 'đơn vị' },
      ],
      interpretation: 'Trên đường giới hạn khả năng sản xuất, muốn sản xuất thêm một mặt hàng bắt buộc phải hy sinh sản lượng mặt hàng kia (chi phí cơ hội).',
    };
  },

  // 50. Risk & Return Distribution
  'sim-50': (p) => {
    const expectedRet = p.expectedReturnPct ?? 8;
    const volatility = p.volatilityPct ?? 15;
    const years = Math.round(p.horizonYears ?? 10);
    const rng = createSeededRng(50);
    const shapes: SimShape[] = [{ kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' }];
    let finalMedianSum = 0;

    for (let path = 0; path < 15; path++) {
      let val = 100;
      const pts: Array<[number, number]> = [[60, H - 50 - 60]];
      for (let y = 1; y <= years; y++) {
        const u1 = Math.max(1e-4, rng());
        const u2 = rng();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        val = Math.max(10, val * (1 + expectedRet / 100 + (volatility / 100) * z));
        pts.push([60 + (y / years) * 480, H - 50 - Math.min(240, val * 0.6)]);
      }
      finalMedianSum += val;
      shapes.push({ kind: 'polyline', points: pts, stroke: path % 3 === 0 ? '#1D4ED8' : '#94A3B8', strokeWidth: 1.5 });
    }

    return {
      width: W,
      height: H,
      shapes,
      readouts: [
        { label: 'Kỳ vọng lợi suất danh nghĩa', value: expectedRet.toFixed(1), unit: '%/năm' },
        { label: 'Độ biến động (rủi ro σ)', value: volatility.toFixed(1), unit: '%' },
        { label: 'Giá trị trung bình mô phỏng (gốc 100)', value: (finalMedianSum / 15).toFixed(1) },
      ],
      interpretation: 'Hai danh mục có cùng lợi suất kỳ vọng nhưng độ biến động cao hơn sẽ tạo dải kết quả phân tán rộng hơn nhiều.',
    };
  },

  // 51. Cash Flow & Break-even Point
  'sim-51': (p) => {
    const fixedCost = p.fixedCost ?? 120;
    const varCost = p.varCost ?? 4;
    const price = Math.max(varCost + 0.5, p.unitPrice ?? 10);
    const breakEvenQty = fixedCost / (price - varCost);
    const maxQ = Math.max(30, breakEvenQty * 2);

    const revPts: Array<[number, number]> = [
      [60, H - 50],
      [540, H - 50 - 220],
    ];
    const maxRev = price * maxQ;
    const costPts: Array<[number, number]> = [
      [60, H - 50 - (fixedCost / maxRev) * 220],
      [540, H - 50 - ((fixedCost + varCost * maxQ) / maxRev) * 220],
    ];

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: revPts, stroke: '#15803D', strokeWidth: 2.5 },
        { kind: 'polyline', points: costPts, stroke: '#DC2626', strokeWidth: 2.5 },
        { kind: 'circle', x: 60 + (breakEvenQty / maxQ) * 480, y: H - 50 - ((price * breakEvenQty) / maxRev) * 220, r: 7, fill: '#1D4ED8', label: `Hòa vốn=${breakEvenQty.toFixed(1)}` },
      ],
      readouts: [
        { label: 'Sản lượng hòa vốn Q_hv', value: breakEvenQty.toFixed(1), unit: 'sản phẩm' },
        { label: 'Doanh thu hòa vốn', value: (breakEvenQty * price).toFixed(1), unit: 'triệu' },
        { label: 'Biên lợi nhuận gộp / đơn vị', value: (price - varCost).toFixed(1), unit: 'triệu' },
      ],
      interpretation: 'Điểm hòa vốn là giao điểm giữa đường tổng doanh thu và đường tổng chi phí (chi phí cố định + chi phí biến đổi).',
    };
  },
};
