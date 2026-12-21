import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { Branch, Domain, LearningPath, Lesson, LessonProgress } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { PageLoading } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { DIFFICULTY_VI, EPISTEMIC_LABELS_VI, labelVi } from '../utils/labelsVi.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';

export function DomainPage() {
  const { domainId = 'dom-01' } = useParams();
  const [domain, setDomain] = useState<Domain | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progressById, setProgressById] = useState<Record<string, LessonProgress>>({});
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [loading, setLoading] = useState(true);

  usePageTitle(domain?.title);

  useEffect(() => {
    let mounted = true;
    Promise.all([contentClient.getTaxonomy(), contentClient.getDomainShard(domainId), kvDb.progress.toArray()])
      .then(([tax, shard, prog]) => {
        if (!mounted) return;
        setDomain(shard.domain);
        setLessons(shard.lessons);
        setBranches(tax.branches.filter((b) => b.domainId === domainId));
        setPaths(tax.paths.filter((p) => p.domainId === domainId));
        const map: Record<string, LessonProgress> = {};
        for (const p of prog) map[p.lessonId] = p;
        setProgressById(map);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [domainId]);

  if (loading) return <PageLoading label="Đang mở lĩnh vực…" />;
  if (!domain) return <div className="surface-panel">Không tìm thấy lĩnh vực này.</div>;

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div>
        <Link to="/explore" className="btn btn-sm btn-ghost">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại 24 lĩnh vực</span>
        </Link>
      </div>

      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{domain.title}</h1>
        <p className="page-subtitle">{domain.summary}</p>
        {domain.cautionNotice && (
          <div className="notice-box notice-warning" style={{ marginTop: '0.85rem' }}>
            {domain.cautionNotice}
          </div>
        )}
      </header>

      {paths.length > 0 && (
        <section>
          <h2 className="section-heading">Lộ trình học đề xuất</h2>
          <div className="grid-3">
            {paths.map((p) => (
              <div key={p.id} className="surface-panel" style={{ display: 'grid', gap: '0.4rem' }}>
                <strong>{p.title}</strong>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>{p.description}</p>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--ink-muted)' }}>
                  {p.lessonIds.length} bài, khoảng {p.estimatedMinutes} phút
                </div>
                {p.lessonIds[0] && (
                  <Link to={`/lesson/${p.lessonIds[0]}`} className="btn btn-sm btn-primary" style={{ marginTop: '0.25rem' }}>
                    Bắt đầu lộ trình
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-heading">
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Các nhánh kiến thức ({branches.length})</h2>
          <button type="button" className="chip" aria-pressed={onlyUnread} onClick={() => setOnlyUnread((u) => !u)}>
            Chỉ hiện bài chưa đọc
          </button>
        </div>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {branches.map((br) => {
            const brLessons = lessons.filter(
              (l) => l.branchId === br.id && (!onlyUnread || resolveReadingStatus(progressById[l.id]) === 'unread'),
            );
            return (
              <div key={br.id} className="surface-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.04rem' }}>{br.title}</h3>
                  <span className="badge">{labelVi(DIFFICULTY_VI, br.difficulty)}</span>
                </div>
                <p style={{ margin: '0.35rem 0 0.75rem 0', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  Mục tiêu: {br.learningGoal}
                </p>
                {brLessons.length > 0 ? (
                  <div className="editorial-list">
                    {brLessons.map((les) => (
                      <div key={les.id} className="editorial-row" style={{ padding: '0.65rem 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ marginBottom: '4px' }}>
                              <ReadingStatusBadge progress={progressById[les.id]} compact />
                            </div>
                            <Link to={`/lesson/${les.id}`} style={{ fontWeight: 600 }}>
                              {les.title}
                            </Link>
                            <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                              {les.readingMinutesExplore} phút | {labelVi(EPISTEMIC_LABELS_VI, les.epistemicStatus)}
                            </div>
                          </div>
                          <Link to={`/lesson/${les.id}`} className="btn btn-sm">
                            <span>Đọc</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                    Nhánh đang được cập nhật thêm bài viết mới.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
