import {StatusIndicator} from '../life-map/LifeMap';
import {dayCounts,type Bucket,type CellColor} from '../../data/model';
import {ActionBar,Heading,NEEDS_CONNECTION,counts,useCycle,useShown,useWaiting} from './DailyCycle';
import {categoryLabel} from './Plan';

/** The color key (GUI page 02, SPRINT-012): one line that wraps, read as a list, now with "not today". */
export function ColorKey(){
 const today:[CellColor,string][]=[['white','not planned'],['yellow','warning'],['green','under control'],['blue','done'],['red','bad if missed']];
 return <ul className="color-key" aria-label="Color key">
  <li className="key-group">□ Today:</li>
  {today.map(([color,word])=><li key={color}><span aria-hidden="true" className={'indicator square key-mark '+color}/>{word}</li>)}
  <li><span aria-hidden="true" className="indicator square key-mark white not-today"/>not today</li>
  <li className="key-group"><span aria-hidden="true" className="indicator circle key-mark white"/>Status: how the area is</li>
 </ul>;
}
/** Planned in one category, its buckets and sub-buckets alike, Not today included (UI model page 20). */
export const plannedIn=(buckets:Bucket[])=>dayCounts(buckets.flatMap(b=>[b,...b.subBuckets])).planned;
/** "1 red · 3 yellow · 2 done · 4 not today": the planned squares, leaving zero parts out (GUI pages 07 and 18). */
export function plannedLine(n:ReturnType<typeof counts>){
 return ([[n.red,'red'],[n.yellow,'yellow'],[n.green,'green'],[n.blue,'done'],[n.notToday,'not today']] as const).filter(([k])=>k>0).map(([k,w])=>k+' '+w).join(' · ');
}

/** The whole-life overview (GUI page 18), Plan's first step: one row per category with a pair per bucket, its Status
 *  circle over today's square, and how many are planned. A row starts planning at that category. */
export default function Overview(){
 const {view,go,send,offline}=useCycle(),waiting=useWaiting(),n=counts(view);
 useShown(view.groups.flatMap(g=>[g.category.itemId,...g.buckets.map(b=>b.itemId)]));
 return <>
  <Heading>Whole-life overview</Heading>
  <ColorKey/>
  {view.groups.length===0?<p className="empty">Your tracker's Daily tab has no rows yet.</p>:
   <div className="overview-rows">{view.groups.map(({category,buckets})=>{
    const k=plannedIn(buckets),label=categoryLabel(category);
    return <button key={category.id} type="button" className="category-row overview-row" data-code={category.itemId}
     aria-label={label+', '+k+' planned. Plan '+category.name} data-control={'overview.category:'+category.itemId} data-label={label} onClick={()=>go({screen:'planning',category:category.itemId.toLowerCase()})}>
     <span className="overview-name"><span>{label}</span><span className="overview-count">{buckets.length?k+' planned':'No buckets yet'}</span></span>
     {buckets.length>10?<span className="matrix-overflow">More than 10 buckets · open to see all</span>:
      <span className="overview-pairs" aria-hidden="true">{buckets.map(row=><span className="matrix-column pair" key={row.id} data-lucket={row.itemId}>
       <StatusIndicator kind="Status" value={row.status} waiting={waiting(row.itemId,'status')}/>
       <StatusIndicator kind="Action" value={row.actionStatus} available={row.actionAvailable} waiting={waiting(row.itemId,'day')} notToday={!!row.outcome}/>
      </span>)}</span>}
    </button>;
   })}</div>}
  <p className="plan-line" role="status">{n.planned===0?'Nothing planned yet. Tap a category to start planning there.':<>
   {n.planned} planned today{n.subs?', '+n.subs+' of them sub-buckets inside a row':''}.<br/>{plannedLine(n)}</>}</p>
  <ActionBar reason={offline?NEEDS_CONNECTION:undefined}
   back={{label:'‹ Back to Feel',name:'Back to Feel',dark:true,disabled:offline,control:'overview.back-to-feel',
    onClick:()=>void send({event:'back',to:'feel'},{screen:'check-in'})}}
   next={{label:'Continue: A–G',name:'Continue to A–G planning',control:'overview.continue',onClick:()=>go({screen:'planning',category:view.groups[0]?.category.itemId.toLowerCase()})}}/>
 </>;
}
