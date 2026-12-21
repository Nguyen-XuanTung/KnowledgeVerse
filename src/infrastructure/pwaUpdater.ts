import { waitForReadingProgressWrites } from './readingStateStore.ts';

const STORAGE_CONTENT_VERSION_KEY = 'kv_content_version';

type UpdateListener = (readyVersion: string) => void;

const listeners = new Set<UpdateListener>();
let swReg: ServiceWorkerRegistration | null = null;
let latestReadyVersion: string | null = null;
let initialized = false;
let reloading = false;
let currentVersion = '3.0.0';

function announceWaitingWorker() {
  // On a first visit the new worker waits for a moment too, but it replaces nothing.
  if (swReg?.waiting && navigator.serviceWorker.controller) notify(currentVersion);
}

function notify(versionLabel: string) {
  latestReadyVersion = versionLabel;
  for (const fn of listeners) {
    fn(versionLabel);
  }
}

export async function checkAppUpdate(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  try {
    const resp = await fetch('/version.json', { cache: 'no-store' });
    if (!resp.ok) return;
    const data = (await resp.json()) as { appVersion?: string; contentVersion?: string };
    currentVersion = data.appVersion ?? currentVersion;
    const token = `${currentVersion}-${data.contentVersion ?? ''}`;
    try {
      const prev = localStorage.getItem(STORAGE_CONTENT_VERSION_KEY);
      localStorage.setItem(STORAGE_CONTENT_VERSION_KEY, token);
      if (prev && prev !== token) notify(currentVersion);
    } catch {
      // Browser restrictions must not disable service-worker updates.
    }
    await swReg?.update().catch(() => {});
    announceWaitingWorker();
  } catch {
    // Offline or transient network issue; keep local session untouched
  }
}

export function initPwaUpdater(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          swReg = reg;
          announceWaitingWorker();
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                announceWaitingWorker();
              }
            });
          });
        })
        .catch(() => {
          // Registration failure is non-fatal
        });
    });
  }

  void checkAppUpdate();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkAppUpdate();
    }
  });
}

export function subscribePwaUpdate(listener: UpdateListener): () => void {
  listeners.add(listener);
  if (latestReadyVersion) {
    listener(latestReadyVersion);
  }
  return () => {
    listeners.delete(listener);
  };
}

function activateWorker(worker: ServiceWorker): Promise<boolean> {
  return new Promise((resolve) => {
    const prior = navigator.serviceWorker.controller;
    const done = (changed: boolean) => {
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('controllerchange', changedController);
      resolve(changed);
    };
    const changedController = () => {
      if (navigator.serviceWorker.controller && navigator.serviceWorker.controller !== prior) done(true);
    };
    const timer = window.setTimeout(() => done(false), 12_000);
    navigator.serviceWorker.addEventListener('controllerchange', changedController);
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      done(false);
    }
  });
}

export async function applyPwaUpdate(): Promise<void> {
  if (reloading) return;
  reloading = true;
  try {
    window.dispatchEvent(new Event('kv:flush-progress'));
    await waitForReadingProgressWrites();
    await swReg?.update().catch(() => {});
    // Don't reload into the old shell while an update is still being installed.
    if (swReg?.installing && !swReg.waiting) return;
    if (swReg?.waiting && !await activateWorker(swReg.waiting)) return;
    window.location.reload();
  } catch {
    // Keep this page and pending local work if the flush or update cannot finish.
  } finally {
    reloading = false;
  }
}
