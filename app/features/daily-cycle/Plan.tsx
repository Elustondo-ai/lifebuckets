import LifeMap from '../life-map/LifeMap';
import {ActionBar,DayHeading,OFFLINE_MOVES,counts,useCycle} from './DailyCycle';

/** "1 red · 3 yellow · 2 done": the planned squares by color, leaving zero parts out (GUI page 07). */
export function plannedParts(n:ReturnType<typeof counts>){
 return ([[n.red,'red'],[n.yellow,'yellow'],[n.green,'green'],[n.blue,'done']] as const).filter(([k])=>k>0).map(([k,w])=>k+' '+w).join(' · ');
}

/** Plan (GUI page 07): the only screen with the whole map, and a counter of planned luckets that never blocks Next. */
export default function Plan({onBack}:{onBack:()=>void}){
 const {view,send,offline,actions}=useCycle(),n=counts(view);
 return <>
  <DayHeading/>
  <div className="counter" role="status" aria-live="polite">
   <strong>{n.planned?n.planned+' planned today':'Nothing planned yet'}</strong>
   <span>{n.planned?plannedParts(n):'Tap a square to plan it: once for yellow, twice for green.'}</span>
  </div>
  <LifeMap view={view} readOnly={offline} onStep={actions.stepColor} onEdit={actions.setColor}/>
  <ActionBar reason={offline?OFFLINE_MOVES:undefined}
   back={{label:'← Back',name:'Back to the check-in',disabled:offline,onClick:onBack}}
   next={{label:'Next: Do →',name:'Next: Do',disabled:offline,onClick:()=>void send({event:'next'})}}/>
 </>;
}
