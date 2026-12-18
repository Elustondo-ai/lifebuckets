import {describe,it,expect} from 'vitest';
import {readFileSync,readdirSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DailyCycle,{CycleProvider,askFor,type Address,type CycleActions,type CycleContext} from './DailyCycle';
import Menu,{menuScreens} from './Menu';
import {askLine,checkSteps,isNo,isYes,kindOf,movesDay,noteAfter,plainWords,type Found,type Kind} from './controls';
import {PRIVACY} from './CommandBar';
import {makeMapView,type Cycle,type TrackerRow} from '../../data/model';
import table from './voice-phrases.json';

// SPRINT-015 (07's page 56; 00's conditions C1 to C14): the phrase table, the catalog's coverage, and the page's own
// checks of a command's steps. The browser loop is in e2e/daily-cycle/voice-commands.spec.ts.

const TODAY='2026-12-08';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',status:TrackerRow['status']='white',day:TrackerRow['actionStatusDay']='white'):TrackerRow=>
 ({itemId,level,category,bucket,subBucket:'',name:bucket||category,status,actionStatusDay:day,currentFocus:''});
const ROWS=[r('A','category','A-Life'),r('A1','bucket','A-Life','Mind','red'),r('A2','bucket','A-Life','Body'),
 {...r('A2a','sub-bucket','A-Life','Body'),subBucket:'Stretching',name:'Stretching'},r('B','category','B-Things'),r('B1','bucket','B-Things','Home')];
const view=(phase:Cycle['phase'],checkIn:Cycle['checkIn']={energy:null,mood:6,stress:null,motivation:null,note:null})=>makeMapView({openDay:TODAY,
 cycle:{phase,revision:4,changedAt:null,openedAt:null,lastClosedDay:'2026-12-07',closedAt:null,checkIn},rows:ROWS,readAt:TODAY+'T12:00:00Z'});
const none=async()=>{},nothing=()=>{};
const actions:CycleActions={moveDay:none,setColor:none,stepColor:async()=>true,refresh:async()=>undefined,reload:none,setReflection:nothing,
 keepReflection:nothing,discardReflection:nothing,syncNow:nothing,acknowledgeNotSaved:nothing,saveNow:none,signInAgain:none,snapshot:()=>({}),notToday:none,stillToDo:none};
const render=(phase:Cycle['phase'],address:Address,v=view(phase))=>renderToStaticMarkup(createElement(DailyCycle,{view:v,today:TODAY,onSignOut:nothing,
 onLink:none,actions,address,trusted:true}));
/** No day open (New day), or an older day still open (Dec 5, at Plan). */
const dayView=(openDay:string|null,phase:Cycle['phase'])=>makeMapView({openDay,cycle:{phase,revision:4,changedAt:null,openedAt:null,
 lastClosedDay:openDay?'2026-12-04':'2026-12-07',closedAt:null,checkIn:null},rows:ROWS,readAt:TODAY+'T12:00:00Z'});
const menu=()=>{
 const context:CycleContext={view:view('feel'),today:TODAY,actions,offline:false,trusted:true,canMark:true,assistant:true,busy:false,pending:0,
  unsaved:[],queued:[],reflections:{},send:async()=>true,error:'',focusTick:0,draft:null,setDraft:nothing,phase:'feel',address:{screen:'check-in'},
  isView:false,go:nothing,open:nothing,back:nothing,returnLabel:'Feel',origin:'Feel',editable:false,plainMarks:true,setShown:nothing,thinkingIds:[],
  mode:'linked',localClosed:false,connecting:false};
 return renderToStaticMarkup(createElement(CycleProvider,{value:context},createElement(Menu,{onClose:nothing})));
};

// ---- The catalog's coverage (C11, E2) -----------------------------------------------------------------------------------

const CATALOG='docs/asfg/08-low-level-design/voice/';
const NAME=/`([a-z][a-z-]*\.(?:[a-z][a-z0-9-]*|\{measure\})(?::\{[a-zA-Z]+\})?|[a-z]+:\{itemId\})`/g;
/** Every stable name on catalog pages 01 to 06; `check-in.{measure}` stands for the four measures. */
function catalogNames(){
 const names=new Set<string>();
 for(const file of readdirSync(CATALOG).filter(f=>/^0[1-6]-/.test(f)))
  for(const [,name] of readFileSync(CATALOG+file,'utf8').matchAll(NAME)){
   if(name==='check-in.{measure}')for(const m of ['energy','mood','stress','motivation'])names.add('check-in.'+m);
   else names.add(name);
  }
 return names;
}
const built=new Set(Object.keys(table.controls)),notBuilt=new Set(Object.values(table.notBuilt).flat()),tapOnly=new Set(table.tapOnly);
/** A phrase's control matches a registry name: exactly, or by the part before `{`. */
const covers=(name:string,control:string)=>name===control||(name.includes('{')&&control.startsWith(name.slice(0,name.indexOf('{'))));

describe('the catalog is covered: every stable name has a phrase, a hook and a registry entry, or waits for its step (E2)',()=>{
 const names=catalogNames();
 it('reads the catalog’s names, Feel and the frame among them',()=>{
  expect(names.size).toBeGreaterThan(60);
  for(const name of ['check-in.energy','check-in.start-planning','frame.go:{screen}','square:{itemId}','close.close-day'])expect(names).toContain(name);
 });
 it('places every name: built, waiting for its build step, or tap only, and never two of these',()=>{
  for(const name of names){
   const places=[built.has(name),notBuilt.has(name),tapOnly.has(name)].filter(Boolean).length;
   expect(places,name+' must be built, wait for a build step on page 56, or be tap only').toBe(1);
  }
  for(const name of [...built,...notBuilt,...tapOnly])expect(names,name+' is not on catalog pages 01 to 06').toContain(name);
 });
 it('gives every built control at least one phrase, and uses no other control in a phrase',()=>{
  const used=table.phrases.flatMap(p=>p.steps.map(s=>s.control));
  for(const name of built)expect(used.some(control=>covers(name,control)),name+' has no phrase').toBe(true);
  for(const control of used)expect([...built].some(name=>covers(name,control)),control+' is not built').toBe(true);
 });
 it('finds a hook on the screen for every built control',()=>{
  const phased=(phase:Cycle['phase'])=>makeMapView({openDay:TODAY,cycle:view(phase).cycle,
   rows:ROWS.map(row=>row.itemId==='A1'||row.itemId==='B1'?{...row,actionStatusDay:'yellow' as const}:row),readAt:TODAY+'T12:00:00Z'});
  const planned=phased('plan');
  const feel=render('feel',{screen:'check-in'}),plan=render('plan',{screen:'planning',category:'a'}),inMenu=menu();
  const html=feel+plan+inMenu+render('plan',{screen:'tree',view:true})+render('new-day',{screen:'new-day'},dayView(null,'new-day'))+
   render('plan',{screen:'day-left-open'},dayView('2026-12-05','plan'))+render('feel',{screen:'awareness'})+render('feel',{screen:'awareness',detail:'reds'})+
   render('plan',{screen:'overview'})+render('plan',{screen:'thinking'},planned)+render('plan',{screen:'thinking',item:'A1'},planned)+render('plan',{screen:'thinking',list:'end'},planned)+
   render('plan',{screen:'workspace',view:true,item:'A2'})+render('plan',{screen:'tree',view:true,category:'a'})+
   render('do',{screen:'do'},phased('do'))+render('close',{screen:'close'},phased('close'))+render('new-day',{screen:'closed'},
    makeMapView({openDay:null,cycle:{...view('plan').cycle,phase:'new-day',lastClosedDay:TODAY,closedAt:TODAY+'T20:00:00Z'},rows:ROWS,readAt:TODAY+'T21:00:00Z'}));
  // Hooks drawn only after a tap or a command (an open panel, the line's Undo, an older day's notice) are found in
  // the source, as written on the element.
  const later=['frame.sync-now','frame.sync-close','frame.undo','frame.review-old-day','workspace.keep-mine','workspace.discard','close.reload'];
  const source=readdirSync('app/features/daily-cycle').filter(f=>f.endsWith('.tsx')).map(f=>readFileSync('app/features/daily-cycle/'+f,'utf8')).join('\n');
  for(const name of built){
   if(name==='frame.go:{screen}')for(const screen of menuScreens('feel'))expect(inMenu).toContain('data-control="frame.go:'+screen+'"');
   else if(name==='frame.group:{phase}')expect(plan).toContain('data-control="frame.group:feel"');
   else if(name==='square:{itemId}')expect(plan).toMatch(/data-code="A1"[^]*?class="color-trigger[^"]*"[^>]*aria-label="Action for Mind:/);
   else if(name==='circle:{itemId}')expect(plan).toMatch(/data-code="A1"[^]*?class="color-trigger[^"]*"[^>]*aria-label="Status for Mind:/);
   else if(later.includes(name))expect(source,name+' has no hook').toMatch(new RegExp('data-control=[^>]*[\'"]'+name.replace(/[.]/g,'\\.')+'[\'"]'));
   // Found from the page rather than named on it (controls.ts): the bar's outlined buttons, and the tree's rows.
   else if(name==='frame.next')expect(html).toContain('class="bar-next outline"');
   else if(name==='frame.back')expect(html).toContain('class="bar-back outline"');
   else if(name==='tree.category:{categoryId}')expect(html).toMatch(/class="category-list life-map"[^]*?class="category-row" data-code="A"/);
   else if(name==='tree.children:{itemId}')expect(html).toMatch(/class="category-list life-map"[^]*?class="children-toggle"/);
   else if(name.includes('{'))expect(html,name+' has no hook').toContain('data-control="'+name.slice(0,name.indexOf('{')));
   else expect(html,name+' has no hook').toContain('data-control="'+name+'"');
  }
 });
 it('names the 13 controls that move the day, none of them tap only, and keeps tap-only names off every screen',()=>{
  expect(Object.keys(table.movesDay)).toHaveLength(13);
  for(const name of Object.keys(table.movesDay))expect(names).toContain(name);
  const html=render('feel',{screen:'check-in'})+render('plan',{screen:'planning',category:'a'})+menu();
  for(const name of tapOnly)expect(html).not.toContain('data-control="'+name+'"');
 });
});

// ---- Feel's hooks show their values (E4), and the one mapping from the code's names to the body's (C4) ---------------

describe('Feel’s check-in for voice (catalog page 02)',()=>{
 it('names each measure, the note and both bar buttons, with each value as it shows',()=>{
  const html=render('feel',{screen:'check-in'});
  expect(html).toContain('data-control="check-in.energy" data-value="" data-label="Energy"');
  expect(html).toContain('data-control="check-in.mood" data-value="6" data-label="Mood"');
  expect(html).toContain('data-control="check-in.note" data-value="" data-label="Note"');
  expect(html).toContain('aria-label="Back to Awareness" data-control="check-in.back">‹ Awareness</button>');
 });
 it('asks about Feel as `feel`, while the code and the catalog call it check-in (C4)',()=>{
  expect(askFor({screen:'check-in'},[],null)).toEqual({screen:'feel',step:'check-in',itemIds:[]});
 });
});

// ---- The page's own checks (R2, R3, R4, C3, C7) ----------------------------------------------------------------------------

const el={dataset:{}} as unknown as HTMLElement;
const found=(name:string,kind:Kind,value?:number|null|string):Found=>({listed:{name,enabled:true,...(value!==undefined?{value:value as never}:{})},element:el,kind,label:name});
const FEEL=[found('check-in.energy','measure',null),found('check-in.mood','measure',6),found('check-in.stress','measure',null),
 found('check-in.motivation','measure',null),found('check-in.note','text'),found('check-in.back','press'),found('check-in.start-planning','press'),found('frame.menu','press')];
const PLAN=[found('square:A1','mark','white'),found('circle:A1','mark','red'),found('frame.next','press')];
const ok=(steps:Parameters<typeof checkSteps>[0],list=FEEL,words='energy 3, note: slept badly',note='')=>'checked' in checkSteps(steps,list,{feel:list===FEEL,words,note});
const why=(steps:Parameters<typeof checkSteps>[0],list=FEEL,words='energy 3',note='')=>{const r=checkSteps(steps,list,{feel:list===FEEL,words,note});return 'refused' in r?r.refused:''};

describe('the page checks every step again before any runs',()=>{
 it('takes each kind’s values only: a measure 0 to 10 or Not set, a mark’s five colors, a note’s modes, a button nothing',()=>{
  expect(ok([{control:'check-in.energy',value:0},{control:'check-in.mood',value:10},{control:'check-in.stress',value:null}])).toBe(true);
  expect(ok([{control:'check-in.energy',value:11}])).toBe(false);
  expect(ok([{control:'check-in.energy',value:3,text:'x'}])).toBe(false);
  expect(ok([{control:'square:A1',value:'red'}],PLAN,'mark Mind red')).toBe(true);
  expect(ok([{control:'square:A1',value:'purple' as never}],PLAN)).toBe(false);
  expect(ok([{control:'check-in.back',value:3}])).toBe(false);
 });
 it('refuses a control the screen doesn’t show or let you use, with R2’s line',()=>{
  expect(why([{control:'close.close-day'}])).toBe('You can’t do that on this screen. Nothing changed.');
  expect(why([{control:'square:A1',value:'red'}])).toBe('You can’t do that on this screen. Nothing changed.');
 });
 it('keeps a button, and so a step that moves the day, last; five steps on Feel, three elsewhere',()=>{
  expect(ok([{control:'check-in.energy',value:3},{control:'check-in.start-planning'}])).toBe(true);
  expect(ok([{control:'check-in.start-planning'},{control:'check-in.energy',value:3}])).toBe(false);
  expect(ok([{control:'check-in.back'},{control:'check-in.energy',value:3}])).toBe(false);
  const five=['energy','mood','stress','motivation'].map(m=>({control:'check-in.'+m,value:5}));
  expect(ok([...five,{control:'check-in.note',value:'add' as const,text:'slept badly'}])).toBe(true);
  expect(why([...five,{control:'check-in.note',value:'add' as const,text:'slept badly'},{control:'check-in.back'}])).toContain('more than five');
  expect(why([{control:'square:A1',value:'red'},{control:'circle:A1',value:'red'},{control:'square:A1',value:'blue'},{control:'frame.next'}],PLAN)).toContain('more than three');
 });
 it('keeps a note’s words only if they were said, and only if the note still fits (C7)',()=>{
  expect(ok([{control:'check-in.note',value:'add',text:'slept badly'}],FEEL,'note: Slept, badly!')).toBe(true);
  expect(ok([{control:'check-in.note',value:'add',text:'slept well'}],FEEL,'note: slept badly')).toBe(false);
  expect(ok([{control:'check-in.note',value:'clear',text:'clear'}],FEEL,'clear my note')).toBe(false);
  expect(ok([{control:'check-in.note',value:'clear',text:''}],FEEL,'clear my note')).toBe(true);
  expect(why([{control:'check-in.note',value:'add',text:'more words'}],FEEL,'note: more words','x'.repeat(275)))
   .toBe('That would make the note longer than 280 characters. Nothing changed.');
 });
 it('adds a note on a new line, replaces it, or clears it (Q3)',()=>{
  expect(noteAfter('Slept well.','add','the walk helped')).toBe('Slept well.\nthe walk helped');
  expect(noteAfter('','add','the walk helped')).toBe('the walk helped');
  expect(noteAfter('Slept well.','replace','rested')).toBe('rested');
  expect(noteAfter('Slept well.','clear','')).toBe('');
 });
});

describe('a yes from a short fixed list, matched on the page and never by the model (C3)',()=>{
 it('matches yes, said or typed, ignoring case and punctuation, and nothing longer',()=>{
  for(const words of ['yes','Yes.','YES!','yes please','okay','Go ahead'])expect(isYes(words),words).toBe(true);
  for(const words of ['yes and set stress to 10','yesterday','no','start planning',''])expect(isYes(words),words).toBe(false);
  expect(isNo('No.')&&isNo('cancel')&&!isNo('yes')).toBe(true);
  expect(plainWords('  Don’t! ')).toBe("don't");
 });
 it('knows the 12 controls that move the day and asks in its own words',()=>{
  expect(movesDay('check-in.start-planning')&&movesDay('frame.group:plan')&&movesDay('close.close-day')).toBe(true);
  expect(movesDay('check-in.back')||movesDay('frame.next')||movesDay('frame.go:do')).toBe(false);
  expect(askLine('check-in.start-planning')).toBe('Say yes to start planning.');
  expect(kindOf('frame.go:do')).toBe('press');expect(kindOf('square:A1')).toBe('mark');expect(kindOf('frame.group:plan')).toBe('press');
  expect(kindOf('nothing.here')).toBeUndefined();expect(kindOf('do.done:A1')).toBe('press');
  expect(askLine('frame.group:feel','Opening')).toBe('Say yes to move the day back to Opening.');
 });
});

describe('the notice (C10)',()=>{
 it('says where the information stays, where the words go, what OpenAI keeps, and that it asks before moving the day',()=>{
  expect(PRIVACY).toBe('Your information stays in your Google Drive and this browser; LifeBuckets’ servers keep only your account and links to your files, never what’s in them. Your words and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks. It acts only when you ask, and asks before moving your day.');
 });
});
