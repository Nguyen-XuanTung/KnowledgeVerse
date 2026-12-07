import { buildSpeechChunks, type SpeechChunk } from '../domain/audio/speechText.ts';
import type { StoryV2 } from '../domain/schemas/index.ts';
import { kvDb } from './db.ts';

export type AudioPlayStatus = 'idle' | 'playing' | 'paused';
export type VoiceSupportStatus = 'vi_available' | 'fallback_system_voice' | 'unsupported';

export interface AudioPlayerSnapshot {
  status: AudioPlayStatus;
  currentStory: StoryV2 | null;
  queue: StoryV2[];
  queueTitle: string | null;
  chunks: SpeechChunk[];
  chunkIndex: number;
  rate: number;
  sleepTimerEndsAt: number | null;
  voiceStatus: VoiceSupportStatus;
  selectedVoiceName: string | null;
  errorMessage: string | null;
}

class LocalAudioEngine {
  private state: AudioPlayerSnapshot = {
    status: 'idle',
    currentStory: null,
    queue: [],
    queueTitle: null,
    chunks: [],
    chunkIndex: 0,
    rate: 1.0,
    sleepTimerEndsAt: null,
    voiceStatus: 'unsupported',
    selectedVoiceName: null,
    errorMessage: null,
  };

  private listeners = new Set<() => void>();
  private epoch = 0;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private sleepTimerId: ReturnType<typeof setTimeout> | null = null;
  private voicesInitialized = false;

  constructor() {
    this.initVoices();
  }

  private initVoices() {
    if (this.voicesInitialized) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.state = { ...this.state, voiceStatus: 'unsupported', selectedVoiceName: null };
      return;
    }
    this.voicesInitialized = true;
    this.refreshVoices();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.refreshVoices();
      });
    } catch {
      // Ignore environments without EventTarget on speechSynthesis
    }
  }

  refreshVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.updateState({ voiceStatus: 'unsupported', selectedVoiceName: null });
      return;
    }
    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = window.speechSynthesis.getVoices() ?? [];
    } catch {
      voices = [];
    }
    const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
    const preferredVi =
      viVoices.find((v) => /natural|google|hoaimy|namminh|an/i.test(v.name)) ?? viVoices[0] ?? null;

    if (preferredVi) {
      this.selectedVoice = preferredVi;
      this.updateState({
        voiceStatus: 'vi_available',
        selectedVoiceName: preferredVi.name,
      });
      return;
    }

    const defaultVoice = voices.find((v) => v.default) ?? voices[0] ?? null;
    this.selectedVoice = defaultVoice;
    this.updateState({
      voiceStatus: 'fallback_system_voice',
      selectedVoiceName: defaultVoice?.name ?? null,
    });
  }

  private updateState(patch: Partial<AudioPlayerSnapshot>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener();
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AudioPlayerSnapshot => this.state;

  private persistPosition(storyId: string, chunkIndex: number, totalChunks: number, rate: number) {
    if (!storyId || totalChunks < 1) return;
    void kvDb.audioStates
      .put({
        storyId,
        chunkIndex: Math.max(0, Math.min(totalChunks - 1, chunkIndex)),
        totalChunks,
        rate,
        updatedAt: new Date().toISOString(),
      })
      .catch(() => {
        // Non-blocking persistence in IndexedDB
      });
  }

  private updateMediaSession(story: StoryV2 | null, queueTitle: string | null) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (!story) {
        ms.playbackState = 'none';
        return;
      }
      if (typeof MediaMetadata !== 'undefined') {
        ms.metadata = new MediaMetadata({
          title: story.title,
          artist: 'KnowledgeVerse 2.0',
          album: queueTitle ?? 'Đọc bằng giọng đọc thiết bị',
        });
      }
      ms.playbackState = this.state.status === 'playing' ? 'playing' : 'paused';
      ms.setActionHandler?.('play', () => this.resume());
      ms.setActionHandler?.('pause', () => this.pause());
      ms.setActionHandler?.('previoustrack', () => this.skipChunk(-1));
      ms.setActionHandler?.('nexttrack', () => this.skipChunk(1));
    } catch {
      // Ignore browsers with partial MediaSession support
    }
  }

  private cancelSpeech() {
    this.epoch++;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel failure
      }
    }
  }

  private speakCurrentChunk() {
    const { currentStory, chunks, chunkIndex, rate } = this.state;
    if (!currentStory || chunks.length === 0) return;

    if (chunkIndex >= chunks.length) {
      this.handleStoryFinished();
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      this.updateState({
        status: 'paused',
        voiceStatus: 'unsupported',
        errorMessage: 'Trình duyệt hiện tại không hỗ trợ API đọc văn bản Web Speech.',
      });
      return;
    }

    const chunk = chunks[chunkIndex];
    if (!chunk) {
      this.handleStoryFinished();
      return;
    }

    this.cancelSpeech();
    const myEpoch = this.epoch;
    const utt = new SpeechSynthesisUtterance(chunk.text);
    utt.lang = 'vi-VN';
    if (this.selectedVoice && this.selectedVoice.lang.toLowerCase().startsWith('vi')) {
      utt.voice = this.selectedVoice;
    }
    utt.rate = rate;
    utt.pitch = 1.0;

    utt.onend = () => {
      if (this.epoch !== myEpoch) return;
      const nextIdx = chunkIndex + 1;
      if (nextIdx >= chunks.length) {
        this.handleStoryFinished();
      } else {
        this.updateState({ chunkIndex: nextIdx, errorMessage: null });
        this.persistPosition(currentStory.id, nextIdx, chunks.length, rate);
        this.speakCurrentChunk();
      }
    };

    utt.onerror = (ev) => {
      if (this.epoch !== myEpoch) return;
      const errCode = (ev as { error?: string }).error;
      if (errCode === 'interrupted' || errCode === 'canceled') return;
      this.updateState({
        status: 'paused',
        errorMessage: 'Không thể phát âm thanh trên thiết bị này. Hãy thử chuyển sang bài khác hoặc kiểm tra giọng đọc hệ thống.',
      });
      this.updateMediaSession(currentStory, this.state.queueTitle);
    };

    this.updateState({ status: 'playing', errorMessage: null });
    this.updateMediaSession(currentStory, this.state.queueTitle);
    window.speechSynthesis.speak(utt);
  }

  private handleStoryFinished() {
    const { currentStory, queue, queueTitle, chunks, rate } = this.state;
    if (currentStory && chunks.length > 0) {
      this.persistPosition(currentStory.id, chunks.length - 1, chunks.length, rate);
    }
    if (currentStory && queue.length > 1) {
      const idx = queue.findIndex((s) => s.id === currentStory.id);
      const nextStory = idx >= 0 && idx + 1 < queue.length ? queue[idx + 1] : undefined;
      if (nextStory) {
        void this.playStory(nextStory, { startChunkIndex: 0, queue, queueTitle: queueTitle ?? undefined });
        return;
      }
    }
    this.cancelSpeech();
    this.updateState({ status: 'idle', chunkIndex: 0 });
    this.updateMediaSession(null, null);
  }

  async playStory(
    story: StoryV2,
    options: {
      startChunkIndex?: number;
      queue?: StoryV2[];
      queueTitle?: string;
      rate?: number;
    } = {},
  ): Promise<void> {
    this.initVoices();
    const chunks = buildSpeechChunks(story);
    if (chunks.length === 0) return;

    let startIndex = options.startChunkIndex;
    let savedRate = options.rate ?? this.state.rate;

    if (typeof startIndex !== 'number') {
      try {
        const saved = await kvDb.audioStates.get(story.id);
        if (saved && saved.totalChunks === chunks.length && saved.chunkIndex < chunks.length - 1) {
          startIndex = saved.chunkIndex;
          if (!options.rate) savedRate = saved.rate;
        } else {
          startIndex = 0;
        }
      } catch {
        startIndex = 0;
      }
    }

    const clampedIndex = Math.max(0, Math.min(chunks.length - 1, startIndex));
    this.updateState({
      currentStory: story,
      queue: options.queue && options.queue.length > 0 ? options.queue : [story],
      queueTitle: options.queueTitle ?? null,
      chunks,
      chunkIndex: clampedIndex,
      rate: Math.max(0.7, Math.min(2.0, savedRate)),
      errorMessage: null,
    });
    this.persistPosition(story.id, clampedIndex, chunks.length, savedRate);
    this.speakCurrentChunk();
  }

  pause() {
    if (this.state.status !== 'playing') return;
    this.cancelSpeech();
    const { currentStory, chunkIndex, chunks, rate, queueTitle } = this.state;
    if (currentStory) this.persistPosition(currentStory.id, chunkIndex, chunks.length, rate);
    this.updateState({ status: 'paused' });
    this.updateMediaSession(currentStory, queueTitle);
  }

  resume() {
    if (!this.state.currentStory) return;
    if (this.state.status === 'playing') return;
    this.speakCurrentChunk();
  }

  togglePlayPause() {
    if (this.state.status === 'playing') {
      this.pause();
    } else if (this.state.currentStory) {
      this.resume();
    }
  }

  stop() {
    const { currentStory, chunkIndex, chunks, rate } = this.state;
    if (currentStory) this.persistPosition(currentStory.id, chunkIndex, chunks.length, rate);
    this.cancelSpeech();
    this.setSleepTimer(null);
    this.updateState({
      status: 'idle',
      currentStory: null,
      queue: [],
      queueTitle: null,
      chunks: [],
      chunkIndex: 0,
      errorMessage: null,
    });
    this.updateMediaSession(null, null);
  }

  skipChunk(delta: number) {
    const { currentStory, chunks, chunkIndex, status, rate } = this.state;
    if (!currentStory || chunks.length === 0) return;
    const nextIdx = Math.max(0, Math.min(chunks.length - 1, chunkIndex + delta));
    this.updateState({ chunkIndex: nextIdx });
    this.persistPosition(currentStory.id, nextIdx, chunks.length, rate);
    if (status === 'playing') {
      this.speakCurrentChunk();
    }
  }

  seekChunk(index: number) {
    const { currentStory, chunks, status, rate } = this.state;
    if (!currentStory || chunks.length === 0) return;
    const nextIdx = Math.max(0, Math.min(chunks.length - 1, index));
    this.updateState({ chunkIndex: nextIdx });
    this.persistPosition(currentStory.id, nextIdx, chunks.length, rate);
    if (status === 'playing') {
      this.speakCurrentChunk();
    }
  }

  playNextInQueue() {
    const { currentStory, queue, queueTitle } = this.state;
    if (!currentStory || queue.length <= 1) return;
    const idx = queue.findIndex((s) => s.id === currentStory.id);
    if (idx >= 0 && idx + 1 < queue.length) {
      const next = queue[idx + 1];
      if (next) void this.playStory(next, { startChunkIndex: 0, queue, queueTitle: queueTitle ?? undefined });
    }
  }

  playPrevInQueue() {
    const { currentStory, queue, queueTitle } = this.state;
    if (!currentStory || queue.length <= 1) return;
    const idx = queue.findIndex((s) => s.id === currentStory.id);
    if (idx > 0) {
      const prev = queue[idx - 1];
      if (prev) void this.playStory(prev, { startChunkIndex: 0, queue, queueTitle: queueTitle ?? undefined });
    }
  }

  setRate(rate: number) {
    const clamped = Math.max(0.7, Math.min(2.0, Number(rate.toFixed(2))));
    const { currentStory, chunkIndex, chunks, status } = this.state;
    this.updateState({ rate: clamped });
    if (currentStory) this.persistPosition(currentStory.id, chunkIndex, chunks.length, clamped);
    if (status === 'playing') {
      this.speakCurrentChunk();
    }
  }

  setSleepTimer(minutes: number | null) {
    if (this.sleepTimerId) {
      clearTimeout(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    if (!minutes || minutes <= 0) {
      this.updateState({ sleepTimerEndsAt: null });
      return;
    }
    const endsAt = Date.now() + minutes * 60_000;
    this.updateState({ sleepTimerEndsAt: endsAt });
    this.sleepTimerId = setTimeout(() => {
      this.sleepTimerId = null;
      this.pause();
      this.updateState({ sleepTimerEndsAt: null });
    }, minutes * 60_000);
  }
}

export const audioEngine = new LocalAudioEngine();
