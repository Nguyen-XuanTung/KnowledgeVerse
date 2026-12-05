import {
  BookOpen,
  Clock,
  Compass,
  FlaskConical,
  Globe,
  HelpCircle,
  Layers,
  Network,
  PlaySquare,
  Route,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type { Domain, EditorialCollection, LessonProgress } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';

const QUESTION_MODES = [
  { to: '/what-if', title: 'Nếu như... (What If?)', desc: 'Hàng loạt câu hỏi giả định kỳ lạ được giải thích bằng khoa học và ước lượng Fermi.', icon: Sparkles },
  { to: '/myths', title: 'Hiểu lầm và sự thật', desc: 'Giải mã những ngộ nhận phổ biến bằng bằng chứng khoa học cụ thể.', icon: ShieldAlert },
  { to: '/questions', title: 'Những câu hỏi lớn', desc: 'Phân biệt rạch ròi điều đã biết, giả thuyết và câu hỏi chưa có đáp án.', icon: HelpCircle },
  { to: '/paths', title: 'Hiện tượng đời sống & Lộ trình', desc: 'Đi từ câu hỏi gần gũi hằng ngày đến nguyên lý tự nhiên phía sau.', icon: BookOpen },
];

const VISUAL_MODES = [
  { to: '/videos', title: 'Thư viện Video tuyển chọn', desc: 'Video giải thích đã xác minh nguồn, có tóm tắt tiếng Việt và nhãn phụ đề trung thực.', icon: PlaySquare },
  { to: '/labs', title: 'Phòng thí nghiệm tương tác', desc: 'Điều chỉnh tham số để tự kiểm chứng quỹ đạo, xác suất, sóng và hiện tượng.', icon: FlaskConical },
  { to: '/maps', title: 'Bản đồ chuyên đề', desc: 'Địa lý tự nhiên, khí hậu, lịch sử văn minh và chủ quyền Việt Nam trực quan.', icon: Globe },
  { to: '/timelines', title: 'Dòng thời gian (Time Machine)', desc: 'Từ Vụ Nổ Lớn đến lịch sử Việt Nam, khoa học và công nghệ hiện đại.', icon: Clock },
];

const SYSTEMATIC_MODES = [
  { to: '/paths', title: '72 Lộ trình học có thứ tự', desc: 'Chuỗi bài được sắp xếp từ trực giác ban đầu đến cơ chế chuyên sâu.', icon: Route },
  { to: '/graph', title: 'Đồ thị tri thức', desc: 'Quan sát 648 khái niệm liên kết xuyên suốt 24 lĩnh vực.', icon: Network },
  { to: '/review', title: 'Ôn tập và Kiểm tra', desc: 'Củng cố hiểu biết qua thẻ nhớ SRS và bài chữa lỗi chi tiết 5 phần.', icon: Layers },
];

export function ExplorePage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [collections, setCollections] = useState<EditorialCollection[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);

  useEffect(() => {
    Promise.all([
      contentClient.getTaxonomy(),
      contentClient.getLessonIndex(),
      contentClient.getWhatIfIndex().catch(() => ({ groups: [], articles: [], collections: [] })),
      kvDb.progress.toArray(),
    ]).then(([tax, idx, wi, prog]) => {
      setDomains(tax.domains);
      setLessons(idx);
      setCollections(wi.collections);
      setProgress(prog);
    });
  }, []);

  const progressMap = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);

  const domainCounts = useMemo(() => {
    const map: Record<string, { total: number; unread: number; read: number }> = {};
    for (const l of lessons) {
      const st = resolveReadingStatus(progressMap.get(l.id));
      const cur = map[l.domainId] ?? { total: 0, unread: 0, read: 0 };
      cur.total += 1;
      if (st === 'read') cur.read += 1;
      else if (st === 'unread') cur.unread += 1;
      map[l.domainId] = cur;
    }
    return map;
  }, [lessons, progressMap]);

  const renderCardGrid = (items: typeof QUESTION_MODES) => (
    <div className="grid-2">
      {items.map((m) => {
        const Icon = m.icon;
        return (
          <Link
            key={`${m.to}-${m.title}`}
            to={m.to}
            className="surface-panel"
            style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
              <Icon size={18} aria-hidden="true" />
              <span>{m.title}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{m.desc}</p>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Khám phá vũ trụ tri thức</h1>
        <p className="page-subtitle">
          Chọn cách tiếp cận phù hợp với bạn: đọc theo câu hỏi giả định, xem trực quan, học có lộ trình hay duyệt theo 24 lĩnh vực.
        </p>
      </header>

      <section aria-labelledby="exp-questions">
        <h2 id="exp-questions" className="section-heading">1. Khám phá theo câu hỏi</h2>
        {renderCardGrid(QUESTION_MODES)}
      </section>

      <section aria-labelledby="exp-visual">
        <h2 id="exp-visual" className="section-heading">2. Khám phá trực quan</h2>
        {renderCardGrid(VISUAL_MODES)}
      </section>

      <section aria-labelledby="exp-system">
        <h2 id="exp-system" className="section-heading">3. Học có hệ thống</h2>
        {renderCardGrid(SYSTEMATIC_MODES)}
      </section>

      {collections.length > 0 && (
        <section aria-labelledby="exp-collections">
          <div className="section-heading">
            <h2 id="exp-collections" style={{ margin: 0, fontSize: '1.1rem' }}>Bộ sưu tập theo sở thích</h2>
            <Link to="/what-if" style={{ fontSize: '0.88rem' }}>Xem tất cả ({collections.length})</Link>
          </div>
          <div className="grid-3">
            {collections.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/what-if?collection=${c.id}`}
                className="surface-panel"
                style={{ textDecoration: 'none', color: 'inherit', display: 'grid', gap: '0.25rem' }}
              >
                <strong>{c.title}</strong>
                <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{c.subtitle}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="domains-heading">
        <h2 id="domains-heading" className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Compass size={18} aria-hidden="true" /> 4. Kiến thức nền theo 24 lĩnh vực
          </span>
        </h2>
        <div className="grid-2">
          {domains.map((dom) => {
            const c = domainCounts[dom.id] ?? { total: 0, unread: 0, read: 0 };
            return (
              <Link
                key={dom.id}
                to={`/domain/${dom.id}`}
                className="surface-panel"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  borderLeft: `4px solid ${dom.accentHue}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.02rem' }}>{dom.order}. {dom.title}</strong>
                  <span className="badge tabular-nums">
                    {c.total} bài{c.read > 0 ? ` | Đã đọc ${c.read}` : ''}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{dom.summary}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
