import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SIMULATION_CATALOG } from '../../simulations/catalog.ts';
import type { SimCategory } from '../../simulations/types.ts';

const CATEGORY_TITLES: Record<SimCategory | 'all', string> = {
  all: 'Tất cả',
  astronomy_physics: 'Thiên văn và Vật lý',
  chemistry_biology: 'Hóa học và Sinh học',
  earth_environment: 'Trái Đất và Môi trường',
  math_probability: 'Toán học và Xác suất',
  economics_finance: 'Kinh tế và Tài chính',
  tech_ai: 'Công nghệ và AI',
};

export function LabsPage() {
  const [cat, setCat] = useState<SimCategory | 'all'>('all');
  const [scope, setScope] = useState<'all' | 'core' | 'what_if'>('all');

  const scopedCatalog = useMemo(() => {
    if (scope === 'all') return SIMULATION_CATALOG;
    if (scope === 'what_if') return SIMULATION_CATALOG.filter((s) => s.originScope === 'what_if');
    return SIMULATION_CATALOG.filter((s) => s.originScope !== 'what_if');
  }, [scope]);

  const filtered = useMemo(
    () => (cat === 'all' ? scopedCatalog : scopedCatalog.filter((s) => s.category === cat)),
    [cat, scopedCatalog],
  );

  const coreCount = SIMULATION_CATALOG.filter((s) => s.originScope !== 'what_if').length;
  const whatIfCount = SIMULATION_CATALOG.filter((s) => s.originScope === 'what_if').length;

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Phòng thí nghiệm tương tác</h1>
        <p className="page-subtitle">
          {SIMULATION_CATALOG.length} mô phỏng khoa học, toán học, kinh tế và trí tuệ nhân tạo chạy trực tiếp trên trình duyệt ({coreCount} mô phỏng nền và {whatIfCount} mô phỏng tình huống Nếu như).
        </p>

        <div className="chip-row" style={{ marginTop: '0.85rem' }} role="group" aria-label="Phân nhóm phòng thí nghiệm">
          <button type="button" className="chip" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
            Tất cả ({SIMULATION_CATALOG.length})
          </button>
          <button type="button" className="chip" aria-pressed={scope === 'core'} onClick={() => setScope('core')}>
            Kiến thức nền ({coreCount})
          </button>
          {whatIfCount > 0 && (
            <button type="button" className="chip" aria-pressed={scope === 'what_if'} onClick={() => setScope('what_if')}>
              Tình huống Nếu như ({whatIfCount})
            </button>
          )}
        </div>

        <div className="chip-row" style={{ marginTop: '0.6rem' }}>
          {(Object.keys(CATEGORY_TITLES) as Array<SimCategory | 'all'>).map((key) => {
            const count = key === 'all' ? scopedCatalog.length : scopedCatalog.filter((s) => s.category === key).length;
            return (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={cat === key}
                onClick={() => setCat(key)}
              >
                {CATEGORY_TITLES[key]} ({count})
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid-2">
        {filtered.map((sim) => (
          <Link
            key={sim.id}
            to={`/labs/${sim.id}`}
            className="surface-panel"
            style={{ textDecoration: 'none', color: 'inherit', display: 'grid', gap: '0.35rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge tabular-nums">#{sim.order}</span>
              <div className="chip-row">
                {sim.originScope === 'what_if' && <span className="badge badge-info">Nếu như</span>}
                <span className="badge">{sim.modelType === 'quantitative' ? 'Định lượng' : 'Minh họa'}</span>
              </div>
            </div>
            <strong style={{ fontSize: '1.02rem' }}>{sim.title}</strong>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              {sim.explorationQuestion}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
