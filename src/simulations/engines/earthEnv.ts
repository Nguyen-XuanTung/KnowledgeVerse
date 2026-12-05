import type { SimComputeFn } from '../types.ts';

const W = 600;
const H = 360;

export const earthEnvEngines: Record<string, SimComputeFn> = {
  // 29. Plate Tectonics (Divergent vs Convergent)
  'sim-29': (p, t) => {
    const rateCmYr = p.speedCmYr ?? 5.0;
    const isConvergent = Math.round(p.boundaryType ?? 1) === 1;
    const shift = Math.min(35, ((t * rateCmYr) % 35));

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 50, y: 170, w: 500, h: 120, fill: '#FDBA74', stroke: '#9A3412', label: 'Quyển mềm (Asthenosphere)' },
        {
          kind: 'rect',
          x: 60 + (isConvergent ? shift : -shift * 0.6),
          y: 125,
          w: 220,
          h: 45,
          fill: '#78716C',
          label: 'Mảng kiến tạo A',
        },
        {
          kind: 'rect',
          x: 320 + (isConvergent ? -shift : shift * 0.6),
          y: isConvergent ? 140 : 125,
          w: 220,
          h: 45,
          fill: '#57534E',
          label: 'Mảng kiến tạo B',
        },
        { kind: 'text', x: W / 2, y: 55, text: isConvergent ? 'Ranh giới hội tụ (hút chìm / tạo núi)' : 'Ranh giới phân kỳ (sống núi giữa đại dương)', align: 'center', size: 13 },
      ],
      readouts: [
        { label: 'Tốc độ dịch chuyển', value: rateCmYr.toFixed(1), unit: 'cm/năm' },
        { label: 'Quãng đường sau 1 triệu năm', value: ((rateCmYr * 1_000_000) / 100_000).toFixed(1), unit: 'km' },
      ],
      interpretation: 'Chỉ vài cm mỗi năm nhưng trong hàng triệu năm, chuyển động kiến tạo mảng làm mở rộng đại dương hoặc nâng lên các dãy núi cao.',
    };
  },

  // 30. Seismic P-wave & S-wave propagation
  'sim-30': (p) => {
    const distKm = p.distanceKm ?? 300;
    const vp = 6.2; // km/s
    const vs = 3.5; // km/s
    const tp = distKm / vp;
    const ts = distKm / vs;
    const lag = ts - tp;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'circle', x: 90, y: H / 2, r: 12, fill: '#DC2626', label: 'Chấn tiêu' },
        { kind: 'circle', x: 90, y: H / 2, r: Math.min(210, tp * 3.5), stroke: '#2563EB', strokeWidth: 2 },
        { kind: 'circle', x: 90, y: H / 2, r: Math.min(210, ts * 2.0), stroke: '#D97706', strokeWidth: 2, dashed: true },
        { kind: 'circle', x: 90 + (distKm / 600) * 440, y: H / 2, r: 8, fill: '#0F766E', label: 'Trạm đo' },
      ],
      readouts: [
        { label: 'Thời gian sóng P tới trạm', value: tp.toFixed(1), unit: 's' },
        { label: 'Thời gian sóng S tới trạm', value: ts.toFixed(1), unit: 's' },
        { label: 'Độ trễ Δt = t_S - t_P', value: lag.toFixed(1), unit: 's' },
      ],
      interpretation: 'Nhờ chênh lệch tốc độ giữa sóng dọc P và sóng ngang S, trạm địa chấn tính được khoảng cách tới tâm chấn động đất.',
    };
  },

  // 31. Water Cycle Flux Balance
  'sim-31': (p) => {
    const tempWarming = p.warmingC ?? 1.0;
    // Clausius-Clapeyron ~7% moisture capacity per degree C
    const evapFactor = 1 + 0.07 * tempWarming;
    const evapFlux = 430 * evapFactor;
    const precipFlux = 430 * evapFactor;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 40, y: 220, w: 260, h: 80, fill: '#0284C7', label: 'Đại dương' },
        { kind: 'rect', x: 300, y: 190, w: 260, h: 110, fill: '#15803D', label: 'Đất liền' },
        { kind: 'rect', x: 180, y: 60, w: 240, h: 48, fill: '#E2E8F0', stroke: '#64748B', label: 'Hơi ẩm khí quyển' },
        { kind: 'line', x1: 170, y1: 220, x2: 220, y2: 110, stroke: '#F59E0B', strokeWidth: 2.5 },
        { kind: 'line', x1: 380, y1: 110, x2: 410, y2: 190, stroke: '#2563EB', strokeWidth: 2.5 },
      ],
      readouts: [
        { label: 'Mức tăng nhiệt độ bề mặt', value: tempWarming.toFixed(1), unit: '°C' },
        { label: 'Khả năng giữ ẩm khí quyển (+7%/°C)', value: ((evapFactor - 1) * 100).toFixed(1), unit: '%' },
        { label: 'Lưu lượng bốc hơi toàn cầu ước tính', value: evapFlux.toFixed(0), unit: 'nghìn km³/năm' },
        { label: 'Lưu lượng giáng thủy cân bằng', value: precipFlux.toFixed(0), unit: 'nghìn km³/năm' },
      ],
      interpretation: 'Không khí ấm hơn giữ được nhiều hơi nước hơn khoảng 7% mỗi độ C theo quan hệ Clausius-Clapeyron, làm vòng tuần hoàn nước diễn ra mạnh hơn.',
    };
  },

  // 32. Greenhouse Radiative Equilibrium
  'sim-32': (p) => {
    const solarWm2 = p.solarConstant ?? 1361;
    const albedo = p.albedo ?? 0.3;
    const emissivity = p.greenhouseTrapping ?? 0.61; // effective IR transmission ~0.61 -> ~288K
    const sigma = 5.670374419e-8;
    const absorbed = (solarWm2 * (1 - albedo)) / 4;
    const tBareK = Math.pow(absorbed / sigma, 0.25);
    const tSurfaceK = Math.pow(absorbed / (sigma * Math.max(0.2, emissivity)), 0.25);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 60, y: 240, w: 480, h: 55, fill: '#78350F', label: `Bề mặt Trái Đất (${(tSurfaceK - 273.15).toFixed(1)}°C)` },
        { kind: 'rect', x: 60, y: 125, w: 480, h: 45, fill: '#E0F2FE', stroke: '#0284C7', label: `Lớp khí nhà kính (độ truyền qua ${emissivity.toFixed(2)})` },
        { kind: 'line', x1: 160, y1: 45, x2: 160, y2: 240, stroke: '#F59E0B', strokeWidth: 3 },
        { kind: 'line', x1: 350, y1: 240, x2: 350, y2: 45, stroke: '#DC2626', strokeWidth: 2 },
        { kind: 'line', x1: 410, y1: 170, x2: 410, y2: 240, stroke: '#EA580C', strokeWidth: 2, dashed: true },
      ],
      readouts: [
        { label: 'Bức xạ hấp thụ trung bình', value: absorbed.toFixed(1), unit: 'W/m²' },
        { label: 'Nhiệt độ nếu không có khí quyển', value: (tBareK - 273.15).toFixed(1), unit: '°C' },
        { label: 'Nhiệt độ cân bằng bề mặt', value: (tSurfaceK - 273.15).toFixed(1), unit: '°C' },
      ],
      interpretation: 'Hiệu ứng nhà kính tự nhiên giúp giữ Trái Đất ở khoảng +15°C thay vì -18°C, nhưng giảm khả năng thoát hồng ngoại làm nhiệt độ cân bằng tăng lên.',
    };
  },

  // 33. Ocean Currents & Thermohaline Circulation (Stommel 2-Box Density Model)
  'sim-33': (p) => {
    const meltFreshwater = p.freshwaterInput ?? 0.2;
    const tempGrad = p.tempGradient ?? 1.0;
    const rho0 = 1027;
    const alpha = 1.7e-4; // thermal expansion /degC
    const beta = 7.6e-4; // haline contraction /psu
    const deltaT = -14 * tempGrad; // cold pole relative to equator
    const deltaS = 1.2 - 3.2 * meltFreshwater; // freshwater dilution reduces polar salinity anomaly
    const deltaRho = rho0 * (-alpha * deltaT + beta * deltaS);
    const strengthSv = Math.max(0, 8.5 * deltaRho);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 50, y: 60, w: 500, h: 220, fill: '#EFF6FF', stroke: '#1D4ED8' },
        { kind: 'line', x1: 110, y1: 95, x2: 480, y2: 95, stroke: '#DC2626', strokeWidth: Math.max(1.5, Math.min(5, strengthSv / 5)) },
        { kind: 'line', x1: 480, y1: 95, x2: 480, y2: 240, stroke: '#4F46E5', strokeWidth: Math.max(1.5, Math.min(5, strengthSv / 5)) },
        { kind: 'line', x1: 480, y1: 240, x2: 110, y2: 240, stroke: '#1D4ED8', strokeWidth: Math.max(1.5, Math.min(5, strengthSv / 5)) },
        { kind: 'line', x1: 110, y1: 240, x2: 110, y2: 95, stroke: '#0284C7', strokeWidth: Math.max(1.5, Math.min(5, strengthSv / 5)) },
        { kind: 'text', x: 295, y: 82, text: 'Dòng mặt ấm hướng về cực', align: 'center', size: 12, color: '#DC2626' },
        { kind: 'text', x: 295, y: 262, text: 'Dòng đáy lạnh và mặn chìm xuống', align: 'center', size: 12, color: '#1D4ED8' },
      ],
      readouts: [
        { label: 'Chênh lệch khối lượng riêng Δρ', value: deltaRho.toFixed(2), unit: 'kg/m³' },
        { label: 'Lưu lượng tuần hoàn ước tính (AMOC)', value: strengthSv.toFixed(1), unit: 'Sv (triệu m³/s)' },
        { label: 'Trạng thái chìm nước sâu', value: deltaRho <= 0.3 ? 'Suy yếu nghiêm trọng' : meltFreshwater > 0.5 ? 'Giảm mật độ mặt biển' : 'Ổn định tương đối' },
      ],
      interpretation: 'Mô hình hai hộp Stommel tính chênh lệch khối lượng riêng Δρ = ρ0(-αΔT + βΔS): nước ngọt băng tan làm giảm độ mặn mặt biển khiến Δρ và lưu lượng tuần hoàn suy giảm.',
    };
  },

  // 34. Global Carbon Cycle Reservoirs
  'sim-34': (p) => {
    const fossilEmissionGt = p.fossilGtPerYr ?? 10.0;
    const landSink = 3.1;
    const oceanSink = 2.8;
    const netAtmosAdd = Math.max(-2, fossilEmissionGt - landSink - oceanSink);
    // 1 ppm CO2 ~ 2.12 GtC
    const ppmPerYr = netAtmosAdd / 2.12;

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 60, y: 60, w: 140, h: 100, fill: '#E0F2FE', stroke: '#0284C7', label: 'Khí quyển' },
        { kind: 'rect', x: 230, y: 180, w: 140, h: 100, fill: '#DCFCE7', stroke: '#15803D', label: 'Sinh quyển (-3.1 Gt)' },
        { kind: 'rect', x: 400, y: 180, w: 140, h: 100, fill: '#DBEAFE', stroke: '#1D4ED8', label: 'Đại dương (-2.8 Gt)' },
        { kind: 'rect', x: 60, y: 180, w: 140, h: 100, fill: '#E2E8F0', stroke: '#475569', label: `Nhiên liệu (+${fossilEmissionGt.toFixed(1)} Gt)` },
      ],
      readouts: [
        { label: 'Tích lũy ròng khí quyển', value: netAtmosAdd.toFixed(2), unit: 'GtC/năm' },
        { label: 'Tốc độ tăng nồng độ CO2 ước tính', value: ppmPerYr.toFixed(2), unit: 'ppm/năm' },
      ],
      interpretation: 'Sinh quyển và đại dương hấp thụ khoảng một nửa lượng phát thải, phần dư tích lũy trực tiếp trong khí quyển.',
    };
  },

  // 35. Resource & Carrying Capacity
  'sim-35': (p) => {
    const harvestRate = p.harvestRate ?? 0.2;
    const regenRate = p.regenRate ?? 0.25;
    let stock = 500;
    const cap = 1000;
    const pts: Array<[number, number]> = [[60, H - 50 - (stock / cap) * 230]];

    for (let yr = 1; yr <= 40; yr++) {
      const growth = regenRate * stock * (1 - stock / cap);
      const harvest = harvestRate * stock;
      stock = Math.max(0, stock + (growth - harvest) * 0.6);
      pts.push([60 + (yr / 40) * 480, H - 50 - (stock / cap) * 230]);
    }

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'line', x1: 60, y1: H - 50, x2: 540, y2: H - 50, stroke: '#475569' },
        { kind: 'polyline', points: pts, stroke: stock > 50 ? '#15803D' : '#DC2626', strokeWidth: 2.5 },
      ],
      readouts: [
        { label: 'Trữ lượng tài nguyên cuối kỳ', value: stock.toFixed(0), unit: '/ 1000' },
        { label: 'Đánh giá khai thác', value: harvestRate >= regenRate ? 'Vượt ngưỡng tái tạo (cạn kiệt)' : 'Trong ngưỡng tái tạo bền vững' },
      ],
      interpretation: 'Khi tỷ lệ khai thác vượt quá tỷ lệ tái tạo tối đa của hệ sinh thái, trữ lượng suy giảm nhanh về 0.',
    };
  },
};
