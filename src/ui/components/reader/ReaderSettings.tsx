import type { ReactNode } from 'react';
import type { UserPreferences } from '../../../domain/schemas/index.ts';

const THEMES = [
  { id: 'light', label: 'Sáng Ngà' },
  { id: 'paper', label: 'Giấy ấm' },
  { id: 'dark', label: 'Tối Mực sâu' },
] as const;

const FONTS = [
  { id: 'editorial_serif', label: 'Newsreader', family: 'var(--font-serif)' },
  { id: 'book_serif', label: 'Lora', family: 'var(--font-book-serif)' },
  { id: 'sans', label: 'Be Vietnam Pro', family: 'var(--font-sans)' },
] as const;

const SIZES = ['sm', 'md', 'lg', 'xl'] as const;

const LINE_HEIGHTS = [
  { id: 'compact', label: 'Dòng Gọn' },
  { id: 'comfortable', label: 'Dòng Thoáng' },
  { id: 'airy', label: 'Dòng Rộng' },
] as const;

const WIDTHS = [
  { id: 'standard', label: 'Cột vừa' },
  { id: 'wide', label: 'Cột rộng' },
] as const;

export function ReaderSettings({ prefs, onPatch }: {
  prefs: UserPreferences;
  onPatch: (patch: Partial<UserPreferences>) => void;
}) {
  const theme = prefs.theme === 'paper' || prefs.readerSurface === 'sepia' ? 'paper' : prefs.theme === 'dark' ? 'dark' : 'light';
  return (
    <section className="reader-panel reader-settings" aria-label="Tùy chỉnh trình đọc">
      <Choice label="Nền đọc">
        {THEMES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="chip"
            aria-pressed={theme === id}
            onClick={() => onPatch({ theme: id, readerSurface: id === 'paper' ? 'sepia' : 'default' })}
          >
            {label}
          </button>
        ))}
      </Choice>
      <Choice label="Cỡ chữ">
        {SIZES.map((size) => (
          <button key={size} type="button" className="chip" aria-pressed={prefs.fontSize === size} onClick={() => onPatch({ fontSize: size })}>
            {size.toUpperCase()}
          </button>
        ))}
      </Choice>
      <Choice label="Kiểu chữ">
        {FONTS.map(({ id, label, family }) => (
          <button
            key={id}
            type="button"
            className="chip"
            style={{ fontFamily: family }}
            aria-pressed={(prefs.readerFontFamily ?? 'editorial_serif') === id}
            onClick={() => onPatch({ readerFontFamily: id })}
          >
            {label}
          </button>
        ))}
      </Choice>
      <Choice label="Khoảng cách">
        {LINE_HEIGHTS.map(({ id, label }) => (
          <button key={id} type="button" className="chip" aria-pressed={(prefs.readerLineHeight ?? 'comfortable') === id} onClick={() => onPatch({ readerLineHeight: id })}>
            {label}
          </button>
        ))}
        {WIDTHS.map(({ id, label }) => (
          <button key={id} type="button" className="chip" aria-pressed={(prefs.readerWidth ?? 'standard') === id} onClick={() => onPatch({ readerWidth: id })}>
            {label}
          </button>
        ))}
      </Choice>
    </section>
  );
}

function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p>{label}</p>
      <div className="chip-row">{children}</div>
    </div>
  );
}
