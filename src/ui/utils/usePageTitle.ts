import { useEffect } from 'react';

const SITE = 'KnowledgeVerse';

/** Names the tab, the history entry and the screen-reader page announcement. */
export function usePageTitle(title?: string | null) {
  useEffect(() => {
    if (title) document.title = `${title} | ${SITE}`;
  }, [title]);
}
