import '../formula.css';
import type { StoryV2 } from '../../../domain/schemas/index.ts';

/** What a "Nếu như" story changes, what it keeps, and where its model stops. */
export function StoryAssumptions({ assumptions }: { assumptions: NonNullable<StoryV2['whatIfAssumptions']> }) {
  return (
    <aside className="story-assumptions" aria-label="Giả định kiểm chứng cho kịch bản Nếu như">
      <h2>Thiết lập kịch bản giả tưởng</h2>
      <dl className="term-list">
        <dt>Thay đổi</dt>
        <dd>{assumptions.changed.join('; ')}</dd>
        <dt>Giữ nguyên</dt>
        <dd>{assumptions.unchanged.join('; ')}</dd>
        {assumptions.magnitudeNote && (
          <>
            <dt>Độ lớn</dt>
            <dd>{assumptions.magnitudeNote}</dd>
          </>
        )}
        <dt>Giới hạn</dt>
        <dd>{assumptions.limits}</dd>
      </dl>
    </aside>
  );
}
