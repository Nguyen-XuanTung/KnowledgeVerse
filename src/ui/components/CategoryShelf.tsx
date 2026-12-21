import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { CategoryV2 } from '../../domain/schemas/index.ts';
import styles from './category-shelf.module.css';

export interface CategoryCount {
  total: number;
  read: number;
}

interface CategoryShelfProps {
  /** Already in shelf order. */
  categories: readonly CategoryV2[];
  counts: ReadonlyMap<string, CategoryCount>;
  /** The spine described before anyone points at one. */
  initialId?: string;
}

function countLabel({ total, read }: CategoryCount): string {
  return `${total} bài${read > 0 ? `, đã đọc ${read}` : ''}`;
}

/** The categories as book spines. A thicker category stands taller: its height is its story count. */
export function CategoryShelf({ categories, counts, initialId }: CategoryShelfProps) {
  const [pointedId, setPointedId] = useState(initialId);
  const pointed = categories.find((category) => category.id === pointedId) ?? categories[0];
  const most = Math.max(1, ...categories.map((category) => counts.get(category.id)?.total ?? 0));

  return (
    <div className={styles.shelf}>
      <ul className={styles.spines}>
        {categories.map((category) => {
          const count = counts.get(category.id) ?? { total: 0, read: 0 };
          return (
            <li key={category.id} data-tone={category.id}>
              <Link
                to={`/category/${category.slug}`}
                className={styles.spine}
                data-cloth
                style={{ '--share': count.total / most } as CSSProperties}
                onMouseEnter={() => setPointedId(category.id)}
                onFocus={() => setPointedId(category.id)}
              >
                <span className={styles.title}>{category.shortLabel}</span>
                <span className={styles.count} aria-hidden="true">{count.total}</span>
                <span className="sr-only">, {countLabel(count)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {pointed && (
        <p className={styles.caption} aria-hidden="true">
          <strong data-tone={pointed.id}>{pointed.title}</strong>
          {pointed.tagline} <span>{countLabel(counts.get(pointed.id) ?? { total: 0, read: 0 })}</span>
        </p>
      )}
    </div>
  );
}
