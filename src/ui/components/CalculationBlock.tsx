import { useMemo, useState } from 'react';
import { evaluateWhatIfPreset } from '../../domain/calculations/whatIfCalculators.ts';
import type { CalculationSpec, WhatIfParameter } from '../../domain/schemas/whatIf.ts';
import { labelVi, PARAMETER_BASIS_VI } from '../utils/labelsVi.ts';

interface CalculationBlockProps {
  spec: CalculationSpec;
  parameters?: WhatIfParameter[];
}

export function CalculationBlock({ spec, parameters = [] }: CalculationBlockProps) {
  const initialInputs = useMemo(() => {
    const out: Record<string, number> = {};
    for (const inp of spec.interactiveInputs ?? []) {
      out[inp.key] = inp.defaultValue;
    }
    return out;
  }, [spec.interactiveInputs]);

  const [inputs, setInputs] = useState<Record<string, number>>(initialInputs);

  const liveResult = useMemo(() => {
    if (!spec.computePreset) return null;
    return evaluateWhatIfPreset(spec.computePreset, inputs);
  }, [spec.computePreset, inputs]);

  return (
    <section
      className="surface-panel"
      aria-label={`Ước lượng và tính toán: ${spec.title}`}
      style={{ margin: '1.25rem 0', display: 'grid', gap: '0.85rem' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{spec.title}</h3>
        <span className="badge badge-info">Ước lượng khoa học</span>
      </div>

      {parameters.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-hairline)', textAlign: 'left' }}>
                <th style={{ padding: '6px 8px' }}>Đại lượng</th>
                <th style={{ padding: '6px 8px' }}>Giá trị</th>
                <th style={{ padding: '6px 8px' }}>Phân loại nguồn</th>
              </tr>
            </thead>
            <tbody>
              {parameters.map((p, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                  <td style={{ padding: '6px 8px' }}>
                    {p.name}
                    {p.symbol ? ` (${p.symbol})` : ''}
                  </td>
                  <td style={{ padding: '6px 8px' }} className="tabular-nums">
                    {p.value} {p.unit}
                    {p.uncertainty ? ` (${p.uncertainty})` : ''}
                  </td>
                  <td style={{ padding: '6px 8px' }}>{labelVi(PARAMETER_BASIS_VI, p.basis)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {spec.steps.map((st, idx) => (
          <div
            key={idx}
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-surface)',
              fontSize: '0.9rem',
            }}
          >
            <div style={{ fontWeight: 600 }}>Bước {idx + 1}: {st.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', marginTop: '2px', overflowX: 'auto' }}>
              {st.expression} = <strong>{st.result}</strong>
            </div>
            {st.note && (
              <div style={{ color: 'var(--ink-secondary)', fontSize: '0.82rem', marginTop: '3px' }}>{st.note}</div>
            )}
          </div>
        ))}
      </div>

      {spec.interactiveInputs && spec.interactiveInputs.length > 0 && liveResult && (
        <div
          style={{
            padding: '0.85rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-canvas)',
            display: 'grid',
            gap: '0.7rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <strong style={{ fontSize: '0.92rem' }}>Thử thay đổi giả định đầu vào</strong>
            <button type="button" className="btn btn-sm" onClick={() => setInputs(initialInputs)}>
              Đặt lại giả định gốc
            </button>
          </div>

          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {spec.interactiveInputs.map((inp) => (
              <label key={inp.key} style={{ display: 'grid', gap: '0.25rem', fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span>{inp.label}</span>
                  <strong className="tabular-nums">
                    {inputs[inp.key] ?? inp.defaultValue} {inp.unit}
                  </strong>
                </div>
                <input
                  type="range"
                  min={inp.min}
                  max={inp.max}
                  step={inp.step}
                  value={inputs[inp.key] ?? inp.defaultValue}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      [inp.key]: Number(e.target.value),
                    }))
                  }
                />
              </label>
            ))}
          </div>

          <div className="notice-box" role="status">
            <div><strong>Kết quả suy ra:</strong> {liveResult.formattedResult}</div>
            <div style={{ fontSize: '0.84rem', marginTop: '4px', color: 'var(--ink-secondary)' }}>
              {liveResult.rangeNote}
            </div>
            <div style={{ fontSize: '0.84rem', marginTop: '4px' }}>{liveResult.interpretation}</div>
          </div>
        </div>
      )}

      <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', display: 'grid', gap: '0.25rem' }}>
        <div><strong>Khoảng bất định:</strong> {spec.uncertaintyRange}</div>
        <div><strong>Kiểm tra chéo độc lập:</strong> {spec.independentCheck}</div>
      </div>
    </section>
  );
}
