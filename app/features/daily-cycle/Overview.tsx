import {StatusIndicator} from '../life-map/LifeMap';
import {ActionBar,Heading,NEEDS_CONNECTION,counts,useCycle,useShown,useWaiting} from './DailyCycle';
import {ColorKey,categoryLabel,categoryPlanned,plannedParts} from './Plan';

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
    const k=categoryPlanned(buckets),label=categoryLabel(category);
    return <button key={category.id} type="button" className="category-row overview-row" data-code={category.itemId}
     aria-label={label+', '+k+' planned. Plan '+category.name} onClick={()=>go({screen:'planning',category:category.itemId.toLowerCase()})}>
     <span className="overview-name"><span>{label}</span><span className="overview-count">{buckets.length?k+' planned':'No buckets yet'}</span></span>
     {buckets.length>10?<span className="matrix-overflow">More than 10 buckets · open to see all</span>:
      <span className="overview-pairs" aria-hidden="true">{buckets.map(row=><span className="matrix-column pair" key={row.id} data-lucket={row.itemId}>
       <StatusIndicator kind="Status" value={row.status} waiting={waiting(row.itemId,'status')}/>
       <StatusIndicator kind="Action" value={row.actionStatus} available={row.actionAvailable} waiting={waiting(row.itemId,'day')}/>
      </span>)}</span>}
    </button>;
   })}</div>}
  <p className="plan-line" role="status">{n.planned===0?'Nothing planned yet. Tap a category to start planning there.':<>
   {n.planned} planned today{n.subs?', '+n.subs+' of them sub-buckets inside a row':''}.<br/>{plannedParts(n)}</>}</p>
  <ActionBar reason={offline?NEEDS_CONNECTION:undefined}
   back={{label:'‹ Back to Feel',name:'Back to Feel',dark:true,disabled:offline,
    onClick:()=>void send({event:'back',to:'feel'},{screen:'check-in'})}}
   next={{label:'Continue: A–G',name:'Continue to A–G planning',onClick:()=>go({screen:'planning',category:view.groups[0]?.category.itemId.toLowerCase()})}}/>
 </>;
}
