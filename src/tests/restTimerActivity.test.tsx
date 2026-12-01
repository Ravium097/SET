// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ sync: vi.fn(), platform: 'ios' }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => native.platform },
  registerPlugin: () => ({ sync: native.sync }),
}));
import { syncRestTimerActivity, useRestTimerActivity } from '../services/restTimerActivity';
beforeEach(() => { native.platform = 'ios'; native.sync.mockReset().mockResolvedValue({ supported: true }); });
afterEach(cleanup);
it('does not call native code on the production PWA', async () => {
  native.platform = 'web';
  await syncRestTimerActivity({ timerEnd: Date.now() + 90000, paused: null });
  expect(native.sync).not.toHaveBeenCalled();
});
it('waits for persisted settings and syncs only timer transitions, including cancel', async () => {
  const { rerender } = renderHook(({ settings }) => useRestTimerActivity(settings), {
    initialProps: { settings: undefined as { timerEnd: number | null; paused: number | null } | undefined },
  });
  expect(native.sync).not.toHaveBeenCalled();
  const timerEnd = Date.now() + 90000;
  rerender({ settings: { timerEnd, paused: null } });
  await waitFor(() => expect(native.sync).toHaveBeenCalledTimes(1));
  rerender({ settings: { timerEnd, paused: null } });
  expect(native.sync).toHaveBeenCalledTimes(1);
  rerender({ settings: { timerEnd: null, paused: 65 } });
  await waitFor(() => expect(native.sync).toHaveBeenLastCalledWith({ timerEnd: null, paused: 65, language: 'de' }));
  rerender({ settings: { timerEnd: null, paused: null } });
  await waitFor(() => expect(native.sync).toHaveBeenLastCalledWith({ timerEnd: null, paused: null, language: 'de' }));
});
it('serializes rapid updates and continues after a native failure', async () => {
  let release!: () => void;
  native.sync.mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve; }));
  const first = syncRestTimerActivity({ timerEnd: 10000, paused: null });
  const second = syncRestTimerActivity({ timerEnd: null, paused: 8 });
  const third = syncRestTimerActivity({ timerEnd: null, paused: null });
  await waitFor(() => expect(native.sync).toHaveBeenCalledTimes(1));
  release(); await Promise.all([first, second, third]);
  expect(native.sync.mock.calls.map(([s]) => s.paused)).toEqual([null, 8, null]);
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  native.sync.mockRejectedValueOnce(new Error('disabled'));
  await syncRestTimerActivity({ timerEnd: 12000, paused: null });
  await syncRestTimerActivity({ timerEnd: null, paused: null });
  expect(native.sync).toHaveBeenCalledTimes(5);
  warning.mockRestore();
});
it('reconciles expired timestamps on returning to the app', async () => {
  renderHook(() => useRestTimerActivity({ timerEnd: 1, paused: null }));
  await waitFor(() => expect(native.sync).toHaveBeenCalledTimes(1));
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
  await waitFor(() => expect(native.sync).toHaveBeenCalledTimes(2));
  expect(native.sync).toHaveBeenLastCalledWith({ timerEnd: 1, paused: null, language: 'de' });
});
it('syncs the active exercise and set progress, then removes workout context on finish', async () => {
  const workout={id:'w',name:'Workout',date:'2026-12-01',status:'active' as const,started:1000,duration:null,resume:{focus:true,itemId:'e',setId:'s'},exercises:[{id:'e',exerciseId:'x',name:'Bench',sets:[{id:'s',reps:8,weight:60,completed:false}]}]};
  const {rerender}=renderHook(({w})=>useRestTimerActivity({timerEnd:null,paused:null},w),{initialProps:{w:workout as typeof workout|undefined}});
  await waitFor(()=>expect(native.sync).toHaveBeenLastCalledWith({timerEnd:null,paused:null,language:'de',workoutId:'w',workoutStarted:1000,exercise:'Bench',completedSets:0,totalSets:1}));
  rerender({w:{...workout,exercises:[{...workout.exercises[0],sets:[{...workout.exercises[0].sets[0],completed:true}]}]}});
  await waitFor(()=>expect(native.sync.mock.lastCall?.[0].completedSets).toBe(1));
  rerender({w:undefined});await waitFor(()=>expect(native.sync).toHaveBeenLastCalledWith({timerEnd:null,paused:null,language:'de'}));
});
