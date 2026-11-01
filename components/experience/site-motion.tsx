"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

export function SiteMotion({children}:{children:React.ReactNode}) {
  const path=usePathname();const reduced=useReducedMotion();const glow=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const fine=matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');if(!fine.matches)return;
    const pointer=(event:PointerEvent)=>{if(glow.current){glow.current.style.transform=`translate3d(${event.clientX}px,${event.clientY}px,0)`;glow.current.dataset.interactive=String(Boolean((event.target as HTMLElement).closest('a,button')));}};
    window.addEventListener('pointermove',pointer,{passive:true});return()=>window.removeEventListener('pointermove',pointer);
  },[]);
  return <><div ref={glow} className="cursor-halo" aria-hidden="true"/><motion.div key={path} initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:0.35}}>{children}</motion.div></>;
}
