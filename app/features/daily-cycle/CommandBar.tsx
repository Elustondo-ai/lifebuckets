import {useEffect,useId,useRef,useState} from 'react';
import {AssistantError,command} from '../../data/assistant';
import {COMMAND_SCREENS,MARK_FIELD,MARK_KIND,doneLine,type Change,type CommandStep,type Mark} from '../../data/commands';
import {colors,type Color} from '../../data/model';
import {useCycle,type CycleContext,type VoiceUndo} from './DailyCycle';
import {PROBLEM_TEXT,useDictation,useSpeechSupport,type DictationProblem} from './DictationField';
import {findRow,rowName} from './Plan';

/** How long a target lights up before the step presses it, so the user sees what happens (page 55). */
export const SHOW_MS=600;
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
function light(element:Element){element.classList.add('voice-target');setTimeout(()=>element.classList.remove('voice-target'),SHOW_MS*2)}
export const PRIVACY='Your words and this screen go to OpenAI. It can change colors when you ask. Nothing is kept.';

/** A row's circle or square button on this screen, found as the user would: inside the row (`data-code`), or by its
 *  accessible name where the screen has no row code. Exactly one, or none. */
export function markButton(itemId:string,mark:Mark,name:string):HTMLButtonElement|null{
 const kind=MARK_KIND[mark]+' for ',named=(b:Element,prefix:string)=>(b.getAttribute('aria-label')??'').startsWith(prefix);
 const inRow=[...document.querySelectorAll(`[data-code="${CSS.escape(itemId)}"] button.color-trigger`)].filter(b=>named(b,kind));
 const found=inRow.length?inRow:[...document.querySelectorAll('button.color-trigger')].filter(b=>named(b,kind+name+':'));
 return found.length===1?found[0] as HTMLButtonElement:null;
}
/** The color the button shows now. */
export function shownColor(button:Element):Color|null{
 const mark=button.querySelector('.indicator');
 return mark?colors.find(c=>mark.classList.contains(c))??null:null;
}
function menuItem(label:string){
 return [...document.querySelectorAll<HTMLButtonElement>('.menu-panel button.menu-item')]
  .find(b=>{const name=b.getAttribute('aria-label')??'';return name===label||name===label+', current screen'})??null;
}

/** The voice and text bar at the foot of every action bar (SPRINT-014, page 55): for users who have the assistant,
 *  online. The words go to the command route; its checked steps run here as taps would, each lit up first, with
 *  Undo. Anything that is not a command opens the assistant's answer. Its last result lives in the cycle, so it
 *  outlives the screen a step changes. */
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
  sending.current=true;setBusy(true);setProblem(null);c.voice.setResult(null);
  const key=c.voice.screenKey;
  try{
   const answer=await command({...c.voice.about,question:said});
   const now=latest.current.voice;
   if(!now)return;
   if(now.screenKey!==key)return refuse('The screen changed, so nothing was done.');
   setWords('');
   if(!answer.steps.length)return now.showAnswer(said,answer.answer);
   await run(said,answer.steps);
  }catch(error){
   latest.current.voice?.setResult({kind:'error',line:error instanceof AssistantError?error.message:'Not sent. Try again.'});
  }finally{sending.current=false;setBusy(false);heard.current=''}
 }
 /** Every step is checked against the screen first (C3, C5, C8); one that fails runs none. */
 async function run(said:string,steps:CommandStep[]){
  const c=latest.current,v=c.voice!;
  const checked:{step:CommandStep;button?:HTMLButtonElement;from?:Color;name?:string}[]=[];
  for(const step of steps){
   if(step.do==='open'&&!c.phase)return refuse('No day is open, so '+COMMAND_SCREENS[step.screen]+' isn’t available. Nothing changed.');
   if(step.do==='next'){
    // The forward button, as the user would press it: only a step (outlined). A dark button moves the day itself, a
    // phase event, which stays a tap (page 55).
    const forward=document.querySelector<HTMLButtonElement>('.action-bar .bar-next');
    if(!forward||forward.getAttribute('aria-disabled')==='true')return refuse('There’s nothing to continue to on this screen. Nothing changed.');
    if(forward.classList.contains('dark'))return refuse('“'+forward.textContent?.trim()+'” moves your day, so tap it yourself. Nothing changed.');
    checked.push({step,button:forward,name:forward.textContent?.trim()??''});continue;
   }
   if(step.do!=='color'){checked.push({step});continue}
   const row=findRow(c.view,step.itemId),name=row?rowName(row):step.itemId;
   const button=c.editable?markButton(step.itemId,step.mark,name):null;
   const from=button&&button.getAttribute('aria-disabled')!=='true'?shownColor(button):null;
   if(!button||!from)return refuse('You can’t change '+name+'’s '+step.mark+' on this screen. Nothing changed.');
   checked.push({step,button,from,name});
  }
  const undo:VoiceUndo={place:v.place(),changes:[]};let pressed='';
  for(const {step,button,from,name} of checked){
   if(step.do==='menu'){v.setMenuOpen(true);await pause(SHOW_MS);continue}
   if(step.do==='next'){light(button!);await pause(SHOW_MS);pressed=name!;button!.click();continue}
   if(step.do==='open'){
    v.setMenuOpen(true);await pause(SHOW_MS/2);
    const item=menuItem(COMMAND_SCREENS[step.screen]);
    if(!item){v.setMenuOpen(false);break}
    light(item);await pause(SHOW_MS);item.click();continue;
   }
   light(button!);await pause(SHOW_MS);
   const change:Change={itemId:step.itemId,name:name!,field:MARK_FIELD[step.mark],mark:step.mark,from:from!,to:step.color};
   if(from!==step.color){
    try{await c.actions.setColor({itemId:step.itemId,field:change.field,expected:from!,color:step.color})}
    catch{
     v.setResult({kind:'error',line:'“'+said+'” · Couldn’t change '+name+'.',...(undo.changes.length?{undo}:{})});
     return;
    }
   }
   undo.changes.push(change);
  }
  // Opening the menu alone needs no Undo: the open menu covers the bar, and its own ✕ closes it.
  const only=steps.every(step=>step.do==='menu');
  v.setResult({kind:'done',line:doneLine(said,steps,undo.changes,pressed),...(only?{}:{undo})});
 }
 /** Undo (C6): each color back, expecting the new one, then the screen and the menu as they were. */
 async function undoLast(undo:VoiceUndo){
  const c=latest.current,failed:string[]=[];
  for(const change of [...undo.changes].reverse()){
   const row=findRow(c.view,change.itemId),now=row?(change.field==='status'?row.status:row.actionStatus):null;
   if(now!==change.to){failed.push(change.name);continue}
   try{await c.actions.setColor({itemId:change.itemId,field:change.field,expected:change.to,color:change.from})}
   catch{failed.push(change.name)}
  }
  c.voice?.restore(undo.place);
  c.voice?.setResult(failed.length?{kind:'error',line:'Couldn’t undo '+failed.join(', ')+': it changed.'}:{kind:'done',line:'Undone.'});
 }
 function listen(){
  if(dictation.active){dictation.stop();return}
  heard.current='';waiting.current=false;setWords('');setProblem(null);dictation.start();
 }
 const result=voice.result,open=focused||dictation.active||busy;
 return <div className="command-bar">
  {result&&<p className={'command-line '+result.kind} role="status">{result.line}{result.undo&&<> <button type="button"
   className="link-button command-undo" onClick={()=>void undoLast(result.undo!)}>Undo</button></>}</p>}
  {problem&&<p className="command-line error" role="status">{PROBLEM_TEXT[problem]}</p>}
  {dictation.active&&<p className="command-line" role="status">Listening…{words&&<> “{words}”</>}</p>}
  {busy&&<p className="command-line" role="status">Working on it…</p>}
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
