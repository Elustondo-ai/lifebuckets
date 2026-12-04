import {parseTracker,type TrackerData} from './model';

/** The last tracker answer per account, kept only on a device marked trusted, for read-only offline viewing. */
export const CACHE_PREFIX='lifebuckets.tracker-cache.v1.';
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
/** Removes every saved tracker, for every account. */
export function clearTrackers(storage:Store):void{
 const keys:string[]=[];
 for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(CACHE_PREFIX))keys.push(key)}
 keys.forEach(key=>storage.removeItem(key));
}
