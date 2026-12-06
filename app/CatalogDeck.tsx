'use client';

import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import type {CSSProperties, PointerEvent, ReactElement} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';

const mobileQuery = '(max-width: 760px)';
function subscribe(listener: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

type Drag = {
  pointer: number; startX: number; startY: number; startPosition: number;
  lastX: number; lastTime: number; velocity: number; horizontal: boolean;
};

function Cube({cards, label}: {cards: ReactElement[]; label: string}) {
  const [position, setPosition] = useState(0);
  const [selected, select] = useState(0);
  const current = useRef(0);
  const gesture = useRef<Drag | null>(null);
  const frame = useRef(0);
  const blockClick = useRef(false);
  const last = cards.length - 1;
  function draw(value: number) {
    current.current = Math.max(0, Math.min(last, value));
    setPosition(current.current);
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function settle(index: number) {
    cancelAnimationFrame(frame.current);
    const target = Math.max(0, Math.min(last, index));
    select(target);
    const start = current.current;
    if (start === target || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(target);
      return;
    }
    const began = performance.now();
    const duration = 170 + 150 * Math.min(1, Math.abs(target - start));
    function tick(now: number) {
      const t = Math.min(1, (now - began) / duration);
      draw(target + (start - target) * Math.pow(1 - t, 3));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || gesture.current) return;
    cancelAnimationFrame(frame.current);
    blockClick.current = !Number.isInteger(current.current);
    gesture.current = {pointer:e.pointerId, startX:e.clientX, startY:e.clientY,
      startPosition:current.current, lastX:e.clientX, lastTime:e.timeStamp, velocity:0, horizontal:false};
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        settle(Math.round(current.current));
        return;
      }
      g.horizontal = true;
      blockClick.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - g.lastTime;
    if (dt > 0) g.velocity = (e.clientX - g.lastX) / dt;
    g.lastX = e.clientX;
    g.lastTime = e.timeStamp;
    draw(g.startPosition - dx / Math.max(1,e.currentTarget.clientWidth));
  }
  function finish(e: PointerEvent<HTMLDivElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    gesture.current = null;
    const pos = current.current;
    const base = Math.round(g.startPosition);
    const delta = pos - base;
    const flick = e.timeStamp - g.lastTime < 85 && Math.abs(g.velocity) > 0.45 &&
      Math.abs(e.clientX - g.startX) > 14;
    const step = flick ? -Math.sign(g.velocity) : Math.abs(delta) >= 0.30 ? Math.sign(delta) : 0;
    settle(cancelled || !g.horizontal ? Math.round(g.startPosition) : base + step);
  }
  const nearest = Math.round(position);
  const style = {'--rotation':(-90 * position)+'deg'} as CSSProperties;
  return <section className="storyDeck" aria-label={label} aria-roledescription="карусель"
    onKeyDown={e=>{
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); settle(selected + (e.key === 'ArrowRight' ? 1 : -1));
      }
    }}>
    <div className="storyViewport" style={style} onPointerDown={down} onPointerMove={move}
      onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)}
      onLostPointerCapture={e=>{if(e.target===e.currentTarget) finish(e,true)}}
      onPointerLeave={e=>{if (gesture.current && !gesture.current.horizontal) finish(e,true)}}
      onClickCapture={e=>{if (blockClick.current && e.detail !== 0) {e.preventDefault(); e.stopPropagation()}}}>
      <div className="storyRotor">{cards.map((card,i)=>Math.abs(i-nearest)<=1 &&
        <div className="storyFace" key={card.key??i} inert={i!==selected} aria-hidden={i!==selected}
          style={{'--face':(90*i)+'deg','--offset':((i-position)*100)+'%',
            '--shade':Math.min(0.42,Math.abs(i-position)*0.42)} as CSSProperties}>{card}</div>)}</div>
    </div>
    {last>0&&<div className="storyControls">
      <button type="button" aria-label="Предыдущая карточка" disabled={selected===0} onClick={()=>settle(selected-1)}><ChevronLeft size={20}/></button>
      <span role="status" aria-live="polite">{selected+1} из {cards.length}</span>
      <button type="button" aria-label="Следующая карточка" disabled={selected===last} onClick={()=>settle(selected+1)}><ChevronRight size={20}/></button>
    </div>}
  </section>;
}

export function CatalogDeck({children, label}: {children: ReactElement[]; label: string}) {
  const mobile = useSyncExternalStore(subscribe, () => matchMedia(mobileQuery).matches, () => false);
  if (!mobile) return <div className="grid">{children}</div>;
  if (!children.length) return null;
  return <Cube key={JSON.stringify(children.map(card=>card.key))} cards={children} label={label}/>;
}
