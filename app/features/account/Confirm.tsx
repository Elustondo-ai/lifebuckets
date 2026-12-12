import {useEffect,useId,useRef,type ReactNode} from 'react';
import './account.css';

/** A consequential operation's confirmation (GUI page 33): a modal dialog that names what happens, with focus on
 *  Cancel, so Enter never confirms by accident. Esc and Cancel change nothing. */
export default function Confirm({title,children,confirm,cancel='Cancel',onCancel,busy=false,danger=false}:{
 title:string;children?:ReactNode;confirm?:{label:string;busyLabel?:string;onClick:()=>void;disabled?:boolean};cancel?:string;
 onCancel:()=>void;busy?:boolean;danger?:boolean;
}){
 const id=useId(),cancelRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{cancelRef.current?.focus()},[]);
 return <div className="account-backdrop" onKeyDown={e=>{if(e.key==='Escape'&&!busy)onCancel()}}>
  <div className="account-dialog" role="dialog" aria-modal="true" aria-labelledby={id}>
   <h2 id={id}>{title}</h2>
   {children}
   <div className="dialog-buttons">
    {confirm&&<button type="button" className={danger?'danger':'dark'} aria-disabled={busy||confirm.disabled||undefined}
     onClick={()=>{if(!busy&&!confirm.disabled)confirm.onClick()}}>{busy&&confirm.busyLabel?confirm.busyLabel:confirm.label}</button>}
    <button ref={cancelRef} type="button" className="outline" aria-disabled={busy||undefined} onClick={()=>{if(!busy)onCancel()}}>{cancel}</button>
   </div>
  </div>
 </div>;
}
