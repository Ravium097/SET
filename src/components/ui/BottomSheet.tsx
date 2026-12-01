import "./bottomSheet.css";
import { tr } from "../../i18n/runtime";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export function BottomSheet({ title, onClose, children, className = "" }: {
    className?: string;
    title: string;
    onClose: () => void;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const drag = useRef<{y:number;pointer:number}|null>(null);
    useLayoutEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const dialog = ref.current;
        const main=document.querySelector('main');
        const previousOverflow=main?.style.overflowY??'';
        const previousScroll=main?.scrollTop??0;
        if(main)main.style.overflowY='hidden';
        dialog?.showModal();
        return () => { dialog?.close();if(main){main.style.overflowY=previousOverflow;main.scrollTop=previousScroll;} previous?.focus({ preventScroll: true }); };
    }, []);
    return <dialog ref={ref} className={`bottom-sheet ${className}`} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
    } }}>
    <div className="sheet-handle" aria-hidden="true" onPointerDown={e=>{drag.current={y:e.clientY,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(drag.current?.pointer!==e.pointerId)return;ref.current?.style.setProperty('--sheet-drag',`${Math.max(0,e.clientY-drag.current.y)}px`);}} onPointerUp={e=>{if(drag.current?.pointer!==e.pointerId)return;const distance=e.clientY-drag.current.y;drag.current=null;ref.current?.style.removeProperty('--sheet-drag');if(distance>80)onClose();}} onPointerCancel={()=>{drag.current=null;ref.current?.style.removeProperty('--sheet-drag');}}/><div className="sheet-heading"><h2>{title}</h2><button aria-label={tr("Eingabe schlie\u00DFen")} onClick={onClose}><X size={20}/></button></div>{children}
  </dialog>;
}
