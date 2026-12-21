import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SIMULATION_CATALOG } from '../../simulations/catalog.ts';
import type { SimCategory } from '../../simulations/types.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './archive.module.css';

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

  usePageTitle('Phòng thí nghiệm tương tác');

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
    <div className={styles.page}>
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

      <ul className={`${styles.list} ${styles.columns}`}>
        {filtered.map((sim) => (
          <li key={sim.id} className={styles.entry}>
            <h2><Link to={`/labs/${sim.id}`}>{sim.title}</Link></h2>
            <p>{sim.explorationQuestion}</p>
            <div className={styles.meta}>
              <span>{sim.modelType === 'quantitative' ? 'Tính bằng phương trình' : 'Minh họa nguyên lý'}</span>
              {sim.originScope === 'what_if' && <span>Từ một bài Nếu như</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
