import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contentClient } from '../../infrastructure/contentClient.ts';

interface Reading {
  id: string;
  title: string;
  route: string;
}

const isStory = (id: string) => id.startsWith('st-');

async function findReadings(ids: readonly string[]): Promise<Reading[]> {
  const [lessons, stories] = await Promise.all([
    ids.some((id) => !isStory(id)) ? contentClient.getLessonIndex() : [],
    ids.some(isStory) ? contentClient.getV2Index().then((index) => index.stories) : [],
  ]);
  return ids.flatMap((id): Reading[] => {
    const lesson = lessons.find((item) => item.id === id);
    if (lesson) return [{ id, title: lesson.title, route: `/lesson/${id}` }];
    const story = stories.find((item) => item.id === id);
    return story ? [{ id, title: story.title, route: `/story/${story.slug}` }] : [];
  });
}

/** Names the lessons and stories behind an id list. Shows nothing until it knows their titles. */
export function RelatedReading({ ids }: { ids: readonly string[] }) {
  const [readings, setReadings] = useState<Reading[]>([]);
  const wanted = ids.join(' ');

  useEffect(() => {
    let active = true;
    if (wanted) {
      findReadings(wanted.split(' ')).then(
        (found) => { if (active) setReadings(found); },
        () => { /* An extra: the page stands without it. */ },
      );
    }
    return () => { active = false; };
  }, [wanted]);

  if (readings.length === 0) return null;
  return (
    <p className="related-reading">
      Đọc thêm: {readings.map((reading, i) => (
        <span key={reading.id}>{i > 0 && ', '}<Link to={reading.route}>{reading.title}</Link></span>
      ))}
    </p>
  );
}
