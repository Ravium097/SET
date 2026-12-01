import {db,id,type SetRow} from '../data';
export type SetAction='complete'|'duplicate'|'delete';
export interface SetUndo {workoutId:string;itemId:string;before:SetRow;after?:SetRow;index:number;action:SetAction;timer?:{beforeEnd:number|null;beforePaused:number|null;afterEnd:number}}
export async function actOnSet(workoutId:string,itemId:string,setId:string,action:SetAction):Promise<SetUndo>{
 return db.transaction('rw',db.workouts,db.settings,db.exercises,async()=>{
  const w=await db.workouts.get(workoutId),settings=await db.settings.get('settings');const item=w?.exercises.find(e=>e.id===itemId),index=item?.sets.findIndex(s=>s.id===setId)??-1;
  if(!w||w.status!=='active'||!item||index<0)throw new Error('Satz nicht verfügbar');
  const before=structuredClone(item.sets[index]);const undo:SetUndo={workoutId,itemId,before,index,action};
  if(action==='delete')item.sets.splice(index,1);
  else if(action==='duplicate'){undo.after={...before,id:id(),completed:false};item.sets.splice(index+1,0,undo.after);}
  else {if(before.completed)throw new Error('Satz bereits abgeschlossen');item.sets[index].completed=true;const next=w.exercises.flatMap(e=>e.sets.map(s=>({e,s}))).find(({s})=>!s.completed);if(w.resume?.focus)w.resume={focus:true,itemId:next?.e.id,setId:next?.s.id};if(settings?.auto&&next){const exercise=await db.exercises.get(item.exerciseId);const afterEnd=Date.now()+(exercise?.rest??settings.rest)*1000;undo.timer={beforeEnd:settings.timerEnd,beforePaused:settings.paused,afterEnd};await db.settings.update('settings',{timerEnd:afterEnd,paused:null});}}
  await db.workouts.put(w);return undo;
 });
}
export async function undoSet(token:SetUndo){
 await db.transaction('rw',db.workouts,db.settings,async()=>{
  const w=await db.workouts.get(token.workoutId),item=w?.exercises.find(e=>e.id===token.itemId);if(!w||w.status!=='active'||!item)throw new Error('Rückgängig nicht mehr möglich');
  if(token.action==='delete'){if(item.sets.some(s=>s.id===token.before.id))return;item.sets.splice(Math.min(token.index,item.sets.length),0,token.before);}
  else if(token.action==='duplicate'){const index=item.sets.findIndex(s=>s.id===token.after?.id);if(index<0)return;if(JSON.stringify(item.sets[index])!==JSON.stringify(token.after))throw new Error('Der neue Satz wurde bereits geändert.');item.sets.splice(index,1);}
  else {const set=item.sets.find(s=>s.id===token.before.id);if(!set)throw new Error('Satz nicht verfügbar');set.completed=token.before.completed;}
  if(token.timer){const cfg=await db.settings.get('settings');if(cfg?.timerEnd===token.timer.afterEnd&&cfg.paused===null)await db.settings.update('settings',{timerEnd:token.timer.beforeEnd,paused:token.timer.beforePaused});}
  await db.workouts.put(w);
 });
}
