import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getSimulationSpec } from '../../simulations/catalog.ts';
import { SimulationStage } from '../components/SimulationStage.tsx';

export function LabDetailPage() {
  const { simId = 'sim-01' } = useParams();
  const spec = getSimulationSpec(simId);

  if (!spec) {
    return (
      <div className="surface-panel">
        <p>Không tìm thấy mô phỏng {simId}.</p>
        <Link to="/labs" className="btn btn-primary">Quay lại Phòng thí nghiệm</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1.25rem' }}>
      <div>
        <Link to="/labs" className="btn btn-sm btn-ghost">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Tất cả 60 thí nghiệm</span>
        </Link>
      </div>

      <header className="page-header" style={{ marginBottom: 0 }}>
        <div className="chip-row" style={{ marginBottom: '0.5rem' }}>
          <span className="badge tabular-nums">Mô phỏng #{spec.order}</span>
          {spec.relatedLessonIds.map((lid) => (
            <Link key={lid} to={`/lesson/${lid}`} className="chip">
              Bài học liên quan ({lid})
            </Link>
          ))}
        </div>
        <h1 className="page-title">{spec.title}</h1>
      </header>

      <SimulationStage spec={spec} />
    </div>
  );
}
