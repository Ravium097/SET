import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Settings } from '../data';
import { configureHaptics, haptic } from '../services/haptics';
import { useReducedMotion } from './useReducedMotion';

export function useInteractionFeedback(settings: Settings | undefined, pathname: string) {
  const reduced = useReducedMotion();
  const previousRoute = useRef(pathname);
  useLayoutEffect(() => {
    configureHaptics(!!settings && settings.haptics !== false);
  }, [!!settings, settings?.haptics]);
  useEffect(() => () => configureHaptics(false), []);
  useEffect(() => {
    if (previousRoute.current === pathname) return;
    previousRoute.current = pathname;
    if (reduced) return;
    // Web Animations in WKWebView, not a UIKit navigation transition. No remounts.
    const animation = document.querySelector('main')?.animate?.(
      [{ opacity: 0.75 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' },
    );
    return () => animation?.cancel();
  }, [pathname, reduced]);
}

/** Only a countdown observed in the foreground may produce a completion signal. */
export function useRestTimerFeedback(end: number | null, paused: number | null) {
  useEffect(() => {
    if (end === null || paused !== null || end <= Date.now()) return;
    let done = false;
    const check = () => {
      if (done || Date.now() < end) return;
      done = true;
      // No delayed success vibration when returning from the lock screen.
      if (document.visibilityState === 'visible' && Date.now() - end < 1500) void haptic('success');
    };
    const visibility = () => { if (Date.now() >= end) done = true; };
    const timer = window.setInterval(check, 250);
    document.addEventListener('visibilitychange', visibility);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', visibility); };
  }, [end, paused]);
}
