import type { StoryV2 } from '../schemas/storyV2.ts';

export interface SpeechChunk {
  index: number;
  blockId: string;
  kind: 'title' | 'dek' | 'subheading' | 'paragraph' | 'callout' | 'note';
  text: string;
  estimatedSeconds: number;
}

/**
 * Strip Markdown emphasis and inline KaTeX syntax into clean spoken Vietnamese prose.
 */
export function sanitizeForSpeech(input: string): string {
  return input
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$\n]+)\$/g, (_, inner: string) => inner.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 chia $2').replace(/[\\{}^_]/g, ' '))
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Split long paragraphs into natural sentence-bounded chunks (~140-260 chars)
 * so Web Speech synthesis stays responsive and supports accurate resume & skip.
 */
export function splitIntoSpokenSentences(cleanText: string, maxChars = 220): string[] {
  const trimmed = cleanText.trim();
  if (!trimmed) return [];

  const rawSentences = trimmed
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  const flush = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  for (const sent of rawSentences) {
    if (sent.length > maxChars) {
      flush();
      const clauses = sent.split(/(?<=[,;:])\s+/).map((c) => c.trim()).filter(Boolean);
      for (const clause of clauses) {
        if (!buffer) {
          buffer = clause;
        } else if (buffer.length + 1 + clause.length <= maxChars) {
          buffer = `${buffer} ${clause}`;
        } else {
          flush();
          buffer = clause;
        }
      }
      flush();
      continue;
    }

    if (!buffer) {
      buffer = sent;
    } else if (buffer.length + 1 + sent.length <= maxChars) {
      buffer = `${buffer} ${sent}`;
    } else {
      flush();
      buffer = sent;
    }
  }
  flush();

  return chunks;
}

function estimateChunkSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  // Average Vietnamese TTS rate around 2.6 words/second at 1.0x
  return Math.max(2, Math.round(words / 2.6));
}

/**
 * Convert a KnowledgeVerse 2.0 story into ordered spoken chunks for local Web Speech playback.
 */
export function buildSpeechChunks(story: StoryV2): SpeechChunk[] {
  const chunks: SpeechChunk[] = [];
  const pushText = (blockId: string, kind: SpeechChunk['kind'], raw: string) => {
    const clean = sanitizeForSpeech(raw);
    if (!clean) return;
    const parts = splitIntoSpokenSentences(clean);
    for (const part of parts) {
      chunks.push({
        index: chunks.length,
        blockId,
        kind,
        text: part,
        estimatedSeconds: estimateChunkSeconds(part),
      });
    }
  };

  pushText('title', 'title', story.title);
  pushText('dek', 'dek', story.dek);

  for (const block of story.blocks) {
    if (block.type === 'subheading') {
      pushText(block.id, 'subheading', block.text);
    } else if (block.type === 'paragraph') {
      pushText(block.id, 'paragraph', block.text);
    } else if (block.type === 'callout') {
      const prefix = block.title ? `${block.title}. ` : '';
      pushText(block.id, 'callout', `${prefix}${block.text}`);
    } else if (block.type === 'deeper_note') {
      pushText(block.id, 'note', `${block.title}. ${block.text}`);
    }
  }

  return chunks;
}
