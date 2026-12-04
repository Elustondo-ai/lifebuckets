import type {FirebaseOptions} from 'firebase/app';
export interface AppConfig {hosted:boolean;signIn:'email'|'google';firebase:FirebaseOptions}
/** The two approved hosted projects, each with only its own sign-in domains (S007-AC03). */
export const APPROVED_PROJECTS:Record<string,string[]>={
 'lifebuckets-bd43d':['lifebuckets-bd43d.firebaseapp.com','lifebuckets-bd43d.web.app'],
 'lifebuckets-dev':['lifebuckets-dev.firebaseapp.com','lifebuckets-dev.web.app'],
};
/** Each hosted build mode is tied to one project, so a dev build refuses production settings and the reverse (S007-AC04). */
export const BUILD_TARGETS:Record<string,string>={hosted:'lifebuckets-bd43d','hosted-dev':'lifebuckets-dev'};
const own=(record:object,key:unknown)=>typeof key==='string'&&Object.prototype.hasOwnProperty.call(record,key);
export function readConfig(env:Record<string,unknown>):AppConfig {
 const mode=env.VITE_APP_ENV;
 if(mode!==undefined&&mode!==''&&mode!=='emulator'&&mode!=='production')throw Error('Unknown app environment');
 const target=own(BUILD_TARGETS,env.MODE)?BUILD_TARGETS[env.MODE as string]:undefined;
 if(target&&mode!=='production')throw Error('Hosted builds require production configuration');
 if(mode!=='production')return {hosted:false,signIn:'email',firebase:{projectId:'demo-lifebuckets',apiKey:'demo-key',authDomain:'localhost',appId:'demo-app'}};
 const get=(key:string)=>{const value=env[key];if(typeof value!=='string'||!value.trim())throw Error('Missing '+key);return value};
 const projectId=get('VITE_FIREBASE_PROJECT_ID');
 if(!own(APPROVED_PROJECTS,projectId))throw Error('Unapproved production project');
 if(target&&projectId!==target)throw Error('This build mode is only for '+target);
 const authDomain=get('VITE_FIREBASE_AUTH_DOMAIN');
 if(!APPROVED_PROJECTS[projectId].includes(authDomain))throw Error('Unapproved auth domain');
 const method=get('VITE_SIGN_IN_METHOD');if(method!=='email'&&method!=='google')throw Error('Invalid sign-in method');
 return {hosted:true,signIn:method,firebase:{projectId,authDomain,apiKey:get('VITE_FIREBASE_API_KEY'),appId:get('VITE_FIREBASE_APP_ID')}};
}
export const config=readConfig(import.meta.env);
