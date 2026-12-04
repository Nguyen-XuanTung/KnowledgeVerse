import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BigQuestion } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { EPISTEMIC_LABELS_VI, labelVi, SUPPORT_LEVEL_VI } from '../utils/labelsVi.ts';

export function BigQuestionsPage() {
  const [questions, setQuestions] = useState<BigQuestion[]>([]);

  useEffect(() => {
    contentClient.getBigQuestions().then(setQuestions);
  }, []);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Những câu hỏi lớn chưa có lời giải trọn vẹn</h1>
        <p className="page-subtitle">
          Trình bày trung thực ranh giới giữa điều nhân loại đã biết chắc chắn, điều còn bỏ ngỏ và các giả thuyết cạnh tranh.
        </p>
      </header>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {questions.map((bq) => (
          <article key={bq.id} className="surface-panel" style={{ display: 'grid', gap: '0.55rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.25rem' }}>{bq.question}</h2>
              <span className="badge badge-info">{labelVi(EPISTEMIC_LABELS_VI, bq.epistemicStatus)}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem' }}><strong>Đã biết:</strong> {bq.knownConsensus}</p>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)' }}><strong>Chưa biết:</strong> {bq.unknowns}</p>
            <div style={{ display: 'grid', gap: '0.35rem', padding: '0.6rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }}>
              <strong style={{ fontSize: '0.88rem' }}>Các giả thuyết và mức độ bằng chứng:</strong>
              {bq.hypotheses.map((h) => (
                <div key={h.name} style={{ fontSize: '0.86rem' }}>
                  <strong>{h.name}</strong> ({labelVi(SUPPORT_LEVEL_VI, h.supportLevel)}): {h.summary}
                </div>
              ))}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
              <strong>Giới hạn phương pháp:</strong> {bq.limitations}
            </div>
            {bq.relatedLessonIds[0] && (
              <div>
                <Link to={`/lesson/${bq.relatedLessonIds[0]}`} style={{ fontSize: '0.86rem' }}>Xem bài học nền liên quan</Link>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
