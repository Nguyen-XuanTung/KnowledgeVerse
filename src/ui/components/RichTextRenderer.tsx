import { Fragment, useEffect, useState, type ReactNode } from 'react';

let katexLoader: Promise<typeof import('katex')> | null = null;

async function getKatex() {
  if (!katexLoader) {
    katexLoader = Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([mod]) => mod);
  }
  return katexLoader;
}

function InlineFormula({ tex }: { tex: string }) {
  const [html, setHtml] = useState<string>('');
  useEffect(() => {
    let active = true;
    void getKatex().then((katex) => {
      if (!active) return;
      try {
        setHtml(katex.default.renderToString(tex, { displayMode: false, throwOnError: false, strict: false }));
      } catch {
        setHtml('');
      }
    });
    return () => {
      active = false;
    };
  }, [tex]);

  if (!html) return <code>{tex}</code>;
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function DisplayLatex({ tex }: { tex: string }) {
  const [html, setHtml] = useState<string>('');
  useEffect(() => {
    let active = true;
    void getKatex().then((katex) => {
      if (!active) return;
      try {
        setHtml(katex.default.renderToString(tex, { displayMode: true, throwOnError: false, strict: false }));
      } catch {
        setHtml('');
      }
    });
    return () => {
      active = false;
    };
  }, [tex]);

  if (!html) return <pre style={{ overflowX: 'auto' }}>{tex}</pre>;
  return <div className="katex-display" dangerouslySetInnerHTML={{ __html: html }} />;
}

function splitHighlights(text: string, highlights: string[]): Array<{ str: string; mark: boolean }> {
  const cleanTerms = highlights.map((h) => h.trim()).filter((h) => h.length >= 4);
  if (cleanTerms.length === 0) return [{ str: text, mark: false }];

  let segments: Array<{ str: string; mark: boolean }> = [{ str: text, mark: false }];
  for (const term of cleanTerms) {
    const nextSegments: Array<{ str: string; mark: boolean }> = [];
    for (const seg of segments) {
      if (seg.mark) {
        nextSegments.push(seg);
        continue;
      }
      const lower = seg.str.toLowerCase();
      const needle = term.toLowerCase();
      let cursor = 0;
      let idx = lower.indexOf(needle, cursor);
      if (idx === -1) {
        nextSegments.push(seg);
        continue;
      }
      while (idx !== -1) {
        if (idx > cursor) {
          nextSegments.push({ str: seg.str.slice(cursor, idx), mark: false });
        }
        nextSegments.push({ str: seg.str.slice(idx, idx + term.length), mark: true });
        cursor = idx + term.length;
        idx = lower.indexOf(needle, cursor);
      }
      if (cursor < seg.str.length) {
        nextSegments.push({ str: seg.str.slice(cursor), mark: false });
      }
    }
    segments = nextSegments;
  }
  return segments;
}

function renderInlineEmphasis(text: string, highlights: string[], keyPrefix: string): ReactNode[] {
  // Match **bold**, `code`, inline $KaTeX$, and boundary-safe *italic* (ignoring astronomical symbols like M87*)
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$|(?<![A-Za-z0-9])\*(?!\s)[^*\n]+?(?<!\s)\*(?![A-Za-z0-9]))/g;
  const parts = text.split(tokenRe);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      return <InlineFormula key={key} tex={part.slice(1, -1)} />;
    }
    const runs = splitHighlights(part, highlights);
    return (
      <Fragment key={key}>
        {runs.map((run, rIdx) =>
          run.mark ? (
            <mark key={`${key}-h-${rIdx}`} className="kv-highlight">
              {run.str}
            </mark>
          ) : (
            <Fragment key={`${key}-t-${rIdx}`}>{run.str}</Fragment>
          ),
        )}
      </Fragment>
    );
  });
}

export function RichTextRenderer({
  text,
  highlights = [],
}: {
  text: string;
  highlights?: string[];
}) {
  return <>{renderInlineEmphasis(text, highlights, 'rt')}</>;
}
