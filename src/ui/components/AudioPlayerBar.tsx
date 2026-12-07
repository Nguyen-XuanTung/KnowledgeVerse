import { Headphones, Moon, Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { saveUserPreferences } from '../../infrastructure/db.ts';

const RATES = [0.85, 1.0, 1.15, 1.3, 1.5];
const SLEEP_OPTIONS: Array<{ label: string; minutes: number | null }> = [
  { label: 'Tắt hẹn', minutes: null },
  { label: '10p', minutes: 10 },
  { label: '15p', minutes: 15 },
  { label: '30p', minutes: 30 },
];

export function AudioPlayerBar() {
  const snap = useSyncExternalStore(audioEngine.subscribe, audioEngine.getSnapshot, audioEngine.getSnapshot);
  const [sleepIdx, setSleepIdx] = useState(0);

  useEffect(() => {
    if (!snap.sleepTimerEndsAt && sleepIdx !== 0) {
      setSleepIdx(0);
    }
  }, [snap.sleepTimerEndsAt, sleepIdx]);

  if (snap.status === 'idle' || !snap.currentStory) {
    return null;
  }

  const hasQueue = snap.queue.length > 1;
  const currentChapterIdx = hasQueue ? snap.queue.findIndex((s) => s.id === snap.currentStory?.id) : -1;
  const totalChunks = Math.max(1, snap.chunks.length);
  const progressPct = Math.min(100, Math.round(((snap.chunkIndex + 1) / totalChunks) * 100));

  const cycleRate = async () => {
    const idx = RATES.findIndex((r) => Math.abs(r - snap.rate) < 0.05);
    const nextRate = RATES[(idx + 1) % RATES.length] ?? 1.0;
    audioEngine.setRate(nextRate);
    await saveUserPreferences({ audioRate: nextRate });
  };

  const cycleSleepTimer = () => {
    const nextIdx = (sleepIdx + 1) % SLEEP_OPTIONS.length;
    setSleepIdx(nextIdx);
    const opt = SLEEP_OPTIONS[nextIdx] ?? SLEEP_OPTIONS[0];
    audioEngine.setSleepTimer(opt?.minutes ?? null);
  };

  const voiceBadge =
    snap.voiceStatus === 'vi_available'
      ? `Giọng đọc tiếng Việt trên thiết bị (${snap.selectedVoiceName ?? 'Hệ thống'})`
      : snap.voiceStatus === 'fallback_system_voice'
        ? 'Giọng đọc mặc định của trình duyệt (chưa cài gói giọng Việt)'
        : 'Trình duyệt không hỗ trợ đọc thành tiếng';

  return (
    <aside className="audio-player-bar" aria-label="Trình phát giọng đọc bài viết">
      <div className="audio-player-inner">
        <div className="audio-meta" style={{ justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: '1 1 auto' }}>
            <Headphones size={16} aria-hidden="true" className="audio-icon" />
            <div className="audio-text-col">
              <Link to={`/story/${snap.currentStory.slug}`} className="audio-title">
                {snap.currentStory.title}
              </Link>
              <div className="audio-subline">
                <span>
                  Đoạn {snap.chunkIndex + 1}/{totalChunks} ({progressPct}%)
                </span>
                {hasQueue && currentChapterIdx >= 0 && (
                  <span>
                    {' '}| Chương {currentChapterIdx + 1}/{snap.queue.length}
                  </span>
                )}
                <span className="audio-voice-note"> | {voiceBadge}</span>
              </div>
              {snap.errorMessage && <div className="audio-error">{snap.errorMessage}</div>}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => audioEngine.stop()}
            aria-label="Đóng trình phát giọng đọc"
            title="Đóng"
            style={{ flexShrink: 0, minWidth: '36px', minHeight: '36px', padding: '0 6px' }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="audio-controls" style={{ width: '100%', justifyContent: 'space-between' }}>
          {hasQueue && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => audioEngine.playPrevInQueue()}
              disabled={currentChapterIdx <= 0}
              aria-label="Bài trước trong tuyển tập"
              title="Bài trước"
            >
              <SkipBack size={15} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => audioEngine.skipChunk(-1)}
            disabled={snap.chunkIndex <= 0}
            aria-label="Lùi lại 1 đoạn"
            title="Lùi 1 đoạn"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => audioEngine.togglePlayPause()}
            aria-label={snap.status === 'playing' ? 'Tạm dừng đọc' : 'Tiếp tục đọc'}
          >
            {snap.status === 'playing' ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            <span>{snap.status === 'playing' ? 'Dừng' : 'Phát'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => audioEngine.skipChunk(1)}
            disabled={snap.chunkIndex >= totalChunks - 1}
            aria-label="Đi tới đoạn kế tiếp"
            title="Qua 1 đoạn"
          >
            <RotateCw size={15} aria-hidden="true" />
          </button>
          {hasQueue && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => audioEngine.playNextInQueue()}
              disabled={currentChapterIdx < 0 || currentChapterIdx >= snap.queue.length - 1}
              aria-label="Bài tiếp theo trong tuyển tập"
              title="Bài tiếp theo"
            >
              <SkipForward size={15} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void cycleRate()}
            aria-label={`Tốc độ đọc ${snap.rate}x`}
          >
            {snap.rate}x
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={cycleSleepTimer}
            aria-label="Hẹn giờ tắt âm thanh"
            title="Hẹn giờ tắt"
          >
            <Moon size={14} aria-hidden="true" />
            <span>{SLEEP_OPTIONS[sleepIdx]?.label ?? 'Tắt'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
