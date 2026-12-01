import {useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {Calculator} from 'lucide-react';
import {db} from '../data';
import {BottomSheet} from '../components/ui/BottomSheet';
import {calculatePlates,defaultPlateKit,type PlateKit} from '../services/plates';
import {tr} from '../i18n/runtime';
export function Plates({weight,apply}:{weight:number|null;apply:(n:number)=>void}){
 const [open,O]=useState(false),[kit,K]=useState<PlateKit>(defaultPlateKit),[target,T]=useState(0),[message,M]=useState('');
 const settings=useLiveQuery(()=>db.settings.get('settings'));
 let result:ReturnType<typeof calculatePlates>|undefined;try{result=calculatePlates(target,kit);}catch{}
 const shown=result?.exact??result?.lower??result?.upper;
 return <><button className="plates-trigger" aria-label={tr('Hantelscheiben berechnen')} onClick={()=>{K(settings?.plateKit??defaultPlateKit);T(weight??20);M('');O(true);}}><Calculator size={17}/></button>{open&&<BottomSheet className="plates-sheet" title={tr("Hantelscheibenrechner")} onClose={()=>O(false)}>
 <div className="plates-inputs"><label>{tr('Zielgewicht · kg')}<input type="number" min="0" step="0.25" value={target} onChange={e=>T(Number(e.target.value))}/></label>
 <label>{tr('Stangengewicht · kg')}<input type="number" min="0" max="50" step="0.25" value={kit.bar} onChange={e=>K({...kit,bar:Number(e.target.value)})}/></label>
 </div><p className="plate-section-label">{tr('Verfügbare Scheiben (kg)')}</p><div className="plate-chips" aria-label={tr('Verfügbare Scheiben')}>{kit.plates.map((p,i)=><button key={i} aria-pressed={p.pairs>0} data-used={!!result?.exact?.plates.includes(p.weight)} onClick={()=>K({...kit,plates:kit.plates.map((v,j)=>j===i?{...v,pairs:v.pairs?0:2}:v)})}>{p.weight}{' kg'}</button>)}</div>

 {!result&&<p role="alert">{tr('Bitte gültige Gewichte und ganze Paarzahlen eingeben.')}</p>}
 {shown&&<><div className="barbell" role="img" aria-label={tr('Scheiben pro Seite: {0}',[shown.plates.join(' + ')||'0'])}><span className="bar-shaft"/>{[...shown.plates].reverse().map((p,i)=><i key={`l${i}`} style={{height:30+p*2}}/>)}<b aria-hidden="true"/>{shown.plates.map((p,i)=><i key={`r${i}`} style={{height:30+p*2}}/>)}</div><div className="plate-result"><strong className={!result?.exact?'unreachable':''}>{target}{' kg'}</strong>{result?.exact&&<p>{tr('Pro Seite')}{': '}{shown.plates.join(' + ')||'0'}{' kg'}</p>}</div></>}
 {result?.exact&&<p className="plate-availability" role="status"><span aria-hidden="true">✓</span><span><strong>{tr('Gewicht erreichbar')}</strong><small>{kit.bar} {tr('kg Stange')} + {shown?.plates.join(' + ')||'0'} {tr('kg pro Seite')}</small></span></p>}
 {result&&!result.exact&&<p className="plate-availability" role="status"><span aria-hidden="true">!</span><span><strong>{tr('Gewicht nicht erreichbar')}</strong><small>{tr('Dieses Zielgewicht ist mit diesen Scheiben nicht erreichbar.')}</small></span></p>}
 <p className="plate-section-label">{tr('Nächstliegende Gewichte')}</p>
 <div className="plate-suggestions">{[result?.lower,result?.exact,result?.upper].filter(Boolean).map(o=>o&&<button aria-label={tr('{0} kg übernehmen',[o.total])} className={o.total===target?'primary':''} key={o.total} onClick={()=>{apply(o.total);O(false);}}><strong>{o.total}{' kg'}</strong></button>)}</div><p role="status">{tr(message)}</p> <details className="plate-settings"><summary>{tr('Verfügbare Scheiben konfigurieren')}</summary><p>{tr('Anzahl der Paare: ein Paar enthält eine Scheibe pro Seite. Gewichte in 0,25-kg-Schritten.')}</p>{kit.plates.map((p,i)=><div className="plate-config" key={i}><input aria-label={tr('Scheibengewicht {0}',[i+1])} type="number" min=".25" max="50" step=".25" value={p.weight} onChange={e=>K({...kit,plates:kit.plates.map((v,j)=>j===i?{...v,weight:Number(e.target.value)}:v)})}/><input aria-label={tr('Scheibenpaare {0}',[i+1])} type="number" min="0" max="20" value={p.pairs} onChange={e=>K({...kit,plates:kit.plates.map((v,j)=>j===i?{...v,pairs:Number(e.target.value)}:v)})}/><button aria-label={tr('Scheibe entfernen')} onClick={()=>K({...kit,plates:kit.plates.filter((_,j)=>j!==i)})}>−</button></div>)}<button disabled={kit.plates.length>=12} onClick={()=>K({...kit,plates:[...kit.plates,{weight:1.25,pairs:1}]})}>{tr('Scheibe hinzufügen')}</button>
 <button disabled={!result} onClick={async()=>{try{await db.settings.update('settings',{plateKit:kit});M('Gespeichert');}catch{M('Speichern fehlgeschlagen');}}}>{tr('Konfiguration speichern')}</button></details>
 </BottomSheet>}</>;
}
