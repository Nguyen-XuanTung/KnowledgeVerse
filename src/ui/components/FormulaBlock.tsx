import { useEffect, useState } from 'react';
import './formula.css';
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

interface FormulaBlockProps {
  formula: FormulaBlockType;
  /** Off where the surroundings already state the conditions, example and limits. */
  showNotes?: boolean;
}

export function FormulaBlock({ formula, showNotes = true }: FormulaBlockProps) {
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
    <section className="formula" aria-label={`Công thức: ${formula.title}`}>
      <h3>{formula.title}</h3>
      <div className="formula-display">
        {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <code>{formula.latex}</code>}
      </div>
      <p>{formula.meaning}</p>

      {formula.variables.length > 0 && (
        <div className="formula-variables" role="region" aria-label="Bảng ký hiệu" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Ký hiệu</th>
                <th scope="col">Ý nghĩa</th>
                <th scope="col">Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              {formula.variables.map((v) => {
                const rendered = varHtmlMap[v.symbol];
                return (
                  <tr key={v.symbol}>
                    <td>{rendered ? <span dangerouslySetInnerHTML={{ __html: rendered }} /> : <code>{v.symbol}</code>}</td>
                    <td>{v.name}</td>
                    <td>{v.unit}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showNotes && (
        <dl className="term-list">
          <dt>Điều kiện áp dụng</dt>
          <dd>{formula.conditions}</dd>
          <dt>Ví dụ tính</dt>
          <dd>{formula.workedExample}</dd>
          <dt>Giới hạn</dt>
          <dd>{formula.limits}</dd>
        </dl>
      )}
    </section>
  );
}
