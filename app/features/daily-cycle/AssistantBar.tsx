import {useEffect,useId,useRef,useState} from 'react';
import {ask,AssistantError,type AskRequest} from '../../data/assistant';
import {useCycle} from './DailyCycle';
import {PROBLEM_TEXT,useDictation,useSpeechSupport,type DictationProblem} from './DictationField';

type Stage='listening'|'check'|'sending'|'answered';
/** The assistant's sheet: listen, check the words, send, read the answer. It reads the screen it opened over, sending
 *  the queue first, and keeps nothing: closing it or leaving the screen forgets the conversation. Since SPRINT-014 the
 *  command bar opens it with `answered`, a command that was no command and its answer, shown at once. */
export function AssistantSheet({screen,ask:about,answered,onClose}:{screen:string;ask:Omit<AskRequest,'question'>;
 answered?:{words:string;answer:string}|null;onClose:()=>void}){
 const {offline,assistant,view}=useCycle(),titleId=useId(),privacyId=useId();
 const supported=useSpeechSupport(assistant);
 const [stage,setStage]=useState<Stage>(answered?'answered':'check'),[words,setWords]=useState(answered?.words??'');
 const [answer,setAnswer]=useState(answered?.answer??'');
 const [error,setError]=useState(''),[problem,setProblem]=useState<DictationProblem|null>(null),[heard,setHeard]=useState(false);
 const sheet=useRef<HTMLDivElement>(null);
 const dictation=useDictation({onText:text=>{setWords(text);setHeard(true)},onProblem:p=>{setProblem(p);setStage('check')}});
 useEffect(()=>{if(supported&&!offline&&!answered){setStage('listening');dictation.start()}},[supported]);
 useEffect(()=>{if(stage==='listening'&&!dictation.active&&words)setStage('check')},[dictation.active]);
 function close(){dictation.stop();onClose();document.querySelector<HTMLElement>('.command-input')?.focus()}
 async function send(){
  if(!words.trim()||stage==='sending')return;
  setStage('sending');setError('');
  try{setAnswer(await ask({...about,question:words,storedNote:view.cycle.checkIn?.note??null}));setStage('answered')}
  catch(e){setError(e instanceof AssistantError&&e.message!=='Not sent. Try again.'?e.message+' Not sent. Try again.':'Not sent. Try again.');setStage('check')}
 }
 return <div className="sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <div ref={sheet} className="assistant-sheet" role="dialog" aria-modal="true" aria-label="Assistant" onKeyDown={e=>{if(e.key==='Escape')close()}}>
   <span className="grab" aria-hidden="true"/>
   <h2 id={titleId}>Assistant · about {screen}</h2>
   {offline?<><p role="status">The assistant needs a connection.</p>
    <button type="button" className="plain-button" aria-label="Close the assistant" onClick={close}>Close</button></>:<>
    {stage!=='answered'&&<p className="privacy" id={privacyId}>Your information stays in your Google Drive and this browser; LifeBuckets’ servers keep only your account and links to your files, never what’s in them. Your question and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks.</p>}
    {stage==='listening'&&<>
     <p>Listening… tap the red button to stop.{words&&<> “{words}”</>}</p>
     <button type="button" className="assistant-mic listening" aria-label="Stop listening" aria-pressed="true"
      onClick={()=>{dictation.stop();setStage('check')}}><span aria-hidden="true">■</span></button>
     <label className="sr-only" htmlFor={titleId+'-type'}>Type your question</label>
     <input id={titleId+'-type'} type="text" placeholder="Or type here…" aria-label="Type your question"
      onChange={e=>{dictation.stop();setWords(e.target.value);setStage('check')}}/>
    </>}
    {(stage==='check'||stage==='sending')&&<>
     {problem&&<p role="status">{PROBLEM_TEXT[problem]}</p>}
     {heard&&<p className="question-label">Check what was heard. Fix any word, then Send.</p>}
     {/* Words heard are "Your question" (element 5); with nothing heard this is "Type your question" (element 4). */}
     <textarea id={titleId+'-words'} rows={heard?3:1} value={words} placeholder="Or type here…" aria-label={heard?'Your question':'Type your question'}
      disabled={stage==='sending'} onChange={e=>setWords(e.target.value)} autoFocus={!heard}/>
     {error&&<p className="bar-error" role="alert">{error}</p>}
     <div className="sheet-buttons">
      <button type="button" className="outline" aria-label="Discard this question" onClick={close}>Discard</button>
      <button type="button" className="dark" aria-label="Send to the assistant" aria-describedby={privacyId}
       aria-disabled={!words.trim()||stage==='sending'||undefined} onClick={()=>void send()}>{stage==='sending'?'Sending…':'Send'}</button>
     </div>
     {stage==='sending'&&<div className="answer-loading" aria-hidden="true"><span/><span/><span/></div>}
    </>}
    {stage==='answered'&&<div className="answer" aria-live="polite">
     <p className="asked">“{words}”</p><p>{answer}</p>
     <p className="help">Close, or leave this screen, and LifeBuckets forgets the conversation.</p>
     <button type="button" className="plain-button" aria-label="Close the assistant" onClick={close}>Close</button>
    </div>}
   </>}
  </div>
 </div>;
}
