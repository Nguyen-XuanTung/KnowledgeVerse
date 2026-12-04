import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Domain, MythFact } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { labelVi, VERIFICATION_STATUS_VI } from '../utils/labelsVi.ts';

export function MythsPage() {
  const [myths, setMyths] = useState<MythFact[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainFilter, setDomainFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    Promise.all([contentClient.getMyths(), contentClient.getTaxonomy()]).then(([m, t]) => {
      setMyths(m);
      setDomains(t.domains);
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myths.filter((m) => {
      if (domainFilter !== 'all' && m.domainId !== domainFilter) return false;
      if (q && !m.claim.toLowerCase().includes(q) && !m.accurateUnderstanding.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [myths, domainFilter, query]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Hiểu lầm phổ biến và sự thật</h1>
        <p className="page-subtitle">
          {myths.length} nhận định phổ biến được đối chiếu bằng chứng khoa học, phân tách phần đúng một phần với điều gây hiểu nhầm.
        </p>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <input
            type="search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lọc theo từ khóa hiểu lầm..."
            style={{ flex: '1 1 220px' }}
          />
          <select className="input" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} style={{ flex: '0 1 240px' }}>
            <option value="all">Tất cả 24 lĩnh vực ({myths.length})</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </select>
        </div>
      </header>

      <div style={{ display: 'grid', gap: '0.9rem' }}>
        {filtered.slice(0, 80).map((m) => (
          <article key={m.id} className="surface-panel" style={{ display: 'grid', gap: '0.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className={`badge ${m.shortVerdict === 'Sai' ? 'badge-danger' : 'badge-warning'}`}>{m.shortVerdict}</span>
              <span className="badge">{labelVi(VERIFICATION_STATUS_VI, m.verificationStatus)}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>"{m.claim}"</h2>
            {m.whatIsTrue && <div style={{ fontSize: '0.88rem' }}><strong>Phần có cơ sở:</strong> {m.whatIsTrue}</div>}
            <div style={{ fontSize: '0.88rem' }}><strong>Điểm sai:</strong> {m.whatIsFalse}</div>
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}><strong>Vì sao dễ nhầm:</strong> {m.whyMisconceptionExists}</div>
            <div style={{ fontSize: '0.88rem' }}><strong>Cách hiểu đúng:</strong> {m.accurateUnderstanding}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>Bằng chứng: {m.evidence}</div>
            {m.relatedLessonIds[0] && (
              <div>
                <Link to={`/lesson/${m.relatedLessonIds[0]}`} style={{ fontSize: '0.84rem' }}>Đọc bài học gốc</Link>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
