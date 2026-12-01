// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { configureHaptics, haptic } from '../services/haptics';
import { useRestTimerFeedback } from '../hooks/useInteractionFeedback';
import { defaults, settingsSchema } from '../data';
const mocks = vi.hoisted(() => ({ native: vi.fn(), impact: vi.fn(), notification: vi.fn(), selectionStart: vi.fn(), selectionChanged: vi.fn(), selectionEnd: vi.fn() }));
vi.mock('../services/platform', () => ({ isNativeApp: mocks.native }));
vi.mock('@capacitor/haptics', () => ({ Haptics: mocks, ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM' }, NotificationType: { Success: 'SUCCESS', Error: 'ERROR' } }));
let clock = 0;
beforeEach(() => {
  vi.clearAllMocks(); mocks.native.mockReturnValue(true); configureHaptics(true);
  clock += 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock);
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
it('pairs native selection preparation and cleanup', async () => {
  await haptic('selection');
  expect(mocks.selectionStart).toHaveBeenCalledOnce(); expect(mocks.selectionChanged).toHaveBeenCalledOnce(); expect(mocks.selectionEnd).toHaveBeenCalledOnce();
});
it('uses medium impact and success/error notifications', async () => {
  await haptic('medium'); await haptic('success'); await haptic('error');
  expect(mocks.impact).toHaveBeenCalledWith({ style: 'MEDIUM' });
  expect(mocks.notification.mock.calls).toEqual([[{type:'SUCCESS'}],[{type:'ERROR'}]]);
});
it('is silent on web, when disabled, and in the background', async () => {
  mocks.native.mockReturnValue(false); await haptic('light');
  mocks.native.mockReturnValue(true); configureHaptics(false); await haptic('medium');
  configureHaptics(true); Object.defineProperty(document, 'visibilityState', {value:'hidden'}); await haptic('success');
  expect(mocks.impact).not.toHaveBeenCalled(); expect(mocks.notification).not.toHaveBeenCalled();
});
it('suppresses weaker duplicate feedback and survives plugin rejection', async () => {
  mocks.impact.mockRejectedValueOnce(new Error('Unavailable'));
  await expect(haptic('medium')).resolves.toBeUndefined(); await haptic('light');
  expect(mocks.impact).toHaveBeenCalledOnce();
});
it('cleans up selection even when the native call fails', async () => {
  mocks.selectionChanged.mockRejectedValueOnce(new Error('Unavailable'));
  await expect(haptic('selection')).resolves.toBeUndefined(); expect(mocks.selectionEnd).toHaveBeenCalledOnce();
});
it('signals timer expiry once, without changing timer data', async () => {
  vi.useFakeTimers(); renderHook(() => useRestTimerFeedback(Date.now()+1000,null));
  await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
  expect(mocks.notification).toHaveBeenCalledOnce();
});
it('does not replay expired, paused or background timers', async () => {
  vi.useFakeTimers(); const end = Date.now()+1000;
  const {rerender} = renderHook(({end,paused}) => useRestTimerFeedback(end,paused), {initialProps:{end:Date.now()-1,paused:null as number|null}});
  rerender({end,paused:10}); await act(async()=>{await vi.advanceTimersByTimeAsync(500);});
  rerender({end,paused:null}); Object.defineProperty(document, 'visibilityState', {value:'hidden'});
  await act(async()=>{await vi.advanceTimersByTimeAsync(1000);});
  Object.defineProperty(document, 'visibilityState', {value:'visible'}); document.dispatchEvent(new Event('visibilitychange'));
  await act(async()=>{await vi.advanceTimersByTimeAsync(1000);}); expect(mocks.notification).not.toHaveBeenCalled();
});
it('keeps old backup settings compatible and retains the disable preference', () => {
  expect(settingsSchema.parse(defaults).haptics).toBeUndefined(); expect(settingsSchema.parse({...defaults,haptics:false}).haptics).toBe(false);
});
