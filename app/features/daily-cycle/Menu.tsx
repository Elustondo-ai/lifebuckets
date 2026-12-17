import {useEffect,useRef} from 'react';
import {displayDay} from '../../data/model';
import {PHASE_NAMES,STEP_PHASE,useCycle,type ScreenName} from './DailyCycle';
import type {Phase} from '../../data/model';

const GROUPS:[string,[ScreenName,string][]][]=[['Opening',[['awareness','Awareness'],['check-in','Feel']]],
 ['Plan',[['overview','Whole-life overview'],['planning','Daily planning A–G'],['thinking','Detailed thinking']]],
 ['Do',[['do','Do']]],['Close',[['close','Close']]],['Exploration',[['tree','LifeBuckets tree']]]];
/** The screens the menu offers while a day is open, each `frame.go:{screen}` for voice (SPRINT-015); none without one. */
export const menuScreens=(phase:Phase|null):ScreenName[]=>phase?GROUPS.flatMap(([,items])=>items.map(([screen])=>screen)):[];
/** A menu screen's label, as the menu shows it: "Do", "Whole-life overview". */
export const menuLabel=(screen:string)=>GROUPS.flatMap(([,items])=>items).find(([s])=>s===screen)?.[1]??screen;
/** The menu (GUI page 22): every screen, grouped like the steps bar. An item of the stored phase is a step; any other
 *  opens as a view with Return. With no day open the day's items are grey and the tree is left out. */
export default function Menu({onClose}:{onClose:()=>void}){
 const {view,phase,address,go,open,assistant}=useCycle(),panel=useRef<HTMLDivElement>(null);
 useEffect(()=>{panel.current?.querySelector<HTMLElement>('button')?.focus()},[]);
 function close(){onClose();document.querySelector<HTMLElement>('.menu-button')?.focus()}
 function choose(screen:ScreenName){
  onClose();
  const firstCategory=view.groups[0]?.category.itemId.toLowerCase();
  const target={screen,...(screen==='planning'?{category:address.screen==='planning'?address.category:firstCategory}:{}),
   ...(screen==='tree'&&address.screen==='planning'?{category:address.category}:{})};
  if(STEP_PHASE[screen]===phase)go(target,true);else open(target);
 }
 return <div className="menu-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <div ref={panel} className="menu-panel" role="dialog" aria-modal="true" aria-label="Menu" data-screen="menu"
   onKeyDown={e=>{if(e.key==='Escape')close()}}>
   <div className="menu-head"><button type="button" className="menu-close" aria-label="Close the menu" onClick={close}>✕</button>
    <span>LifeBuckets · {phase&&view.openDay?displayDay(view.openDay)+' · day open · '+PHASE_NAMES[phase]:'No day open'}</span></div>
   {GROUPS.map(([group,items])=>{
    const shown=phase?items:items.filter(([screen])=>screen!=='tree');
    if(!shown.length)return null;
    return <section key={group} className="menu-group" aria-label={group}><h3>{group}</h3><ul>{shown.map(([screen,label])=>{
     const current=address.screen===screen;
     return <li key={screen}>{phase?<button type="button" className={'menu-item'+(current?' current':'')} aria-current={current?'page':undefined}
       aria-label={label+(current?', current screen':'')} data-control={'frame.go:'+screen} onClick={()=>choose(screen)}>{label} <span aria-hidden="true">›</span></button>:
      <span className="menu-item off">{label} · No day is open</span>}</li>;
    })}</ul></section>;
   })}
   {assistant&&<a className="menu-item" href="/assistant" target="_blank" rel="noopener" aria-label="Assistant, full page, opens a new page">Assistant, full page ↗</a>}
   <p className="menu-later">Tasks · Calendar · History · LATER</p>
   <p className="menu-note">Opening a screen here never moves your day. A screen outside today's phase opens as a view, with Return.</p>
  </div>
 </div>;
}
