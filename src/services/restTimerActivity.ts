import { Capacitor, registerPlugin } from '@capacitor/core';
import { useEffect } from 'react';
import type { Workout } from '../data';

export interface RestTimerSnapshot {
  timerEnd: number | null;
  paused: number | null;
  language?: string;
  workoutId?:string;
  workoutStarted?:number;
  exercise?:string;
  completedSets?:number;
  totalSets?:number;
}
interface RestTimerPlugin {
  sync(options: RestTimerSnapshot): Promise<{ supported: boolean; active?: boolean }>;
}
const nativeTimer = registerPlugin<RestTimerPlugin>('RestTimer');
let pending: Promise<unknown> = Promise.resolve();

// Serialize transitions so rapid pause/resume/+30/cancel cannot overtake one another.
export function syncRestTimerActivity(settings: RestTimerSnapshot): Promise<unknown> {
  if (Capacitor.getPlatform() !== 'ios') return Promise.resolve();
  const snapshot = { ...settings, language: settings.language ?? 'de' };
  pending = pending.catch(() => undefined).then(() => nativeTimer.sync(snapshot)).catch(error => {
    // A denied Live Activity or notification permission must never break the gym timer.
    console.warn('BASE rest timer native sync failed', error);
  });
  return pending;
}

export function useRestTimerActivity(settings: RestTimerSnapshot | undefined, workout?:Workout) {
  const current=workout?.exercises.find(e=>e.id===workout.resume?.itemId) ?? workout?.exercises.find(e=>e.sets.some(s=>!s.completed)) ?? workout?.exercises.at(-1);
  const exercise=current?.name,completedSets=current?.sets.filter(s=>s.completed).length,totalSets=current?.sets.length;
  const workoutId=workout?.id,workoutStarted=workout?.started??undefined;
  const timerEnd = settings?.timerEnd;
  const paused = settings?.paused;
  const language = settings?.language;
  useEffect(() => {
    // Wait for IndexedDB; defaults during initial loading must not cancel a live timer.
    if (timerEnd === undefined || paused === undefined) return;
    const sync = () => { void syncRestTimerActivity({ timerEnd, paused, language, ...(workoutId ? {workoutId,workoutStarted,exercise,completedSets,totalSets}: {}) }); };
    sync();
    const visible = () => { if (document.visibilityState === 'visible') sync(); };
    document.addEventListener('visibilitychange', visible);
    return () => document.removeEventListener('visibilitychange', visible);
  }, [timerEnd, paused, language,workoutId,workoutStarted,exercise,completedSets,totalSets]);
}
