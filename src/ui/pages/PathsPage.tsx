import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Domain, LearningPath } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { downloadOfflinePack } from '../../infrastructure/offlineManager.ts';

export function PathsPage() {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainFilter, setDomainFilter] = useState('all');
  const [savedPathIds, setSavedPathIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    contentClient.getTaxonomy().then((tax) => {
      setPaths(tax.paths);
      setDomains(tax.domains);
    });
  }, []);

  const domainMap = new Map(domains.map((d) => [d.id, d.title]));
  const filtered = domainFilter === 'all' ? paths : paths.filter((p) => p.domainId === domainFilter);

  const handleSaveOffline = async (p: LearningPath) => {
    await downloadOfflinePack({
      packId: `path:${p.id}`,
      title: p.title,
      kind: 'path',
      domainIds: [p.domainId],
      assetIds: [],
    });
    setSavedPathIds((prev) => new Set([...prev, p.id]));
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">72 lộ trình khám phá có thứ tự</h1>
        <p className="page-subtitle">
          Mỗi lộ trình sắp xếp các bài học theo trật tự trực giác đến cơ chế để người mới bắt đầu có thể theo dõi từng bước.
        </p>

        <select
          className="input"
          aria-label="Lọc lộ trình theo lĩnh vực"
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          style={{ marginTop: '1rem', maxWidth: '360px' }}
        >
          <option value="all">Tất cả 24 lĩnh vực ({paths.length} lộ trình)</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
      </header>

      <div className="grid-2">
        {filtered.map((p) => (
          <article key={p.id} className="surface-panel" style={{ display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge">{domainMap.get(p.domainId) ?? p.domainId}</span>
              <span className="badge">{p.lessonIds.length} bài · ~{p.estimatedMinutes} phút</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{p.title}</h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{p.description}</p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
              {p.lessonIds[0] && (
                <Link to={`/lesson/${p.lessonIds[0]}`} className="btn btn-sm btn-primary">
                  Mở bài đầu tiên
                </Link>
              )}
              <button type="button" className="btn btn-sm" onClick={() => void handleSaveOffline(p)}>
                <Download size={14} aria-hidden="true" />
                <span>{savedPathIds.has(p.id) ? 'Đã tải offline' : 'Tải lộ trình'}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
