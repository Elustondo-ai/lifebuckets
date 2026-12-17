import {useEffect,useId,useRef,useState} from 'react';
import {transcribe} from '../../data/assistant';

/** Speech to text for one microphone at a time (GUI pages 12 and 25). The browser's own recognition is used where it
 *  exists, so the words appear as they are heard. Elsewhere, for users who have the assistant, a recording goes to
 *  the existing `input.transcribe` request when it stops. Starting one microphone stops any other. */
type Recognition={continuous:boolean;interimResults:boolean;lang:string;start():void;stop():void;abort():void;
 onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:((event:{error:string})=>void)|null};
const MIC_EVENT='lifebuckets-microphone';
function recognitionClass():(new()=>Recognition)|undefined{
 if(typeof window==='undefined')return undefined;
 const w=window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
 return w.SpeechRecognition??w.webkitSpeechRecognition;
}
const canRecord=()=>typeof window!=='undefined'&&typeof MediaRecorder!=='undefined'&&!!navigator.mediaDevices?.getUserMedia;
export type DictationProblem='blocked'|'failed';
/** Whether this browser can dictate; recording needs the assistant, since `input.transcribe` serves only its users. */
export function useSpeechSupport(recordingAllowed:boolean){
 const [supported,setSupported]=useState(false);
 useEffect(()=>{setSupported(!!recognitionClass()||(recordingAllowed&&canRecord()))},[recordingAllowed]);
 return supported;
}
/** `continuous: false` (the command bar) lets the browser's recognition end by itself when the user stops speaking. */
export function useDictation({onText,onProblem,continuous=true}:{onText:(heard:string)=>void;onProblem:(problem:DictationProblem)=>void;continuous?:boolean}){
 const [active,setActive]=useState(false),id=useId();
 const stopper=useRef<(()=>void)|null>(null),handlers=useRef({onText,onProblem});handlers.current={onText,onProblem};
 useEffect(()=>{
  const other=(e:Event)=>{if((e as CustomEvent).detail!==id)stopper.current?.()};
  window.addEventListener(MIC_EVENT,other);
  return()=>{window.removeEventListener(MIC_EVENT,other);stopper.current?.()};
 },[id]);
 async function start(){
  window.dispatchEvent(new CustomEvent(MIC_EVENT,{detail:id}));
  const Speech=recognitionClass();
  if(Speech){
   const r=new Speech();r.continuous=continuous;r.interimResults=true;r.lang=navigator.language||'en';
   r.onresult=e=>handlers.current.onText(Array.from(e.results).map(x=>x[0]?.transcript??'').join(''));
   r.onerror=e=>handlers.current.onProblem(e.error==='not-allowed'||e.error==='service-not-allowed'?'blocked':'failed');
   r.onend=()=>{setActive(false);stopper.current=null};
   stopper.current=()=>r.stop();setActive(true);
   try{r.start()}catch{setActive(false);stopper.current=null;handlers.current.onProblem('failed')}
   return;
  }
  let stream:MediaStream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
  catch(e){handlers.current.onProblem((e as {name?:string}).name==='NotAllowedError'?'blocked':'failed');return}
  const recorder=new MediaRecorder(stream),chunks:Blob[]=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());setActive(false);stopper.current=null;
   void transcribe(new Blob(chunks,{type:recorder.mimeType||'audio/webm'})).then(text=>handlers.current.onText(text),
    ()=>handlers.current.onProblem('failed'));
  };
  stopper.current=()=>{if(recorder.state!=='inactive')recorder.stop()};setActive(true);recorder.start();
 }
 return {active,start:()=>void start(),stop:()=>stopper.current?.()};
}
export const PROBLEM_TEXT:Record<DictationProblem,string>={blocked:'Allow the microphone in your browser settings, or type instead.',
 failed:"Dictation isn't available right now. Type instead."};

/** A free-text field with its small square microphone (GUI page 25). Words go in at the cursor as they are heard and
 *  stay editable; dictation never reaches the assistant and never writes a color. */
export default function DictationField({label,value,onChange,maxLength,rows=3,disabled,help,counterFrom,autoFocus,recordingAllowed=false}:{
 label:string;value:string;onChange:(text:string)=>void;maxLength:number;rows?:number;disabled?:boolean;help?:string;
 counterFrom?:number;autoFocus?:boolean;recordingAllowed?:boolean;
}){
 const id=useId(),field=useRef<HTMLTextAreaElement>(null),base=useRef({text:'',at:0});
 const [problem,setProblem]=useState<DictationProblem|null>(null);
 const supported=useSpeechSupport(recordingAllowed);
 const dictation=useDictation({onProblem:setProblem,onText:heard=>{
  const {text,at}=base.current,before=text.slice(0,at),after=text.slice(at);
  const glue=before&&!/\s$/.test(before)&&heard?' ':'';
  onChange((before+glue+heard.trim()+after).slice(0,maxLength));
 }});
 useEffect(()=>{if(autoFocus)field.current?.focus()},[autoFocus]);
 function toggle(){
  if(dictation.active){dictation.stop();return}
  setProblem(null);base.current={text:value,at:field.current?.selectionStart??value.length};dictation.start();
 }
 const describedBy=[help?id+'-help':'',dictation.active||problem?id+'-state':''].filter(Boolean).join(' ')||undefined;
 return <div className="dictation-field">
  <label htmlFor={id}>{label}</label>
  <div className="field-box">
   <textarea ref={field} id={id} rows={rows} maxLength={maxLength} placeholder="Write or dictate…" value={value} disabled={disabled}
    aria-describedby={describedBy} onChange={e=>onChange(e.target.value)}/>
   {supported&&!disabled&&<button type="button" className={'field-mic'+(dictation.active?' active':'')} aria-pressed={dictation.active}
    aria-label={dictation.active?'Stop dictating':'Dictate into '+label} onClick={toggle}><span aria-hidden="true">🎙</span></button>}
  </div>
  {counterFrom!==undefined&&value.length>=counterFrom&&<p className="counter-line">{value.length} of {maxLength}</p>}
  {dictation.active&&<p className="field-state" id={id+'-state'}>Dictating. The words appear here as you speak; change them like typed text.</p>}
  {!dictation.active&&problem&&<p className="field-state" id={id+'-state'} role="status">{PROBLEM_TEXT[problem]}</p>}
  {help&&<p className="help" id={id+'-help'}>{help}</p>}
 </div>;
}
