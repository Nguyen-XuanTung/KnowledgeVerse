import { Clock, Compass, Globe, HelpCircle, Network, PlaySquare, Route, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type { Domain } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';

const EXPLORE_MODES = [
  { to: '/paths', title: '72 lộ trình khám phá', desc: 'Chuỗi bài có thứ tự từ nhập môn đến bản chất.', icon: Route },
  { to: '/videos', title: 'Thư viện video tuyển chọn', desc: 'Video giải thích đã kiểm chứng nguồn và kèm tóm tắt.', icon: PlaySquare },
  { to: '/graph', title: 'Bản đồ tri thức', desc: 'Khám phá liên kết khái niệm xuyên 24 lĩnh vực.', icon: Network },
  { to: '/timelines', title: 'Dòng thời gian (Time Machine)', desc: 'Từ Big Bang đến lịch sử Việt Nam và công nghệ.', icon: Clock },
  { to: '/maps', title: 'Bản đồ chuyên đề (World Explorer)', desc: 'Địa lý, lịch sử, tự nhiên và Việt Nam trực quan.', icon: Globe },
  { to: '/myths', title: 'Hiểu lầm và sự thật', desc: 'Giải mã các ngộ nhận phổ biến bằng bằng chứng.', icon: ShieldAlert },
  { to: '/questions', title: 'Những câu hỏi lớn', desc: 'Phân biệt điều đã biết, chưa biết và giả thuyết mở.', icon: HelpCircle },
];

export function ExplorePage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    Promise.all([contentClient.getTaxonomy(), contentClient.getLessonIndex()]).then(([tax, idx]) => {
      setDomains(tax.domains);
      const map: Record<string, number> = {};
      for (const l of idx as LessonSummary[]) {
        map[l.domainId] = (map[l.domainId] ?? 0) + 1;
      }
      setCounts(map);
    });
  }, []);

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Khám phá vũ trụ tri thức</h1>
        <p className="page-subtitle">
          Truy cập trực tiếp theo 24 lĩnh vực, lộ trình học, dòng thời gian, bản đồ chuyên đề, video hoặc mạng lưới khái niệm.
        </p>
      </header>

      <section aria-labelledby="modes-heading">
        <h2 id="modes-heading" className="section-heading">Chế độ khám phá chuyên sâu</h2>
        <div className="grid-3">
          {EXPLORE_MODES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.to}
                to={m.to}
                className="surface-panel"
                style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}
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
      </section>

      <section aria-labelledby="domains-heading">
        <h2 id="domains-heading" className="section-heading">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Compass size={18} aria-hidden="true" /> 24 lĩnh vực tri thức
          </span>
        </h2>
        <div className="grid-2">
          {domains.map((dom) => (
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <strong style={{ fontSize: '1.02rem' }}>{dom.order}. {dom.title}</strong>
                <span className="badge tabular-nums">{counts[dom.id] ?? 0} bài</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{dom.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
