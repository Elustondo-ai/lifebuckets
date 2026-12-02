import { readFile } from 'node:fs/promises';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Synthetic accounts only. `unverified` keeps an unverified email for the email_unverified check.
export const ACCOUNTS=['owner','other','fresh','unverified','matrix'];
export const LINKED=['owner','other','matrix'];
// Display names for the avatar initial: `other` shows Z from this name, the rest fall back to their email.
export const DISPLAY_NAMES={other:'Zoë Example'};
export const PASSWORD='review-only-123';
export const TAXONOMY='docs/08-low-level-design/taxonomy.json';
export const TRACKER='http://127.0.0.1:8001/api/tracker/simulated';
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
/** Links owner, other and matrix to their own sheets in the emulator's lifebuckets-links database, and nobody else. */
export async function resetLinks() {
  assertLocal();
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
}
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
