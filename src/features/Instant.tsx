import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Capacitor,registerPlugin,type PluginListenerHandle} from '@capacitor/core';
import {RepTracker} from './RepTracker';
import {db} from '../data';
import {startWorkout} from '../services/carryForward';
import {tr} from '../i18n/runtime';
const native=registerPlugin<{consume():Promise<{action?:string}>;addListener(event:'action',fn:()=>void):Promise<PluginListenerHandle>}>('BaseInstant');
export function useInstant(){const nav=useNavigate();useEffect(()=>{if(Capacitor.getPlatform()!=='ios')return;let disposed=false,listener:PluginListenerHandle|undefined;let pending=Promise.resolve();const consume=()=>{pending=pending.then(async()=>{if(disposed)return;const {action}=await native.consume();if(disposed||!action)return;if(action==='reps'){nav('/instant');return;}const active=await db.workouts.where('status').equals('active').first();const w=active??(action==='start'?await startWorkout():undefined);if(w){if(action==='focus')await db.workouts.update(w.id,{resume:{...w.resume,focus:true}});nav(`/workout/${w.id}`);}else nav('/training');}).catch(()=>{});};void native.addListener('action',consume).then(h=>{if(disposed)void h.remove();else listener=h;});const visible=()=>{if(!document.hidden)consume();};document.addEventListener('visibilitychange',visible);consume();return()=>{disposed=true;void listener?.remove();document.removeEventListener('visibilitychange',visible);};},[nav]);}
export function Instant(){const [count,C]=useState<number>();return <section><h1>{tr('Push-up Tracker')}</h1><p>{tr('Direkt zählen. Die Kamera startet erst nach Start.')}</p><RepTracker initiallyOpen onConfirmed={C}/>{count!==undefined&&<p role="status">{tr('Bestätigt: {0} Wiederholungen',[count])}</p>}</section>;}
