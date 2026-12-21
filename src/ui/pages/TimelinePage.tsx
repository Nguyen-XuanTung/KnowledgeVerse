import { ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Timeline } from '../../domain/schemas/index.ts';
import { formatPrecisionLabel, sortTimelineEvents } from '../../domain/timeline/timelineUtils.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { PagePending } from '../components/PageState.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './archive.module.css';

const TITLE = 'Cỗ máy thời gian';

export function TimelinePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('id') ?? '');
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  usePageTitle(TITLE);

  useEffect(() => {
    contentClient.getTimelines().then((list) => {
      setTimelines(list);
      if (!selectedId && list[0]) setSelectedId(list[0].id);
    }).catch(() => setFailed(true));
  }, [selectedId, attempt]);

  const active = useMemo(() => timelines.find((t) => t.id === selectedId) ?? timelines[0] ?? null, [timelines, selectedId]);
  const events = useMemo(() => (active ? sortTimelineEvents(active.events) : []), [active]);

  if (timelines.length === 0) {
    return <PagePending title={TITLE} failed={failed} onRetry={() => { setFailed(false); setAttempt((n) => n + 1); }} />;
  }

  return (
    <div className={styles.page}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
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
            style={{ flex: '1 1 10rem', width: 'auto', minWidth: 0 }}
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
        <section aria-labelledby="timeline-title">
          <h2 className="section-title" id="timeline-title">{active.title}</h2>
          <p className="page-subtitle" style={{ margin: '0.6rem 0 1.75rem' }}>{active.eraLabel}. {active.description}</p>

          <div className={`${styles.list} ${styles.timeline}`} style={{ '--spread': zoom } as CSSProperties}>
            {events.map((ev) => (
              <article key={ev.id} className={styles.entry}>
                <div className={styles.meta}>
                  <span className={styles.date}>{ev.displayDate}</span>
                  <span>{formatPrecisionLabel(ev.precision)}</span>
                  <span>{ev.location}</span>
                </div>
                <h3>{ev.title}</h3>
                <p>{ev.summary}</p>
                <dl className={styles.facts}>
                  <div><dt>Bối cảnh</dt><dd>{ev.context}</dd></div>
                  <div><dt>Tầm ảnh hưởng</dt><dd>{ev.impact}</dd></div>
                </dl>
                {ev.lessonId && <Link className="quiet-link" to={`/lesson/${ev.lessonId}`}>Đọc bài học liên quan</Link>}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
