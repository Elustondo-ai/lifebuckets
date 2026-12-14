import {useEffect,useState} from 'react';
import {Link} from 'react-router';
import ProofPanel from '../features/proof/ProofPanel';
import {takeOutcome,type ProofDeps} from '../data/proof';
import '../features/proof/proof.css';

/** `/proof`, SPRINT-013 phase 1's hidden experiment page: no menu links here. It uses the existing Firebase sign-in
 *  through client.ts and reads `?proof=`, where the static consent callback sends the browser, once. */
export const meta=()=>[{title:'LifeBuckets · Drive proof'},{name:'robots',content:'noindex'}];
export default function Proof(){
 const [deps,setDeps]=useState<ProofDeps|null>(null),[outcome,setOutcome]=useState<string|null>(null),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  // Read and cleared once; a second effect run (React's development check) finds nothing and keeps the first.
  const taken=takeOutcome(window);if(taken)setOutcome(taken);
  import('../data/client').then(async c=>{await c.boot();if(active)setDeps({token:c.idToken,fetch:(path,init)=>fetch(path,init)})})
   .catch(()=>{if(active)setError('Unable to open your session. Return to your life map and sign in.')});
  return()=>{active=false};
 },[]);
 return <main className="proof">
  <header className="proof-header"><Link to="/">LifeBuckets</Link><h1>Drive proof</h1></header>
  {deps?<ProofPanel deps={deps} outcome={outcome} assign={url=>window.location.assign(url)}/>:<p role="status">{error||'Opening the proof…'}</p>}
 </main>;
}
