import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// These pages place the reader themselves (saved position, chapter start, anchors).
const SELF_MANAGED = /^\/(story|lesson|what-if)\//;
const RESTORE_WINDOW_MS = 1500;

/**
 * Content arrives after the route does, so the browser's own restoration lands on an
 * empty page. New pages open at the top; Back returns to where the list was left.
 */
export function ScrollManager() {
  const { key, pathname } = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const previousPath = useRef(pathname);

  // A layout effect lets go of the old page before it collapses and scrolls itself to the top.
  useLayoutEffect(() => {
    const saved = positions.current;
    const remember = () => { saved.set(key, window.scrollY); };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [key]);

  useEffect(() => {
    const changedPage = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (!changedPage || SELF_MANAGED.test(pathname)) return;
    if (navigationType !== 'POP') {
      if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const target = positions.current.get(key) ?? 0;
    const started = performance.now();
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    const restore = () => {
      const reachable = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: Math.min(target, reachable), behavior: 'instant' });
      // A list may still grow, or collapse for a moment while it mounts: hold the place until it settles.
      if (performance.now() - started < RESTORE_WINDOW_MS) frame = requestAnimationFrame(restore);
    };
    restore();
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    for (const name of inputs) window.addEventListener(name, stop, { passive: true, once: true });
    return () => {
      stop();
      for (const name of inputs) window.removeEventListener(name, stop);
    };
  }, [key, pathname, navigationType]);

  return null;
}
