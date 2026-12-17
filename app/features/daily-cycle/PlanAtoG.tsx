import {ActionBar,Heading,planningCategory,useCycle,useShown} from './DailyCycle';
import type {MapRow} from '../../data/model';
import ColorPicker from '../life-map/ColorPicker';
import {PlainMark} from '../life-map/LifeMap';
import {useWaiting} from './DailyCycle';
import {NotSavedLines,categoryLabel,meaningWord,rowName} from './Plan';
import {ColorKey,plannedIn} from './Overview';

/** One row as A to G draws it (GUI page 19), also in the workspace's children and detailed thinking: circle · code
 *  and name · meaning · square, and on a parent "p of c planned ›". A white Not today square reads "Not today" (D5).
 *  The name and the children link open the workspace; marks change at once and queue where the phase allows. */
export function GuidedRow({row,subs,onOpen}:{row:MapRow;subs?:MapRow[];onOpen:()=>void}){
 const {editable,plainMarks,actions}=useCycle(),waiting=useWaiting(),name=rowName(row);
 const done=subs?plannedIn([{...row,subBuckets:subs}])-plannedIn([{...row,subBuckets:[]}]):0;
 const meaning=row.outcome?'Not today':row.actionAvailable?meaningWord(row.actionStatus):'';
 return <div className={'lucket-row plan-row'+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId} data-level={row.level}>
  {plainMarks?<PlainMark kind="Status" name={name} value={row.status} waiting={waiting(row.itemId,'status')}/>:
   <ColorPicker itemId={row.itemId} name={name} kind="Status" value={row.status} readOnly={!editable}
   waiting={waiting(row.itemId,'status')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
  <span className="plan-name">
   <button type="button" className="name-button" aria-label={'Open '+row.itemId+' '+name+"'s page"} data-control={'name:'+row.itemId}
    data-label={'Open '+name+"'s page"} onClick={onOpen}>
    <span className="row-code">{row.itemId}</span><span className="row-name">{name}</span></button>
   {subs&&subs.length>0&&<button type="button" className="children-link" data-control={'children:'+row.itemId} data-label={name+"'s sub-buckets"} onClick={onOpen}
    aria-label={name+': '+done+' of '+subs.length+' sub-buckets planned. Open '+name+"'s page"}>{done} of {subs.length} planned ›</button>}
  </span>
  <span className={'meaning '+(row.outcome?'not-today':row.actionStatus)}>{meaning}</span>
  {plainMarks?<PlainMark kind="Action" name={name} value={row.actionStatus} available={row.actionAvailable} waiting={waiting(row.itemId,'day')}/>:
   <ColorPicker itemId={row.itemId} name={name} kind="Action" value={row.actionStatus} available={row.actionAvailable}
   readOnly={!editable} waiting={waiting(row.itemId,'day')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
  <NotSavedLines row={row}/>
 </div>;
}

/** Daily planning, A to G (GUI page 19): one category at a time, one row per bucket with its circle, its square and the
 *  square's meaning in words. A parent says how many children are planned; its own square is never filled from them. */
export default function PlanAtoG(){
 const {view,address,go,open}=useCycle(),groups=view.groups;
 const at=Math.max(0,groups.findIndex(g=>g.category.itemId.toLowerCase()===planningCategory(view,address)));
 const group=groups[at],previous=groups[at-1],next=groups[at+1];
 useShown(group?group.buckets.map(b=>b.itemId):[]);
 if(!group)return <><Heading>Daily planning</Heading><p className="empty">Your tracker's Daily tab has no rows yet.</p>
  <ActionBar back={{label:'‹ Overview',name:'Back to the overview',control:'planning.back',onClick:()=>go({screen:'overview'})}}
   next={{label:'Continue: Detailed thinking',control:'planning.next',onClick:()=>go({screen:'thinking'})}}/></>;
 const k=plannedIn(group.buckets),label=categoryLabel(group.category),letter=(i:number)=>groups[i].category.itemId.toLowerCase();
 return <>
  <div className="category-tabs" role="group" aria-label="Categories">{groups.map((g,i)=>
   <button key={g.category.id} type="button" className={i===at?'current':undefined} aria-pressed={i===at}
    aria-label={g.category.name+(i===at?', current':'')} data-control={'planning.category:'+g.category.itemId} data-label={categoryLabel(g.category)} onClick={()=>go({screen:'planning',category:letter(i)})}>{g.category.itemId}</button>)}</div>
  <Heading aside={<span className="planned-count">{k} planned</span>}>
   <span className="sr-only">{label+', '+(at+1)+' of '+groups.length+', '+k+' planned'}</span>
   <span aria-hidden="true">{label} · {at+1} of {groups.length}</span></Heading>
  <ColorKey/>
  <p className="hint">Tap a square: white → yellow → green → blue. Long press for red or any color.</p>
  {group.buckets.length===0?<p className="empty">No buckets in {group.category.name}.</p>:
   <div className="plan-rows">{group.buckets.map(b=><GuidedRow key={b.id} row={b} subs={b.subBuckets}
    onOpen={()=>open({screen:'workspace',item:b.itemId})}/>)}</div>}
  <ActionBar back={previous?{label:'‹ '+categoryLabel(previous.category),name:'Back to '+categoryLabel(previous.category),control:'planning.back',
    onClick:()=>go({screen:'planning',category:letter(at-1)})}:{label:'‹ Overview',name:'Back to the overview',control:'planning.back',onClick:()=>go({screen:'overview'})}}
   next={next?{label:'Next: '+categoryLabel(next.category),control:'planning.next',onClick:()=>go({screen:'planning',category:letter(at+1)})}:
    {label:'Continue: Detailed thinking',control:'planning.next',onClick:()=>go({screen:'thinking'})}}/>
 </>;
}
