import type { SimComputeFn } from '../types.ts';

const W = 600;
const H = 360;

export const v3Engines: Record<string, SimComputeFn> = {
  // sim-v3-01: Ocean Hydrostatic Pressure & Beer-Lambert Spectral Light Attenuation
  'sim-v3-01': (p) => {
    const depthM = Math.max(0, Math.min(11000, p.depthM ?? 3800));
    const clarity = Math.max(0.5, Math.min(2.0, p.clarity ?? 1.0));

    const rho = 1025; // kg/m^3 surface seawater
    const g = 9.80665; // m/s^2
    const p0Pa = 101325;
    // Slight compressibility correction (~+2.5% near 11 km)
    const compFactor = 1 + 0.025 * (depthM / 11000);
    const pressurePa = p0Pa + rho * g * depthM * compFactor;
    const pressureBar = pressurePa / 1e5;
    const pressureAtm = pressurePa / p0Pa;

    // Beer-Lambert spectral attenuation I(h) = 100 * exp(-k * h / clarity)
    const kRed = 0.35 / clarity;
    const kGreen = 0.048 / clarity;
    const kBlue = 0.018 / clarity;
    const pctRed = 100 * Math.exp(-kRed * depthM);
    const pctGreen = 100 * Math.exp(-kGreen * depthM);
    const pctBlue = 100 * Math.exp(-kBlue * depthM);

    let zone = 'Tầng mặt chiếu sáng (Epipelagic, 0 đến 200 m)';
    if (depthM > 6000) zone = 'Vùng siêu sâu Hadal (6.000 đến 11.000 m)';
    else if (depthM > 4000) zone = 'Vùng biển thẳm Abyssal (4.000 đến 6.000 m)';
    else if (depthM > 1000) zone = 'Vùng tối hoàn toàn Bathypelagic (1.000 đến 4.000 m)';
    else if (depthM > 200) zone = 'Vùng chạng vạng Mesopelagic (200 đến 1.000 m)';

    const depthY = 44 + (depthM / 11000) * 276;
    const redBarW = Math.max(2, (pctRed / 100) * 140);
    const greenBarW = Math.max(2, (pctGreen / 100) * 140);
    const blueBarW = Math.max(2, (pctBlue / 100) * 140);

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'rect', x: 35, y: 44, w: 320, h: 48, fill: '#0EA5E9', label: '0 đến 200 m: Ánh sáng mặt' },
        { kind: 'rect', x: 35, y: 92, w: 320, h: 52, fill: '#0369A1', label: '200 đến 1.000 m: Chạng vạng' },
        { kind: 'rect', x: 35, y: 144, w: 320, h: 74, fill: '#1E3A8A', label: '1.000 đến 4.000 m: Tối đen' },
        { kind: 'rect', x: 35, y: 218, w: 320, h: 52, fill: '#0F172A', label: '4.000 đến 6.000 m: Vực thẳm' },
        { kind: 'rect', x: 35, y: 270, w: 320, h: 50, fill: '#020617', label: '6.000 đến 10.935 m: Rãnh Hadal' },
        { kind: 'line', x1: 28, y1: depthY, x2: 365, y2: depthY, stroke: '#FBBF24', strokeWidth: 2.5 },
        { kind: 'circle', x: 195, y: depthY, r: 7, fill: '#F59E0B', stroke: '#FFFFFF', strokeWidth: 2 },
        { kind: 'text', x: 382, y: 58, text: 'Cường độ sáng còn lại', align: 'left', size: 12 },
        { kind: 'rect', x: 382, y: 72, w: redBarW, h: 16, fill: '#EF4444' },
        { kind: 'text', x: 382, y: 103, text: `Đỏ 650nm: ${pctRed.toFixed(2)}%`, align: 'left', size: 11 },
        { kind: 'rect', x: 382, y: 112, w: greenBarW, h: 16, fill: '#22C55E' },
        { kind: 'text', x: 382, y: 143, text: `Lục 530nm: ${pctGreen.toFixed(2)}%`, align: 'left', size: 11 },
        { kind: 'rect', x: 382, y: 152, w: blueBarW, h: 16, fill: '#3B82F6' },
        { kind: 'text', x: 382, y: 183, text: `Lam 470nm: ${pctBlue.toFixed(2)}%`, align: 'left', size: 11 },
        { kind: 'text', x: 382, y: 224, text: `Áp suất: ${pressureAtm.toFixed(0)} atm`, align: 'left', size: 13 },
        { kind: 'text', x: 382, y: 248, text: `(${(pressurePa / 1e6).toFixed(2)} MPa)`, align: 'left', size: 12 },
      ],
      readouts: [
        { label: 'Độ sâu hiện tại', value: depthM.toFixed(0), unit: 'm' },
        { label: 'Áp suất thủy tĩnh', value: pressureAtm.toFixed(1), unit: 'atm' },
        { label: 'Áp suất tuyệt đối (bar)', value: pressureBar.toFixed(1), unit: 'bar' },
        { label: 'Ánh sáng lam 470nm còn lại', value: pctBlue < 0.001 ? '< 0.001' : pctBlue.toFixed(3), unit: '%' },
        { label: 'Ánh sáng đỏ 650nm còn lại', value: pctRed < 0.001 ? '< 0.001' : pctRed.toFixed(3), unit: '%' },
        { label: 'Tầng đại dương', value: zone },
      ],
      interpretation:
        depthM < 30
          ? 'Chỉ trong vài chục mét đầu, nước biển hấp thụ mạnh tia đỏ nên máu hoặc san hô đỏ trông tối sẫm nếu không có đèn rọi.'
          : depthM < 250
            ? 'Ánh sáng đỏ gần như biến mất hoàn toàn, chỉ còn sắc xanh lam len lỏi xuống vùng chạng vạng.'
            : 'Từ 1.000 m trở xuống là bóng tối vĩnh cửu không còn quang hợp; ở đáy Challenger Deep (~10.935 m), áp suất vượt 1.080 atm.',
    };
  },

  // sim-v3-02: Earth-Moon Distance, Tidal Force (1/d^3), Apparent Size & Kepler Period
  'sim-v3-02': (p) => {
    const ratio = Math.max(0.25, Math.min(1.5, p.distanceRatio ?? 0.5));
    const d0Km = 384400;
    const moonRadiusKm = 1737.4;
    const dKm = d0Km * ratio;

    const tidalMultiplier = Math.pow(1 / ratio, 3);
    const areaMultiplier = Math.pow(1 / ratio, 2);
    const angularDeg = 2 * Math.atan(moonRadiusKm / dKm) * (180 / Math.PI);
    const orbitalPeriodDays = 27.32166 * Math.pow(ratio, 1.5);
    const rocheFluidKm = 18400;

    const earthX = 150;
    const earthY = H / 2;
    const moonX = Math.min(540, earthX + ratio * 230);
    const moonR = Math.min(34, Math.max(10, 14 / Math.pow(ratio, 0.55)));
    const bulgeRx = Math.min(82, 42 + Math.min(38, tidalMultiplier * 1.4));

    return {
      width: W,
      height: H,
      shapes: [
        { kind: 'circle', x: earthX, y: earthY, r: bulgeRx, fill: '#BAE6FD', stroke: '#0284C7', strokeWidth: 1.5 },
        { kind: 'circle', x: earthX, y: earthY, r: 34, fill: '#1D4ED8', stroke: '#FFFFFF', strokeWidth: 1.5, label: 'Trái Đất' },
        { kind: 'line', x1: earthX + 34, y1: earthY, x2: moonX - moonR, y2: earthY, stroke: '#64748B', dashed: true },
        { kind: 'circle', x: moonX, y: earthY, r: moonR, fill: '#CBD5E1', stroke: '#475569', strokeWidth: 1.5, label: 'Mặt Trăng' },
        { kind: 'text', x: W / 2, y: 40, text: `Khoảng cách: ${dKm.toFixed(0)} km (${ratio.toFixed(2)} lần hiện nay)`, align: 'center', size: 13 },
        { kind: 'text', x: W / 2, y: 325, text: dKm <= rocheFluidKm ? 'Cảnh báo: Tiến sát giới hạn Roche!' : `Chu kỳ quỹ đạo: ${orbitalPeriodDays.toFixed(1)} ngày | Đường kính góc: ${angularDeg.toFixed(2)}°`, align: 'center', size: 12 },
      ],
      readouts: [
        { label: 'Khoảng cách tâm d', value: dKm.toFixed(0), unit: 'km' },
        { label: 'Lực thủy triều tương đối (1/d³)', value: tidalMultiplier.toFixed(2), unit: 'lần hiện nay' },
        { label: 'Diện tích đĩa Trăng trên bầu trời', value: areaMultiplier.toFixed(2), unit: 'lần hiện nay' },
        { label: 'Đường kính góc nhìn từ Trái Đất', value: angularDeg.toFixed(2), unit: 'độ' },
        { label: 'Chu kỳ quay quanh Trái Đất (Kepler)', value: orbitalPeriodDays.toFixed(1), unit: 'ngày' },
      ],
      interpretation:
        ratio <= 0.55
          ? `Khi khoảng cách giảm một nửa (0,50 lần), lực thủy triều tăng theo lập phương lên ${tidalMultiplier.toFixed(1)} lần và Mặt Trăng trông lớn gấp ${areaMultiplier.toFixed(1)} lần trên bầu trời.`
          : 'Lực thủy triều biến thiên cực nhạy theo lũy thừa bậc ba của khoảng cách nghịch đảo, chi phối nhịp triều ven biển và tốc độ tự quay hành tinh.',
    };
  },
};
