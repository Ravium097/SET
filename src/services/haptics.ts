import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isNativeApp } from './platform';

export type HapticEvent = 'selection' | 'light' | 'medium' | 'success' | 'error';
let enabled = false; // Wait for the persisted preference before emitting feedback.
let lastAt = -Infinity;
let lastPriority = 0;
let selectionBusy = false;
export function configureHaptics(value: boolean) { enabled = value; }

/** Optional, foreground-only feedback. Never let a missing native plugin break an action. */
export async function haptic(event: HapticEvent): Promise<void> {
  if (!enabled || !isNativeApp() || typeof document === 'undefined' || document.visibilityState !== 'visible') return;
  const priority = { selection: 1, light: 1, medium: 2, success: 3, error: 4 }[event];
  const now = performance.now();
  // A set completion can also start a timer: keep the stronger feedback only.
  if (now - lastAt < 100 && priority <= lastPriority) return;
  lastAt = now;
  lastPriority = priority;
  try {
    if (event === 'selection') {
      if (selectionBusy) return;
      selectionBusy = true;
      try {
        await Haptics.selectionStart();
        if (enabled && document.visibilityState === 'visible') await Haptics.selectionChanged();
      } finally {
        try { await Haptics.selectionEnd(); } finally { selectionBusy = false; }
      }
    } else if (event === 'light' || event === 'medium') {
      await Haptics.impact({ style: event === 'light' ? ImpactStyle.Light : ImpactStyle.Medium });
    } else {
      await Haptics.notification({ type: event === 'success' ? NotificationType.Success : NotificationType.Error });
    }
  } catch { /* Haptics are an enhancement, including on unsupported hardware. */ }
}
