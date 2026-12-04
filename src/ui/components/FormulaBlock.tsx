import { useEffect, useState } from 'react';
import type { FormulaBlock as FormulaBlockType } from '../../domain/schemas/index.ts';

let katexLoader: Promise<typeof import('katex')> | null = null;

async function loadKatex() {
  if (!katexLoader) {
    katexLoader = Promise.all([
      import('katex'),
      import('katex/dist/katex.min.css'),
    ]).then(([mod]) => mod);
  }
  return katexLoader;
}

export function FormulaBlock({ formula }: { formula: FormulaBlockType }) {
  const [html, setHtml] = useState<string>('');
  const [varHtmlMap, setVarHtmlMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;
    loadKatex()
      .then((katex) => {
        if (!mounted) return;
        const rendered = katex.default.renderToString(formula.latex, {
          displayMode: true,
          throwOnError: false,
          strict: false,
        });
        const vars: Record<string, string> = {};
        for (const v of formula.variables) {
          vars[v.symbol] = katex.default.renderToString(v.symbol, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
        }
        setHtml(rendered);
        setVarHtmlMap(vars);
      })
      .catch(() => {
        if (mounted) setHtml('');
      });
    return () => {
      mounted = false;
    };
  }, [formula.latex, formula.variables]);

  return (
    <section className="surface-panel" style={{ marginBottom: '1rem' }} aria-label={`Công thức: ${formula.title}`}>
      <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>{formula.title}</h3>
      <div
        style={{
          overflowX: 'auto',
          padding: '0.75rem',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-sm)',
          textAlign: 'center',
        }}
      >
        {html ? (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code style={{ fontFamily: 'var(--font-mono)' }}>{formula.latex}</code>
        )}
      </div>

      <p style={{ margin: '0.75rem 0 0.5rem 0', fontSize: '0.94rem' }}>{formula.meaning}</p>

      {formula.variables.length > 0 && (
        <div style={{ overflowX: 'auto', marginBottom: '0.5rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-hairline)', textAlign: 'left' }}>
                <th style={{ padding: '6px 8px' }}>Ký hiệu</th>
                <th style={{ padding: '6px 8px' }}>Ý nghĩa</th>
                <th style={{ padding: '6px 8px' }}>Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              {formula.variables.map((v) => {
                const renderedSym = varHtmlMap[v.symbol];
                return (
                  <tr key={v.symbol} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                    <td style={{ padding: '6px 8px' }}>
                      {renderedSym ? (
                        <span dangerouslySetInnerHTML={{ __html: renderedSym }} />
                      ) : (
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{v.symbol}</span>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px' }}>{v.name}</td>
                    <td style={{ padding: '6px 8px' }}>{v.unit}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', display: 'grid', gap: '4px' }}>
        <div><strong>Điều kiện áp dụng:</strong> {formula.conditions}</div>
        <div><strong>Ví dụ tính:</strong> {formula.workedExample}</div>
        <div><strong>Giới hạn:</strong> {formula.limits}</div>
      </div>
    </section>
  );
}
