import {useRef,useState,useEffect} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {useNavigate,useLocation} from 'react-router-dom';
import {db} from '../data';
import {BottomSheet} from '../components/ui/BottomSheet';
import {tr} from '../i18n/runtime';
import {confirmBase} from '../components/ui/confirmBase';
export function ResumeWorkout(){
 const active=useLiveQuery(()=>db.workouts.where('status').equals('active').toArray());const checked=useRef(false),[candidate,C]=useState<string>(),[error,E]=useState('');const nav=useNavigate(),location=useLocation();
 useEffect(()=>{if(active===undefined||checked.current)return;checked.current=true;if(active[0]&&location.pathname!=='/instant')C(active[0].id);},[active,location.pathname]);
 const workout=active?.find(w=>w.id===candidate);
 if(!workout||location.pathname==='/instant')return null;
 return <BottomSheet className="resume-sheet" title={tr('Training fortsetzen?')} onClose={()=>C(undefined)}><p>{workout.name}</p><button onClick={()=>{C(undefined);nav(`/workout/${workout.id}`);}}>{tr('Training fortsetzen')}</button><button onClick={async()=>{if(!await confirmBase(tr('Laufendes Training wirklich verwerfen? Diese Aktion löscht diese Einheit.'),tr('Training verwerfen')))return;try{await db.transaction('rw',db.workouts,db.settings,async()=>{const current=await db.workouts.get(workout.id);if(current?.status==='active'){await db.workouts.delete(current.id);await db.settings.update('settings',{timerEnd:null,paused:null});}});C(undefined);nav('/');}catch{E('Training konnte nicht verworfen werden.');}}}>{tr('Training verwerfen')}</button>{error&&<p role="alert">{tr(error)}</p>}</BottomSheet>;
}
