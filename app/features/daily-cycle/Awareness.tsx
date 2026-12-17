import {useState} from 'react';
import {StatusIndicator} from '../life-map/LifeMap';
import {ActionBar,Heading,feelRows,hasMarks,useCycle,useShown} from './DailyCycle';
import {placeOf,rowName} from './Plan';

/** Awareness (GUI page 17), the first step after Open today: a calm summary that asks for no decision, and one tap
 *  below it every red area under its category, never trimmed or ranked. Opening is read-only: circles are marks. */
export default function Awareness(){
 const {view,address,go,send,offline,reflections}=useCycle();
 const reds=feelRows(view),n=reds.length,drill=address.detail==='reds';
 const byCategory=view.groups.map(g=>({group:g,rows:reds.filter(r=>placeOf(view,r.itemId)?.category.itemId===g.category.itemId)})).filter(x=>x.rows.length);
 // The drill-down also names its categories, so a command can name a group ("collapse Life", SPRINT-015).
 useShown(drill?[...byCategory.map(x=>x.group.category.itemId),...reds.map(r=>r.itemId)]:[]);
 // Undo opening only while no Day cell is colored and no reflection is kept (GQ-08).
 const undo=!hasMarks(view)&&Object.keys(reflections).length===0;
 const forward={label:'Continue: Feel',name:'Continue to Feel',control:'awareness.continue',onClick:()=>go({screen:'check-in'})};
 if(drill)return <Drill byCategory={byCategory} forward={forward}/>;
 return <>
  <Heading>What should I know about today?</Heading>
  <p className="intro">A short look before you check in. Nothing here asks for a decision.</p>
  <section className="cycle-card" aria-label="Time-critical today"><h3>Time-critical today</h3>
   <p>Nothing time-critical in your tracker today.</p></section>
  <section className="cycle-card" aria-label="In poor condition now"><h3>In poor condition now</h3>
   <p>{n===0?'No area has a red status.':n===1?'1 area has a red status.':n+' areas have a red status.'}</p>
   {n>0&&<ul className="red-counts">{byCategory.map(({group,rows})=><li key={group.category.id} aria-label={group.category.name+', '+rows.length+' red'}>
    <span aria-hidden="true">{group.category.name} <span className="indicator circle red key-mark"/>{rows.length}</span></li>)}</ul>}
   <p className="note">Red is a poor condition, not a deadline. How long each has been red will need your saved days, later.</p>
   {n>0&&<button type="button" className="link-button drill-link" aria-label={'Show the '+n+' red areas'} data-control="awareness.show-reds"
    onClick={()=>go({screen:'awareness',detail:'reds'})}>Show the {n} areas ›</button>}
  </section>
  <ActionBar reason={undo&&offline?'Undoing the opening needs a connection.':undefined}
   back={undo?{label:'Undo opening',name:'Undo opening; today will not be open',dark:true,disabled:offline,control:'awareness.undo-opening',
    onClick:()=>void send({event:'cancel'},null,code=>code==='day_has_marks'?'This day already has marks or reflections. Close it instead.':undefined)}:'empty'}
   next={forward}/>
 </>;
}
function Drill({byCategory,forward}:{byCategory:{group:ReturnType<typeof useCycle>['view']['groups'][number];rows:ReturnType<typeof feelRows>}[];
 forward:{label:string;name:string;control:string;onClick:()=>void}}){
 const {view,go,open}=useCycle();
 const [opened,setOpened]=useState<Set<string>>(()=>new Set(byCategory[0]?[byCategory[0].group.category.itemId]:[]));
 return <>
  <Heading>The {byCategory.reduce((n,x)=>n+x.rows.length,0)} areas</Heading>
  <p className="intro">Red areas by category. Open one to see or add why. Nothing here is ranked.</p>
  {byCategory.map(({group,rows})=>{
   const isOpen=opened.has(group.category.itemId);
   return <section key={group.category.id} className="red-group">
    <button type="button" className="disclosure" aria-expanded={isOpen} aria-label={group.category.name+', '+rows.length+' red'}
     data-control={'awareness.group:'+group.category.itemId} data-label={rowName(group.category)} onClick={()=>setOpened(old=>{const s=new Set(old);if(s.has(group.category.itemId))s.delete(group.category.itemId);else s.add(group.category.itemId);return s})}>
     {group.category.name} · {rows.length} red {isOpen?'▾':'▸'}</button>
    <ul className="red-list" hidden={!isOpen}>{rows.map(row=>{
     const parent=placeOf(view,row.itemId)?.parent,name=rowName(row);
     return <li key={row.id} className="lucket-row red-row" data-code={row.itemId}
      aria-label={row.itemId+' '+name+(parent?', in '+parent.itemId+' '+rowName(parent):'')+', status red'}>
      <StatusIndicator kind="Status" value={row.status}/>
      <span className="red-name">{row.itemId} {name}{parent&&<span className="in-parent"> · in {parent.itemId} {rowName(parent)}</span>}</span>
      <span className="reason">No reason recorded · <button type="button" className="link-button" aria-label={'Add a note for '+row.itemId+' '+name}
       data-control={'awareness.note:'+row.itemId} data-label={'Add a note for '+name} onClick={()=>open({screen:'workspace',item:row.itemId,focus:'reflection'})}>Add a note</button></span>
     </li>;
    })}</ul>
   </section>;
  })}
  <ActionBar back={{label:'‹ Summary',name:'Back to the summary',control:'awareness.summary',onClick:()=>go({screen:'awareness'})}} next={forward}/>
 </>;
}
