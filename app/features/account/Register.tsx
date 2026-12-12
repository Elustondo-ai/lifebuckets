import {useId,type ReactNode} from 'react';
import './account.css';

/** Register and Log in (GUI page 26). Both sign in with Google first; only Register creates an account, and a Google
 *  sign-in alone never does. `children` holds the email fields of a local review build. */
export function RegisterChoice({onChoose,busy=null,offline=false,message,children}:{
 onChoose:(intent:'register'|'login')=>void;busy?:'register'|'login'|null;offline?:boolean;message?:string;children?:ReactNode;
}){
 const noteId=useId(),off=offline||!!busy;
 return <section className="register" aria-labelledby={noteId+'-title'}>
  <h1 id={noteId+'-title'}>LifeBuckets</h1>
  <p className="register-line">Plan your day across your whole life.</p>
  {children}
  <button type="button" className="dark wide" aria-label="Register with your Google account" aria-describedby={noteId} aria-disabled={off||undefined}
   onClick={()=>{if(!off)onChoose('register')}}>{busy==='register'?'Registering…':'Register'}</button>
  <button type="button" className="outline wide" aria-label="Log in with your Google account" aria-describedby={noteId} aria-disabled={off||undefined}
   onClick={()=>{if(!off)onChoose('login')}}>{busy==='login'?'Logging in…':'Log in'}</button>
  <p className="note" id={noteId}>Both use your Google account. Signing in with Google alone doesn't create a LifeBuckets account.</p>
  {offline&&<p role="status">Connect to the internet to register or log in.</p>}
  {message&&<p className="account-error" role="alert">{message}</p>}
 </section>;
}
/** Log in found no account (`no-account`): Register, another Google account, or Cancel. A former linked user the
 *  migration skipped is told their Sheet is untouched (`formerLink`). */
export function NoAccount({account,formerLink,busy,message,onRegister,onOther,onCancel}:{
 account:string;formerLink:boolean;busy:boolean;message?:string;onRegister:()=>void;onOther:()=>void;onCancel:()=>void;
}){
 return <section className="register" aria-label="No LifeBuckets account">
  <h1>LifeBuckets</h1>
  <p><strong>There's no LifeBuckets account for this Google account.</strong> You're signed in with Google{account?' as '+account:''}, but you haven't registered with LifeBuckets.</p>
  {formerLink&&<p>Your tracker in Google Sheets is untouched; LifeBuckets no longer opens it.</p>}
  <button type="button" className="dark wide" aria-disabled={busy||undefined} onClick={()=>{if(!busy)onRegister()}}>{busy?'Registering…':'Register'}</button>
  <button type="button" className="outline wide" onClick={onOther}>Use another Google account</button>
  <button type="button" className="plain-button" onClick={onCancel}>Cancel</button>
  {message&&<p className="account-error" role="alert">{message}</p>}
 </section>;
}
/** The one-time line after Register found an account (`already-registered`). */
export const ALREADY_REGISTERED="You already have an account, so you're logged in. Nothing changed.";
/** What the page says when the registration ended or a tracker is too new (GUI page 26's states). */
export const REGISTRATION_TEXT:Record<string,string>={
 not_registered:'This account was closed.',
 membership_changed:'This account changed on another device, so this tab signed out.',
 tracker_too_new:'Your tracker was saved by a newer version of LifeBuckets. Reload to get it.',
 sign_in_failed:"Google sign-in didn't finish. Nothing changed.",
 unreachable:"We couldn't reach LifeBuckets. Nothing changed. Try again."};
