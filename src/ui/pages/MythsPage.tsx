import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { PagePending } from '../components/PageState.tsx';
import { labelVi, VERIFICATION_STATUS_VI } from '../utils/labelsVi.ts';
import { useIndex } from '../utils/useIndex.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './archive.module.css';

const TITLE = 'Hiểu lầm phổ biến và sự thật';
const PAGE_STEP = 20;
const loadMyths = () => Promise.all([contentClient.getMyths(), contentClient.getTaxonomy()]);

export function MythsPage() {
  const { data, failed, retry } = useIndex(loadMyths);
  const [domainFilter, setDomainFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_STEP);
  usePageTitle(TITLE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.[0] ?? []).filter((myth) => (
      (domainFilter === 'all' || myth.domainId === domainFilter)
      && (!q || myth.claim.toLowerCase().includes(q) || myth.accurateUnderstanding.toLowerCase().includes(q))
    ));
  }, [data, domainFilter, query]);

  if (!data) return <PagePending title={TITLE} failed={failed} onRetry={retry} />;
  const [myths, { domains }] = data;

  return (
    <div className={styles.page}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
        <p className="page-subtitle">
          {myths.length} nhận định phổ biến được đối chiếu bằng chứng khoa học, phân tách phần đúng một phần với điều gây hiểu nhầm.
        </p>
        <div className={styles.tools}>
          <input
            type="search"
            className="input"
            aria-label="Lọc theo từ khóa hiểu lầm"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_STEP); }}
            placeholder="Lọc theo từ khóa"
          />
          <select
            className="input"
            aria-label="Lọc theo lĩnh vực"
            value={domainFilter}
            onChange={(event) => { setDomainFilter(event.target.value); setVisible(PAGE_STEP); }}
          >
            <option value="all">Tất cả {domains.length} lĩnh vực</option>
            {domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.title}</option>)}
          </select>
        </div>
      </header>

      {filtered.length === 0 && <p role="status">Không có nhận định nào khớp. Thử từ khóa khác hoặc chọn lại lĩnh vực.</p>}
      <div className={styles.list}>
        {filtered.slice(0, visible).map((myth) => (
          <article key={myth.id} className={styles.entry}>
            <div className={styles.meta}>
              <span className={myth.shortVerdict === 'Sai' ? styles.wrong : styles.partly}>{myth.shortVerdict}</span>
              <span>{labelVi(VERIFICATION_STATUS_VI, myth.verificationStatus)}</span>
            </div>
            <h2>“{myth.claim}”</h2>
            <dl className={styles.facts}>
              <div><dt>Cách hiểu đúng</dt><dd className={styles.main}>{myth.accurateUnderstanding}</dd></div>
              <div><dt>Điểm sai</dt><dd>{myth.whatIsFalse}</dd></div>
              {myth.whatIsTrue && <div><dt>Phần có cơ sở</dt><dd>{myth.whatIsTrue}</dd></div>}
              <div><dt>Vì sao dễ nhầm</dt><dd>{myth.whyMisconceptionExists}</dd></div>
              <div><dt>Bằng chứng</dt><dd>{myth.evidence}</dd></div>
            </dl>
            {myth.relatedLessonIds[0] && <Link className="quiet-link" to={`/lesson/${myth.relatedLessonIds[0]}`}>Đọc bài học gốc</Link>}
          </article>
        ))}
      </div>
      {filtered.length > visible && (
        <button type="button" className={`btn ${styles.more}`} onClick={() => setVisible((count) => count + PAGE_STEP)}>
          Xem thêm ({filtered.length - visible} nhận định)
        </button>
      )}
    </div>
  );
}
