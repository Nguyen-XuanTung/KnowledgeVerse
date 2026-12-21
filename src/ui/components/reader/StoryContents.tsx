import { useActiveHeading, type StoryHeading } from './useActiveHeading.ts';

export function StoryContents({ headings, className, onFollow }: {
  headings: readonly StoryHeading[];
  className?: string;
  onFollow?: () => void;
}) {
  const active = useActiveHeading(headings);
  return (
    <nav className={className} aria-label="Mục lục câu chuyện">
      <p>Trong bài này</p>
      <ol>
        {headings.map((heading) => (
          <li key={heading.id}>
            <a href={`#${heading.id}`} aria-current={heading.id === active ? 'location' : undefined} onClick={onFollow}>
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
