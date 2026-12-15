import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Link} from 'react-router';
import {proofStatus,proofStart,proofRun,proofDisconnect,outcomeText,repeat,ProofError,
 type ProofDeps,type ProofForm,type ProofRow,type ProofStatus} from '../../data/proof';

/** SPRINT-013 phase 1: the hidden proof's controls and results (09's brief). Every name shown comes from the server,
 *  which sends no file ID or email; the links typed here are sent once and never shown back. */
type Entry={n:number;label:string;verdict?:string;extra?:Record<string,unknown>;error?:string};
type Row=ProofRow&{run:number};
const OWN_FORM=new Set(['bind','name']),REPEATS=new Set(['F3','G1']),MISMATCH=new Set(['C4b','C4c']);
const NAMES=['Private Doc','LB013-private','T2 Sheet'];
const COLUMNS=['at','step','identity','api','item','status','reason','ownedByMe','isAppAuthorized','capabilities','note'] as const;
const cell=(v:unknown)=>v===undefined||v===null?'—':typeof v==='object'?JSON.stringify(v):String(v);
const yes=(v:boolean)=>v?'Yes':'No';
const failure=(e:unknown)=>e instanceof ProofError?e:new ProofError('Something went wrong. Try again.','refused','error',0);

function Section({id,title,children}:{id:string;title:string;children:ReactNode}){
 return <section className="proof-section" aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>;
}

export default function ProofPanel({deps,outcome,assign}:{deps:ProofDeps;outcome:string|null;assign:(url:string)=>void}){
 const [status,setStatus]=useState<ProofStatus|null>(null),[blocked,setBlocked]=useState<ProofError|null>(null);
 const [note,setNote]=useState(outcome?outcomeText(outcome):''),[alert,setAlert]=useState('');
 const [busy,setBusy]=useState(''),[entries,setEntries]=useState<Entry[]>([]),[rows,setRows]=useState<Row[]>([]);
 const [form,setForm]=useState({bindLink:'',withhold:'',scanLimit:'',nameLink:'',itemName:'',target:'',aside:false,cutAfterCreate:false});
 const [mismatch,setMismatch]=useState<Record<string,boolean>>({});
 const [repeating,setRepeating]=useState<Record<string,boolean>>({});
 const runs=useRef(0),stops=useRef(new Map<string,()=>void>()),loaded=useRef(false);
 const set=<K extends keyof typeof form>(key:K,value:(typeof form)[K])=>setForm(f=>({...f,[key]:value}));
 useEffect(()=>{if(outcome)setNote(outcomeText(outcome))},[outcome]);

 const load=useCallback(async()=>{
  try{setStatus(await proofStatus(deps));setBlocked(null);loaded.current=true}
  catch(e){
   // Before the first status, 404, 403 and 401 replace the page; later, the runs shown stay and the refusal is an alert.
   const error=failure(e);
   if(!loaded.current&&error.kind!=='refused'&&error.kind!=='offline')setBlocked(error);else setAlert(error.message);
  }
 },[deps]);
 useEffect(()=>{void load()},[load]);
 useEffect(()=>()=>{stops.current.forEach(stop=>stop());stops.current.clear()},[]);

 const record=(entry:Omit<Entry,'n'>,found:ProofRow[]=[])=>{
  const n=++runs.current;
  setEntries(list=>[...list,{n,...entry}]);
  if(found.length)setRows(list=>[...list,...found.map(r=>({...r,run:n}))]);
 };
 const act=async(label:string,work:()=>Promise<void>,manual=true)=>{
  if(manual){setBusy(label);setAlert('')}
  try{await work()}
  catch(e){const error=failure(e);if(manual)setAlert(error.message);record({label,error:`${error.code} (${error.status})`})}
  finally{if(manual)setBusy('');await load()}
 };
 const run=(step:string,values:ProofForm={},manual=true)=>act(step,async()=>{
  const result=await proofRun(deps,step,values);
  record({label:step,verdict:result.verdict,extra:result.extra},result.rows);
 },manual);
 const connect=(second:boolean)=>act(second?'Connect a second time':'Connect',async()=>assign(await proofStart(deps,second)));
 const disconnect=(grant:1|2)=>act(`Disconnect grant ${grant}`,async()=>{
  record({label:`Disconnect grant ${grant}`,extra:await proofDisconnect(deps,grant)});
 });
 const toggleRepeat=(step:string,on:boolean)=>{
  stops.current.get(step)?.();
  if(!on)return;
  setRepeating(r=>({...r,[step]:true}));
  stops.current.set(step,repeat(()=>run(step,{},false),()=>{stops.current.delete(step);setRepeating(r=>({...r,[step]:false}))}));
 };
 const submit=(step:string,values:ProofForm)=>(e:FormEvent)=>{e.preventDefault();void run(step,values)};

 if(blocked)return <section className="proof-blocked">
  <p role="status">{blocked.message}</p>
  {blocked.kind==='sign_in'&&<><p className="proof-note">Sign in on your life map with “Remember data on this trusted device” ticked, then open this page again.</p><Link to="/">Go to life map</Link></>}
 </section>;
 if(!status)return <p role="status">{alert||'Checking the proof…'}</p>;
 const disabled=busy!=='';
 const steps=status.steps.filter(s=>!OWN_FORM.has(s.id));
 return <div className="proof-panel">
  {note&&<p role="status" className="proof-outcome">{note}</p>}
  {alert&&<p role="alert" className="proof-alert">{alert}</p>}
  <Section id="proof-status" title="Status">
   <dl className="proof-facts">
    <dt>First grant</dt><dd>{yes(status.consented)}</dd>
    <dt>Second grant</dt><dd>{yes(status.second)}</dd>
    <dt>Root</dt><dd>{status.root??'None registered'}</dd>
    <dt>Items</dt><dd>{status.items.length?status.items.join(', '):'None'}</dd>
    <dt>Named items</dt><dd>{status.named.length?status.named.join(', '):'None'}</dd>
   </dl>
   <button type="button" onClick={()=>void act('Refresh status',async()=>{})} disabled={disabled}>Refresh status</button>
  </Section>
  <Section id="proof-connect" title="Connect">
   <div className="proof-buttons">
    <button type="button" onClick={()=>void connect(false)} disabled={disabled}>Connect</button>
    <button type="button" onClick={()=>void connect(true)} disabled={disabled}>Connect a second time</button>
   </div>
  </Section>
  <Section id="proof-bind" title="Register a folder">
   <form className="proof-form" onSubmit={submit('bind',{link:form.bindLink,withhold:form.withhold,scanLimit:form.scanLimit})}>
    <label>Folder link<input inputMode="url" value={form.bindLink} onChange={e=>set('bindLink',e.target.value)} autoComplete="off"/></label>
    <label>Withhold evidence<select value={form.withhold} onChange={e=>set('withhold',e.target.value)}>
     <option value="">None</option>{status.evidence.map(v=><option key={v} value={v}>{v}</option>)}
    </select></label>
    <label>Scan limit<input type="number" min="1" step="1" inputMode="numeric" value={form.scanLimit} onChange={e=>set('scanLimit',e.target.value)}/></label>
    <button type="submit" disabled={disabled}>Register folder</button>
   </form>
  </Section>
  <Section id="proof-name" title="Name an outside item">
   <form className="proof-form" onSubmit={submit('name',{link:form.nameLink,name:form.itemName})}>
    <label>Item link<input inputMode="url" value={form.nameLink} onChange={e=>set('nameLink',e.target.value)} autoComplete="off"/></label>
    <label>Item name<input value={form.itemName} onChange={e=>set('itemName',e.target.value)} list="proof-names" maxLength={60} autoComplete="off"/></label>
    <datalist id="proof-names">{NAMES.map(n=><option key={n} value={n}/>)}</datalist>
    <button type="submit" disabled={disabled}>Name item</button>
   </form>
  </Section>
  <Section id="proof-steps" title="Steps">
   <ul className="proof-steps">{steps.map(s=><li key={s.id}>
    <button type="button" onClick={()=>void run(s.id,{aside:form.aside,target:form.target,cutAfterCreate:form.cutAfterCreate,mismatch:mismatch[s.id]===true})}
     disabled={disabled} aria-describedby={'proof-step-'+s.id}>Run {s.id}</button>
    <span id={'proof-step-'+s.id}>{s.label}</span>
    {s.id==='aside'&&<label className="proof-check"><input type="checkbox" checked={form.aside} onChange={e=>set('aside',e.target.checked)}/>Set aside</label>}
    {s.id==='C6'&&<><label className="proof-inline">Target<input value={form.target} onChange={e=>set('target',e.target.value)} placeholder="root" autoComplete="off"/></label>
     <label className="proof-check"><input type="checkbox" checked={form.cutAfterCreate} onChange={e=>set('cutAfterCreate',e.target.checked)}/>Cut after create</label></>}
    {MISMATCH.has(s.id)&&<label className="proof-check"><input type="checkbox" checked={mismatch[s.id]===true} onChange={e=>{const on=e.target.checked;setMismatch(m=>({...m,[s.id]:on}))}}/>Mismatch {s.id}</label>}
    {REPEATS.has(s.id)&&<label className="proof-check"><input type="checkbox" checked={repeating[s.id]===true} onChange={e=>toggleRepeat(s.id,e.target.checked)}/>Repeat {s.id} every 30 s</label>}
   </li>)}</ul>
   <p className="proof-note">A repeat runs at once, then every 30 seconds, and stops by itself after 10 minutes.</p>
  </Section>
  <Section id="proof-disconnect" title="Disconnect">
   <div className="proof-buttons">
    <button type="button" onClick={()=>void disconnect(1)} disabled={disabled}>Disconnect first grant</button>
    <button type="button" onClick={()=>void disconnect(2)} disabled={disabled}>Disconnect second grant</button>
   </div>
  </Section>
  <Section id="proof-peaks" title="Peaks">
   <dl className="proof-facts">
    <dt>Account Sheets calls a minute</dt><dd>{status.peaks.accountSheetsPerMinute}</dd>
    <dt>Account calls a minute</dt><dd>{status.peaks.accountCallsPerMinute}</dd>
   </dl>
  </Section>
  <Section id="proof-results" title="Results">
   {busy&&<p role="status">Running {busy}…</p>}
   {entries.length===0?<p className="proof-note">No runs yet.</p>:<ol className="proof-runs">{entries.map(e=><li key={e.n} aria-label={`Run ${e.n}: ${e.label}`}>
    <h3>Run {e.n} · {e.label}{e.verdict?` · ${e.verdict}`:''}</h3>
    {e.error&&<p className="proof-alert">Refused: {e.error}</p>}
    {e.extra&&Object.keys(e.extra).length>0&&<pre aria-label={`Run ${e.n} details`}>{JSON.stringify(e.extra,null,2)}</pre>}
   </li>)}</ol>}
   {rows.length>0&&<div className="proof-table"><table aria-label="Rows">
    <thead><tr><th scope="col">run</th>{COLUMNS.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={i}><td>{r.run}</td>{COLUMNS.map(c=><td key={c}>{cell(r[c])}</td>)}</tr>)}</tbody>
   </table></div>}
  </Section>
 </div>;
}
