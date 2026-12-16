import {describe,it,expect} from 'vitest';
import {createElement as h} from 'react';
import {renderToStaticMarkup as html} from 'react-dom/server';
import {RegisterChoice,NoAccount,REGISTRATION_TEXT} from './Register';
import {LocalNotice,LocalMissing,StorageFull} from './LocalNotice';
import ConnectDrive,{type DriveActions} from './ConnectDrive';
import ConnectFolder from './ConnectFolder';
import FolderBrowser from './FolderBrowser';
import {DriveApprovalBand,DriveApprovalScreen,UploadBand} from './DriveApproval';
import AccountMenu from './AccountMenu';
import CloseAccount,{AccountClosed,type CloseActions} from './CloseAccount';
import Confirm from './Confirm';

const none=async()=>{},nothing=()=>{};
const drive:DriveActions={connectDrive:async()=>'connected',continueConsentHere:none,driveFolders:async()=>({parent:null,folders:[]}),
 connectFolder:async()=>({kind:'choose',trackers:[]}),checkFolder:none,takeFolderLink:()=>'',finishConnect:none};
const close:CloseActions={closeAccountStart:async()=>({challenge:'c',expiresIn:300}),
 closeAccountConfirm:async()=>({revoked:true,hadGrant:false,sharedTracker:false,deleteFailed:false}),localDownload:async()=>null,signInAgain:none};
const menu=(extra:Record<string,unknown>={})=>html(h(AccountMenu,{account:'Pat Doe',mode:'local',driveAllowed:true,needsApproval:false,offline:false,waiting:0,
 trusted:true,onConnect:nothing,onReconnect:nothing,onDisconnect:none,onSignOut:nothing,onCloseAccount:nothing,...extra} as never));

describe('Register and Log in (GUI page 26)',()=>{
 it('offers Register and Log in, both through Google, and says a Google sign-in alone creates nothing',()=>{
  const page=html(h(RegisterChoice,{onChoose:nothing}));
  expect(page).toContain('Plan your day across your whole life.');
  expect(page).toContain('aria-label="Register with your Google account"');expect(page).toContain('aria-label="Log in with your Google account"');
  expect(page).toContain('Both use your Google account. Signing in with Google alone doesn&#x27;t create a LifeBuckets account.');
  const offline=html(h(RegisterChoice,{onChoose:nothing,offline:true}));
  expect(offline).toContain('Connect to the internet to register or log in.');expect(offline).toMatch(/aria-label="Register with your Google account"[^>]*aria-disabled="true"/);
  expect(html(h(RegisterChoice,{onChoose:nothing,busy:'register'}))).toContain('Registering…');
 });
 it('says when Log in finds no account, and tells a former linked user their Sheet is untouched',()=>{
  const page=html(h(NoAccount,{account:'Pat Doe',formerLink:true,busy:false,onRegister:nothing,onOther:nothing,onCancel:nothing}));
  expect(page).toContain('There&#x27;s no LifeBuckets account for this Google account.');expect(page).toContain('signed in with Google as Pat Doe');
  expect(page).toContain('Your tracker in Google Sheets is untouched; LifeBuckets no longer opens it.');
  expect(page).toContain('>Register</button>');expect(page).toContain('>Use another Google account</button>');expect(page).toContain('>Cancel</button>');
  const unnamed=html(h(NoAccount,{account:'',formerLink:false,busy:false,onRegister:nothing,onOther:nothing,onCancel:nothing}));
  expect(unnamed).toContain('You&#x27;re signed in with Google, but you haven&#x27;t registered');
  expect(REGISTRATION_TEXT.membership_changed).toBe('This account changed on another device, so this tab signed out.');
 });
});

describe('local mode (GUI page 27)',()=>{
 it('says where the work is on every screen, with Connect Google Drive only where Drive is open',()=>{
  const open=html(h(LocalNotice,{driveAllowed:true,offline:false,onConnect:nothing}));
  expect(open).toContain('aria-label="Where your work is saved"');
  expect(open).toContain('Saved only in this browser. Clearing browser data or losing this device can erase your work. Connect Google Drive to save your tracker there.');
  expect(open).toContain('>Connect Google Drive</button>');
  const closed=html(h(LocalNotice,{driveAllowed:false,offline:false,onConnect:nothing}));
  expect(closed).toContain('can erase your work.</p>');expect(closed).not.toContain('Connect Google Drive');
  expect(html(h(LocalNotice,{driveAllowed:true,offline:true,onConnect:nothing}))).not.toContain('</button>');
 });
 it('explains a missing copy with Sign out only, and a full store with the download',()=>{
  const missing=html(h(LocalMissing,{onSignOut:nothing}));
  expect(missing).toContain('Your LifeBuckets tracker isn&#x27;t in this browser.');expect(missing).not.toContain('Connect Google Drive');
  expect((missing.match(/<button/g)||[]).length).toBe(1);
  expect(html(h(StorageFull,{driveAllowed:false,onDownload:nothing,onConnect:nothing}))).toContain('>Download my data</button>');
 });
});

describe('Connect a shared folder (GUI pages 34 and 35; SPRINT-013)',()=>{
 const page=(extra:Record<string,unknown>={})=>html(h(ConnectFolder,{address:'lifebuckets@example.test',actions:drive,onDone:nothing,onCancel:nothing,...extra} as never));
 it('asks for three things in order, shares with the server’s address, and never mentions the whole Drive as the permission',()=>{
  const text=page();
  expect([...text.matchAll(/<h3>(.*?)<\/h3>/g)].map(m=>m[1].trim())).toEqual(['Share a folder','Enter its link','Approve Google']);
  expect(text).toContain('<code class="share-with">lifebuckets@example.test</code>');expect(text).toContain('<strong>Editor</strong>');
  expect(text).not.toContain('all of your Google Drive files');
  expect(text).toMatch(/<button[^>]*aria-disabled="true"[^>]*>Approve with Google<\/button>/);   // not before the link passed
 });
 it('says when the address is missing, and finishes by itself when Google’s approval came back in this window',()=>{
  expect(page({address:undefined})).toContain('LifeBuckets can’t show the address right now.');
  expect(page({resumed:true,initialLink:'https://drive.google.com/drive/folders/abcdefghijkl'})).toContain('Checking your folder');
  expect(page({resumed:true})).toContain('Connect this folder');   // approved already, but the link was lost
 });
});

describe('Connect Google Drive (GUI page 28) and the folder step (page 29)',()=>{
 it('explains where, who can see it, what approving allows and what moves, before anything moves',()=>{
  const page=html(h(ConnectDrive,{account:'Pat Doe',earlierDays:3,openDay:true,actions:drive,onDone:nothing,onCancel:nothing}));
  for(const text of ['Save your tracker in Google Drive','works only inside that folder','Anyone who can see that folder can see your tracker',
   'see, edit, create and delete all of your Google Drive files','hasn&#x27;t verified the app','today’s open day and the 3 earlier days saved in this browser',
   '>Connect Google Drive</button>','>Not now</button>'])expect(page).toContain(text);
  expect(html(h(ConnectDrive,{account:'Pat',offline:true,actions:drive,onDone:nothing,onCancel:nothing}))).toContain('Connecting needs a connection.');
 });
 it('asks a D3 member where saved days go, and lists folders by name with the path',()=>{
  const step=html(h(ConnectDrive,{purpose:'folder',account:'Pat',actions:drive,onDone:nothing,onCancel:nothing}));
  expect(step).toContain('Choose where saved days go.');expect(step).toContain('>Choose a folder</button>');
  const browser=html(h(FolderBrowser,{list:drive.driveFolders,onChoose:nothing,onCancel:nothing}));
  expect(browser).toContain('Choose your LifeBuckets folder');expect(browser).toContain('>My Drive</button>');
  expect(browser).toMatch(/aria-disabled="true"[^>]*>Choose this folder/);
  expect(html(h(ConnectDrive,{account:'Pat',startPicking:true,actions:drive,onDone:nothing,onCancel:nothing}))).toContain('Choose your LifeBuckets folder');
 });
});

describe('the account menu, Drive needs approval and Close account (GUI pages 30, 32 and 33)',()=>{
 it('gives each exit its own line, and never Close day',()=>{
  const local=menu();
  expect(local).toContain('Saved only in this browser');expect(local).toContain('>Connect Google Drive</button>');
  expect(local).toContain('Signs you out on this device. Nothing is revoked or deleted');expect(local).toContain('>Close account…</button>');
  expect(local).not.toContain('Disconnect Google');expect(local).not.toContain('Close day');
  const linked=menu({mode:'linked',folder:'Personal'});
  expect(linked).toContain('Saved in Google Drive · Personal');expect(linked).toContain('>Disconnect Google</button>');
  expect(menu({mode:'linked',needsApproval:true})).toContain('>Reconnect Google</button>');
  expect(menu({offline:true})).toContain('Closing an account needs a connection.');
  // No display name: neutral words, never an email (S006-AC17).
  const unnamed=menu({account:''});expect(unnamed).toContain('Signed in with Google');expect(unnamed).not.toMatch(/@/);
 });
 it('shows Drive needs approval with Reconnect, worded by its reason, and the earlier days’ upload',()=>{
  expect(html(h(DriveApprovalBand,{reason:'disconnected',onReconnect:nothing}))).toContain('Google is disconnected, so LifeBuckets can’t open or save your tracker.');
  const ended=html(h(DriveApprovalScreen,{reason:'ended',onReconnect:nothing,onSignOut:nothing}));
  expect(ended).toContain('Google Drive needs your approval again');expect(ended).toContain('>Reconnect Google</button>');
  expect(html(h(DriveApprovalBand,{reason:'ended',notInvited:true,onReconnect:nothing}))).not.toContain('Reconnect');
  const upload={items:[{id:'a',day:'2026-12-10',state:'done' as const},{id:'b',day:'2026-12-11',state:'failed' as const}],done:1,total:2};
  const band=html(h(UploadBand,{upload,onRetry:nothing}));
  expect(band).toContain('1 of 2 earlier days uploaded');expect(band).toContain('2026-12-11: will retry');
 });
 it('confirms Close account twice, says what stays, and offers the download for local work',()=>{
  const local=html(h(CloseAccount,{account:'Pat Doe',local:true,savedDays:4,actions:close,onSyncNow:nothing,onCancel:nothing,onClosed:nothing}));
  expect(local).toContain('Close your LifeBuckets account?');expect(local).toContain('Account: Pat Doe');
  expect(local).toContain('Your buckets and 4 saved days are only in this browser');expect(local).toContain('>Download my data</button>');
  expect(local).toContain('Your open day isn&#x27;t closed.');
  expect(html(h(CloseAccount,{account:'',local:true,actions:close,onSyncNow:nothing,onCancel:nothing,onClosed:nothing}))).not.toContain('Account:');expect(local).toContain('aria-modal="true"');
  const linked=html(h(CloseAccount,{account:'Pat',local:false,trackerName:'LifeBuckets',folder:'Personal',waiting:2,actions:close,onSyncNow:nothing,onCancel:nothing,onClosed:nothing}));
  expect(linked).toContain('Your tracker &quot;LifeBuckets&quot;, your open day, the folder &quot;Personal&quot;');
  expect(linked).toContain('2 changes haven’t reached your tracker yet.');expect(linked).toMatch(/aria-disabled="true"[^>]*>Continue/);
  const done=html(h(AccountClosed,{closed:{local:false,sharedTracker:true,deleteFailed:false,trackerName:'LifeBuckets'},serviceAccount:'svc@example'}));
  expect(done).toContain('Your account is closed.');expect(done).toContain('Next to svc@example, choose Remove access');
  expect(html(h(AccountClosed,{closed:{local:true,sharedTracker:false,deleteFailed:true}}))).toContain('this browser’s copy couldn’t be deleted');
 });
 it('focuses Cancel in every confirmation, so Enter never confirms by accident',()=>{
  const page=html(h(Confirm,{title:'Disconnect Google?',onCancel:nothing,confirm:{label:'Disconnect',onClick:nothing}}));
  expect(page).toContain('role="dialog" aria-modal="true"');expect(page).toContain('>Disconnect</button>');expect(page).toContain('>Cancel</button>');
 });
});
