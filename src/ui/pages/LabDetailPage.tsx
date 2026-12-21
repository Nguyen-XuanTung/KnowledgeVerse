import { Link, useParams } from 'react-router-dom';
import { getSimulationSpec } from '../../simulations/catalog.ts';
import { RelatedReading } from '../components/RelatedReading.tsx';
import { SimulationStage } from '../components/SimulationStage.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';

export function LabDetailPage() {
  const { simId = 'sim-01' } = useParams();
  const spec = getSimulationSpec(simId);

  usePageTitle(spec?.title);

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
      <header className="page-header" style={{ marginBottom: 0 }}>
        <nav className="crumbs" aria-label="Vị trí">
          <Link to="/explore">Khám phá</Link>
          <Link to="/labs">Phòng thí nghiệm tương tác</Link>
        </nav>
        <h1 className="page-title">{spec.title}</h1>
        <RelatedReading ids={spec.relatedLessonIds} />
      </header>

      <SimulationStage spec={spec} />
    </div>
  );
}
