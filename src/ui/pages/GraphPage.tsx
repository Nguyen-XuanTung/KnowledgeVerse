import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { findConceptualPath, getNeighbors } from '../../domain/graph/knowledgeGraph.ts';
import type { ConceptEdge, ConceptNode } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { PagePending } from '../components/PageState.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';

const RELATION_LABELS: Record<string, string> = {
  prerequisite: 'Kiến thức nền cho',
  part_of: 'Là một phần của',
  explains: 'Giải thích cơ chế',
  causes: 'Dẫn tới',
  contributes_to: 'Góp phần tạo nên',
  contrasts_with: 'Đối lập với',
  applies_to: 'Ứng dụng trong',
  historical_context: 'Bối cảnh lịch sử của',
  related_to: 'Liên hệ với',
};

const TITLE = 'Bản đồ tri thức';

export function GraphPage() {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [concepts, setConcepts] = useState<ConceptNode[]>([]);
  const [edges, setEdges] = useState<ConceptEdge[]>([]);
  const [selectedId, setSelectedId] = useState<string>(searchParams.get('node') ?? '');
  const [targetId, setTargetId] = useState<string>('');
  const [showFullGraphDesktop, setShowFullGraphDesktop] = useState(false);

  usePageTitle(TITLE);

  useEffect(() => {
    contentClient.getGraph().then((g) => {
      setConcepts(g.concepts);
      setEdges(g.edges);
      if (!selectedId && g.concepts[0]) {
        setSelectedId(g.concepts[0].id);
      }
      if (!targetId && g.concepts[1]) {
        setTargetId(g.concepts[Math.min(10, g.concepts.length - 1)]!.id);
      }
    }).catch(() => setFailed(true));
  }, [selectedId, targetId, attempt]);

  const selectedNode = useMemo(() => concepts.find((c) => c.id === selectedId) ?? concepts[0] ?? null, [concepts, selectedId]);
  const neighbors = useMemo(
    () => (selectedNode ? getNeighbors(selectedNode.id, concepts, edges) : []),
    [selectedNode, concepts, edges],
  );

  const conceptualPath = useMemo(
    () => (selectedNode && targetId ? findConceptualPath(selectedNode.id, targetId, concepts, edges) : []),
    [selectedNode, targetId, concepts, edges],
  );

  const selectNode = (id: string) => {
    setSelectedId(id);
    setSearchParams({ node: id });
  };

  if (concepts.length === 0) {
    return <PagePending title={TITLE} failed={failed} onRetry={() => { setFailed(false); setAttempt((n) => n + 1); }} />;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
        <p className="page-subtitle">
          {concepts.length} khái niệm và {edges.length} liên kết có ý nghĩa xuyên suốt 24 lĩnh vực. Trên điện thoại hiển thị dạng danh sách liên kết rõ ràng; có thể tìm đường đi giữa hai khái niệm bất kỳ.
        </p>
      </header>

      <section className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Tìm đường liên kết tri thức</h2>
        <div className="grid-2">
          <label style={{ display: 'grid', gap: '4px', fontSize: '0.88rem' }}>
            <span>Khái niệm xuất phát</span>
            <select className="input" value={selectedId} onChange={(e) => selectNode(e.target.value)}>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '0.88rem' }}>
            <span>Khái niệm đích</span>
            <select className="input" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </label>
        </div>

        {conceptualPath.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', marginTop: '0.25rem' }}>
            {conceptualPath.map((step, idx) => (
              <span key={step.node.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                {idx > 0 && <span className="badge">{RELATION_LABELS[step.viaEdge?.relation ?? 'related_to']} →</span>}
                <button type="button" className="chip" onClick={() => selectNode(step.node.id)}>
                  {step.node.title}
                </button>
              </span>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Hai khái niệm này chưa có đường nối trực tiếp trong đồ thị hiện tại.
          </div>
        )}
      </section>

      {selectedNode && (
        <section className="surface-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{selectedNode.title}</h2>
            {selectedNode.lessonId && (
              <Link to={`/lesson/${selectedNode.lessonId}`} className="btn btn-sm btn-primary">
                Mở bài học về khái niệm này
              </Link>
            )}
          </div>
          <p style={{ margin: '0.5rem 0 1rem 0', color: 'var(--ink-secondary)' }}>{selectedNode.summary}</p>

          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '0.96rem' }}>
            Các khái niệm liên kết trực tiếp ({neighbors.length})
          </h3>
          <div className="editorial-list">
            {neighbors.map((nb, i) => (
              <div key={`${nb.edge.id}-${i}`} className="editorial-row" style={{ padding: '0.6rem 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div>
                    <span className="badge" style={{ marginRight: '0.5rem' }}>
                      {nb.direction === 'outgoing' ? RELATION_LABELS[nb.edge.relation] : `← ${RELATION_LABELS[nb.edge.relation]}`}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ border: 0, padding: 0, fontWeight: 600, color: 'var(--accent-primary)' }}
                      onClick={() => selectNode(nb.node.id)}
                    >
                      {nb.node.title}
                    </button>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                      {nb.edge.description}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Local Ego-Network SVG visualization (loads full graph only if user explicitly expands) */}
      {selectedNode && (
        <section className="surface-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Sơ đồ liên kết cục bộ quanh "{selectedNode.title}"</h3>
            <button type="button" className="btn btn-sm" onClick={() => setShowFullGraphDesktop((v) => !v)}>
              {showFullGraphDesktop ? 'Thu gọn vùng cục bộ' : 'Mở rộng thêm cụm nhánh'}
            </button>
          </div>
          <svg viewBox="0 0 640 340" role="img" aria-label={`Đồ thị xung quanh ${selectedNode.title}`} style={{ width: '100%', height: 'auto', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }}>
            {neighbors.slice(0, showFullGraphDesktop ? 16 : 8).map((nb, idx, arr) => {
              const angle = (idx / Math.max(1, arr.length)) * Math.PI * 2;
              const rx = 320 + Math.cos(angle) * 200;
              const ry = 170 + Math.sin(angle) * 120;
              return (
                <g key={nb.edge.id} onClick={() => selectNode(nb.node.id)} style={{ cursor: 'pointer' }}>
                  <line x1={320} y1={170} x2={rx} y2={ry} stroke="var(--border-control)" strokeWidth={1.5} />
                  <circle cx={rx} cy={ry} r={20} fill="var(--bg-elevated)" stroke="var(--accent-primary)" strokeWidth={2} />
                  <text x={rx} y={ry + 32} textAnchor="middle" fontSize="11" fill="currentColor" fontWeight="500">
                    {nb.node.title.slice(0, 22)}
                  </text>
                </g>
              );
            })}
            <circle cx={320} cy={170} r={30} fill="var(--accent-primary)" />
            <text x={320} y={174} textAnchor="middle" fontSize="11" fill="var(--accent-on-primary)" fontWeight="700">
              {selectedNode.title.slice(0, 14)}
            </text>
          </svg>
        </section>
      )}
    </div>
  );
}
