import {parseTracker,type TrackerData} from './model';
import {parseSaved,type SavedQueue} from './queue';

/** The last tracker answer per account and its queue of unsaved changes, kept only on a device marked trusted, so the
 *  map opens offline and no change is lost to a closed tab or a restart (UI model page 05). */
export const CACHE_PREFIX='lifebuckets.tracker-cache.v1.';
export const QUEUE_PREFIX='lifebuckets.queue.v1.';
export interface CachedTracker {savedAt:string;data:TrackerData}
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'|'key'|'length'>;

export function saveTracker(storage:Store,uid:string,data:TrackerData,now=new Date()):void{
 if(!uid)throw Error('An account is required');
 storage.setItem(CACHE_PREFIX+uid,JSON.stringify({savedAt:now.toISOString(),data}));
}
/** The saved copy for this account, or null when there is none or it cannot be trusted. */
export function loadTracker(storage:Store,uid:string):CachedTracker|null{
 try{
  const raw=storage.getItem(CACHE_PREFIX+uid);
  if(!raw)return null;
  const value=JSON.parse(raw);
  if(typeof value?.savedAt!=='string'||!Number.isFinite(Date.parse(value.savedAt)))return null;
  return {savedAt:value.savedAt,data:parseTracker(value.data)};
 }catch{return null}
}
/** Saves this account's queue after every change; an empty queue with nothing refused removes the key. */
export function saveQueue(storage:Store,uid:string,queue:SavedQueue):void{
 if(!uid)throw Error('An account is required');
 if(!queue.entries.length&&!queue.notSaved.length)storage.removeItem(QUEUE_PREFIX+uid);
 else storage.setItem(QUEUE_PREFIX+uid,JSON.stringify(queue));
}
/** This account's saved queue, or null when there is none or it cannot be trusted. */
export function loadQueue(storage:Store,uid:string):SavedQueue|null{
 try{
  const raw=storage.getItem(QUEUE_PREFIX+uid);
  return raw?parseSaved(JSON.parse(raw)):null;
 }catch{return null}
}
/** Removes every saved tracker and queue, for every account. */
export function clearTrackers(storage:Store):void{
 const keys:string[]=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(key?.startsWith(CACHE_PREFIX)||key?.startsWith(QUEUE_PREFIX))keys.push(key);
 }
 keys.forEach(key=>storage.removeItem(key));
}
