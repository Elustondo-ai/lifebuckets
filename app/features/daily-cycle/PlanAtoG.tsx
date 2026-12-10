import {ActionBar,Heading,planningCategory,useCycle,useShown} from './DailyCycle';
import {ColorKey,PlanRow,categoryLabel,categoryPlanned} from './Plan';

/** Daily planning, A to G (GUI page 19): one category at a time, one row per bucket with its circle, its square and the
 *  square's meaning in words. A parent says how many children are planned; its own square is never filled from them. */
export default function PlanAtoG(){
 const {view,address,go,open}=useCycle(),groups=view.groups;
 const at=Math.max(0,groups.findIndex(g=>g.category.itemId.toLowerCase()===planningCategory(view,address)));
 const group=groups[at],previous=groups[at-1],next=groups[at+1];
 useShown(group?group.buckets.map(b=>b.itemId):[]);
 if(!group)return <><Heading>Daily planning</Heading><p className="empty">Your tracker's Daily tab has no rows yet.</p>
  <ActionBar back={{label:'‹ Overview',name:'Back to the overview',onClick:()=>go({screen:'overview'})}}
   next={{label:'Continue: Detailed thinking',onClick:()=>go({screen:'thinking'})}}/></>;
 const k=categoryPlanned(group.buckets),label=categoryLabel(group.category),letter=(i:number)=>groups[i].category.itemId.toLowerCase();
 return <>
  <div className="category-tabs" role="group" aria-label="Categories">{groups.map((g,i)=>
   <button key={g.category.id} type="button" className={i===at?'current':undefined} aria-pressed={i===at}
    aria-label={g.category.name+(i===at?', current':'')} onClick={()=>go({screen:'planning',category:letter(i)})}>{g.category.itemId}</button>)}</div>
  <Heading aside={<span className="planned-count">{k} planned</span>}>
   <span className="sr-only">{label+', '+(at+1)+' of '+groups.length+', '+k+' planned'}</span>
   <span aria-hidden="true">{label} · {at+1} of {groups.length}</span></Heading>
  <ColorKey/>
  <p className="hint">Tap a square: white → yellow → green → blue. Long press for red or any color.</p>
  {group.buckets.length===0?<p className="empty">No buckets in {group.category.name}.</p>:
   <div className="plan-rows">{group.buckets.map(b=><PlanRow key={b.id} row={b} subs={b.subBuckets}
    onOpen={()=>open({screen:'workspace',item:b.itemId})}/>)}</div>}
  <ActionBar back={previous?{label:'‹ '+categoryLabel(previous.category),name:'Back to '+categoryLabel(previous.category),
    onClick:()=>go({screen:'planning',category:letter(at-1)})}:{label:'‹ Overview',name:'Back to the overview',onClick:()=>go({screen:'overview'})}}
   next={next?{label:'Next: '+categoryLabel(next.category),onClick:()=>go({screen:'planning',category:letter(at+1)})}:
    {label:'Continue: Detailed thinking',onClick:()=>go({screen:'thinking'})}}/>
 </>;
}
