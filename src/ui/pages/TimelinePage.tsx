import { ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Timeline } from '../../domain/schemas/index.ts';
import { formatPrecisionLabel, sortTimelineEvents } from '../../domain/timeline/timelineUtils.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';

export function TimelinePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('id') ?? '');
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    contentClient.getTimelines().then((list) => {
      setTimelines(list);
      if (!selectedId && list[0]) setSelectedId(list[0].id);
    });
  }, [selectedId]);

  const active = useMemo(() => timelines.find((t) => t.id === selectedId) ?? timelines[0] ?? null, [timelines, selectedId]);
  const events = useMemo(() => (active ? sortTimelineEvents(active.events) : []), [active]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Cỗ máy thời gian (Time Machine)</h1>
        <p className="page-subtitle">
          {timelines.length} dòng thời gian lịch sử, địa chất và vũ trụ học, ghi rõ mức độ chính xác niên đại theo bằng chứng nguồn.
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
          <select
            className="input"
            aria-label="Chọn dòng thời gian"
            value={active?.id ?? ''}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setSearchParams({ id: e.target.value });
            }}
            style={{ flex: '1 1 260px' }}
          >
            {timelines.map((t) => (
              <option key={t.id} value={t.id}>{t.title} ({t.eraLabel})</option>
            ))}
          </select>

          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))} aria-label="Thu gọn mật độ dòng thời gian">
            <ZoomOut size={16} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))} aria-label="Giãn dòng thời gian">
            <ZoomIn size={16} aria-hidden="true" />
          </button>
        </div>
      </header>

      {active && (
        <section className="surface-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{active.title}</h2>
            <span className="badge">{active.eraLabel}</span>
          </div>
          <p style={{ margin: '0 0 1.25rem 0', color: 'var(--ink-secondary)' }}>{active.description}</p>

          <div style={{ borderLeft: '2px solid var(--accent-primary)', paddingLeft: '1rem', display: 'grid', gap: `${1.1 * zoom}rem` }}>
            {events.map((ev) => (
              <article key={ev.id} style={{ position: 'relative' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <strong style={{ color: 'var(--accent-primary)' }}>{ev.displayDate}</strong>
                  <span className="badge">{formatPrecisionLabel(ev.precision)}</span>
                  <span className="badge">{ev.location}</span>
                </div>
                <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem' }}>{ev.title}</h3>
                <p style={{ margin: '0 0 0.3rem 0', fontSize: '0.9rem' }}>{ev.summary}</p>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  <strong>Bối cảnh:</strong> {ev.context} | <strong>Tầm ảnh hưởng:</strong> {ev.impact}
                </div>
                {ev.lessonId && (
                  <div style={{ marginTop: '0.35rem' }}>
                    <Link to={`/lesson/${ev.lessonId}`} style={{ fontSize: '0.84rem' }}>Đọc bài học liên quan</Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
