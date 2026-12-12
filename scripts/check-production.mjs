import {loadEnv} from 'vite';
// Two approved hosted targets (S007-AC03, AC04): production by default, dev with --target dev. Each reads its own env file.
const TARGETS={prod:{mode:'hosted',project:'lifebuckets-bd43d'},dev:{mode:'hosted-dev',project:'lifebuckets-dev'}};
const flag=process.argv.indexOf('--target');
const name=flag<0?'prod':process.argv[flag+1];
if(!Object.prototype.hasOwnProperty.call(TARGETS,name))throw Error('Unknown target; use --target dev, or omit it for production.');
const target=TARGETS[name];
const env={...loadEnv(target.mode,process.cwd(),'VITE_'),...process.env};
if(env.VITE_APP_ENV!=='production'||env.VITE_FIREBASE_PROJECT_ID!==target.project)throw Error('Explicit LifeBuckets '+name+' configuration is required.');
for(const key of ['VITE_FIREBASE_API_KEY','VITE_FIREBASE_APP_ID','VITE_FIREBASE_AUTH_DOMAIN'])if(!env[key]?.trim())throw Error('Missing '+key);
if(![target.project+'.firebaseapp.com',target.project+'.web.app'].includes(env.VITE_FIREBASE_AUTH_DOMAIN))throw Error('Unapproved '+name+' auth domain');
if(!['email','google'].includes(env.VITE_SIGN_IN_METHOD))throw Error('Select the approved '+name+' sign-in method');
const domainKey=env.VITE_CHATKIT_DOMAIN_KEY?.trim();
if(!domainKey||domainKey==='domain_pk_localhost_dev'||!/^domain_pk_[A-Za-z0-9_-]+$/.test(domainKey))throw Error('Register the '+name+' ChatKit domain key before building.');
for(const [key,value] of Object.entries(env)){
 if(key.startsWith('VITE_')&&/CHATKIT.*(URL|ENDPOINT)|API.*(URL|ENDPOINT)/.test(key)&&value)throw Error('Hosted chat must use the same-origin /api/chatkit endpoint.');
}
// SPRINT-012 (05's pages 24 and 30): the OAuth client and its secret, the KMS key, refresh and access tokens stay on the
// server, and there is no Picker. The browser reaches Drive only through the same-origin /api/drive routes.
const SERVER_ONLY=/OAUTH|CLIENT_SECRET|KMS|REFRESH|ACCESS_TOKEN|PICKER|GOOGLE_API_KEY|DRIVE|GOOGLE_CLIENT/;
for(const [key,value] of Object.entries(env)){
 if(key.startsWith('VITE_')&&value&&SERVER_ONLY.test(key))throw Error('Google Drive settings stay on the server; remove '+key+' from the '+name+' build.');
}
console.log('Hosted '+name+' target and ChatKit configuration verified: '+target.project);
