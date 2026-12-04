import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SIMULATION_CATALOG } from '../../simulations/catalog.ts';
import type { SimCategory } from '../../simulations/types.ts';

const CATEGORY_LABELS: Record<SimCategory | 'all', string> = {
  all: 'Tất cả (60)',
  astronomy_physics: 'Thiên văn và Vật lý (16)',
  chemistry_biology: 'Hóa học và Sinh học (12)',
  earth_environment: 'Trái Đất và Môi trường (7)',
  math_probability: 'Toán học và Xác suất (10)',
  economics_finance: 'Kinh tế và Tài chính (6)',
  tech_ai: 'Công nghệ và AI (9)',
};

export function LabsPage() {
  const [cat, setCat] = useState<SimCategory | 'all'>('all');
  const filtered = cat === 'all' ? SIMULATION_CATALOG : SIMULATION_CATALOG.filter((s) => s.category === cat);

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Phòng thí nghiệm tương tác</h1>
        <p className="page-subtitle">
          60 mô phỏng khoa học, toán học, kinh tế và trí tuệ nhân tạo chạy trực tiếp trên thiết bị, cho phép thay đổi tham số và kiểm chứng phương trình.
        </p>

        <div className="chip-row" style={{ marginTop: '1rem' }}>
          {(Object.keys(CATEGORY_LABELS) as Array<SimCategory | 'all'>).map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={cat === key}
              onClick={() => setCat(key)}
            >
              {CATEGORY_LABELS[key]}
            </button>
          ))}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span className="badge tabular-nums">#{sim.order}</span>
              <span className="badge">{sim.modelType === 'quantitative' ? 'Định lượng' : 'Minh họa'}</span>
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
