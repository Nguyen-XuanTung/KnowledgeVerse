import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDueSrsCards, updateSrsCard } from '../../domain/memory/memoryEngine.ts';
import type { AssetRecord, QuizQuestion } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { QuizWidget } from '../components/QuizWidget.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';

export function QuizReviewPage() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [assetsById, setAssetsById] = useState<Map<string, AssetRecord>>(new Map());
  const [loading, setLoading] = useState(true);

  usePageTitle('Ôn tập và kiểm tra hiểu biết');

  useEffect(() => {
    Promise.all([kvDb.srsCards.toArray(), contentClient.getTaxonomy(), contentClient.getRegistries()])
      .then(async ([cards, tax, reg]) => {
        setAssetsById(new Map(reg.assets.map((a) => [a.assetId, a])));
        const due = getDueSrsCards(cards, new Date().toISOString(), 15);
        const picked: QuizQuestion[] = [];
        if (due.length > 0) {
          const domIds = Array.from(new Set(tax.domains.map((d) => d.id)));
          const shards = await Promise.all(domIds.map((id) => contentClient.getDomainShard(id).catch(() => null)));
          const allQ = shards.flatMap((s) => s?.quizzes ?? []);
          const qById = new Map(allQ.map((q) => [q.id, q]));
          for (const c of due) {
            const q = qById.get(c.questionId);
            if (q) picked.push(q);
          }
        }
        if (picked.length === 0) {
          const shards = await Promise.all(
            tax.domains.slice(0, 4).map((d) => contentClient.getDomainShard(d.id).catch(() => null)),
          );
          const pool = shards.flatMap((s) => s?.quizzes ?? []);
          picked.push(...pool.slice(0, 6));
        }
        setQuestions(picked);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="surface-panel">Đang chuẩn bị phiên ôn kiến thức...</div>;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Ôn tập và kiểm tra hiểu biết</h1>
        <p className="page-subtitle">
          Ôn lại các khái niệm cốt lõi theo lịch lặp lại ngắt quãng nhẹ nhàng. Bạn có thể tắt nhắc ôn trong Cài đặt bất cứ lúc nào.
        </p>
      </header>

      {questions.length === 0 ? (
        <div className="surface-panel">
          <p>Hiện chưa có câu hỏi nào đến hạn ôn.</p>
          <Link to="/explore" className="btn btn-primary">Khám phá bài học mới</Link>
        </div>
      ) : (
        questions.map((q) => (
          <QuizWidget
            key={q.id}
            question={q}
            asset={q.assetId ? assetsById.get(q.assetId) : undefined}
            showLessonLink={true}
            onAnswered={async (question, ok) => {
              const existing = await kvDb.srsCards.get(question.id);
              const updated = updateSrsCard(existing, {
                questionId: question.id,
                lessonId: question.lessonId,
                conceptId: question.conceptId,
                isCorrect: ok,
                nowIso: new Date().toISOString(),
              });
              await kvDb.srsCards.put(updated);
            }}
          />
        ))
      )}
    </div>
  );
}
