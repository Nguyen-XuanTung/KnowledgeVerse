import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getDefaultParams, runSimulation } from '../../simulations/catalog.ts';
import type { SimSpec } from '../../simulations/types.ts';
import { FormulaBlock } from './FormulaBlock.tsx';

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
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1rem' }}>
      <div className="notice-box">
        <strong>Câu hỏi khám phá:</strong> {spec.explorationQuestion}
      </div>

      <div className="surface-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span className="badge badge-info">
            {spec.modelType === 'quantitative' ? 'Mô hình định lượng có phương trình' : 'Mô hình minh họa cơ chế'}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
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
                    setStepIdx((s) => s + 1);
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
        </div>

        <div style={{ border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: '#FFFFFF' }}>
          <svg
            viewBox={`0 0 ${frame.width} ${frame.height}`}
            role="img"
            aria-label={`Đồ thị mô phỏng ${spec.title}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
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
                      <text x={shape.x + shape.w / 2} y={shape.y + shape.h / 2 + 4} textAnchor="middle" fontSize="11" fill="#111827" fontWeight="600">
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

        {/* Live Numeric Readouts */}
        <div className="grid-3" style={{ marginTop: '0.9rem', gap: '0.6rem' }}>
          {frame.readouts.map((r) => (
            <div key={r.label} style={{ padding: '0.6rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>{r.label}</div>
              <div className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                {r.value} {r.unit ?? ''}
              </div>
            </div>
          ))}
        </div>

        <p style={{ margin: '0.85rem 0 0 0', fontSize: '0.92rem' }}>
          <strong>Giải thích kết quả:</strong> {frame.interpretation}
        </p>
      </div>

      {/* Touch-friendly Sliders */}
      <div className="surface-panel">
        <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem' }}>Thông số điều chỉnh</h3>
        <div className="grid-2">
          {spec.parameters.map((param) => {
            const val = params[param.key] ?? param.defaultValue;
            return (
              <label key={param.key} style={{ display: 'grid', gap: '6px', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{param.label}</span>
                  <strong className="tabular-nums">
                    {val} {param.unit ?? ''}
                  </strong>
                </div>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  value={val}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setParams((prev) => ({ ...prev, [param.key]: num }));
                  }}
                  style={{ minHeight: '44px', touchAction: 'manipulation', accentColor: 'var(--accent-primary)' }}
                />
              </label>
            );
          })}
        </div>
      </div>

      <FormulaBlock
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

      <div className="surface-panel" style={{ fontSize: '0.9rem', display: 'grid', gap: '0.5rem' }}>
        <div><strong>Mô tả mô hình:</strong> {spec.modelExplanation}</div>
        <div><strong>Bài tập thử nghiệm:</strong> {spec.challengePrompt}</div>
        <div>
          <strong>Giả định:</strong> {spec.assumptions.join(' · ')}
        </div>
        <div>
          <strong>Giới hạn mô hình:</strong> {spec.limitations.join(' · ')}
        </div>
      </div>
    </div>
  );
}
