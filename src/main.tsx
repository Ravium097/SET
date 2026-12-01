import { LaunchIntro } from "./components/launch/LaunchIntro";
import { confirmBase } from "./components/ui/confirmBase";
import { Instant, useInstant } from "./features/Instant";
import { Plates } from "./features/Plates";
import { useSetFlow } from "./features/SetFlow";
import { ResumeWorkout } from "./features/ResumeWorkout";
import { haptic } from "./services/haptics";
import { useInteractionFeedback, useRestTimerFeedback } from "./hooks/useInteractionFeedback";
import { HapticsSetting } from "./components/settings/HapticsSetting";
import { useRestTimerActivity } from "./services/restTimerActivity";
import { RepTracker } from "./features/RepTracker";
import { finishWorkout } from "./services/finishWorkout";
import { isNativeApp } from "./services/platform";
import { saveBackupFile } from "./services/backupFile";
import { saveWorkoutEdit } from "./services/workoutEdits";
import { restoreThemeView } from "./services/themeSync";
import { formatDay } from "./i18n/runtime";
import { LanguagePicker } from "./components/settings/LanguagePicker";
import { useLanguage, activateLanguage } from "./i18n/runtime";
import { getLocale, getDateLocale } from "./i18n/runtime";
import { tr } from "./i18n/runtime";
import { Dashboard } from "./features/Dashboard";
import { ActionMenu } from "./components/ui/ActionMenu";
import { PeriodFilter } from "./components/ui/PeriodFilter";
import { DateField } from "./components/ui/DateField";
import { StartupBoundary } from "./components/pwa/StartupBoundary";
import React, { useState, useEffect, useId, useMemo, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate, useParams, useLocation, Link, } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Home, Play, Dumbbell, CalendarDays, ChartNoAxesCombined, Settings as Gear, Plus, ArrowRight, StickyNote, } from "lucide-react";
import { format, startOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, isSameDay, } from "date-fns";


import { db, init, id, defaults, emptySet, isCompletedWork, volume, count, exportData, restore, backupSchema, muscles, equipment, type Workout, type Item, type Exercise, } from "./data";
import { ThemeStudio, useTheme } from "./features/ThemeStudio";
const MuscleMap=lazy(()=>import("./features/MuscleMap").then(module=>({default:module.MuscleMap})));
const Stats=lazy(()=>import("./features/Statistics").then(module=>({default:module.Statistics})));
import { ExerciseSwap } from "./features/ExerciseSwap";
import { movements, movementOf } from "./features/swap";
import { LiveSummary } from "./features/LiveSummary";
import { EffortFields } from "./features/EffortFields";
import "./style.css";
import "./styles/performance.css";
import "./styles/interaction.css";
import "./styles/refined.css";
import "./styles/performance130.css";
import "./styles/harmony.css";
import { t, germanError } from "./i18n/de";
import { RestDuration } from "./components/settings/RestDuration";
import { Onboarding } from "./components/onboarding/Onboarding";
import { setFocus } from "./services/setFocus";
import { ExpandLibrary } from "./components/exercises/ExpandLibrary";
import { matchesExercise } from "./services/exerciseCatalog";
import { startWorkout, carryForward, appendSet } from "./services/carryForward";
import { previousPerformance } from "./services/previousPerformance";
import { PreviousSet } from "./components/workout/PreviousSet";
import { Training } from "./features/Training";
import { UpdateControl } from "./components/pwa/UpdateControl";
const day = (d = new Date()) => format(d, "yyyy-MM-dd");
const fmt = (n: number) => n.toLocaleString(getLocale(), { maximumFractionDigits: 1 });
const error = (e: unknown) => { void haptic("error"); alert(germanError(e)); };
function App() {
    useInstant();
    useLanguage();
    const { pathname, hash } = useLocation();
    useEffect(() => {
        if (restoreThemeView())return;
        if (!hash)
            document.querySelector("main")?.scrollTo(0, 0);
    }, [pathname, hash]);
    useEffect(() => {
        const viewport = window.visualViewport;
        const resize = () => {
            const editing = document.activeElement?.matches('input, textarea, select');
            document.documentElement.style.setProperty("--app-height", `${window.innerHeight}px`);
            document.body.classList.toggle("keyboard-open",!!editing);
            if (editing && viewport && viewport.height < window.innerHeight - 80) requestAnimationFrame(()=>{
                const field=document.activeElement as HTMLElement;
                const main=field?.closest('main');
                if(!main)return;
                const input=field.getBoundingClientRect(),area=main.getBoundingClientRect();
                if(input.bottom>area.bottom-12)main.scrollBy(0,input.bottom-area.bottom+12);
                else if(input.top<area.top+12)main.scrollBy(0,input.top-area.top-12);
            });
        };
        viewport?.addEventListener("resize", resize);
        viewport?.addEventListener("scroll", resize);
        window.addEventListener("focusin", resize);
        const blur = () => setTimeout(resize, 0);
        window.addEventListener("focusout", blur);
        window.addEventListener("resize",resize);
        resize();
        return () => { viewport?.removeEventListener("resize", resize);viewport?.removeEventListener("scroll", resize);window.removeEventListener("focusin", resize);window.removeEventListener("focusout", blur);window.removeEventListener("resize",resize); };
    }, []);
    const savedSettings = useLiveQuery(() => db.settings.get("settings"));
    const settings = savedSettings ?? defaults;
    useEffect(() => {document.documentElement.dataset.glass=savedSettings?.navigationGlass ?? "system";},[savedSettings?.navigationGlass]);
    const liveWorkouts=useLiveQuery(()=>db.workouts.where("status").equals("active").toArray());
    useRestTimerActivity(liveWorkouts===undefined ? undefined : savedSettings,liveWorkouts?.[0]);
    useInteractionFeedback(savedSettings, pathname);
    useTheme(savedSettings?.theme,!!savedSettings,pathname);
    useEffect(() => {if(savedSettings)activateLanguage(savedSettings.language ?? "de");}, [savedSettings?.language, !!savedSettings]);
    return (<>
      <main className={["/", "/training", "/history", "/stats", "/progress"].includes(pathname) ? "overview" : ""}>
        <header>
          <Link to="/" className="logo">{tr("BASE.")}</Link>
          <Link aria-label={tr("Einstellungen")} to="/settings">
            <Gear />
          </Link>
        </header>
        <div className={pathname === "/settings" ? "update-panel" : "update-panel compact-update"}><UpdateControl compact={pathname !== "/settings"}/></div>
        <Suspense fallback={<p role="status">{tr("Laden …")}</p>}><Routes>
          <Route path="/" element={<Dashboard />}/>
          <Route path="/instant" element={<Instant/>}/>
          <Route path="/training" element={<Training />}/>
          <Route path="/workout/:wid" element={<Editor />}/>
          <Route path="/library" element={<Library />}/>
          <Route path="/history" element={<Progress section="history"/>}/>
          <Route path="/progress" element={<Progress />}/>
          <Route path="/progress/muscles" element={<Progress section="muscles"/>}/>
          <Route path="/stats" element={<Progress />}/>
          <Route path="/settings" element={<Settings />}/>
          <Route path="/import" element={<Navigate to="/training" replace/>}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes></Suspense>
      </main>
      <ResumeWorkout/>
      <footer className="app-dock">
      <RestTimer settings={settings}/>
      <nav aria-label={tr("Hauptnavigation")}>
        {[
            [Home, "/", "Start"],
            [Dumbbell, "/training", "Training"],
            [ChartNoAxesCombined, "/progress", "Fortschritt"],
        ].map(([Icon, to, label]) => {
            const C = Icon as typeof Home;
            return (<NavLink key={String(to)} to={String(to)} onClick={() => { if (pathname !== String(to)) void haptic("selection"); }} className={String(to) === "/progress" && ["/history", "/stats"].includes(pathname) || String(to)==="/training" && (pathname.startsWith("/workout/") || ["/library","/instant"].includes(pathname)) ? "active" : undefined}>
              <C size={21}/>
              <span>{tr(String(label))}</span>
            </NavLink>);
        })}
      </nav>
      </footer>
    </>);
}
function RestTimer({settings,inline=false}:{settings:typeof defaults;inline?:boolean}) {
    const [now,tick]=useState(Date.now());
    useRestTimerFeedback(inline?null:settings.timerEnd, inline?null:settings.paused);
    useEffect(()=>{
      if(!settings.timerEnd||settings.paused!==null)return;
      tick(Date.now());const timer=setInterval(()=>tick(Date.now()),1000);
      return()=>clearInterval(timer);
    },[settings.timerEnd,settings.paused]);
    const remaining=settings.paused??(settings.timerEnd?Math.max(0,Math.ceil((settings.timerEnd-now)/1000)):null);
    if(inline && remaining !== null) return <aside className="focus-rest-timer" aria-label={tr("Pause")}>
      <span className="focus-rest-ring" style={{"--rest-progress":`${Math.min(100,Math.max(0,(remaining/(settings.rest||180))*100))}%`} as React.CSSProperties} aria-hidden="true"/>
      <span className="focus-rest-copy"><strong>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</strong><small>{tr("Pause")} · {Math.floor((settings.rest||180)/60)}:{String((settings.rest||180)%60).padStart(2,"0")}</small></span>
      <button onClick={()=>db.settings.update("settings",settings.paused!==null?{paused:remaining+15}:{timerEnd:Date.now()+(remaining+15)*1000}).then(()=>haptic("selection")).catch(error)}>{tr("+15 s")}</button>
      <button aria-label={tr("Pause beenden")} onClick={()=>db.settings.update("settings",{paused:null,timerEnd:null}).then(()=>haptic("light")).catch(error)}>▶▏</button>
    </aside>;
    return <>      {remaining !== null && (<aside className="timer" data-finished={remaining === 0}>
          <strong>
            {remaining === 0
                ? tr("Pause beendet") : tr("{0}:{1}", [Math.floor(remaining / 60), String(remaining % 60).padStart(2, "0")])}
          </strong>
          <button onClick={() => db.settings.update("settings", settings.paused !== null
                ? { paused: null, timerEnd: Date.now() + remaining * 1000 }
                : { paused: remaining, timerEnd: null }).then(() => haptic("light")).catch(error)}>
            {settings.paused !== null ? tr("Weiter") : tr("Pause")}
          </button>
          <button onClick={() => db.settings.update("settings", settings.paused !== null
                ? { paused: remaining + 30 }
                : { timerEnd: Date.now() + (remaining + 30) * 1000 }).then(() => haptic("selection")).catch(error)}>{tr("+30 s")}</button>
          <button aria-label={tr("Pause beenden")} onClick={() => db.settings.update("settings", { paused: null, timerEnd: null }).then(() => haptic("light")).catch(error)}>{"\u00D7"}</button>
        </aside>)}
</>;
}
function Progress({ section = "overview" }: {
    section?: "overview" | "history" | "muscles";
}) {
    return <><h1>{tr("Fortschritt")}</h1><nav className="progress-tabs" aria-label={tr("Fortschrittsbereiche")}>{[["overview", "/progress", "Übersicht"], ["history", "/history", "Verlauf"], ["muscles", "/progress/muscles", "Muskeln"]].map(([key, url, label]) => <Link key={key} to={url} onClick={() => { if (section !== key) void haptic("selection"); }} aria-current={section === key ? "page" : undefined}>{tr(label)}</Link>)}</nav>{section === "history" ? <History /> : section === "muscles" ? <MuscleMap /> : <Stats />}</>;
}
function WorkoutCard({ w }: {
    w: Workout;
}) {
    return (<Link to={`/workout/${w.id}`} aria-label={tr("{0} \u00B7 {1}", [w.name, w.date])}>
      <article>

        <h3>{w.name}</h3>
        <p>
          {w.exercises.length}{tr(" \u00DCbungen \u00B7 ")}{count(w)}{tr(" S\u00E4tze \u00B7 ")}{fmt(volume(w))}{tr(" kg")}{w.duration !== null ? tr(" \u00B7 {0} min", [Math.round(w.duration / 60)]) : ""}
        </p>
      </article>
    </Link>);
}
export function Numeric({ value, onChange, step, label }: {
    value: number | null;
    onChange: (v: number | null) => void;
    step: number;
    label: string;
}) {
    const [draft, setDraft] = useState(value === null ? '' : String(value));
    const [focused, setFocused] = useState(false);
    useEffect(() => { if (!focused)
        setDraft(value === null ? '' : String(value)); }, [value, focused]);
    function change(n: number) { if (n === value) return; setDraft(String(n)); onChange(n); void haptic("selection"); }
    return <div className="numeric"><span className="numeric-label">{tr(label)}{step !== 1 ? tr(" \u00B7 kg") : ""}</span><button aria-label={tr("{0} verringern", [label])} onClick={() => change(Math.max(0, (value ?? 0) - step))}>{"\u2212"}</button><input aria-label={label} inputMode={step === 1 ? 'numeric' : 'decimal'} value={draft} placeholder={"\u2013"} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={e => { const text = e.target.value; const normalized = text.replace(',', '.'); if (normalized === '' || (step === 1 ? /^\d+$/ : /^\d+(\.\d*)?$/).test(normalized)) {
        setDraft(text);
        onChange(normalized === '' ? null : Number(normalized));
    } }}/><button aria-label={tr("{0} erh\u00F6hen", [label])} onClick={() => change((value ?? 0) + step)}>{"+"}</button></div>;
}
function WorkoutExerciseHeading({ item, exercise, focus=false, }: {
    item: Item;
    exercise: Exercise | undefined;
    focus?: boolean;
}) {
    const fieldId = useId();
    const [open, setOpen] = useState(false);
    const [noteError,setNoteError]=useState("");
    const [draft, setDraft] = useState<{
        text: string;
        saved: boolean;
    } | null>(null);
    const savedNotes = exercise?.notes;
    useEffect(() => {
        if (draft?.saved && draft.text === savedNotes)
            setDraft(null);
    }, [draft, savedNotes]);
    return (<>
      <summary className="workout-exercise-heading">
        <span>{item.name}</span>
        <small>
          {item.sets.filter((set) => set.completed).length}{"/"}{item.sets.length}{tr(" S\u00E4tze")}{focus && <> · {Math.round((exercise?.rest??180)/60)} {tr("min Pause")}</>}</small>
        {exercise && (<button type="button" className="exercise-note-toggle" aria-label={tr("Notiz zu {0}", [item.name])} aria-expanded={open} aria-controls={fieldId} onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setOpen((current) => !current);
                const card = event.currentTarget.closest("details");
                if (!open && card)
                    card.open = true;
            }}>
            <StickyNote size={16} strokeWidth={1.5} aria-hidden="true"/>
          </button>)}
      </summary>
      {exercise && (<textarea id={fieldId} className="exercise-note" hidden={!open} aria-label={tr("Notiz zu {0}", [item.name])} placeholder={tr("Notiz \u2026")} rows={3} value={draft?.text ?? exercise.notes} onChange={(event) => {
                const edit = { text: event.target.value, saved: false };
                setDraft(edit);setNoteError("");
                db.exercises
                    .update(exercise.id, { notes: edit.text })
                    .then(updated => {
                    if(!updated)throw new Error("Exercise no longer exists");
                    setDraft((current) => current === edit ? { ...edit, saved: true } : current);
                })
                    .catch((e: unknown) => {setNoteError(germanError(e));});
            }}/>)}
      {noteError&&<p role="alert">{noteError}</p>}
    </>);
}
function WorkoutFields({ w, save, focus = false, focusedSet, onFocusSet }: {
    w: Workout;
    save: (w: Workout) => void;
    focus?: boolean;
    focusedSet?: string;
    onFocusSet?: (id: string) => void;
}) {
    const ex = useLiveQuery(() => db.exercises.toArray()) ?? [];
    const restSettings=useLiveQuery(()=>db.settings.get('settings'));
    const [query, setQuery] = useState("");
    const flow=useSetFlow(w.id);
    const [opened,Opened]=useState<Record<string,boolean>>({});
    const allSets = w.exercises.flatMap(e => e.sets.map(s => ({ item: e.id, set: s })));
    const selected = allSets.find(x => x.set.id === (focusedSet ?? w.resume?.setId));
    const current = selected && !selected.set.completed ? selected : allSets.find(x=>!x.set.completed);

    const savedHistory = useLiveQuery<Workout[]>(() => w.status === "active" ? db.workouts.where("status").equals("completed").toArray() : Promise.resolve([]), [w.status]);
    const history = savedHistory ?? [];
    const rowFocus = setFocus(w);
    const nextExercise = w.exercises.find(e => e.sets.some(s => s.id === rowFocus.next));
    useEffect(() => {
      if(!focus || !current)return;
      const row=document.querySelector<HTMLElement>(`.set[data-set-id="${CSS.escape(current.set.id)}"]`);
      const card=row?.closest('details');if(card)card.open=true;
      if(document.activeElement?.matches('input,textarea,select'))return;
      row?.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    },[focus,current?.set.id]);
    const modify = (idx: number, e: Item) => save({ ...w, exercises: w.exercises.map((x, i) => (i === idx ? e : x)) });
    const completeSet = (itemIndex:number,setId:string,completed:boolean) => {
      const exercises=w.exercises.map((item,i)=>i===itemIndex?{...item,sets:item.sets.map(set=>set.id===setId?{...set,completed}:set)}:item);
      if(completed && focus){const next=exercises.flatMap(item=>item.sets.map(set=>({item,set}))).find(x=>!x.set.completed);save({...w,exercises,resume:{focus:true,itemId:next?.item.id,setId:next?.set.id}});}
      else {
        if (completed && w.status === "active" &&
            exercises[itemIndex].sets.every(set => set.completed)) {
          const next = exercises.slice(itemIndex + 1)
            .find(item => item.sets.some(set => !set.completed));

          Opened(old => ({
            ...old,
            [exercises[itemIndex].id]: false,
            ...(next ? {[next.id]: true} : {})
          }));
        }
        save({...w,exercises});
      }
    };
    return (<div className="workout-fields">
      {flow.feedback}
      {focus && !current && <p className="focus-finished">{tr("Alle S\u00E4tze abgeschlossen. Zur\u00FCck zur \u00DCbersicht, um das Workout zu beenden.")}</p>}
      <details className="workout-meta" open={w.status!=="active"}><summary><span>{w.name}<small>{w.exercises.length}{tr(" Übungen")} · {count(w)}/{w.exercises.reduce((total,item)=>total+item.sets.length,0)}{tr(" Sätze")}</small></span><span className="meta-play" aria-hidden="true">▶</span></summary><label>{tr("Name")}<input value={w.name} onChange={(e) => save({ ...w, name: e.target.value })}/>
      </label>
      <label>{tr("Trainingsdatum")}<DateField value={formatDay(w.date)} onChange={date => { if (date)
        save({ ...w, date }); }}/>
      </label>
      </details>
      {w.exercises.map((e, i) => {
            const previous = w.status === "active" ? previousPerformance(w, i, history) : null;
            return (<details key={e.id} onToggle={ev=>{if(ev.target===ev.currentTarget){const isOpen=ev.currentTarget.open;Opened(old=>old[e.id]===isOpen?old:{...old,[e.id]:isOpen});}}} data-current={current?.item === e.id} open={focus?current?.item===e.id:(opened[e.id]??(current?.item===e.id||w.status!=="active"))}>
          <WorkoutExerciseHeading item={e} exercise={ex.find((entry) => entry.id === e.exerciseId)} focus={focus}/>
          {focus && current?.item===e.id && <div className="focus-header-plates"><Plates weight={current.set.weight} apply={weight=>modify(i,{...e,sets:e.sets.map(s=>s.id===current.set.id?{...s,weight}:s)})}/></div>}
          <details className="exercise-edit"><summary>{tr("Übung bearbeiten")}</summary><input aria-label={tr("\u00DCbungsname")} value={e.name} onChange={(ev) => modify(i, { ...e, name: ev.target.value })}/>
          <ExerciseSwap w={w} item={e} library={ex} save={save}/>
          {w.status === "active" && !previous && <small>{tr("Noch keine vorherigen Satzwerte f\u00FCr diese \u00DCbung.")}</small>}
          </details>
          <div className="setheading">
            <span>{tr("Satz")}</span>
            <span>{tr("Gewicht \u00B7 kg")}</span>
            <span>{tr("Wdh.")}</span>
            <span>{"\u2713"}</span>
          </div>
          {e.sets.map((s, j) => {
  if (focus && current?.set.id !== s.id) return null;
                    const update = (patch: Partial<typeof s>) => modify(i, {
                        ...e,
                        sets: e.sets.map((x) => x.id === s.id ? { ...x, ...patch } : x),
                    });
                    return (<React.Fragment key={s.id}>
              {rowFocus.current === s.id && <p className="set-state">{t('currentSet')}{" \u00B7 "}{j + 1}</p>}
              {rowFocus.next === s.id && <p className="set-state next">{t('nextSet')}{" \u00B7 "}{j + 1}</p>}
              <div className={focus ? "focus-row-wrapper" : "native-swipe"} data-open={!focus && flow.revealed===s.id}>
              {!focus && w.status === "active" && flow.revealed===s.id && flow.controls(e.id,s.id,s.completed)}
              <div {...(!focus && w.status === "active" ? flow.gestures(s.id) : {})} data-set-id={s.id} data-flow={flow.revealed===s.id} onFocusCapture={ev => {if(w.status==="active" && !(ev.target as HTMLElement).closest(".set-focus") && (w.resume?.setId!==s.id || w.resume?.itemId!==e.id)) save({...w,resume:{focus,itemId:e.id,setId:s.id}});}} data-current={current?.set.id === s.id} aria-current={rowFocus.current === s.id ? "step" : undefined} className={`set ${s.completed ? "done" : ""} ${rowFocus.current === s.id ? "current" : ""} ${rowFocus.next === s.id ? "next" : ""}`}>
                <button aria-label={w.status === "active" ? tr("Satzaktionen Satz {0}",[j+1]) : tr("Satz l\u00F6schen")} disabled={focus} onClick={() => w.status === "active" ? flow.toggle(s.id) : modify(i, {
                            ...e,
                            sets: e.sets.filter((x) => x.id !== s.id),
                        })}>
                  <span className="focus-set-label">{tr("Satz\u00A0")}</span>{s.type === "warmup" ? tr("W") : j + 1}

                </button>
                <div className="weight-with-plates"><Numeric label={tr("Gewicht")} step={2.5} value={s.weight} onChange={(weight) => update({ weight })}/><span className="weight-unit">{tr("kg")}</span>{/langhantel|barbell/i.test(e.equipment ?? ex.find(x=>x.id===e.exerciseId)?.equipment ?? "") && <Plates weight={s.weight} apply={weight=>update({weight})}/>}</div>
                <Numeric label={tr("Wiederholungen")} step={1} value={s.reps} onChange={(reps) => update({ reps })}/>
                <input aria-label={tr("Satz abgeschlossen")} type="checkbox" checked={s.completed} onChange={async (ev) => {
                            const completed = ev.target.checked;
                            completeSet(i,s.id,completed);
                            const cfg = await db.settings.get("settings");
                            if (completed && w.status === "active" && cfg?.auto && allSets.some(x=>x.set.id!==s.id&&!x.set.completed))
                                await db.settings.update("settings", {
                                    timerEnd: Date.now() +
                                        (ex.find((x) => x.id === e.exerciseId)?.rest ??
                                            cfg.rest) *
                                            1000,
                                    paused: null,
                                });
                        }}/>
                {w.status === "active" && <button className="flow-menu" aria-label={tr("Satzaktionen")} onClick={()=>flow.toggle(s.id)}>⋯</button>}
                
                {w.status === "active" && !focus && <button className="set-focus" aria-label={`Fokus · ${e.name} · Satz ${j+1}`} onPointerDown={ev=>{ev.preventDefault();ev.stopPropagation();onFocusSet?.(s.id);}} onClick={() => onFocusSet?.(s.id)}><span aria-hidden="true">◎</span></button>}
                {focus && current?.set.id === s.id && /liegestütz|liegestuetz|push[ -]?up/i.test(e.name) && <RepTracker workoutId={w.id} itemId={e.id} setId={s.id}/>}
                {focus && <button className="focus-complete primary" aria-label={s.completed ? tr("Satz wieder öffnen") : tr("Satz abschlie\u00DFen \u2713")} onClick={async () => {
                                const completed = !s.completed;
                                completeSet(i,s.id,completed);
                                const cfg = await db.settings.get("settings");
                                if (completed && w.status === "active" && cfg?.auto && allSets.some(x=>x.set.id!==s.id&&!x.set.completed))
                                    await db.settings.update("settings", {
                                        timerEnd: Date.now() +
                                            (ex.find((x) => x.id === e.exerciseId)?.rest ??
                                                cfg.rest) *
                                                1000,
                                        paused: null,
                                    });
                            }}>{s.completed ? tr("Satz wieder öffnen") : tr("Satz abschlie\u00DFen \u2713")}</button>}
              </div></div>
              {focus && current?.set.id === s.id && restSettings && <RestTimer settings={restSettings} inline/>}
              <details className="set-detail" hidden={w.status==="active"}><summary>{tr("Satzdetails")}</summary><label className="set-options">{tr("Satztyp")}<select aria-label={tr("Satztyp Satz {0}", [j + 1])} value={s.type ?? "work"} onChange={ev => { update({ type: ev.target.value as "work" | "warmup" }); void haptic("selection"); }}><option value="work">{tr("Arbeitssatz")}</option><option value="warmup">{tr("W \u00B7 Aufw\u00E4rmsatz")}</option></select></label>
              <EffortFields set={s} update={update}/>
              {rowFocus.current === s.id && nextExercise && <small className="next-preview">{tr("N\u00E4chster Satz: ")}{nextExercise.name}{tr(" \u00B7 Satz ")}{nextExercise.sets.findIndex(s => s.id === rowFocus.next) + 1}</small>}
              {previous && <PreviousSet previous={s.type === "warmup" ? undefined : previous.sets[e.sets.slice(0, j).filter(x => x.type !== "warmup").length]} date={previous.date} completed={s.completed} onApply={update}/>}
              </details></React.Fragment>);
                })}
          <button className="add-set" disabled={w.status === "active" && !savedHistory} onClick={() => save(appendSet(w, i, history))}>{tr("\uFF0B Satz hinzuf\u00FCgen")}</button>
          <details className="exercise-manage"><summary>{tr("Weitere Aktionen")}</summary><button disabled={i === 0} onClick={() => {
                    const es = [...w.exercises];
                    [es[i - 1], es[i]] = [es[i], es[i - 1]];
                    save({ ...w, exercises: es });
                }}>{"\u2191"}</button>
          <button onClick={() => save({
                    ...w,
                    exercises: w.exercises.filter((x) => x.id !== e.id),
                })}>{tr("\u00DCbung entfernen")}</button></details>
        </details>);
        })}
      <article className="editor-add-exercise">
        <label>{tr("\u00DCbung hinzuf\u00FCgen")}<input placeholder={tr("Bibliothek durchsuchen \u2026")} value={query} onChange={(e) => setQuery(e.target.value)}/>
        </label>
        <select aria-label={tr("\u00DCbung ausw\u00E4hlen")} disabled={w.status === "active" && !savedHistory} value="" onChange={(ev) => {
            const e = ex.find((x) => x.id === ev.target.value)!;
            const next: Workout = {
                ...w,
                exercises: [
                    ...w.exercises,
                    {
                        id: id(),
                        exerciseId: e.id,
                        name: e.name,
                        muscle: e.muscle, equipment: e.equipment, movement: movementOf(e),
                        sets: [emptySet()],
                    },
                ],
            };
            save(carryForward(next, history, new Set(next.exercises[next.exercises.length - 1].sets.map(s => s.id))));
        }}>
          <option value="">{tr("\u00DCbung ausw\u00E4hlen")}</option>
          {ex
            .filter((e) => matchesExercise(e, query))
            .sort((a, b) => a.name.localeCompare(b.name, "de"))
            .map((e) => (<option key={e.id} value={e.id}>
                {e.name}
              </option>))}
        </select>
        <Link to="/library">{tr("Bibliothek verwalten \u2192")}</Link>
      </article>
    </div>);
}
function Editor() {
    const { wid } = useParams();
    const w = useLiveQuery(() => db.workouts.get(wid!), [wid]);
    const nav = useNavigate();
    const [msg, setMsg] = useState("");
    const [focusOverride,setFocusOverride]=useState<boolean>();
    const [setOverride,setSetOverride]=useState<string>();
    const focus = w?.status === "active" && (focusOverride ?? w.resume?.focus ?? false);
    const focusedSet = focus ? (w?.resume?.setId ?? setOverride) : undefined;
    useEffect(() => { document.body.classList.toggle("focus-mode", focus); return () => document.body.classList.remove("focus-mode"); }, [focus]);
    if (!w)
        return <p>{tr("Workout wird geladen \u2026")}</p>;
    const save = (next: Workout) => {
        saveWorkoutEdit(w,next)
            .then(() => {
                setMsg("Gespeichert");
                const previous = new Map(w.exercises.flatMap(e => e.sets.map(s => [s.id, s.completed] as const)));
                if (next.exercises.some(e => e.sets.some(s => s.completed && previous.get(s.id) === false))) void haptic("medium");
            })
            .catch((e) => { setMsg(germanError(e)); void haptic("error"); });
    };
    const toggleFocus=()=>{const next=!focus;setFocusOverride(next);if(!next)setSetOverride(undefined);void db.workouts.update(w.id,{resume:{...w.resume,focus:next,setId:next?(setOverride??w.resume?.setId):undefined}}).then(()=>setMsg("Gespeichert")).catch(e=>{setMsg(germanError(e));void haptic("error");});};
    return (<div className={focus ? "editor focus-workout" : "editor"}>
      {w.status === "active" && focus && <button className="focus-toggle" aria-pressed={focus} onClick={toggleFocus}>{tr("\u2190 Training")}</button>}
      {!focus && <div className="editor-top-actions"><button aria-label={tr("\u00DCbung hinzuf\u00FCgen")} onClick={()=>{const input=document.querySelector<HTMLInputElement>('.editor-add-exercise input');input?.scrollIntoView({block:'end'});input?.focus();}}>+</button>{w.status === "active" && <ActionMenu label={tr("Weitere Aktionen")}><button onClick={toggleFocus}>{tr("Fokusmodus")}</button><button onClick={()=>document.querySelector<HTMLElement>('.finish-workout')?.scrollIntoView({block:'end'})}>{tr("Training abschlie\u00DFen")}</button></ActionMenu>}</div>}
      {focus && <ActionMenu label={tr("Weitere Aktionen")}><button onClick={toggleFocus}>{tr("Normale Ansicht")}</button><button onClick={()=>document.querySelector<HTMLElement>('.finish-workout')?.scrollIntoView({block:'end'})}>{tr("Training abschlie\u00DFen")}</button></ActionMenu>}
      <h1>
        {w.status === "template"
            ? tr("Vorlage") : w.status === "active"
            ? tr("Training") : tr("Training")}
      </h1>
      <p>
        {count(w)}{tr(" abgeschlossene S\u00E4tze \u00B7 ")}{fmt(volume(w))}{tr(" kg \u00B7")}{" "}
        {w.started && w.status === "active"
            ? Math.floor((Date.now() - w.started) / 60000)
            : Math.round((w.duration ?? 0) / 60)}{" "}{tr("min")}</p>
      <small className="editor-status" role="status">{focus && msg==="Gespeichert" ? "" : tr(msg)}</small>
      {w.status === "active" && <LiveSummary w={w}/>}
      <WorkoutFields key={w.id} w={w} save={save} focus={focus} focusedSet={focusedSet} onFocusSet={id => {const itemId=w.exercises.find(e=>e.sets.some(s=>s.id===id))?.id;setSetOverride(id);setFocusOverride(true);void db.workouts.update(w.id,{resume:{focus:true,setId:id,itemId}}).then(()=>setMsg("Gespeichert")).catch(e=>{setMsg(germanError(e));void haptic("error");});void haptic("light");}}/>
      
      {w.status === "active" && (<button className="primary action finish-workout" onClick={async () => {
                if (!w.name.trim() || !w.date)
                    return error(Error("Name und Datum fehlen"));
                if (await confirmBase(tr("Training abschlie\u00DFen? {0} \u00DCbungen, {1} S\u00E4tze, {2} kg.", [w.exercises.length, count(w), fmt(volume(w))]),tr("Training abschlie\u00DFen"))) {
                    try {await finishWorkout(w.id);void haptic("success");nav("/history");}
                catch(cause){error(cause);}
                }
            }}>{tr("Training abschlie\u00DFen")}</button>)}
      <button onClick={async () => {
            if (await confirmBase(tr("Dieses Training endg\u00FCltig l\u00F6schen?"),tr("Training l\u00F6schen"))) {
                await db.transaction("rw",db.workouts,db.settings,async()=>{await db.workouts.delete(w.id);if(w.status==="active")await db.settings.update("settings",{timerEnd:null,paused:null});});
                nav("/training");
            }
        }}>{tr("Training l\u00F6schen")}</button>
    </div>);
}
function Library() {
    const es = useLiveQuery(() => db.exercises.toArray()) ?? [];
    const [q, Q] = useState(""), [m, M] = useState(""), [eq, E] = useState(""), [fav, F] = useState(false);
    const [edit, Edit] = useState<Exercise | null>(null);
    return (<>
      <h1>{tr("\u00DCbungen")}</h1>
      <ExpandLibrary />
      <input placeholder={tr("\u00DCbung suchen")} value={q} onChange={(e) => Q(e.target.value)}/>
      <div className="two">
        <select aria-label={tr("Muskelgruppe filtern")} value={m} onChange={(e) => M(e.target.value)}>
          <option value="">{tr("Alle Muskelgruppen")}</option>
          {muscles.map((x) => (<option key={x} value={x}>{tr(x)}</option>))}
        </select>
        <select aria-label={tr("Ger\u00E4t filtern")} value={eq} onChange={(e) => E(e.target.value)}>
          <option value="">{tr("Alle Ger\u00E4te")}</option>
          {equipment.map((x) => (<option key={x} value={x}>{tr(x)}</option>))}
        </select>
      </div>
      <button onClick={() => F(!fav)}>
        {fav ? tr("\u2605 Favoriten") : tr("\u2606 Alle \u00DCbungen")}
      </button>
      <button onClick={() => Edit({
            id: id(),
            name: "",
            muscle: "Sonstige",
            equipment: "Sonstige",
            favorite: false,
            notes: "",
        })}>{tr("\uFF0B Eigene \u00DCbung")}</button>
      {edit && (<article>
          <h2>{tr("\u00DCbung bearbeiten")}</h2>
          <input aria-label={tr("Name")} value={edit.name} onChange={(e) => Edit({ ...edit, name: e.target.value })}/>
          <select value={edit.muscle} onChange={(e) => Edit({ ...edit, muscle: e.target.value })}>
            {muscles.map((x) => (<option key={x} value={x}>{tr(x)}</option>))}
          </select>
          <select value={edit.equipment} onChange={(e) => Edit({ ...edit, equipment: e.target.value })}>
            {equipment.map((x) => (<option key={x} value={x}>{tr(x)}</option>))}
          </select>
          <label>{tr("Bewegungsmuster")}<select value={movementOf(edit)} onChange={e => Edit({ ...edit, movement: e.target.value })}><option value="">{tr("Nicht zugeordnet")}</option>{movements.map(m => <option key={m} value={m}>{tr(m)}</option>)}</select></label>
          <input placeholder={tr("Notizen")} value={edit.notes} onChange={(e) => Edit({ ...edit, notes: e.target.value })}/>
          <label>{tr("Individuelle Pause (Sekunden)")}<input type="number" min="1" value={edit.rest ?? ""} onChange={(e) => Edit({
                ...edit,
                rest: e.target.value
                    ? Math.max(1, Number(e.target.value))
                    : undefined,
            })}/>
          </label>
          <button className="primary" disabled={!edit.name.trim()} onClick={() => db.exercises
                .put(edit)
                .then(() => Edit(null))
                .catch(error)}>{tr("Speichern")}</button>
          <button onClick={() => Edit(null)}>{tr("Abbrechen")}</button>
        </article>)}
      {es
            .filter((e) => matchesExercise(e, q) &&
            (!m || e.muscle === m) &&
            (!eq || e.equipment === eq) &&
            (!fav || e.favorite))
            .sort((a, b) => a.name.localeCompare(b.name, "de"))
            .map((e) => (<article key={e.id}>
            <h3>{e.name}</h3>
            <small>
              {tr(e.muscle)}{" \u00B7 "}{tr(e.equipment)}
            </small>
            <div>
              <button onClick={() => db.exercises.update(e.id, { favorite: !e.favorite })}>
                {e.favorite ? "\u2605" : "\u2606"}
              </button>
              <button onClick={() => Edit(e)}>{tr("Bearbeiten")}</button>
              <button onClick={async () => {
                if (await confirmBase(tr("\u00DCbung l\u00F6schen? Historische Trainings bleiben erhalten.")))
                    db.exercises.delete(e.id);
            }}>{tr("L\u00F6schen")}</button>
            </div>
          </article>))}
    </>);
}
function History() {
    const [month, Month] = useState(new Date()), [selected, Select] = useState(day());
    const ws = useLiveQuery(() => db.workouts.where("status").equals("completed").toArray()) ?? [];
    const byDate=useMemo(()=>{const dates=new Map<string,Workout[]>();for(const w of ws){const list=dates.get(w.date)??[];list.push(w);dates.set(w.date,list);}return dates;},[ws]);
    const days = eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfMonth(month),
    });
    return (<>

      <article>
        <div className="row">
          <button onClick={() => Month(addMonths(month, -1))}>{"\u2190"}</button>
          <h3>{format(month, "MMMM yyyy", { locale: getDateLocale() })}</h3>
          <button onClick={() => Month(addMonths(month, 1))}>{"\u2192"}</button>
        </div>
        <div className="calendar">
          {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((x) => (<small key={x}>{tr(x)}</small>))}
          {days.map((d) => (<button className={`${d.getMonth() !== month.getMonth() ? "outside-month" : ""} ${selected === day(d) ? "selected" : ""} ${isSameDay(d, new Date()) ? "today" : ""}`} key={day(d)} onClick={() => Select(day(d))}>
              {format(d, "d")}
              <small>{byDate.has(day(d)) ? "\u25CF" : " "}</small>
            </button>))}
        </div>
      </article>
      <h2>
        {format(new Date(selected + "T12:00:00"), "d. MMMM yyyy", {
            locale: getDateLocale(),
        })}
      </h2>
      {(byDate.get(selected)??[])
            .map((w) => (<WorkoutCard key={w.id} w={w}/>))}
      {!byDate.has(selected) && (<p>{tr("Kein Training.")}</p>)}
    </>);
}

function Settings() {
    const s = useLiveQuery(() => db.settings.get("settings"));
    if (!s)
        return <p>{tr("Einstellungen werden geladen \u2026")}</p>;
    return (<>
      <h1>{tr("Einstellungen")}</h1>
      <LanguagePicker/>
      <ThemeStudio settings={s}/>
      {isNativeApp() && <HapticsSetting enabled={s.haptics !== false}/>}
      <article>
        <h2>{tr("Pausentimer")}</h2>
        <RestDuration value={s.rest} onSave={async (seconds) => {
            const updated = await db.settings.update("settings", { rest: seconds });
            if (!updated)
                throw new Error("Settings missing");
        }}/>
        <label>
          <input type="checkbox" checked={s.auto} onChange={(e) => db.settings.update("settings", { auto: e.target.checked })}/>{" "}{tr("Automatisch nach Satzabschluss starten")}</label>
        <p>{tr("Gewichtseinheit: kg. K\u00F6rpergewicht ohne Zusatzgewicht als 0 kg erfassen.")}</p>
      </article>
      <article>
        <h2>{tr("Daten & Backup")}</h2>
        <button className="primary" onClick={async () => {
            try {
                await saveBackupFile(await exportData(), `BASE-backup-${day()}.json`);
            } catch (err) { error(err); }
        }}>{tr("JSON-Backup exportieren")}</button>
        <label className="button">{tr("JSON-Backup importieren")}<input type="file" accept="application/json,.json" onChange={async (e) => {
            try {
                const f = e.target.files?.[0];
                if (!f)
                    return;
                if (f.size > 200 * 1024 * 1024)
                    throw Error("Backup ist zu groß");
                const b = backupSchema.parse(JSON.parse(await f.text()));
                if (await confirmBase(tr("{0} Trainings und {1} \u00DCbungen wiederherstellen? {2}", [b.workouts.length, b.exercises.length, b.schemaVersion === 1 ? "Trainings und Einstellungen werden ersetzt; Nutrition-Daten bleiben erhalten." : "Alle vorhandenen Daten einschließlich Nutrition werden ersetzt."]))) {
                    await restore(b);
                    alert(tr("Backup wiederhergestellt."));
                }
            }
            catch (err) {
                error(err);
            }
            finally {
                e.target.value = "";
            }
        }}/>
        </label>
        <p>{tr("Deine Daten bleiben auf diesem Ger\u00E4t. Gel\u00F6schte Browserdaten k\u00F6nnen nicht wiederhergestellt werden. Exportiere regelm\u00E4\u00DFig ein Backup.")}</p>
        <button onClick={async () => {
            if (await confirmBase(tr("Alle Trainingsdaten, Übungen und Einstellungen unwiderruflich löschen? Archivierte Ernährungsdaten bleiben erhalten."))) {
                await db.transaction("rw", [db.workouts, db.exercises, db.settings, db.dayNotes], async () => {
                    await db.workouts.clear();
                    await db.exercises.clear();
                    await db.settings.clear();
                    await db.dayNotes.delete("training-notes");
                });
                await init();
            }
        }}>{tr("Alle Daten l\u00F6schen")}</button>
      </article>
      <p>{tr("BASE. \u00B7 Minimal Performance")}{!isNativeApp() && <><br />{tr("Auf dem iPhone: Safari \u2192 Teilen \u2192 Zum Home-Bildschirm.")}</>}</p>
    </>);
}
init()
    .then(() => createRoot(document.getElementById("root")!).render(<React.StrictMode>
        <StartupBoundary><BrowserRouter>
          <App />
          <LaunchIntro ready={true} />
        </BrowserRouter></StartupBoundary>
      </React.StrictMode>))
    .catch((e: unknown) => {
    const status = document.getElementById("startup-status");
    if(status) status.textContent=tr("Start fehlgeschlagen ({0}). Deine Trainings bleiben gespeichert. Öffne die Starthilfe.",[e instanceof Error?e.name:tr("Unbekannt")]);
});
