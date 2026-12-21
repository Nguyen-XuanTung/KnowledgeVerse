import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? sources(path) : /\.(css|tsx?)$/.test(entry.name) ? [path] : [];
});

const files = sources('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const everything = files.map((file) => file.text).join('\n');

describe('design tokens', () => {
  it('uses only custom properties that something defines', () => {
    const defined = new Set([...everything.matchAll(/(--[a-z][\w-]*)['"]?\s*:/g)].map((match) => match[1]));
    const unknown = files.flatMap(({ path, text }) => (
      [...text.matchAll(/var\((--[a-z][\w-]*)\s*\)/g)].filter((match) => !defined.has(match[1])).map((match) => `${path}: ${match[1]}`)
    ));
    expect([...new Set(unknown)]).toEqual([]);
  });

  it('gives each of the sixteen categories its own cloth', () => {
    const { categories } = JSON.parse(readFileSync('public/content/v2/index.json', 'utf8')) as { categories: Array<{ id: string }> };
    const cloths = new Map([...everything.matchAll(/\[data-tone='([\w-]+)'\]\s*\{\s*--cloth-base:\s*(#[0-9A-F]{6})/gi)].map((match) => [match[1], match[2]]));
    expect([...cloths.keys()].sort()).toEqual(categories.map((category) => category.id).sort());
    expect(new Set(cloths.values()).size).toBe(categories.length);
  });
});
