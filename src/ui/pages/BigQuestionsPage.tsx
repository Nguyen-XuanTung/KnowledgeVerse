import { Link } from 'react-router-dom';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { PagePending } from '../components/PageState.tsx';
import { EPISTEMIC_LABELS_VI, labelVi, SUPPORT_LEVEL_VI } from '../utils/labelsVi.ts';
import { useIndex } from '../utils/useIndex.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './archive.module.css';

const TITLE = 'Những câu hỏi lớn chưa có lời giải trọn vẹn';

export function BigQuestionsPage() {
  const { data: questions, failed, retry } = useIndex(contentClient.getBigQuestions);
  usePageTitle('Những câu hỏi lớn');

  if (!questions) return <PagePending title={TITLE} failed={failed} onRetry={retry} />;

  return (
    <div className={styles.page}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
        <p className="page-subtitle">
          Trình bày trung thực ranh giới giữa điều nhân loại đã biết chắc chắn, điều còn bỏ ngỏ và các giả thuyết cạnh tranh.
        </p>
      </header>

      <div className={styles.list}>
        {questions.map((question) => (
          <article key={question.id} className={styles.entry}>
            <div className={styles.meta}><span>{labelVi(EPISTEMIC_LABELS_VI, question.epistemicStatus)}</span></div>
            <h2>{question.question}</h2>
            <dl className={styles.facts}>
              <div><dt>Đã biết</dt><dd className={styles.main}>{question.knownConsensus}</dd></div>
              <div><dt>Chưa biết</dt><dd className={styles.main}>{question.unknowns}</dd></div>
              {question.hypotheses.map((hypothesis) => (
                <div key={hypothesis.name}>
                  <dt>{hypothesis.name}</dt>
                  <dd>{hypothesis.summary} ({labelVi(SUPPORT_LEVEL_VI, hypothesis.supportLevel)})</dd>
                </div>
              ))}
              <div><dt>Giới hạn phương pháp</dt><dd>{question.limitations}</dd></div>
            </dl>
            {question.relatedLessonIds[0] && <Link className="quiet-link" to={`/lesson/${question.relatedLessonIds[0]}`}>Xem bài học nền liên quan</Link>}
          </article>
        ))}
      </div>
    </div>
  );
}
