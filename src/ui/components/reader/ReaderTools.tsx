import { Bookmark, Check, Download, Headphones, List, Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { UserPreferences } from '../../../domain/schemas/index.ts';
import { ReaderSettings } from './ReaderSettings.tsx';
import { StoryContents } from './StoryContents.tsx';
import type { StoryHeading } from './useActiveHeading.ts';

interface ReaderToolsProps {
  headings: readonly StoryHeading[];
  prefs: UserPreferences;
  storageAvailable: boolean;
  progressFailed: boolean;
  bookmarked: boolean;
  offline: 'none' | 'saving' | 'saved' | 'failed';
  zenMode: boolean;
  onListen: () => void;
  onPatchPrefs: (patch: Partial<UserPreferences>) => void;
  onToggleBookmark: () => void;
  onSaveOffline: () => void;
  onToggleZen: () => void;
}

const OFFLINE_LABEL = {
  none: 'Lưu ngoại tuyến',
  saving: 'Đang tải...',
  saved: 'Đã lưu ngoại tuyến',
  failed: 'Tải lại',
} as const;

/** One set of tools: a thin bar above the text on small screens, a quiet margin column on wide ones. */
export function ReaderTools(props: ReaderToolsProps) {
  const { headings, prefs, storageAvailable, bookmarked, offline, zenMode } = props;
  const [panel, setPanel] = useState<'settings' | 'contents' | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!panel) return;
    const closeOutside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setPanel(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      root.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
      setPanel(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [panel]);

  const toggle = (next: 'settings' | 'contents') => setPanel(panel === next ? null : next);

  return (
    <div ref={root} className="reader-tools">
      <div className="reader-tools-row" role="group" aria-label="Công cụ trình đọc">
        <button type="button" aria-label="Nghe" title="Nghe bài viết" onClick={props.onListen}>
          <Headphones aria-hidden="true" />
          <span>Nghe</span>
        </button>
        <button type="button" aria-label="Cài đặt chữ và nền đọc Aa" title="Chữ và nền đọc" aria-expanded={panel === 'settings'} onClick={() => toggle('settings')}>
          <b aria-hidden="true" data-glyph="Aa" />
          <span>Chữ và nền</span>
        </button>
        {headings.length > 1 && (
          <button type="button" className="reader-tools-contents" aria-label="Mục lục" title="Mục lục" aria-expanded={panel === 'contents'} onClick={() => toggle('contents')}>
            <List aria-hidden="true" />
            <span>Mục lục</span>
          </button>
        )}
        <button
          type="button"
          aria-label={bookmarked ? 'Đã lưu' : 'Lưu'}
          title={bookmarked ? 'Bỏ lưu bài' : 'Lưu bài'}
          aria-pressed={bookmarked}
          disabled={!storageAvailable}
          onClick={props.onToggleBookmark}
        >
          <Bookmark aria-hidden="true" />
          <span>{bookmarked ? 'Đã lưu' : 'Lưu'}</span>
        </button>
        <button
          type="button"
          aria-label={OFFLINE_LABEL[offline]}
          title={OFFLINE_LABEL[offline]}
          disabled={!storageAvailable || offline === 'saving'}
          onClick={props.onSaveOffline}
        >
          {offline === 'saved' ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
          <span>{OFFLINE_LABEL[offline]}</span>
        </button>
        <button
          type="button"
          aria-label={zenMode ? 'Thoát chế độ toàn màn hình' : 'Đọc toàn màn hình'}
          title={zenMode ? 'Thoát chế độ tập trung' : 'Chỉ còn bài viết'}
          aria-pressed={zenMode}
          onClick={() => {
            setPanel(null);
            props.onToggleZen();
          }}
        >
          {zenMode ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
          <span>{zenMode ? 'Thoát' : 'Toàn màn hình'}</span>
        </button>
      </div>
      {offline === 'failed' && <p role="status">Chưa lưu đủ tệp để đọc ngoại tuyến. Hãy kiểm tra kết nối và tải lại.</p>}
      {props.progressFailed && <p role="status">Chưa lưu được vị trí đọc trên thiết bị này.</p>}
      {panel === 'settings' && <ReaderSettings prefs={prefs} onPatch={props.onPatchPrefs} />}
      {panel === 'contents' && <StoryContents className="reader-panel" headings={headings} onFollow={() => setPanel(null)} />}
    </div>
  );
}
