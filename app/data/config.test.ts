import {it,expect} from 'vitest';
import {readConfig} from './config';
const production={MODE:'hosted',VITE_APP_ENV:'production',VITE_FIREBASE_PROJECT_ID:'lifebuckets-bd43d',VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-bd43d.firebaseapp.com',VITE_FIREBASE_API_KEY:'public-test-config',VITE_FIREBASE_APP_ID:'test-app',VITE_SIGN_IN_METHOD:'google'};
it('keeps default tests and local builds on the demo emulator',()=>{expect(readConfig({})).toMatchObject({hosted:false,signIn:'email',firebase:{projectId:'demo-lifebuckets'}})});
it('requires explicit complete configuration for hosted builds',()=>{expect(()=>readConfig({MODE:'hosted'})).toThrow();expect(()=>readConfig({...production,VITE_FIREBASE_API_KEY:''})).toThrow()});
it('rejects another project or auth domain',()=>{expect(()=>readConfig({...production,VITE_FIREBASE_PROJECT_ID:'other'})).toThrow();expect(()=>readConfig({...production,VITE_FIREBASE_AUTH_DOMAIN:'localhost'})).toThrow()});
it('selects the approved production project without emulator mode',()=>{expect(readConfig(production)).toMatchObject({hosted:true,signIn:'google',firebase:{projectId:'lifebuckets-bd43d'}})});
const dev={...production,MODE:'hosted-dev',VITE_FIREBASE_PROJECT_ID:'lifebuckets-dev',VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-dev.web.app'};
it('selects the approved dev project in a dev build',()=>{expect(readConfig(dev)).toMatchObject({hosted:true,signIn:'google',firebase:{projectId:'lifebuckets-dev',authDomain:'lifebuckets-dev.web.app'}})});
it('requires explicit complete configuration for dev builds',()=>{expect(()=>readConfig({MODE:'hosted-dev'})).toThrow();expect(()=>readConfig({...dev,VITE_FIREBASE_APP_ID:''})).toThrow()});
it('keeps dev and production builds apart',()=>{
 expect(()=>readConfig({...dev,VITE_FIREBASE_PROJECT_ID:'lifebuckets-bd43d',VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-bd43d.web.app'})).toThrow('only for lifebuckets-dev');
 expect(()=>readConfig({...production,VITE_FIREBASE_PROJECT_ID:'lifebuckets-dev',VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-dev.web.app'})).toThrow('only for lifebuckets-bd43d');
});
it('refuses one project with the other project\'s sign-in domain',()=>{
 expect(()=>readConfig({...dev,VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-bd43d.web.app'})).toThrow('Unapproved auth domain');
 expect(()=>readConfig({...production,VITE_FIREBASE_AUTH_DOMAIN:'lifebuckets-dev.firebaseapp.com'})).toThrow('Unapproved auth domain');
});
it('refuses inherited object names as projects or build modes',()=>{
 expect(()=>readConfig({...production,MODE:'constructor',VITE_FIREBASE_PROJECT_ID:'toString'})).toThrow('Unapproved production project');
});
