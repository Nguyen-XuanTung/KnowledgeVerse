import { ArrowRight, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AnthologyV2 } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';

export function AnthologiesPage() {
  const [anthologies, setAnthologies] = useState<AnthologyV2[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void contentClient
      .getV2Anthologies()
      .then((list) => {
        if (active) {
          setAnthologies(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải các tuyển tập...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div className="magazine-kicker">
          <BookOpen size={14} aria-hidden="true" />
          <span>Tuyển tập chuyên đề</span>
        </div>
        <h1 className="page-title">Đọc liền mạch như một cuốn sách nhỏ</h1>
        <p className="page-subtitle">
          Mỗi tuyển tập xâu chuỗi các câu chuyện từ nhiều chuyên mục thành một mạch kể thống nhất. Bạn có thể đọc từng chương, nghe nối tiếp trọn bộ hoặc tải offline cho chuyến đi.
        </p>
      </header>

      {anthologies.length === 0 ? (
        <div className="surface-panel">Các tuyển tập đang được biên tập và sắp xếp.</div>
      ) : (
        <div className="grid-2">
          {anthologies.map((ant, idx) => (
            <Link
              key={ant.id}
              to={`/anthology/${ant.slug}`}
              className="anthology-card"
              style={{ borderLeftColor: ant.accentTone }}
            >
              <div style={{ display: 'grid', gap: '0.45rem' }}>
                <div className="story-meta-line">
                  <span className="badge">Tuyển tập {idx + 1}</span>
                  <span className="badge tabular-nums">{ant.storyIds.length} chương</span>
                  <span className="tabular-nums">{ant.estimatedMinutes} phút đọc trọn bộ</span>
                </div>
                <h2 className="story-card-title" style={{ fontSize: '1.3rem' }}>{ant.title}</h2>
                <p className="story-card-dek">{ant.subtitle}</p>
              </div>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--accent-primary)', fontSize: '0.9rem', fontWeight: 600 }}>
                <span>Mở mục lục chương</span>
                <ArrowRight size={15} aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
