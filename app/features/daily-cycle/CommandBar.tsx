import {useEffect,useId,useRef,useState} from 'react';
import {AssistantError,command} from '../../data/assistant';
import {doneLine,type Change,type CommandStep,type Mark,type NoteMode} from '../../data/commands';
import {phases,type Color,type ColorField} from '../../data/model';
import {FIRST_STEP,ORIGIN_NAMES,STEP_PHASE,useCycle,type CycleContext,type VoicePending,type VoiceUndo} from './DailyCycle';
import {PROBLEM_TEXT,useDictation,useSpeechSupport,type DictationProblem} from './DictationField';
import {findRow,rowName} from './Plan';
import {menuLabel} from './Menu';
import {askLine,checkSteps,isEnabled,isNo,isShown,isYes,kindOf,limitOf,movesDay,needsYes,noteAfter,ownLine,plainWords,screenControls,undoOf,type Found} from './controls';

/** How long a target lights up before the step works it, so the user sees what happens (page 55). */
export const SHOW_MS=600;
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
function light(element:Element){element.classList.add('voice-target');setTimeout(()=>element.classList.remove('voice-target'),SHOW_MS*2)}
/** The notice (C10, in the words Pablo chose on 17 December), shown while the bar is in use, so before the first send. */
export const PRIVACY='Your information stays in your Google Drive and this browser; LifeBuckets’ servers keep only your account and links to your files, never what’s in them. Your words and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks. It acts only when you ask, and asks before moving your day.';
const MARK_FIELD:Record<Mark,ColorField>={circle:'status',square:'actionStatusDay'};
const capital=(text:string)=>text[0].toUpperCase()+text.slice(1);
/** "Say yes to start planning." becomes "Start planning cancelled." */
const cancelled=(waiting:VoicePending)=>waiting.undo?'Undo cancelled.':capital(waiting.ask.replace(/^Say yes to /,'').replace(/\.$/,''))+' cancelled.';
/** A control's value as its hook shows it now (`data-value`), to check an Undo against. */
function shownValue(control:string):number|string|null|undefined{
 const element=document.querySelector<HTMLElement>(`[data-control="${CSS.escape(control)}"]`);
 if(!element)return undefined;
 const raw=element.dataset.value??'';
 return kindOf(control)==='measure'?(/^\d+$/.test(raw)?Number(raw):null):raw;
}
type Outcome={part:string;change?:Change;own?:boolean}|{failed:string};

/** The voice and text bar at the foot of every action bar (SPRINT-014's page 55, widened by SPRINT-015): for users who
 *  have the assistant, online. The words go to the command route with the controls this screen shows and lets you
 *  use. Its checked steps are checked again here, then each control is lit and worked as a tap would work it, with
 *  Undo. A control that moves the day waits for a yes, said or typed, matched here and never by the model. Anything
 *  that is not a command opens the assistant's answer. The last result lives in the cycle, so it outlives the screen
 *  a step changes. */
export default function CommandBar(){
 const cycle=useCycle(),latest=useRef<CycleContext>(cycle);latest.current=cycle;
 const voice=cycle.voice,privacyId=useId();
 const [words,setWords]=useState(''),[busy,setBusy]=useState(false),[focused,setFocused]=useState(false);
 const [problem,setProblem]=useState<DictationProblem|null>(null);
 const sending=useRef(false),heard=useRef(''),waiting=useRef(false),listening=useRef(false);
 const supported=useSpeechSupport(cycle.assistant);
 const dictation=useDictation({continuous:false,onProblem:setProblem,onText:text=>{
  heard.current=text;setWords(text);
  if(waiting.current){waiting.current=false;void send(text)}
 }});
 // The words go when the user stops speaking: at once with the browser's recognition, or when a recording's text arrives.
 useEffect(()=>{
  if(listening.current&&!dictation.active){if(heard.current.trim())void send(heard.current);else waiting.current=true}
  listening.current=dictation.active;
 },[dictation.active]);
 if(!cycle.assistant||!voice)return null;

 function refuse(line:string){latest.current.voice?.setResult({kind:'refused',line})}
 async function send(text:string){
  const said=text.trim(),c=latest.current;
  if(!said||sending.current||!c.voice)return;
  const v=c.voice,wait=v.pending;
  // A yes is matched here, from a short fixed list, and only for what waits on this screen (R3, C3).
  if(wait){
   v.setPending(null);
   if(isYes(said)){setWords('');heard.current='';return void confirm(said,wait)}
   if(isNo(said)){setWords('');heard.current='';return refuse('“'+said+'” · '+cancelled(wait)+' Nothing else changed.')}
  }else if(isYes(said)){setWords('');heard.current='';return refuse('Nothing is waiting for a yes. Nothing changed.')}
  // The last line stays until a new one replaces it, so its Undo is still there for "undo" (frame.undo).
  sending.current=true;setBusy(true);setProblem(null);
  // The command's lifetime is the cycle's, not this bar's: once the screen, the day or the tracker changes, or the
  // cycle is gone, a late reply does nothing (Codex's review, finding B).
  const token=v.begin();
  try{
   const answer=await command({...v.about,question:said},screenControls(document,v.goTo).map(f=>f.listed));
   if(!v.alive(token))return refuse('The screen changed, so nothing was done.');
   setWords('');
   // The check's refusal goes on the line (R2); any other answer opens in the assistant's sheet.
   if(!answer.steps.length)return answer.refused?refuse(answer.answer):v.showAnswer(said,answer.answer);
   // Anything but a yes cancels what was waiting; the words then went on as a command of their own.
   await run(said,answer.steps,wait?[cancelled(wait).replace(/\.$/,'')]:[],token);
  }catch(error){
   latest.current.voice?.setResult({kind:'error',line:error instanceof AssistantError?error.message:'Not sent. Try again.'});
  }finally{sending.current=false;setBusy(false);heard.current=''}
 }
 /** Every step is checked against the controls shown now first (R2, R4, C3); one that fails runs none. The steps then
  *  run in order; a last one that moves the day waits for a yes instead (C5). */
 async function run(said:string,steps:CommandStep[],before:string[],token:number){
  const c=latest.current,v=c.voice!,found=screenControls(document,v.goTo);
  const text=steps.find(s=>kindOf(s.control)==='text');
  const note=text?String(found.find(f=>f.listed.name===text.control)?.element.dataset.value??''):'';
  const result=checkSteps(steps,found,{feel:c.address.screen==='check-in',words:said,note});
  if('refused' in result)return refuse(result.refused);
  const undo:VoiceUndo={place:v.place(),changes:[],day:v.now().openDay,tracker:v.now().tracker},parts=[...before];
  for(const {step,found:f} of result.checked){
   if(needsYes(step.control)){
    const ask=askLine(step.control,f.element.dataset.ask??f.label);
    v.setPending({screenKey:v.now().screenKey,ask,control:step.control});
    v.setResult({kind:'done',line:doneLine(said,[...parts,ask]),...(undo.changes.length?{undo}:{})});
    return;
   }
   if(!step.control.startsWith('frame.go:')){light(f.element);await pause(SHOW_MS)}
   // The user may have moved on during the highlight: then nothing more runs (finding B).
   if(!v.alive(token)){
    v.setResult({kind:'error',line:doneLine(said,[...parts,'The screen changed, so I stopped'+(undo.changes.length?'.':'. Nothing changed.')]),
     ...(undo.changes.length?{undo}:{})});
    return;
   }
   const outcome=await work(step,f,said,token);
   if('failed' in outcome){
    v.setResult({kind:'error',line:doneLine(said,[...parts,outcome.failed+(undo.changes.length?'.':'. Nothing changed.')]),
     ...(undo.changes.length?{undo}:{})});
    return;
   }
   // A control that writes the line itself, such as the line's own Undo, has the last word.
   if(outcome.own)return;
   parts.push(outcome.part);
   if(outcome.change)undo.changes.push(outcome.change);
  }
  // No Undo where nothing can be put back, such as the menu, which covers the bar and has its own ✕, or Sync now.
  const none=result.checked.every(({step})=>undoOf(step.control)==='none');
  v.setResult({kind:'done',line:doneLine(said,parts),...(none?{}:{undo})});
 }
 /** One control, worked as a tap would: a mark through the same queue as the palette, a measure or a note as its
  *  own input sets it, a button pressed. Nothing here is written per button. */
 async function work(step:CommandStep,f:Found,said:string,token:number):Promise<Outcome>{
  const c=latest.current,v=c.voice!;
  if(f.kind==='mark'){
   const mark=step.control.slice(0,step.control.indexOf(':')) as Mark,itemId=step.control.slice(mark.length+1);
   const row=findRow(c.view,itemId),name=row?rowName(row):itemId,from=f.listed.value as Color,to=step.value as Color;
   if(!c.editable)return {failed:'You can’t change '+name+'’s '+mark+' on this screen'};
   // The client checks the color this command saw: a tap during the highlight wins (finding C).
   if(from!==to){
    try{await c.actions.setColor({itemId,field:MARK_FIELD[mark],expected:from,color:to})}
    catch(error){return {failed:(error as {code?:string}).code==='changed'?name+'’s '+mark+' changed meanwhile, so I left it':'Couldn’t change '+name}}
   }
   return {part:name+'’s '+mark+' is now '+to,change:{kind:'mark',itemId,name,field:MARK_FIELD[mark],mark,from,to}};
  }
  if(f.kind==='measure'||f.kind==='text'){
   // Built and checked from the value shown now, just before it applies (findings C and D): a value the user changed
   // during the highlight is left alone, and a text never passes its limit.
   // Read by its name from the page as it is now: a slider set by hand is drawn as another element.
   const now=shownValue(step.control);
   if(now===undefined||now!==(f.kind==='measure'?f.listed.value:f.snapshot??''))return {failed:f.label+' changed meanwhile, so I left it'};
   const from=now;
   const to=f.kind==='measure'?step.value as number|null:noteAfter(from as string,step.value as NoteMode,step.text??'');
   if(f.kind==='text'&&(to as string).length>limitOf(step.control))
    return {failed:'That would make '+f.label.toLowerCase()+' longer than '+limitOf(step.control)+' characters'};
   if(!v.setValue(step.control,to))return {failed:'Couldn’t change '+f.label};
   const part=f.kind==='measure'?f.label+(to===null?' not set':' '+to+' of 10'):
    step.value==='clear'?f.label+' cleared':f.label+(step.value==='add'?' added':' replaced')+': “'+step.text+'”';
   return {part,change:{kind:'value',control:step.control,label:f.label,from,to}};
  }
  if(f.kind==='choice'){
   // For today: the option as the user would press it; Undo presses the one that was chosen before, or Still to do.
   const option=f.element.querySelector<HTMLElement>(`[data-option="${step.value}"]`);
   if(!option||!isShown(option)||!isEnabled(option))return {failed:'You can’t choose that for '+f.label};
   const before=f.element.querySelector<HTMLElement>('[aria-checked="true"]')??f.element.querySelector<HTMLElement>('[data-option="still"]');
   option.click();
   return {part:f.label+': '+(option.textContent?.trim()??''),change:before&&before!==option?{kind:'press',label:f.label,element:before}:undefined};
  }
  if(step.control.startsWith('frame.go:')){
   // The menu entry, as the user would press it; a step of today's phase opens as a step, any other as a view (C5).
   const screen=step.control.slice('frame.go:'.length);
   v.setMenuOpen(true);await pause(SHOW_MS/2);
   if(!v.alive(token)){v.setMenuOpen(false);return {failed:'The screen changed, so I stopped'}}
   const item=document.querySelector<HTMLElement>(`.menu-panel [data-control="${CSS.escape(step.control)}"]`);
   if(!item||!isShown(item)||!isEnabled(item)){v.setMenuOpen(false);return {failed:menuLabel(screen)+' isn’t in the menu here'}}
   light(item);await pause(SHOW_MS);item.click();
   return {part:menuLabel(screen)+' opened'};
  }
  if(!isShown(f.element)||!isEnabled(f.element))return {failed:f.label+' isn’t there any more'};
  // A toggle is pressed only toward what the words ask: "open Life" leaves an open group open (aria-expanded).
  const expanded=f.element.getAttribute('aria-expanded'),words=plainWords(said);
  if(expanded!==null&&(expanded==='true'?/\b(open|show|expand)\b/:/\b(collapse|close|hide)\b/).test(words))
   return {part:f.label+' is already '+(expanded==='true'?'open':'closed')};
  // A panel's Undo presses the same control again, or the one the registry names; Done's puts the square's earlier
  // color back; other presses return to the screen.
  const back=undoOf(step.control),item=step.control.slice(step.control.indexOf(':')+1),row=back==='square'?findRow(c.view,item):undefined;
  const change:Change|undefined=back==='again'?{kind:'press',label:f.label,element:f.element,control:step.control}:
   row&&row.actionStatus!=='unknown'&&row.actionStatus!=='blue'?{kind:'mark',itemId:item,name:rowName(row),field:'actionStatusDay',mark:'square',from:row.actionStatus,to:'blue'}:
   back&&back!=='none'&&back!=='square'?{kind:'press',label:f.label,control:back}:undefined;
  f.element.click();
  return {part:step.control==='frame.menu'?'Menu opened':f.label+' pressed',change,own:ownLine(step.control)};
 }
 /** The yes (C3): the waiting control, if this screen still shows it and lets you use it, pressed as a tap; or the
  *  Undo that waited. The day's new phase is read once the move has answered. */
 async function confirm(said:string,wait:VoicePending){
  const c=latest.current,v=c.voice!;
  if(wait.screenKey!==v.screenKey)return refuse('The screen changed, so nothing was done.');
  if(wait.undo)return void undoLast(wait.undo,true);
  const f=screenControls(document,v.goTo).find(x=>x.listed.name===wait.control);
  if(!f)return refuse('You can’t do that on this screen now. Nothing changed.');
  const before=c.phase,place=v.place(),key=v.screenKey,token=v.begin();
  light(f.element);await pause(SHOW_MS);
  if(!v.alive(token))return refuse('The screen changed, so nothing was done.');
  f.element.click();
  // A control that asks without moving the day, such as Discard, is done once pressed, with no Undo.
  if(!movesDay(wait.control!))return v.setResult({kind:'done',line:doneLine(said,[f.label+' pressed'])});
  // Wait for the move: some presses save first (Close day), so give up only once nothing is busy for 5 seconds.
  await pause(50);
  for(let waited=0,idle=0;waited<30_000&&idle<5_000;waited+=100){
   const now=v.now();
   if(now.phase!==before||now.screenKey!==key)break;
   idle=now.busy?0:idle+100;await pause(100);
  }
  for(let waited=0;v.now().busy&&waited<20_000;waited+=100)await pause(100);
  const after=v.now().phase,moved=after!==before;
  // A press that only shows another screen, such as Review and close on a day already at Close, moves nothing.
  if(!moved&&v.now().screenKey===key)return v.setResult({kind:'error',line:doneLine(said,[f.label+' didn’t go through. Nothing changed.'])});
  // Undo for a move forward (Open today counts) or one phase back, such as Back to Feel; none for Undo opening or a
  // jump back over several phases.
  const forward=moved&&(before===null?after==='feel':after!==null&&phases.indexOf(after)>phases.indexOf(before));
  const backOne=moved&&before!==null&&after!==null&&phases.indexOf(after)===phases.indexOf(before)-1;
  // Close day is final: the registry gives it no Undo.
  const undoable=(forward||backOne)&&undoOf(wait.control!)!=='none';
  const undo:VoiceUndo={place,changes:undoable?[{kind:'day',from:before,to:after}]:[],day:v.now().openDay,tracker:v.now().tracker};
  v.setResult({kind:'done',line:doneLine(said,[f.label+' pressed']),...(undoable?{undo}:{})});
 }
 /** Undo (R5, C6): each change back, newest first, expecting what the command set; one that changed since is left
  *  alone. A day the command moved asks for a yes first, then goes back to the phase and screen it left. */
 async function undoLast(undo:VoiceUndo,confirmed=false){
  const c=latest.current,v=c.voice;
  if(!v)return;
  // An Undo acts only on the day and tracker it was made on (Codex's review, finding C).
  if(v.now().openDay!==undo.day||v.now().tracker!==undo.tracker)
   return v.setResult({kind:'error',line:'That Undo was for another day, so nothing changed.'});
  const day=undo.changes.find(change=>change.kind==='day');
  if(day&&!confirmed){
   const where=ORIGIN_NAMES[(undo.place.address??{screen:FIRST_STEP[day.from??'feel']}).screen];
   const ask=day.from===null?'Say yes to undo opening.':day.to&&phases.indexOf(day.to)<phases.indexOf(day.from)?
    'Say yes to move the day forward to '+where+'.':'Say yes to move the day back to '+where+'.';
   v.setPending({screenKey:v.screenKey,ask,undo});
   return v.setResult({kind:'done',line:ask});
  }
  const failed:string[]=[];
  for(const change of [...undo.changes].reverse()){
   if(change.kind==='mark'){
    const row=findRow(c.view,change.itemId),now=row?(change.field==='status'?row.status:row.actionStatus):null;
    if(now!==change.to){failed.push(change.name);continue}
    try{await c.actions.setColor({itemId:change.itemId,field:change.field,expected:change.to,color:change.from})}
    catch{failed.push(change.name)}
   }else if(change.kind==='value'){
    if(shownValue(change.control)!==change.to||!v.setValue(change.control,change.from))failed.push(change.label);
   }else if(change.kind==='press'){
    const again=change.element&&isShown(change.element)&&isEnabled(change.element)?change.element:undefined;
    const target=again??(change.control?screenControls(document,v.goTo).find(x=>x.listed.name===change.control)?.element:undefined);
    if(!target){failed.push(change.label);continue}
    target.click();
   }else{
    if(c.phase!==change.to){failed.push('the day');continue}
    // Open today goes back by Undo opening; a move forward goes back to the phase it left, and a move one phase back
    // goes forward again (from Feel with the check-in it holds), each landing on the screen you were on.
    const at=undo.place.address,landing=change.from&&at&&STEP_PHASE[at.screen]===change.from?at:change.from?{screen:FIRST_STEP[change.from]}:null;
    const wentBack=change.from!==null&&change.to!==null&&phases.indexOf(change.to)<phases.indexOf(change.from);
    const held=c.view.cycle.checkIn??{energy:null,mood:null,stress:null,motivation:null,note:null};
    const move=!change.from?{event:'cancel' as const}:wentBack?{event:'next' as const,...(change.to==='feel'?{checkIn:held}:{})}:{event:'back' as const,to:change.from};
    if(!await c.send(move,landing))failed.push('the day');
   }
  }
  if(!day)v.restore(undo.place);
  v.setResult(failed.length?{kind:'error',line:'Couldn’t undo '+failed.join(', ')+': it changed.'}:{kind:'done',line:'Undone.'});
 }
 function listen(){
  if(dictation.active){dictation.stop();return}
  heard.current='';waiting.current=false;setWords('');setProblem(null);dictation.start();
 }
 const result=voice.result,open=focused||dictation.active||busy;
 return <div className="command-bar">
  {result&&<p className={'command-line '+result.kind} role="status">{result.line}{result.undo&&<> <button type="button"
   className="link-button command-undo" data-control="frame.undo" data-label="Undo" onClick={()=>void undoLast(result.undo!)}>Undo</button></>}</p>}
  {problem&&<p className="command-line error" role="status">{PROBLEM_TEXT[problem]}</p>}
  {dictation.active&&<p className="command-line" role="status">Listening…{words&&<> “{words}”</>}</p>}
  {/* Its own class: the last result stays on its line while a command works, so "undo" can still press its Undo. */}
  {busy&&<p className="command-working" role="status">Working on it…</p>}
  <form className="command-form" onSubmit={e=>{e.preventDefault();void send(words)}}>
   <input type="text" className="command-input" value={words} placeholder="Tell LifeBuckets…" aria-label="Tell LifeBuckets what to do"
    aria-describedby={privacyId} maxLength={2000} enterKeyHint="send" disabled={busy} onChange={e=>setWords(e.target.value)}
    onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}/>
   {words.trim()&&!dictation.active?<button type="submit" className="command-send" aria-label="Send" disabled={busy}><span aria-hidden="true">↑</span></button>:
    supported&&<button type="button" className={'command-mic'+(dictation.active?' listening':'')} disabled={busy}
     aria-label={dictation.active?'Stop listening':'Speak to LifeBuckets'} aria-pressed={dictation.active} onClick={listen}>
     <span aria-hidden="true">{dictation.active?'■':'🎙'}</span></button>}
  </form>
  <p id={privacyId} className={'command-privacy'+(open?'':' sr-only')}>{PRIVACY}</p>
 </div>;
}
