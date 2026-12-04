import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {readFile} from 'node:fs/promises';
import {seed,assertLocal,resetTracker,PASSWORD} from '../scripts/fixtures/seed.mjs';
const mode=process.argv[2];assertLocal();
const children=new Set();
async function run(args){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{stdio:'inherit'});children.add(p);p.on('exit',c=>{children.delete(p);c===0?resolve():reject(Error('Check failed: '+args.join(' ')))});p.on('error',reject)})}
async function free(port){await new Promise((resolve,reject)=>{const s=createServer();s.once('error',()=>reject(Error('Port '+port+' is in use; refusing to reuse unknown services.')));s.listen(port,'127.0.0.1',()=>s.close(resolve))})}
async function ready(url,name){for(let i=0;i<150;i++){try{if((await fetch(url)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error(name+' failed to start')}
/** The Python server with the simulated provider, the simulated tracker and the emulators' Auth and link database. */
function chatServer(){
 const env={...process.env,CHATKIT_FIREBASE_PROJECT:'demo-lifebuckets',CHATKIT_PROVIDER:'simulated',CHATKIT_MODEL:'',
  LIFEBUCKETS_TRACKER:'simulated',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'};
 for(const key of ['CHATKIT_ENV','K_SERVICE','CHATKIT_OWNER_UID','OPENAI_API_KEY','GOOGLE_APPLICATION_CREDENTIALS','LIFEBUCKETS_TRACKER_SHARE_WITH'])delete env[key];
 return spawn('server/.venv/bin/python',['-m','uvicorn','server.app:app','--host','127.0.0.1','--port','8001','--no-access-log'],{stdio:'inherit',env});
}
/** firebase-tools loads no rules once firebase.json lists two databases, so load each database's own rules. */
async function loadRules(){
 for(const [database,file] of [['(default)','firestore.rules'],['lifebuckets-links','firestore.links.rules']]){
  const body=JSON.stringify({rules:{files:[{name:file,content:await readFile(file,'utf8')}]}});
  const response=await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-lifebuckets/databases/'+database+':securityRules',{method:'PUT',body,headers:{'Content-Type':'application/json'}});
  if(!response.ok)throw Error('The emulator refused the '+database+' rules');
 }
}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{for(const p of children)p.kill(sig);process.exit(130)});
try{
 if(mode==='rules'){await run(['--test','tests/rules/ownership.test.mjs'])}
 else{
 await free(8001);
 await loadRules();
 await seed();
 const chat=chatServer();children.add(chat);
 chat.on('exit',()=>children.delete(chat));
 await ready('http://127.0.0.1:8001/api/chatkit/health','Chat and tracker server');
 await resetTracker();
 const server=spawn(process.execPath,['e2e/serve.mjs'],{stdio:'inherit'});children.add(server);
 await ready('http://127.0.0.1:4173','Review server');
 if(mode==='review'){console.log('Synthetic login: owner@example.test / '+PASSWORD+' (tracker linked); fresh@example.test links one.');await new Promise((resolve,reject)=>server.on('exit',()=>reject(Error('Server stopped'))))}
 else await run(['node_modules/@playwright/test/cli.js','test',...process.argv.slice(3)]);
 }
}catch(e){console.error(e);process.exitCode=1}finally{for(const p of children)p.kill()}
