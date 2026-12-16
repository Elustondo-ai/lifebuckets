import { readFile } from 'node:fs/promises';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Synthetic accounts only. `unverified` keeps an unverified email for the email_unverified check.
export const ACCOUNTS=['owner','other','fresh','unverified','matrix'];
export const LINKED=['owner','other','matrix'];
// Display names for the avatar initial: `other` shows Z from this name, the rest fall back to their email.
export const DISPLAY_NAMES={other:'Zoë Example'};
export const PASSWORD='password';
export const TAXONOMY='docs/08-low-level-design/taxonomy.json';
export const TRACKER='http://127.0.0.1:8001/api/tracker/simulated';
// SPRINT-012: the simulated Google's Drive, consent and the links database's membership collections.
export const DRIVE='http://127.0.0.1:8001/api/drive/simulated';
// Accounts on the Drive allowlist besides the linked ones: `fresh` may connect a folder; `other` is linked but the
// allowlist entry it gets from migration is what lets it connect, as for every migrated member.
export const INVITED=['fresh'];
export const CANARY_ROW='Canary-Row-7f3a';
export const CANARY_TOKEN='ya29.LIFEBUCKETS-CANARY-TOKEN';
export const HEADER=['Item ID','Category','Bucket','Sub-bucket','Status','Action Status - Day','Description','Friction',
  'Current Focus','Effort Points','Main Link','Action Status - Week','Action Status - Month'];
export const sheetId=name=>`sim-${name}-tracker-sheet`;
export const sheetLink=name=>`https://docs.google.com/spreadsheets/d/${sheetId(name)}/edit#gid=0`;

export function assertLocal(env=process.env) {
  if(env.GCLOUD_PROJECT !== 'demo-lifebuckets' ||
     env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' ||
     env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw Error('Fixture provisioning requires demo-lifebuckets and exact loopback emulators.');
  }
}
/** A Daily tab built from the taxonomy: categories, their buckets, two sub-buckets, a blank row and one unknown value. */
export async function trackerTabs() {
  const taxonomy=JSON.parse(await readFile(TAXONOMY,'utf8'));
  const row=(item,category,bucket='',sub='',status=null,day=null,focus='')=>
    [item,category,bucket,sub,status,day,'Description is not read','',focus,1,'',null,null];
  const daily=[[...HEADER]];
  let index=0;
  for(const category of taxonomy.categories) {
    daily.push(row(category.code,category.name));
    for(const lucket of category.luckets) {
      const status=lucket.code==='B9'?'maybe':[2,1,0,-1,-2,null][index%6];
      const focus=lucket.code==='C8'?'Sample context: space for a longer reflection, without hiding the code or the two indicators.':
        lucket.code==='A1'?'Read before bed':'';
      daily.push(row(lucket.code,category.name,lucket.name,'',status,[1,null,-1,2,0,-2][index++%6],focus));
      if(lucket.code==='A1')daily.push(row('A1a',category.name,lucket.name,'Morning pages',-1),row('A1b',category.name,lucket.name,CANARY_ROW,0));
    }
    if(category.code==='D')daily.push([]);
  }
  return {Daily:daily,LifeBuckets:[['Open day']]};
}
async function post(body) {
  const response=await fetch(TRACKER,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error('The simulated tracker refused a fixture: '+response.status);
  return response.json();
}
/** Restores the simulated Google: every synthetic sheet, with the taxonomy tracker for the linked accounts. */
export async function resetTracker() {
  await post({reset:true});
  const tabs=await trackerTabs();
  for(const name of ['owner','other'])await post({sheet:sheetId(name),tabs});
}
export const setTabs=(name,tabs)=>post({sheet:sheetId(name),tabs});
export const setOwner=(name,owner)=>post({sheet:sheetId(name),owner});
export const setFailure=fail=>post({fail});
export async function report() {
  const response=await fetch(TRACKER);
  if(!response.ok)throw Error('The simulated tracker is unavailable');
  return response.json();
}
async function drive(body) {
  const response=await fetch(DRIVE,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error('The simulated Drive refused a fixture: '+response.status);
  return response.json();
}
async function serverUp() {
  try {return (await fetch('http://127.0.0.1:8001/api/chatkit/health',{signal:AbortSignal.timeout(1000)})).ok} catch {return false}
}
/** Links owner, other and matrix to their own sheets in the emulator's lifebuckets-links database, and nobody else.
 *  With the server running (every spec's beforeEach), it also empties the simulated Drive and the membership
 *  collections, then makes each linked account a member: by default one that took the folder step, so its tracker
 *  stays where it is as D3's exception and Close day copies into its History folder; with `{folder:false}`, one
 *  linked before folders, whose next close asks for a folder. `members` names which linked accounts become members;
 *  the others keep their link with no membership, so they can register into local mode. `fresh` is on the allowlist
 *  and has no membership. */
export async function resetLinks({folder=true,members=LINKED}={}) {
  assertLocal();
  const up=await serverUp();
  if(up)await drive({reset:true});
  const app=initializeApp({projectId:'demo-lifebuckets'},'links-'+Math.random().toString(36).slice(2));
  try {
    const db=getFirestore(app,'lifebuckets-links');
    for(const collection of ['links','sheets']) {
      const old=await db.collection(collection).get();
      await Promise.all(old.docs.map(doc=>doc.ref.delete()));
    }
    for(const name of LINKED) {
      await db.doc('links/'+name).set({sheetId:sheetId(name),email:name+'@example.test',linkedAt:'2026-12-01T00:00:00Z'});
      await db.doc('sheets/'+sheetId(name)).set({uid:name});
    }
  } finally {await deleteApp(app)}
  if(!up)return;
  await drive({allowlist:INVITED.map(name=>name+'@example.test')});
  if(members.length)await drive({members:members.map(name=>({uid:name,email:name+'@example.test',sheet:sheetId(name),folder}))});
}
/** Makes an account a member linked before folders whose link is gone, so its tracker read answers not_linked and
 *  the page offers Link your tracker: the one path left for pasting a sheet's link (05's page 26, D3). */
export async function migratedWithoutLink(name) {
  await drive({members:[{uid:name,email:name+'@example.test',sheet:sheetId(name),folder:false}]});
  const app=initializeApp({projectId:'demo-lifebuckets'},'unlink-'+Math.random().toString(36).slice(2));
  try {
    const db=getFirestore(app,'lifebuckets-links');
    await db.doc('links/'+name).delete();await db.doc('sheets/'+sheetId(name)).delete();
  } finally {await deleteApp(app)}
}
/** Sets the simulated Drive's failures: `invalid_grant`, `revoke_refused`, `create_refused`, `copy_refused` or
 *  `copy_differs`; an empty list clears them. `driveReport()` reads its files and calls and changes nothing. */
export const setDriveFailure=fail=>drive({fail});
export const allowlist=emails=>drive({allowlist:emails});
/** Makes a folder in a synthetic account's simulated My Drive and returns its ID, for the folder browser. */
export const addFolder=async(name,folder,parent)=>(await drive({folders:[{email:name+'@example.test',name:folder,...(parent?{parent}:{})}]})).folders[0];
/** SPRINT-013's Connect for the running server, until the next reset: share a folder, paste its link, approve drive.file. */
export const useSharedFolders=()=>drive({flow:'constrained'});
/** What the person does by hand in Google Drive: shares a folder with LifeBuckets as `writer` or `reader`, or stops (null). */
export const shareFolder=(id,role='writer')=>drive({share:id,role});
export const folderLink=id=>'https://drive.google.com/drive/folders/'+id+'?usp=sharing';
/** Puts a tracker-shaped Sheet, made from the starter, in that folder, and returns its ID. */
export const addTracker=async(name,title,parent)=>(await drive({trackers:[{email:name+'@example.test',name:title,parent}]})).trackers[0];
export async function driveReport() {
  const response=await fetch(DRIVE);
  if(!response.ok)throw Error('The simulated Drive is unavailable');
  return response.json();
}
/** A document of the emulator's lifebuckets-links database, such as `members/fresh`, or null. Read-only. */
export async function linksDoc(path) {
  assertLocal();
  const app=initializeApp({projectId:'demo-lifebuckets'},'read-'+Math.random().toString(36).slice(2));
  try {
    const snapshot=await getFirestore(app,'lifebuckets-links').doc(path).get();
    return snapshot.exists?snapshot.data():null;
  } finally {await deleteApp(app)}
}
export const member=uid=>linksDoc('members/'+uid);
export async function seed() {
  assertLocal();
  // The taxonomy file moved to docs/08-low-level-design/; reading it here fails early if it moves again.
  const taxonomy=JSON.parse(await readFile(TAXONOMY,'utf8'));
  if(taxonomy.categories.length!==7||taxonomy.categories.flatMap(c=>c.luckets).length!==49)throw Error('Unexpected taxonomy');
  const app=initializeApp({projectId:'demo-lifebuckets'},'fixtures');
  const auth=getAuth(app);
  try {
    for(const uid of ACCOUNTS) {
      const name=DISPLAY_NAMES[uid];
      const profile={email:uid+'@example.test',password:PASSWORD,emailVerified:uid!=='unverified',...(name?{displayName:name}:{})};
      try {await auth.getUser(uid);await auth.updateUser(uid,{...profile,displayName:name??null})} catch {await auth.createUser({uid,...profile})}
    }
    await resetLinks();
    console.log('Fixtures verified: '+ACCOUNTS.length+' synthetic accounts; '+LINKED.join(', ')+' linked to their simulated trackers.');
  } finally {await deleteApp(app)}
}
if(process.argv[1]?.endsWith('/seed.mjs'))seed().catch(e=>{console.error(e.message);process.exitCode=1});
