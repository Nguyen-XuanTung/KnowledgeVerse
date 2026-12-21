import type { StoryV2 } from '../../../domain/schemas/index.ts';

export function StorySources({ sources, review }: Pick<StoryV2, 'sources' | 'review'>) {
  return (
    <details className="story-fold">
      <summary>Nguồn kiểm chứng khoa học ({sources.length} tài liệu)</summary>
      <div className="story-sources">
        <ol>
          {sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>{' '}
              <span>({source.organization}, {source.year})</span>
              <p>{source.claimNote}</p>
            </li>
          ))}
        </ol>
        <p><strong>Kiểm chứng ngày {review.checkedDate}.</strong> {review.factCheckNotes}</p>
        <p><strong>Đối chiếu.</strong> {review.evidenceNotes} Điểm thẩm định nội bộ {review.totalScore}/100.</p>
      </div>
    </details>
  );
}
