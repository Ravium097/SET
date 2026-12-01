import { tr } from "../i18n/runtime";
import { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { BottomSheet } from '../components/ui/BottomSheet';
import { db } from '../data';
import { RepCounter } from '../services/repCounter';
interface Sample { distance:number; valid:boolean; stopped?:boolean }
const NativeReps=registerPlugin<{start():Promise<void>;stop():Promise<void>;addListener(name:'sample',fn:(s:Sample)=>void):Promise<PluginListenerHandle>}>('BaseReps');
export function RepTracker({workoutId,itemId,setId,initiallyOpen=false,onConfirmed}:{workoutId?:string;itemId?:string;setId?:string;initiallyOpen?:boolean;onConfirmed?:(count:number)=>void}) {
 const [open,O]=useState(initiallyOpen),[active,A]=useState(false),[busy,B]=useState(false),[count,C]=useState(0),[status,S]=useState('Bereit'),[sound,Sound]=useState(false);
 const counter=useRef(new RepCounter()), listener=useRef<PluginListenerHandle|undefined>(undefined), generation=useRef(0), audio=useRef<AudioContext|undefined>(undefined), soundRef=useRef(sound);soundRef.current=sound;
 async function stop(){generation.current++;A(false);const previous=listener.current;listener.current=undefined;counter.current.reset();await NativeReps.stop().catch(()=>{});await previous?.remove().catch(()=>{});}
 useEffect(()=>{const hidden=()=>{if(document.hidden){void stop();S('Pausiert');}};document.addEventListener('visibilitychange',hidden);return()=>{document.removeEventListener('visibilitychange',hidden);void stop();void audio.current?.close();};},[]);
 async function start(){B(true);const token=++generation.current;counter.current.reset();counter.current.count=count;
  try {
   if(!Capacitor.isNativePlatform())throw new Error('Automatische Erkennung ist nur in der nativen iOS-App verfügbar. Manuell zählen bleibt möglich.');
   if(sound){audio.current??=new AudioContext();await audio.current.resume();}
   listener.current=await NativeReps.addListener('sample',s=>{
    if(token!==generation.current)return;
    if(s.stopped){void stop();S('Unterbrochen – erneut starten');return;}
    const counted=counter.current.sample(s.distance,s.valid,performance.now());
    C(counter.current.count);S(!s.valid?'Gesicht ruhig über der Kamera halten':counter.current.phase==='calibrating'?'Oben halten · Kalibrierung':counter.current.phase==='down'?'Wieder nach oben':'Bereit · absenken');
    if(counted && soundRef.current && audio.current){const ctx=audio.current,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=660;g.gain.value=.08;o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.08);o.onended=()=>{o.disconnect();g.disconnect();};}
   });
   if(token!==generation.current){await listener.current?.remove();listener.current=undefined;return;}
   await NativeReps.start();if(token!==generation.current){await NativeReps.stop();return;}A(true);S('Oben halten · Kalibrierung');
  }catch(e){await stop();S(e instanceof Error?e.message:'Kamerazugriff nicht möglich.');}finally{B(false);}
 }
 async function apply(){B(true);await stop();try{if(!workoutId){onConfirmed?.(count);O(false);return;}await db.transaction('rw',db.workouts,async()=>{const w=await db.workouts.get(workoutId);const s=w?.exercises.find(e=>e.id===itemId)?.sets.find(s=>s.id===setId);if(!w||w.status!=='active'||!s)throw new Error('Dieser Satz ist nicht mehr verfügbar.');s.reps=count;await db.workouts.put(w);});O(false);}catch(e){S(e instanceof Error?e.message:'Speichern fehlgeschlagen');}finally{B(false);}}
 return <><button className="track-reps" onClick={()=>O(true)}>{tr("Track Reps")}</button>{open&&<BottomSheet title="BASE Reps" onClose={()=>{void stop();O(false);}}><p>{tr("iPhone mit dem Display nach oben auf den Boden legen. In der oberen Position das Gesicht ruhig über der Frontkamera halten.")}</p><p>{tr("Experimentell: Gesichtsdistanz erkennt keine Körperhaltung. Kopfbewegungen können mitzählen. Ergebnis bitte prüfen.")}</p><p>{tr("Nur lokale Verarbeitung. Keine Bilder, Videos oder Übertragung. Kamera nur während des Trackings.")}</p><strong className="rep-count" aria-label={`${count} Wiederholungen`}>{count}</strong><p role="status">{tr(status)}</p><label><input type="checkbox" disabled={active||busy} checked={sound} onChange={e=>Sound(e.target.checked)}/>{tr("Akustisches Feedback")}</label><div className="planner-actions"><button disabled={busy||active} onClick={()=>void start()}>{tr("Start")}</button><button disabled={busy||!active} onClick={()=>{void stop();S('Pausiert');}}>{tr("Pause")}</button><button disabled={busy} onClick={()=>{void stop();S('Beendet · Ergebnis prüfen');}}>{tr("Beenden")}</button></div><label>{tr("Wiederholungen korrigieren")}<input type="number" min="0" max="999" disabled={active||busy} value={count} onChange={e=>C(Math.max(0,Math.min(999,Math.floor(Number(e.target.value)||0))))}/></label><button disabled={busy||active} onClick={()=>void apply()}>{tr("Ergebnis bestätigen und übernehmen")}</button></BottomSheet>}</>;
}
