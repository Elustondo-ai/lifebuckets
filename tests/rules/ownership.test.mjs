import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, initializeFirestore, connectFirestoreEmulator, terminate } from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from 'firebase-admin/app';
import { getFirestore as adminFirestore } from 'firebase-admin/firestore';
let env;
before(async()=>{
 if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Local emulator required');
 env=await initializeTestEnvironment({projectId:'demo-lifebuckets',firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore.rules','utf8')}});
 await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await setDoc(doc(db,'users/a'),{openDay:'2026-09-09'});await setDoc(doc(db,'luckets/a'),{ownerId:'a'});await setDoc(doc(db,'luckets/b'),{ownerId:'b'})});
});
after(async()=>env?.cleanup());
test('owner reads its profile and filtered hierarchy',async()=>{const db=env.authenticatedContext('a').firestore();await assertSucceeds(getDoc(doc(db,'users/a')));await assertSucceeds(getDocs(query(collection(db,'luckets'),where('ownerId','==','a'))));await assertFails(getDocs(collection(db,'luckets')))});
test('cross-owner and unauthenticated reads fail',async()=>{for(const ctx of [env.authenticatedContext('b'),env.unauthenticatedContext()]){await assertFails(getDoc(doc(ctx.firestore(),'users/a')));await assertFails(getDoc(doc(ctx.firestore(),'luckets/a')))}});
test('all business-data writes denied even to the owner',async()=>{for(const ctx of [env.authenticatedContext('a'),env.authenticatedContext('b'),env.unauthenticatedContext()]){const db=ctx.firestore();for(const path of ['users/a','luckets/a','unexpected/x']){await assertFails(setDoc(doc(db,path),{ownerId:'a'}));await assertFails(updateDoc(doc(db,path),{status:'green'}));await assertFails(deleteDoc(doc(db,path)))}}});
// Tracker links live in their own database, read and written only by the server. firebase-tools does not load
// rules for a second database into the emulator, so this test loads firestore.links.rules for that database itself.
// A browser, signed in or not, reaches it through the client SDK like this and must be refused.
async function loadDatabaseRules(database,file){
 const body=JSON.stringify({rules:{files:[{name:file,content:await readFile(file,'utf8')}]}});
 const response=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-lifebuckets/databases/'+database+':securityRules',{method:'PUT',body,headers:{'Content-Type':'application/json'}});
 if(!response.ok)throw Error('The emulator refused the '+database+' rules');
}
// SPRINT-012 keeps members, their grants and their close records in the same database, read and written only by
// the server: none of them may reach a browser, its own member record included. SPRINT-013 phase 1 adds the proof's
// registered roots, its drive.file grants and its names-to-IDs map, which stay on the server too.
const LINK_DOCS={'links/a':{sheetId:'sim-owner-tracker-sheet'},'sheets/sim-owner-tracker-sheet':{uid:'a'},
 'members/a':{state:'linked',regId:'reg-a'},'former_links/a':{sheetId:'old'},'allowlist/a@example.test':{addedAt:1},
 'close_challenges/a':{hash:'x'},'close_records/r':{regId:'reg-a',state:'done'},'audit/e':{regId:'reg-a',kind:'drive.copy'},
 'credentials/c':{ciphertext:'x'},'oauth_states/s':{uid:'a'},
 'proof_roots/f':{uid:'a',regId:'reg-a',aside:false},'proof_credentials/p':{ciphertext:'x',kind:'google-proof'},
 'proof_items/i':{uid:'a',known:{},named:{}}};
test('browsers cannot read or write the tracker link database',async()=>{
 await loadDatabaseRules('lifebuckets-links','firestore.links.rules');
 const admin=initializeAdmin({projectId:'demo-lifebuckets'},'links-admin');
 try{
  const server=adminFirestore(admin,'lifebuckets-links');
  for(const [path,data] of Object.entries(LINK_DOCS))await server.doc(path).set(data);
  const accounts=[{sub:'a',email:'a@example.test',email_verified:true,firebase:{sign_in_provider:'google.com'}},{sub:'b',email:'b@example.test',email_verified:true},null];
  for(const [index,token] of accounts.entries()){
   const app=initializeApp({projectId:'demo-lifebuckets',apiKey:'demo-key'},'links-browser-'+index);
   const db=initializeFirestore(app,{},'lifebuckets-links');
   connectFirestoreEmulator(db,'127.0.0.1',8080,token?{mockUserToken:token}:{});
   try{
    for(const path of [...Object.keys(LINK_DOCS),'links/b','members/b']){
     await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{uid:'b'}));await assertFails(deleteDoc(doc(db,path)));
    }
    for(const name of new Set(Object.keys(LINK_DOCS).map(path=>path.split('/')[0])))await assertFails(getDocs(collection(db,name)));
   }finally{await terminate(db);await deleteApp(app)}
  }
  for(const [path,data] of Object.entries(LINK_DOCS))assert.deepEqual((await server.doc(path).get()).data(),data);
 }finally{await deleteAdmin(admin)}
});
