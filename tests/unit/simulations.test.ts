import { describe, expect, it } from 'vitest';
import { getDefaultParams, runSimulation, SIMULATION_CATALOG } from '../../src/simulations/catalog.ts';
import { birthdayExactProbability } from '../../src/simulations/engines/mathProb.ts';

describe('60 Interactive Science Labs Verification', () => {
  it('registers all 60 distinct simulations and runs every lab without NaN or errors', () => {
    expect(SIMULATION_CATALOG).toHaveLength(60);
    const ids = new Set(SIMULATION_CATALOG.map((s) => s.id));
    expect(ids.size).toBe(60);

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
  });
});
