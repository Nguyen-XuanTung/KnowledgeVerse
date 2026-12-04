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
      const frame = runSimulation(spec.id, defaults, 1.5, 5);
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
