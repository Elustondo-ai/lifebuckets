import {useEffect,useState} from 'react';
import type {Folder} from '../../data/drive';
import './account.css';

/** The server's folder browser (GUI page 28): My Drive's folders by name, one level at a time, never files or shared
 *  drives. The path is kept here. "Choose this folder" picks the folder shown; Cancel changes nothing. */
export default function FolderBrowser({list,onChoose,onCancel}:{
 list:(parent?:string)=>Promise<{parent:Folder|null;folders:Folder[]}>;onChoose:(folder:Folder,path:Folder[])=>void;onCancel:()=>void;
}){
 const [path,setPath]=useState<Folder[]>([]),[folders,setFolders]=useState<Folder[]|null>(null),[error,setError]=useState('');
 const here=path[path.length-1];
 useEffect(()=>{
  let live=true;setFolders(null);setError('');
  list(here?.id).then(a=>{if(live)setFolders(a.folders)},e=>{if(live)setError(e instanceof Error?e.message:'Google Drive could not be reached. Try again.')});
  return()=>{live=false};
 },[here?.id]);
 return <section className="folder-browser" aria-labelledby="folder-browser-title">
  <h2 id="folder-browser-title">Choose your LifeBuckets folder</h2>
  <nav aria-label="Folder path" className="folder-path">
   <button type="button" className="link-button" onClick={()=>setPath([])}>My Drive</button>
   {path.map((f,i)=><span key={f.id}> › <button type="button" className="link-button" onClick={()=>setPath(path.slice(0,i+1))}>{f.name}</button></span>)}
  </nav>
  {error?<p className="account-error" role="alert">{error}</p>:folders===null?<p role="status">Loading folders…</p>:
   folders.length===0?<p className="note">No folders here.</p>:
   <ul className="folder-list" aria-label="Folders">{folders.map(f=><li key={f.id}><button type="button" className="folder-row" onClick={()=>setPath([...path,f])}>
    <span>{f.name}</span><span aria-hidden="true">›</span></button></li>)}</ul>}
  <div className="dialog-buttons">
   <button type="button" className="dark" aria-disabled={!here||undefined} onClick={()=>{if(here)onChoose(here,path)}}>Choose this folder</button>
   <button type="button" className="outline" onClick={onCancel}>Cancel</button>
  </div>
 </section>;
}
