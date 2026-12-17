import { describe, expect, it } from 'vitest';
import { getDefaultParams, runSimulation, SIMULATION_CATALOG } from '../../src/simulations/catalog.ts';
import { birthdayExactProbability } from '../../src/simulations/engines/mathProb.ts';

describe('162 Interactive Science Labs Verification (62 core/v3 + 100 What If?)', () => {
  it('registers all 162 distinct simulations and runs every lab without NaN or errors', () => {
    expect(SIMULATION_CATALOG).toHaveLength(162);
    expect(SIMULATION_CATALOG.filter((s) => s.originScope !== 'what_if')).toHaveLength(62);
    expect(SIMULATION_CATALOG.filter((s) => s.originScope === 'what_if')).toHaveLength(100);
    const ids = new Set(SIMULATION_CATALOG.map((s) => s.id));
    expect(ids.size).toBe(162);

    for (const spec of SIMULATION_CATALOG) {
      const defaults = getDefaultParams(spec);
      const minParams = Object.fromEntries(spec.parameters.map((param) => [param.key, param.min]));
      const maxParams = Object.fromEntries(spec.parameters.map((param) => [param.key, param.max]));

      for (const paramSet of [defaults, minParams, maxParams]) {
        const frame = runSimulation(spec.id, paramSet, 1.5, 5);
        expect(frame.shapes.length).toBeGreaterThan(0);
        expect(frame.readouts.length).toBeGreaterThan(0);
        expect(frame.interpretation.length).toBeGreaterThan(10);
        for (const s of frame.shapes) {
          if (s.kind === 'circle') {
            expect(Number.isFinite(s.x)).toBe(true);
            expect(Number.isFinite(s.y)).toBe(true);
            expect(Number.isFinite(s.r)).toBe(true);
          }
        }
      }
    }
  });

  it('verifies upgraded RK4 pendulum, Rayleigh Kasten-Young, Clausius-Clapeyron, AMOC Stommel, Game Theory & MLP XOR', () => {
    // sim-09: Large amplitude (70 deg) nonlinear RK4 diverges significantly from small-angle approximation
    const pendSmall = runSimulation('sim-09', { lengthM: 1.5, theta0Deg: 10, gravity: 9.8 }, 3.2);
    const pendLarge = runSimulation('sim-09', { lengthM: 1.5, theta0Deg: 70, gravity: 9.8 }, 3.2);
    const t0Large = Number(pendLarge.readouts.find((r) => r.label.includes('T0'))?.value);
    const tExactLarge = Number(pendLarge.readouts.find((r) => r.label.includes('AGM'))?.value);
    const diffSmall = Number(pendSmall.readouts.find((r) => r.label.includes('Độ lệch pha'))?.value);
    const diffLarge = Number(pendLarge.readouts.find((r) => r.label.includes('Độ lệch pha'))?.value);
    expect(tExactLarge).toBeGreaterThan(t0Large * 1.09);
    expect(diffLarge).toBeGreaterThan(diffSmall * 5);

    // sim-13: Kasten-Young air mass & direct-beam transmittance 450nm < 550nm < 650nm
    const skyNoon = runSimulation('sim-13', { sunElevationDeg: 60 });
    const skySunset = runSimulation('sim-13', { sunElevationDeg: 3 });
    const amNoon = Number(skyNoon.readouts.find((r) => r.label.includes('Air Mass'))?.value);
    const amSunset = Number(skySunset.readouts.find((r) => r.label.includes('Air Mass'))?.value);
    const t450Sunset = Number(skySunset.readouts.find((r) => r.label.includes('450nm'))?.value);
    const t550Sunset = Number(skySunset.readouts.find((r) => r.label.includes('550nm'))?.value);
    const t650Sunset = Number(skySunset.readouts.find((r) => r.label.includes('650nm'))?.value);
    expect(amSunset).toBeGreaterThan(10);
    expect(amNoon).toBeLessThan(2);
    expect(t450Sunset).toBeLessThan(t550Sunset);
    expect(t550Sunset).toBeLessThan(t650Sunset);

    // sim-22: Clausius-Clapeyron 1 atm => 100.0 C, 0.5 atm => < 85 C
    const boilSea = Number(runSimulation('sim-22', { tempC: 25, pressureAtm: 1.0 }).readouts.find((r) => r.label.includes('Clausius'))?.value);
    const boilPeak = Number(runSimulation('sim-22', { tempC: 25, pressureAtm: 0.5 }).readouts.find((r) => r.label.includes('Clausius'))?.value);
    expect(boilSea).toBeCloseTo(100.0, 1);
    expect(boilPeak).toBeLessThan(85);

    // sim-33: Stommel 2-box AMOC weakens with higher freshwater input
    const amocStrong = Number(runSimulation('sim-33', { freshwaterInput: 0.1, tempGradient: 1.0 }).readouts.find((r) => r.label.includes('AMOC'))?.value);
    const amocWeak = Number(runSimulation('sim-33', { freshwaterInput: 0.85, tempGradient: 1.0 }).readouts.find((r) => r.label.includes('AMOC'))?.value);
    expect(amocWeak).toBeLessThan(amocStrong * 0.5);

    // sim-45: Opponent Tit-for-Tat (opponentStrategy=2) copies player's Always Defect (playerStrategy=1) => round 1 (5,0), rounds 2..10 (1,1) => (14, 9)
    const gtTftVsDef = runSimulation('sim-45', { playerStrategy: 1, opponentStrategy: 2, rounds: 10 });
    expect(gtTftVsDef.readouts[0]?.value).toBe('14');
    expect(gtTftVsDef.readouts[1]?.value).toBe('9');

    // sim-58: 1-layer perceptron achieves <= 75% on XOR, 2-layer MLP achieves 100%
    const singleXorAcc = Number(runSimulation('sim-58', { hiddenUnits: 1, weight1: 1.5, weight2: 1.5, bias: -1.0 }).readouts.find((r) => r.label.includes('XOR'))?.value);
    const mlpXorAcc = Number(runSimulation('sim-58', { hiddenUnits: 2 }).readouts.find((r) => r.label.includes('XOR'))?.value);
    expect(singleXorAcc).toBeLessThanOrEqual(75);
    expect(mlpXorAcc).toBe(100);
  });

  it('verifies analytical physics, math, finance, and CS ground-truth cases', () => {
    // 1. Ohm's Law: U=12V, R=4Ω => I=3.000A, P=36.00W
    const ohm = runSimulation('sim-15', { voltage: 12, resistance: 4 });
    expect(ohm.readouts.find((r) => r.label.includes('I = U / R'))?.value).toBe('3.000');
    expect(ohm.readouts.find((r) => r.label.includes('P = U·I'))?.value).toBe('36.00');

    // 2. Time Dilation: v/c = 0.866025 => Lorentz gamma ~ 2.000
    const rel = runSimulation('sim-06', { velocityFractionC: 0.866025 }, 5);
    expect(Number(rel.readouts.find((r) => r.label.includes('Lorentz'))?.value)).toBeCloseTo(2.0, 2);

    // 3. Snell's law: n1=1.5, n2=1.0, angle=60° => Total internal reflection
    const snell = runSimulation('sim-12', { n1: 1.5, n2: 1.0, incidenceDeg: 60 });
    expect(snell.readouts.find((r) => r.label.includes('θ2'))?.value).toBe('Phản xạ toàn phần');

    // 4. Birthday Paradox: n=23 => 50.73%, reproducible with same seed
    expect(birthdayExactProbability(23, 365)).toBeCloseTo(0.507297, 4);
    const b1 = runSimulation('sim-36', { peopleCount: 23, trials: 1000, seed: 42 });
    const b2 = runSimulation('sim-36', { peopleCount: 23, trials: 1000, seed: 42 });
    expect(b1.readouts).toEqual(b2.readouts);

    // 5. Compound Interest: P=100, r=10%, years=2, n=1 => 121.00
    const ci = runSimulation('sim-47', { principal: 100, annualRatePct: 10, years: 2, compoundingPerYear: 1 });
    expect(ci.readouts.find((r) => r.label.includes('lãi kép'))?.value).toBe('121.00');

    // 6. Quantity Theory Fisher MV=PY: M=200, V=2, Y=100 => P=4.00, purchasing power=50.0%
    const inf = runSimulation('sim-48', { moneySupply: 200, velocity: 2, realOutput: 100 });
    expect(inf.readouts.find((r) => r.label.includes('P ='))?.value).toBe('4.00');
    expect(inf.readouts.find((r) => r.label.includes('Sức mua'))?.value).toBe('50.0');

    // 7. Binary 42 => 00101010, Hex 0x2A
    const bin = runSimulation('sim-53', { decimalValue: 42 });
    expect(bin.readouts.find((r) => r.label.includes('8-bit'))?.value).toBe('00101010');
    expect(bin.readouts.find((r) => r.label.includes('Hex'))?.value).toBe('0x2A');

    // 8. Logic gate XOR (1, 1) => 0; (1, 0) => 1
    expect(runSimulation('sim-52', { gateType: 2, inputA: 1, inputB: 1 }).readouts.find((r) => r.label === 'Đầu ra logic')?.value).toBe('0');
    expect(runSimulation('sim-52', { gateType: 2, inputA: 1, inputB: 0 }).readouts.find((r) => r.label === 'Đầu ra logic')?.value).toBe('1');

    // 9. What If? sim-wi-01: 8B * 60kg concentrated vs global jump recoil
    const crowd1D = runSimulation('sim-wi-01', { populationB: 8, massKg: 60, jumpHeightM: 0.3, globalDistribution: 0 });
    const crowdGlobal = runSimulation('sim-wi-01', { populationB: 8, massKg: 60, jumpHeightM: 0.3, globalDistribution: 1 });
    expect(crowd1D.readouts.find((r) => r.label.includes('Tổng khối lượng'))?.value).toBe('4.8e11');
    const recoil1D = Number(crowd1D.readouts.find((r) => r.label.includes('Dịch chuyển Trái Đất'))?.value);
    const recoilGlobal = Number(crowdGlobal.readouts.find((r) => r.label.includes('Dịch chuyển Trái Đất'))?.value);
    expect(recoil1D).toBeCloseTo(2.4e-14, 15);
    expect(recoilGlobal).toBeLessThan(recoil1D * 0.05);

    // 10. What If? sim-wi-06: Square-cube scaling 3x => 27x weight, 9x area, 3x bone stress
    const sqCube = runSimulation('sim-wi-06', { scaleFactor: 3.0 });
    expect(sqCube.readouts.find((r) => r.label.includes('Trọng lượng'))?.value).toBe('27.0');
    expect(sqCube.readouts.find((r) => r.label.includes('Tiết diện'))?.value).toBe('9.0');
    expect(sqCube.readouts.find((r) => r.label.includes('Ứng suất'))?.value).toBe('3.00');

    // 11. What If? sim-wi-17: Xylem cavitation height ~153m at 1.5 MPa, 1g
    const tree = runSimulation('sim-wi-17', { xylemTensionMpa: 1.5, gravityG: 1.0 });
    expect(Number(tree.readouts.find((r) => r.label.includes('Chiều cao giới hạn'))?.value)).toBe(153);
    expect(tree.readouts.find((r) => r.label.includes('100 m'))?.value).toBe('-1.23');

    // 12. What If? sim-wi-20: 1M coin flips => longest expected streak ~18.9
    const coin = runSimulation('sim-wi-20', { flipsThousands: 1000 });
    expect(coin.readouts.find((r) => r.label.includes('Chuỗi ngửa'))?.value).toBe('18.9');

    // 13. What If? sim-wi-21: 10km steel tower self-weight compressive taper
    const tower = runSimulation('sim-wi-21', { heightKm: 10, materialStrengthMpa: 400 });
    expect(tower.readouts.find((r) => r.label.includes('Tỷ số tiết diện'))?.value).toBe('6.86');
    expect(tower.readouts.find((r) => r.label.includes('Ứng suất chân đế'))?.value).toBe('770');

    // 14. What If? Batch 2 sim-wi-31: Earth rotation tangential speed 465 * cos(phi)
    const rotEq = runSimulation('sim-wi-31', { latitudeDeg: 0 }, 1.0);
    const rot60 = runSimulation('sim-wi-31', { latitudeDeg: 60 }, 1.0);
    const rotPole = runSimulation('sim-wi-31', { latitudeDeg: 90 }, 1.0);
    expect(Number(rotEq.readouts.find((r) => r.label.includes('Vận tốc tiếp tuyến'))?.value)).toBeCloseTo(465.0, 1);
    expect(Number(rot60.readouts.find((r) => r.label.includes('Vận tốc tiếp tuyến'))?.value)).toBeCloseTo(232.5, 1);
    expect(Number(rotPole.readouts.find((r) => r.label.includes('Vận tốc tiếp tuyến'))?.value)).toBe(0);

    // 15. What If? Batch 2 sim-wi-39: Wet-Bulb (Stull) & 35 C threshold
    const wbDry = runSimulation('sim-wi-39', { dryTempC: 40, relHumidityPct: 20 });
    const wbLethal = runSimulation('sim-wi-39', { dryTempC: 38, relHumidityPct: 85 });
    expect(Number(wbDry.readouts.find((r) => r.label.includes('Nhiệt độ bầu ướt'))?.value)).toBeLessThan(24);
    expect(Number(wbLethal.readouts.find((r) => r.label.includes('Nhiệt độ bầu ướt'))?.value)).toBeGreaterThan(35);
    expect(wbLethal.readouts.find((r) => r.label.includes('Trạng thái'))?.value).toContain('35 °C');

    // 16. What If? Batch 2 sim-wi-46: Pi rounding error on Neptune orbit (4.5B km)
    const piRough = runSimulation('sim-wi-46', { piPrecisionMode: 0, orbitRadiusBillionKm: 4.5 });
    const piJpl = runSimulation('sim-wi-46', { piPrecisionMode: 4, orbitRadiusBillionKm: 4.5 });
    expect(piRough.readouts.find((r) => r.label.includes('Sai số chu vi'))?.value).toContain('km');
    expect(piJpl.readouts.find((r) => r.label.includes('Sai số chu vi'))?.value).toContain('mm');

    // 17. What If? Batch 2 sim-wi-47: Monty Hall N=3..20 analytical (N-1)/N & deterministic seed
    const mh3 = runSimulation('sim-wi-47', { doorCount: 3, trials: 1000, seed: 42 });
    const mh20 = runSimulation('sim-wi-47', { doorCount: 20, trials: 1000, seed: 42 });
    const mh20Repeat = runSimulation('sim-wi-47', { doorCount: 20, trials: 1000, seed: 42 });
    expect(Number(mh3.readouts.find((r) => r.label.includes('đổi cửa (N-1)/N'))?.value)).toBeCloseTo(66.67, 2);
    expect(Number(mh20.readouts.find((r) => r.label.includes('đổi cửa (N-1)/N'))?.value)).toBeCloseTo(95.0, 2);
    expect(Number(mh20.readouts.find((r) => r.label.includes('giữ cửa'))?.value)).toBeCloseTo(5.0, 2);
    expect(mh20.readouts).toEqual(mh20Repeat.readouts);

    // 18. What If? Batch 2 sim-wi-49: Darcy-Weisbach 1/D^5 scaling (halving D -> 32x delta P)
    const pipe20 = runSimulation('sim-wi-49', { diameterCm: 20, flowLps: 50, lengthKm: 1.0 });
    const pipe10 = runSimulation('sim-wi-49', { diameterCm: 10, flowLps: 50, lengthKm: 1.0 });
    const dp20 = Number(pipe20.readouts.find((r) => r.label.includes('Tổn thất áp suất'))?.value);
    const dp10 = Number(pipe10.readouts.find((r) => r.label.includes('Tổn thất áp suất'))?.value);
    expect(dp20).toBeCloseTo(126.7, 0);
    expect(dp10 / dp20).toBeCloseTo(32.0, 0);

    // 19. What If? Batch 3 sim-wi-53: GPS relativistic drift +38.7 us/day => ~11.6 km/day uncorrected
    const gpsOff = runSimulation('sim-wi-53', { daysUncorrected: 1.0, enableRelativityCorrection: 0 });
    const gpsOn = runSimulation('sim-wi-53', { daysUncorrected: 1.0, enableRelativityCorrection: 1 });
    expect(Number(gpsOff.readouts.find((r) => r.label.includes('Trôi đồng hồ ròng'))?.value)).toBeCloseTo(38.7, 1);
    expect(Number(gpsOff.readouts.find((r) => r.label.includes('Sai số vị trí'))?.value)).toBeCloseTo(11.6, 1);
    expect(Number(gpsOn.readouts.find((r) => r.label.includes('Sai số vị trí'))?.value)).toBe(0);

    // 20. What If? Batch 3 sim-wi-54: Relativistic velocity addition 0.8c + 0.8c => 0.9756c
    const relVel = runSimulation('sim-wi-54', { v1C: 0.8, v2C: 0.8 });
    expect(Number(relVel.readouts.find((r) => r.label.includes('Einstein'))?.value)).toBeCloseTo(0.9756, 4);
    expect(Number(relVel.readouts.find((r) => r.label.includes('Galilei'))?.value)).toBeCloseTo(1.6, 4);

    // 21. What If? Batch 3 sim-wi-55: Gravity tunnel through Earth => T ~ 84.4 min, half-trip ~ 42.2 min, vmax ~ 7.91 km/s
    const tunnel = runSimulation('sim-wi-55', { radiusKm: 6371, surfaceGravity: 9.81, timeScale: 600 }, 2.0);
    expect(Number(tunnel.readouts.find((r) => r.label.includes('nửa vòng'))?.value)).toBeCloseTo(42.2, 1);
    expect(Number(tunnel.readouts.find((r) => r.label.includes('Chu kỳ toàn phần'))?.value)).toBeCloseTo(84.4, 1);
    expect(Number(tunnel.readouts.find((r) => r.label.includes('Vận tốc cực đại'))?.value)).toBeCloseTo(7.91, 2);

    // 22. What If? Batch 3 sim-wi-58: Hagen-Poiseuille Q ~ r^4 => 50% radius -> 6.25% flow, 16x pressure needed
    const artery50 = runSimulation('sim-wi-58', { radiusPct: 50, pressureBoost: 1.0 });
    expect(Number(artery50.readouts.find((r) => r.label.includes('áp suất không đổi'))?.value)).toBeCloseTo(6.25, 2);
    expect(Number(artery50.readouts.find((r) => r.label.includes('Sức cản mạch'))?.value)).toBeCloseTo(16.0, 1);

    // 23. What If? Batch 3 sim-wi-59: Tsunami Green's law shoaling (4000m -> 10m gives 4.47x gain)
    const tsunami = runSimulation('sim-wi-59', { deepDepthM: 4000, shoreDepthM: 10, deepAmpM: 0.5 });
    expect(Number(tsunami.readouts.find((r) => r.label.includes('Green'))?.value)).toBeCloseTo(4.47, 2);
    expect(Number(tsunami.readouts.find((r) => r.label.includes('Biên độ sóng tại bờ'))?.value)).toBeCloseTo(2.24, 2);

    // 24. What If? Batch 3 sim-wi-64: Bayesian base-rate fallacy (0.1% prev, 99% acc => PPV ~ 9.02%)
    const bayes = runSimulation('sim-wi-64', { prevalencePct: 0.1, accuracyPct: 99.0, populationMillions: 1.0 });
    expect(Number(bayes.readouts.find((r) => r.label.includes('PPV'))?.value)).toBeCloseTo(9.02, 1);
    expect(bayes.readouts.find((r) => r.label.includes('(TP)'))?.value).toBe('990');

    // 25. What If? Batch 3 sim-wi-66: Tsiolkovsky LEO delta-v = 9.3 km/s (SSTO impossible at 350s/10%, 2-stage ~3.08%, 3-stage ~3.90%)
    const ssto = runSimulation('sim-wi-66', { ispSec: 350, structuralRatioPct: 10, stages: 1 });
    const twoStage = runSimulation('sim-wi-66', { ispSec: 350, structuralRatioPct: 10, stages: 2 });
    const threeStage = runSimulation('sim-wi-66', { ispSec: 350, structuralRatioPct: 10, stages: 3 });
    expect(ssto.readouts[0]?.value).toContain('0');
    expect(Number(twoStage.readouts[0]?.value)).toBeCloseTo(3.08, 1);
    expect(Number(threeStage.readouts[0]?.value)).toBeCloseTo(3.9, 1);

    // 26. What If? Batch 3 sim-wi-68: Monthly DCA 5M VND/mo for 20 yrs at 7%/yr => principal 1200M, FV ~ 2604.6M
    const dca = runSimulation('sim-wi-68', { monthlyMillionVnd: 5, years: 20, realAnnualRatePct: 7 });
    expect(Number(dca.readouts.find((r) => r.label.includes('tiền gốc'))?.value)).toBeCloseTo(1200.0, 1);
    expect(Number(dca.readouts.find((r) => r.label.includes('(FV)'))?.value)).toBeCloseTo(2604.6, 0);

    // 27. What If? Batch 3 sim-wi-70: Lincoln-Petersen deterministic seed reproducibility
    const lp1 = runSimulation('sim-wi-70', { truePopulation: 1000, taggedCount: 100, sampleSize: 100, seed: 42 });
    const lp2 = runSimulation('sim-wi-70', { truePopulation: 1000, taggedCount: 100, sampleSize: 100, seed: 42 });
    expect(lp1.readouts).toEqual(lp2.readouts);

    // 28. What If? Batch 4 sim-wi-72: Earth at Mars orbit 1.52 AU => flux 0.433x, bare T_eq ~ 206.5 K, ice-albedo amplification
    const marsNoIce = runSimulation('sim-wi-72', { orbitalRadiusAu: 1.52, iceAlbedoFeedback: 0 });
    const marsWithIce = runSimulation('sim-wi-72', { orbitalRadiusAu: 1.52, iceAlbedoFeedback: 1 });
    expect(Number(marsNoIce.readouts.find((r) => r.label.includes('1/a^2'))?.value)).toBeCloseTo(0.433, 3);
    expect(Number(marsNoIce.readouts.find((r) => r.label.includes('T_eq'))?.value)).toBeCloseTo(206.5, 0);
    const surfNoIce = Number(marsNoIce.readouts.find((r) => r.label.includes('bề mặt'))?.value);
    const surfWithIce = Number(marsWithIce.readouts.find((r) => r.label.includes('bề mặt'))?.value);
    expect(surfWithIce).toBeLessThan(surfNoIce - 20);

    // 29. What If? Batch 4 sim-wi-76: Pushing 1 ly steel rod (5,960 m/s) takes ~50,301 years, never instantaneous
    const steelRod = runSimulation('sim-wi-76', { lengthLy: 1.0, materialPreset: 0 });
    const diamondRod = runSimulation('sim-wi-76', { lengthLy: 1.0, materialPreset: 2 });
    expect(Number(steelRod.readouts[0]?.value)).toBeCloseTo(50301, -1);
    expect(Number(diamondRod.readouts[0]?.value)).toBeCloseTo(24983, -1);
    expect(steelRod.readouts.find((r) => r.label.includes('ánh sáng đi hết'))?.value).toBe('1');

    // 30. What If? Batch 4 sim-wi-79: Raindrop Weber breakup crosses We_crit = 12 between 5.5 mm and 6.0 mm
    const dropSmall = runSimulation('sim-wi-79', { diameterMm: 5.0 });
    const dropLarge = runSimulation('sim-wi-79', { diameterMm: 6.0 });
    const weSmall = Number(dropSmall.readouts.find((r) => r.label.includes('Weber'))?.value);
    const weLarge = Number(dropLarge.readouts.find((r) => r.label.includes('Weber'))?.value);
    expect(weSmall).toBeLessThan(12);
    expect(weLarge).toBeGreaterThan(12);
    expect(dropLarge.readouts.find((r) => r.label.includes('Trạng thái'))?.value).toContain('Vỡ tan');

    // 31. What If? Batch 4 sim-wi-84: Acoustic 1 atm ceiling ~194.1 dB RMS / 101,325 Pa peak clipping
    const splLinear = runSimulation('sim-wi-84', { splDb: 185 });
    const splClip = runSimulation('sim-wi-84', { splDb: 194 });
    const splShock = runSimulation('sim-wi-84', { splDb: 195 });
    expect(splLinear.readouts.find((r) => r.label.includes('Chế độ'))?.value).toContain('tuyến tính');
    expect(Number(splClip.readouts.find((r) => r.label.includes('đỉnh'))?.value)).toBeGreaterThan(101325);
    expect(splShock.readouts.find((r) => r.label.includes('Chế độ'))?.value).toContain('194,1 dB');

    // 32. What If? Batch 4 sim-wi-88: Ebbinghaus forgetting curve at day 30 (10 spaced sessions vs 1 cram)
    const ebb = runSimulation('sim-wi-88', { daysAfter: 30, spacedSessions: 10 });
    const retSpaced = Number(ebb.readouts[0]?.value);
    const retCram = Number(ebb.readouts[1]?.value);
    expect(retSpaced).toBeCloseTo(66.0, 0);
    expect(retCram).toBeLessThan(0.1);

    // 33. What If? Batch 4 sim-wi-93: Compound divergence 2% vs 7% over 40 years => 2.208x vs 14.974x (6.78x)
    const growth = runSimulation('sim-wi-93', { rateLowPct: 2, rateHighPct: 7, years: 40 });
    expect(Number(growth.readouts[0]?.value)).toBeCloseTo(2.208, 3);
    expect(Number(growth.readouts[1]?.value)).toBeCloseTo(14.974, 3);
    expect(Number(growth.readouts[2]?.value)).toBeCloseTo(6.78, 2);

    // 34. What If? Batch 4 sim-wi-94: Chaotic double pendulum RK4 stays synced early then diverges via Lyapunov instability
    const dpEarly = runSimulation('sim-wi-94', { theta1Deg: 125, deltaThetaDeg: 0.01 }, 0.5);
    const dpCoarse = runSimulation('sim-wi-94', { theta1Deg: 125, deltaThetaDeg: 1.0 }, 0.5);
    const earlyDiff = Number(dpEarly.readouts[0]?.value);
    const maxDiff = Number(dpEarly.readouts[1]?.value);
    const divergeFine = Number(dpEarly.readouts[2]?.value);
    const divergeCoarse = Number(dpCoarse.readouts[2]?.value);
    expect(earlyDiff).toBeLessThan(1.0);
    expect(maxDiff).toBeGreaterThan(45);
    expect(divergeCoarse).toBeLessThan(divergeFine);

    // 35. What If? Batch 4 sim-wi-96: 100 km/h head-on collision equals 100 km/h rigid wall crush energy per car (578.7 kJ)
    const crash = runSimulation('sim-wi-96', { speedKmh: 100, carMassKg: 1500, scenarioMode: 0 });
    expect(Number(crash.readouts[0]?.value)).toBeCloseTo(578.7, 1);
    expect(Number(crash.readouts[1]?.value)).toBeCloseTo(1157.4, 1);
    expect(crash.readouts[2]?.value).toBe('100');

    // 36. What If? Batch 4 sim-wi-99: 1 g gold drawn into 1 um wire => ~65.90 km
    const gold = runSimulation('sim-wi-99', { goldMassGrams: 1, wireDiameterUm: 1 });
    expect(Number(gold.readouts[0]?.value)).toBeCloseTo(65.9, 1);

    // 37. What If? Batch 4 sim-wi-100: 3x3x3 Rubik's Cube 4.3252e19 states => random walk >> 13.8B yr Universe vs 20s God's number
    const rubik = runSimulation('sim-wi-100', { movesPerSec: 1, cfopAvgMoves: 20 });
    expect(rubik.readouts[0]?.value).toBe('4.3252e19');
    expect(Number(rubik.readouts[2]?.value)).toBeGreaterThan(90);
    expect(rubik.readouts[3]?.value).toBe('20.00 s / 20.00 s');

    // 38. What If? Batch 4 sim-wi-80: thicker phone increases core temperature monotonically at fixed power
    const phoneThin5W = runSimulation('sim-wi-80', { thicknessMm: 8, powerDrawW: 5 });
    const phoneThick5W = runSimulation('sim-wi-80', { thicknessMm: 25, powerDrawW: 5 });
    const phoneThin8W = runSimulation('sim-wi-80', { thicknessMm: 8, powerDrawW: 8 });
    const phoneThick8W = runSimulation('sim-wi-80', { thicknessMm: 25, powerDrawW: 8 });
    expect(Number(phoneThin5W.readouts[0]?.value)).toBeCloseTo(21.8, 1);
    expect(Number(phoneThin5W.readouts[3]?.value)).toBeCloseTo(46.8, 1);
    expect(Number(phoneThick5W.readouts[3]?.value)).toBeGreaterThan(Number(phoneThin5W.readouts[3]?.value));
    expect(Number(phoneThick8W.readouts[3]?.value)).toBeCloseTo(65.8, 1);
    expect(Number(phoneThick8W.readouts[3]?.value)).toBeGreaterThan(Number(phoneThin8W.readouts[3]?.value));

    // 39. V3 sim-v3-01: Mariana trench depth pressure (~1086 atm at 10,935 m) & red extinguishes faster than blue
    const oceanShallow = runSimulation('sim-v3-01', { depthM: 20, clarity: 1.0 });
    const oceanDeep = runSimulation('sim-v3-01', { depthM: 10935, clarity: 1.0 });
    const redShallow = Number(oceanShallow.readouts.find((r) => r.label.includes('650nm'))?.value);
    const blueShallow = Number(oceanShallow.readouts.find((r) => r.label.includes('470nm'))?.value);
    const atmDeep = Number(oceanDeep.readouts.find((r) => r.label.includes('thủy tĩnh'))?.value);
    expect(redShallow).toBeLessThan(blueShallow);
    expect(atmDeep).toBeGreaterThan(1050);

    // 40. V3 sim-v3-02: Moon at 0.5x distance => 8.00x tidal force, 4.00x sky area, ~9.66 day orbital period
    const moonHalf = runSimulation('sim-v3-02', { distanceRatio: 0.5 });
    expect(Number(moonHalf.readouts.find((r) => r.label.includes('thủy triều'))?.value)).toBeCloseTo(8.0, 2);
    expect(Number(moonHalf.readouts.find((r) => r.label.includes('Diện tích'))?.value)).toBeCloseTo(4.0, 2);
    expect(Number(moonHalf.readouts.find((r) => r.label.includes('Chu kỳ'))?.value)).toBeCloseTo(9.7, 1);
  });
});
