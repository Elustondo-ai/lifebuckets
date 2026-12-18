import {useState} from 'react';
import type {MapRow,MapView} from '../../data/model';
import {ActionBar,Heading,NEEDS_CONNECTION,useCycle,useShown} from './DailyCycle';
import {categoryLabel,findRow,placeOf,rowName} from './Plan';
import {GuidedRow} from './PlanAtoG';
import {ReflectionField,TodayChoices} from './Workspace';

/** Selected means a Day cell that is red, yellow or green: planned and still open (GUI page 21), in map order, so a
 *  parent comes before its selected children. */
export const selectedRows=(view:MapView):MapRow[]=>view.groups.flatMap(g=>g.buckets.flatMap(b=>[b,...b.subBuckets]))
 .filter(r=>r.actionStatus==='red'||r.actionStatus==='yellow'||r.actionStatus==='green');
/** "A-Life › A2 Body › A21 Fasting", with the reason a child comes in its parent's place. */
export function crumbOf(view:MapView,row:MapRow,ids:string[]){
 const place=placeOf(view,row.itemId);if(!place)return row.itemId+' '+rowName(row);
 const parts=[place.category.name,...(place.parent?[place.parent.itemId+' '+rowName(place.parent)]:[]),row.itemId+' '+rowName(row)];
 const away=place.parent&&!ids.includes(place.parent.itemId);
 return parts.join(' › ')+(away?' · '+rowName(place.parent!)+" isn't selected, so "+rowName(row)+' comes in its place':'');
}
/** Detailed thinking (GUI page 21): the list of selected buckets, built when thinking is entered, then one step per
 *  bucket with its marks, today's engagement and three optional choices. The step carries the Item ID. */
export default function Thinking(){
 const {view,address,thinkingIds,go,send,offline,open}=useCycle();
 const rows=thinkingIds.map(id=>findRow(view,id)).filter((r):r is MapRow=>!!r);
 const at=address.item?rows.findIndex(r=>r.itemId===address.item):-1;
 // The list also names its categories, so a command can name a group ("collapse Life", SPRINT-015).
 const categories=[...new Set(rows.map(r=>placeOf(view,r.itemId)?.category.itemId).filter((id):id is string=>!!id))];
 useShown(at>=0?[rows[at].itemId]:[...categories,...rows.map(r=>r.itemId)]);
 const startDo={label:'Start Do',dark:true,disabled:offline,control:'thinking.start-do',onClick:()=>void send({event:'next'},{screen:'do'})};
 const reason=offline?NEEDS_CONNECTION:undefined;
 if(at<0)return <ThinkingList rows={rows} end={address.list==='end'} startDo={startDo} reason={reason}/>;
 const row=rows[at],name=rowName(row),nextRow=rows[at+1];
 return <>
  <p className="position">Selected bucket {at+1} of {rows.length}
   <button type="button" className="link-button" aria-label="Skip the rest and see the list" data-control="thinking.skip" data-label="Skip"
    onClick={()=>go({screen:'thinking',list:'end'})}>Skip</button></p>
  <Heading>{row.itemId} {name}</Heading>
  <p className="crumb">{crumbOf(view,row,thinkingIds)}</p>
  <div className="plan-rows"><GuidedRow row={row} onOpen={()=>open({screen:'workspace',item:row.itemId})}/></div>
  <ReflectionField row={row} label={"Today's engagement with "+name} question="What is today's engagement?"/>
  <TodayChoices row={row} notToday/>
  <ActionBar reason={nextRow?undefined:reason}
   back={at>0?{label:'‹ Previous',control:'thinking.back',onClick:()=>go({screen:'thinking',item:rows[at-1].itemId})}:
    {label:'‹ The list',control:'thinking.back',onClick:()=>go({screen:'thinking'})}}
   next={nextRow?{label:'Next: '+nextRow.itemId+' '+rowName(nextRow),control:'thinking.next',onClick:()=>go({screen:'thinking',item:nextRow.itemId})}:startDo}/>
 </>;
}
function ThinkingList({rows,end,startDo,reason}:{rows:MapRow[];end:boolean;startDo:Parameters<typeof ActionBar>[0]['next'];reason?:string}){
 const {view,go,thinkingIds}=useCycle();
 // Group by category; the first category with a selected bucket starts open.
 const groups=view.groups.map(g=>({group:g,rows:rows.filter(r=>placeOf(view,r.itemId)?.category.itemId===g.category.itemId)})).filter(x=>x.rows.length);
 const [opened,setOpened]=useState<Set<string>>(()=>new Set(groups[0]?[groups[0].group.category.itemId]:[]));
 const number=(row:MapRow)=>rows.indexOf(row)+1;
 return <>
  <Heading>{rows.length?'Your '+rows.length+' selected buckets':'Nothing is selected for today.'}</Heading>
  {rows.length?<p className="intro">In A to G order. A parent comes before its selected children; a child whose parent isn't selected takes the parent's place.</p>:
   <p className="intro">Go back to A–G to choose.</p>}
  {groups.map(({group,rows:inGroup})=>{
   const isOpen=opened.has(group.category.itemId),label=categoryLabel(group.category);
   const range=number(inGroup[0])+(inGroup.length>1?'–'+number(inGroup[inGroup.length-1]):'');
   return <section key={group.category.id} className="thinking-group">
    <button type="button" className="disclosure" aria-expanded={isOpen} aria-label={label+', '+inGroup.length+' selected'}
     data-control={'thinking.group:'+group.category.itemId} data-label={label} onClick={()=>setOpened(old=>{const n=new Set(old);if(n.has(group.category.itemId))n.delete(group.category.itemId);else n.add(group.category.itemId);return n})}>
     {range} {label} · {inGroup.length} {isOpen?'▾':'▸'}</button>
    <ol className="thinking-list" hidden={!isOpen}>{inGroup.map((row,i)=>{
     const place=placeOf(view,row.itemId),parent=place?.parent;
     const showParent=parent&&!thinkingIds.includes(parent.itemId)&&(i===0||placeOf(view,inGroup[i-1].itemId)?.parent?.itemId!==parent.itemId)&&
      inGroup[i-1]?.itemId!==parent.itemId;
     return <li key={row.id}>
      {showParent&&<p className="unselected-parent">{parent.itemId} {rowName(parent)} · not selected, so not visited</p>}
      <button type="button" className={'thinking-row'+(row.level==='sub-bucket'?' sub-bucket':'')}
       aria-label={'Go to '+row.itemId+' '+rowName(row)+', '+number(row)+' of '+rows.length}
       data-control={'thinking.item:'+row.itemId} data-label={row.itemId+' '+rowName(row)} onClick={()=>go({screen:'thinking',item:row.itemId})}>{number(row)} {row.itemId} {rowName(row)}</button>
     </li>;
    })}</ol>
   </section>;
  })}
  <ActionBar reason={!rows.length||end?reason:undefined} back={{label:'‹ A–G planning',name:'Back to A–G planning',control:'thinking.back',
    onClick:()=>go({screen:'planning',category:view.groups[view.groups.length-1]?.category.itemId.toLowerCase()})}}
   next={rows.length&&!end?{label:'Start: '+rows[0].itemId+' '+rowName(rows[0]),control:'thinking.start',onClick:()=>go({screen:'thinking',item:rows[0].itemId})}:startDo}/>
 </>;
}
