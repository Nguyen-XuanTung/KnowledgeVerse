import { useEffect } from 'react';

const STEP = 12;

/** On a phone the bottom navigation steps aside while reading down and returns on the way up. */
export function useHideNavOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const nearEdge = y < 80 || y + window.innerHeight > root.scrollHeight - 80;
      if (!nearEdge && Math.abs(y - last) < STEP) return;
      root.toggleAttribute('data-nav-hidden', !nearEdge && y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      root.removeAttribute('data-nav-hidden');
    };
  }, []);
}
