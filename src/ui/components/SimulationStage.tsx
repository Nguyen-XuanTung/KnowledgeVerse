import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getDefaultParams, runSimulation } from '../../simulations/catalog.ts';
import { inkOn } from '../utils/inkOn.ts';
import type { SimSpec } from '../../simulations/types.ts';
import { FormulaBlock } from './FormulaBlock.tsx';
import './simulation.css';

export function SimulationStage({ spec }: { spec: SimSpec }) {
  const [params, setParams] = useState<Record<string, number>>(() => getDefaultParams(spec));
  const [running, setRunning] = useState<boolean>(false);
  const [timeSec, setTimeSec] = useState<number>(0);
  const [stepIdx, setStepIdx] = useState<number>(0);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    setParams(getDefaultParams(spec));
    setRunning(spec.animated && !prefersReducedMotion);
    setTimeSec(0);
    setStepIdx(0);
  }, [spec, prefersReducedMotion]);

  useEffect(() => {
    if (!running || !spec.animated) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTimeSec((t) => t + dt);
      setStepIdx((s) => s + 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, spec.animated]);

  const frame = useMemo(() => runSimulation(spec.id, params, timeSec, stepIdx), [spec.id, params, timeSec, stepIdx]);

  const handleReset = () => {
    setParams(getDefaultParams(spec));
    setTimeSec(0);
    setStepIdx(0);
  };

  return (
    <div className="sim">
      <p className="sim-question">{spec.explorationQuestion}</p>

      <div className="sim-stage">
        <svg
          viewBox={`0 0 ${frame.width} ${frame.height}`}
          role="img"
          aria-label={`Đồ thị mô phỏng ${spec.title}`}
        >
          {frame.shapes.map((shape, idx) => {
            if (shape.kind === 'rect') {
              return (
                <g key={idx}>
                  <rect
                    x={shape.x}
                    y={shape.y}
                    width={shape.w}
                    height={shape.h}
                    fill={shape.fill ?? 'none'}
                    stroke={shape.stroke ?? 'none'}
                    strokeWidth={1.5}
                    rx={3}
                  />
                  {shape.label && (
                    <text x={shape.x + shape.w / 2} y={shape.y + shape.h / 2 + 4} textAnchor="middle" fontSize="11" fill={inkOn(shape.fill)} fontWeight="600">
                      {shape.label}
                    </text>
                  )}
                </g>
              );
            }
            if (shape.kind === 'circle') {
              return (
                <g key={idx}>
                  <circle
                    cx={shape.x}
                    cy={shape.y}
                    r={shape.r}
                    fill={shape.fill ?? 'none'}
                    stroke={shape.stroke ?? 'none'}
                    strokeWidth={shape.strokeWidth ?? 1.5}
                  />
                  {shape.label && (
                    <text x={shape.x} y={shape.y - shape.r - 6} textAnchor="middle" fontSize="11" fill="#111827" fontWeight="600">
                      {shape.label}
                    </text>
                  )}
                </g>
              );
            }
            if (shape.kind === 'line') {
              return (
                <line
                  key={idx}
                  x1={shape.x1}
                  y1={shape.y1}
                  x2={shape.x2}
                  y2={shape.y2}
                  stroke={shape.stroke}
                  strokeWidth={shape.strokeWidth ?? 1.5}
                  strokeDasharray={shape.dashed ? '5 4' : undefined}
                />
              );
            }
            if (shape.kind === 'polyline') {
              const ptsAttr = shape.points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
              return (
                <polyline
                  key={idx}
                  points={ptsAttr}
                  fill={shape.fill ?? 'none'}
                  stroke={shape.stroke}
                  strokeWidth={shape.strokeWidth ?? 2}
                />
              );
            }
            return (
              <text
                key={idx}
                x={shape.x}
                y={shape.y}
                fill={shape.color ?? '#111827'}
                fontSize={shape.size ?? 12}
                textAnchor={shape.align === 'center' ? 'middle' : shape.align === 'right' ? 'end' : 'start'}
                fontWeight="500"
              >
                {shape.text}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="sim-params">
        {spec.parameters.map((param) => {
          const value = params[param.key] ?? param.defaultValue;
          return (
            <label key={param.key}>
              <span>{param.label}</span>
              <strong className="tabular-nums">{value} {param.unit ?? ''}</strong>
              <input
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={value}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setParams((prev) => ({ ...prev, [param.key]: next }));
                }}
              />
            </label>
          );
        })}
      </div>

      <div className="sim-controls">
        {spec.animated && (
          <>
            <button type="button" className="btn btn-sm" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              <span>{running ? 'Tạm dừng' : 'Chạy'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setRunning(false);
                setTimeSec((t) => t + 0.25);
                setStepIdx((n) => n + 1);
              }}
            >
              <StepForward size={15} aria-hidden="true" />
              <span>Bước tiếp</span>
            </button>
          </>
        )}
        <button type="button" className="btn btn-sm" onClick={handleReset}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Đặt lại mặc định</span>
        </button>
      </div>

      <div className="sim-readouts">
        {frame.readouts.map((readout) => (
          <div key={readout.label} data-words={String(readout.value).length > 16 || undefined}>
            <span>{readout.label}</span>
            <strong className="tabular-nums">{readout.value} {readout.unit ?? ''}</strong>
          </div>
        ))}
      </div>

      <p><strong>Giải thích kết quả:</strong> {frame.interpretation}</p>

      <FormulaBlock
        showNotes={false}
        formula={{
          id: `${spec.id}-eq`,
          title: 'Phương trình và nguyên lý nền',
          latex: spec.formulaLatex,
          meaning: spec.formulaMeaning,
          variables: [],
          conditions: spec.assumptions.join('; '),
          workedExample: spec.challengePrompt,
          limits: spec.limitations.join('; '),
        }}
      />

      <dl className="term-list">
        <dt>Loại mô hình</dt>
        <dd>{spec.modelType === 'quantitative' ? 'Mô hình định lượng có phương trình' : 'Mô hình minh họa cơ chế'}. {spec.modelExplanation}</dd>
        <dt>Thử xem</dt>
        <dd>{spec.challengePrompt}</dd>
        <dt>Giả định</dt>
        <dd>{spec.assumptions.join('; ')}</dd>
        <dt>Giới hạn mô hình</dt>
        <dd>{spec.limitations.join('; ')}</dd>
      </dl>
    </div>
  );
}
