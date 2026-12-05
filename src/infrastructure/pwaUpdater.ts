const STORAGE_CONTENT_VERSION_KEY = 'kv_content_version';

type UpdateListener = (readyVersion: string) => void;

const listeners = new Set<UpdateListener>();
let swReg: ServiceWorkerRegistration | null = null;
let latestReadyVersion: string | null = null;
let initialized = false;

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
    const token = `${data.appVersion ?? '1.1.0'}-${data.contentVersion ?? ''}`;
    const prev = localStorage.getItem(STORAGE_CONTENT_VERSION_KEY);
    if (!prev) {
      localStorage.setItem(STORAGE_CONTENT_VERSION_KEY, token);
    } else if (prev !== token) {
      localStorage.setItem(STORAGE_CONTENT_VERSION_KEY, token);
      notify(data.appVersion ?? '1.1.0');
    }
    if (swReg) {
      await swReg.update().catch(() => {});
    }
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
          if (reg.waiting) {
            notify('1.1.0');
          }
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                notify('1.1.0');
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

export function applyPwaUpdate(): void {
  window.dispatchEvent(new Event('kv:flush-progress'));
  if (swReg?.waiting) {
    swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
  setTimeout(() => {
    window.location.reload();
  }, 60);
}
