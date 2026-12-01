import {useRef,useState,type PointerEvent} from 'react';
import {Copy,Trash2,Undo2} from 'lucide-react';
import {actOnSet,undoSet,type SetAction,type SetUndo} from '../services/setActions';
import {haptic} from '../services/haptics';
import {tr} from '../i18n/runtime';
export function useSetFlow(workoutId:string){
 const [revealed,R]=useState<string>(),[undo,U]=useState<SetUndo>(),[message,M]=useState(''),[busy,B]=useState(false);const lock=useRef(false),gesture=useRef<{x:number;y:number;id:string;horizontal:boolean}|null>(null);
 const gestures=(id:string)=>({onPointerDown:(e:PointerEvent<HTMLDivElement>)=>{if(e.pointerType==='mouse'&&e.button!==0)return;if((e.target as HTMLElement).closest('.flow-controls,select,textarea,a,dialog'))return;gesture.current={x:e.clientX,y:e.clientY,id,horizontal:false};},onPointerMove:(e:PointerEvent<HTMLDivElement>)=>{const g=gesture.current;if(!g||g.id!==id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)&&!g.horizontal){gesture.current=null;return;}if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.5){g.horizontal=true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const base=revealed===id?-144:0;
    e.currentTarget.style.transition='none';
    e.currentTarget.style.transform=
      `translateX(${Math.max(-144,Math.min(0,base+dx))}px)`;}},onPointerUp:(e:PointerEvent<HTMLDivElement>)=>{const g=gesture.current;gesture.current=null;
    e.currentTarget.style.transition='';
    e.currentTarget.style.transform='';if(g?.horizontal&&Math.abs(e.clientX-g.x)>55){R(e.clientX-g.x<0?id:undefined);void haptic('selection');}},onPointerCancel:(e:PointerEvent<HTMLDivElement>)=>{
      gesture.current=null;
      e.currentTarget.style.transition='';
      e.currentTarget.style.transform='';
    }});
 async function act(itemId:string,setId:string,action:SetAction){if(lock.current)return;lock.current=true;B(true);try{const token=await actOnSet(workoutId,itemId,setId,action);U(token);R(undefined);M('Satz geändert');void haptic(action==='complete'?'medium':'light');}catch(e){M(e instanceof Error?e.message:'Speichern fehlgeschlagen');}finally{B(false);lock.current=false;}}
 const controls=(itemId:string,setId:string,_completed:boolean)=><div className="flow-controls"><button disabled={busy} aria-label={tr('Satz duplizieren')} onClick={()=>void act(itemId,setId,'duplicate')}><Copy size={18}/><span>{tr("Duplizieren")}</span></button><button disabled={busy} aria-label={tr('Satz löschen')} onClick={()=>void act(itemId,setId,'delete')}><Trash2 size={18}/><span>{tr("Löschen")}</span></button></div>;
 const feedback=<div className="flow-feedback" role="status">{tr(message)}{undo&&<button disabled={busy} onClick={async()=>{if(lock.current)return;lock.current=true;B(true);try{await undoSet(undo);U(undefined);M('Rückgängig gemacht');void haptic('light');}catch(e){M(e instanceof Error?e.message:'Speichern fehlgeschlagen');}finally{lock.current=false;B(false);}}}><Undo2 size={16}/>{tr('Rückgängig')}</button>}</div>;
 return {gestures,revealed,controls,feedback,toggle:(id:string)=>R(revealed===id?undefined:id)};
}
