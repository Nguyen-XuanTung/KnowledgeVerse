import { Fragment } from 'react';
import { highlightRuns } from '../utils/highlight.ts';

export function Highlight({ text, query }: { text: string; query: string }) {
  return highlightRuns(text, query).map((run, index) =>
    run.hit ? <mark key={index} className="search-hit">{run.text}</mark> : <Fragment key={index}>{run.text}</Fragment>,
  );
}
