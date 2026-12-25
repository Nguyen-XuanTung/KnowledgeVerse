import { describe, expect, it } from 'vitest';
import { attributionNamesLicense } from '../../src/ui/utils/labelsVi.ts';

describe('attributionNamesLicense', () => {
  it('recognises a CC0 attribution, so the licence label is not repeated', () => {
    expect(attributionNamesLicense('Bautsch, CC0, via Wikimedia Commons')).toBe(true);
    expect(attributionNamesLicense('Jebulon (CC0)')).toBe(true);
  });

  it('recognises CC BY, CC BY-SA and public domain attributions', () => {
    expect(attributionNamesLicense('Loki austanfell, CC BY-SA 4.0, via Wikimedia Commons')).toBe(true);
    expect(attributionNamesLicense('Sơ đồ do KnowledgeVerse vẽ (CC BY 4.0)')).toBe(true);
    expect(attributionNamesLicense('NASA/JPL-Caltech, Public domain, via Wikimedia Commons')).toBe(true);
  });

  it('asks for the licence label when the attribution names only the author', () => {
    expect(attributionNamesLicense('NASA/JPL-Caltech')).toBe(false);
    expect(attributionNamesLicense('Robert Simmon, NASA Earth Observatory')).toBe(false);
  });

  it('does not mistake a word that merely contains the letters cc for a licence', () => {
    expect(attributionNamesLicense('Accademia di Belle Arti')).toBe(false);
  });
});
