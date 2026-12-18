import type {ListedControl} from '../../data/assistant';
import {colors,type Color} from '../../data/model';
import type {CommandStep,NoteMode,TodayChoice} from '../../data/commands';
import {MAX_STEPS,MAX_STEPS_ON_FEEL,TODAY_CHOICES} from '../../data/commands';
import table from './voice-phrases.json';

/** Voice for every control (SPRINT-015, 08's voice catalog): which controls the current screen shows, by their stable
 *  names, and the page's own checks of a command's steps before any runs. The phrase table is the registry: a control
 *  the table doesn't name is never listed. A screen gives a control its name with `data-control` (and `data-value`
 *  where it has one); a row's marks are found inside its `data-code`; the menu's screens come from the menu. */

export type Kind='measure'|'text'|'mark'|'choice'|'press';
/** `undo`: "none" for no Undo, "again" to press the same control again, or the control whose press undoes it; by
 *  default Undo returns to the screen you were on. `line: "own"`: the control writes the bar's line itself (Undo).
 *  `asks`: a control that doesn't move the day but still waits for a yes, in these words (Discard). */
type Entry={kind:Kind;limit?:number;undo?:string;line?:'own';asks?:string};
const REGISTRY=table.controls as Record<string,Entry>;
const MOVES=table.movesDay as Record<string,string>;
/** A registry name with `{…}` matches any name with that prefix: `frame.go:{screen}` covers `frame.go:do`. */
function entry(name:string):string|undefined{
 if(name in REGISTRY)return name;
 return Object.keys(REGISTRY).find(key=>key.includes('{')&&name.startsWith(key.slice(0,key.indexOf('{')))&&name.length>key.indexOf('{'));
}
export const kindOf=(name:string):Kind|undefined=>{const key=entry(name);return key?REGISTRY[key].kind:undefined};
export const limitOf=(name:string)=>{const key=entry(name);return key?REGISTRY[key].limit??0:0};
export const undoOf=(name:string)=>{const key=entry(name);return key?REGISTRY[key].undo:undefined};
export const ownLine=(name:string)=>{const key=entry(name);return !!key&&REGISTRY[key].line==='own'};
const asksOf=(name:string)=>{const key=entry(name);return key?REGISTRY[key].asks:undefined};
/** A control that waits for a spoken or typed yes: the 12 that move the day (R3, C3), and the few the registry asks for. */
export const needsYes=(name:string)=>movesDay(name)||!!asksOf(name);
/** Q1: the 12 controls that move the day (13 names) ask for a spoken yes, which the page matches itself (R3, C3). */
export function movesDay(name:string):boolean{
 return name in MOVES||Object.keys(MOVES).some(key=>key.includes('{')&&name.startsWith(key.slice(0,key.indexOf('{'))));
}
/** "Say yes to start planning."; a `{…}` in the table's words is the control's label, such as the steps bar's "Plan". */
export function askLine(name:string,label=''):string{
 const key=name in MOVES?name:Object.keys(MOVES).find(k=>k.includes('{')&&name.startsWith(k.slice(0,k.indexOf('{'))));
 return 'Say yes to '+(key?MOVES[key].replace(/\{[a-z]+\}/,label):asksOf(name)??'go on')+'.';
}

/** Words as the yes list compares them: lowercase, straight apostrophes, no punctuation, single spaces. */
export const plainWords=(words:string)=>words.toLowerCase().replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}' ]+/gu,' ').replace(/\s+/g,' ').trim();
/** A yes from the short fixed list (C3), said or typed: never decided by the model. */
export const isYes=(words:string)=>(table.yes as string[]).includes(plainWords(words));
export const isNo=(words:string)=>(table.no as string[]).includes(plainWords(words));
/** Words compared without case or punctuation, as the server compares a note's text with what was said (C7). */
const compared=(words:string)=>words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/** Shown: in the page and not hidden by itself, an ancestor or a closed group, so marks in a closed category are left
 *  out of the list (R2, D4). */
export function isShown(element:Element):boolean{
 if(!element.isConnected||element.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
 const check=(element as HTMLElement).checkVisibility;
 return typeof check==='function'?check.call(element,{checkVisibilityCSS:true}):true;
}
export const isEnabled=(element:Element)=>!element.matches(':disabled')&&element.getAttribute('aria-disabled')!=='true'&&
 !element.hasAttribute('data-disabled');
/** The color a mark button shows now, from its indicator. */
export function shownColor(button:Element):Color|null{
 const mark=button.querySelector('.indicator');
 return mark?colors.find(c=>mark.classList.contains(c))??null:null;
}

/** One control the screen shows: what the command route is told, the element a step lights and works, and its kind. */
/** `snapshot`: a text's words when the screen was read, so a step can tell they changed before it applies (finding D). */
export interface Found {listed:ListedControl;element:HTMLElement;kind:Kind;label:string;snapshot?:string}
/** What the line calls a control: its `data-label`, else the words it shows, as SPRINT-014's line did. */
function label(element:HTMLElement){
 return (element.dataset.label??(element.textContent?.trim()||element.getAttribute('aria-label'))??'').trim();
}
function valueOf(element:HTMLElement,kind:Kind):number|null|undefined{
 if(kind!=='measure')return undefined;
 const raw=element.dataset.value??'';
 return /^\d+$/.test(raw)?Number(raw):null;
}
/** The controls this screen shows and lets you use, each once (C2): hooks named in the registry, then each row's marks
 *  that are buttons here, then the menu's screens (`goTo`) while the menu button is there. */
export function screenControls(root:ParentNode,goTo:readonly string[]):Found[]{
 const found=new Map<string,Found>();
 const add=(name:string,element:HTMLElement,kind:Kind,value?:number|null|Color,text?:string)=>{
  if(found.has(name)||!isShown(element)||!isEnabled(element))return;
  found.set(name,{listed:{name,enabled:true,...(value!==undefined?{value}:{})},element,kind,label:text??label(element),
   ...(kind==='text'?{snapshot:element.dataset.value??''}:{})});
 };
 for(const element of root.querySelectorAll<HTMLElement>('[data-control]')){
  const name=element.dataset.control!,kind=kindOf(name);
  if(kind&&kind!=='mark')add(name,element,kind,valueOf(element,kind));
 }
 for(const button of root.querySelectorAll<HTMLElement>('[data-code] button.color-trigger')){
  const itemId=button.closest<HTMLElement>('[data-code]')!.dataset.code!,name=button.getAttribute('aria-label')??'';
  const mark=name.startsWith('Status for ')?'circle':name.startsWith('Action for ')?'square':null,color=shownColor(button);
  if(mark&&color)add(mark+':'+itemId,button,'mark',color);
 }
 // The tree's own rows, drawn by the life map: a category opens or closes, a bucket shows its sub-buckets, a name
 // opens its page (catalog page 05).
 for(const button of root.querySelectorAll<HTMLElement>('.life-map button.category-row[data-code]'))
  add('tree.category:'+button.dataset.code,button,'press',undefined,button.getAttribute('aria-label')??'');
 for(const button of root.querySelectorAll<HTMLElement>('.life-map [data-code] button.children-toggle'))
  add('tree.children:'+button.closest<HTMLElement>('[data-code]')!.dataset.code,button,'press');
 for(const button of root.querySelectorAll<HTMLElement>('.life-map [data-code] button.name-button'))
  add('name:'+button.closest<HTMLElement>('[data-code]')!.dataset.code,button,'press',undefined,button.getAttribute('aria-label')??'');
 // Page 01's frame.next and frame.back are also the bar's own outlined buttons, by whatever name the screen gives
 // them; never a dark one, which moves the day and so needs its own name and a yes.
 for(const [alias,selector] of [['frame.next','.action-bar .bar-next'],['frame.back','.action-bar .bar-back']] as const){
  const button=root.querySelector<HTMLElement>(selector);
  if(button&&!button.classList.contains('dark')&&button.dataset.control)add(alias,button,'press');
 }
 const menu=root.querySelector<HTMLElement>('[data-control="frame.menu"]');
 if(menu)for(const screen of goTo)add('frame.go:'+screen,menu,'press',undefined,screen);
 return [...found.values()];
}

export type Checked={step:CommandStep;found:Found}[];
/** The page's own check of the server's steps against the controls shown now (R2, R4, C3, C7): one failure runs none,
 *  with a line that says why. `note` is the note's text now, for an addition's length. */
export function checkSteps(steps:CommandStep[],found:Found[],{feel,words,note=''}:{feel:boolean;words:string;note?:string}):
 {checked:Checked}|{refused:string}{
 const max=feel?MAX_STEPS_ON_FEEL:MAX_STEPS;
 if(steps.length>max)return {refused:'That’s more than '+(feel?'five':'three')+' changes at once. Nothing changed.'};
 const byName=new Map(found.map(f=>[f.listed.name,f])),used=new Set<string>(),checked:Checked=[];
 for(const [index,step] of steps.entries()){
  const f=byName.get(step.control);
  if(!f)return {refused:'You can’t do that on this screen. Nothing changed.'};
  if(used.has(step.control))return {refused:'I couldn’t do that safely. Nothing changed.'};
  used.add(step.control);
  const last=index===steps.length-1,{value,text}=step;
  let ok:boolean;
  if(f.kind==='measure')ok=text===undefined&&(value===null||(Number.isInteger(value)&&(value as number)>=0&&(value as number)<=10));
  else if(f.kind==='choice')ok=text===undefined&&TODAY_CHOICES.includes(value as TodayChoice)&&
   !!f.element.querySelector(`[data-option="${value}"]`);
  else if(f.kind==='mark')ok=text===undefined&&colors.includes(value as Color);
  else if(f.kind==='press')ok=value===undefined&&text===undefined&&last;
  else{
   const mode=value as NoteMode,said=compared(text??'');
   ok=mode==='clear'?!text:(mode==='add'||mode==='replace')&&!!said&&(' '+compared(words)+' ').includes(' '+said+' ');
   if(ok&&mode!=='clear'&&noteAfter(note,mode,text!).length>limitOf(step.control))
    return {refused:'That would make the note longer than '+limitOf(step.control)+' characters. Nothing changed.'};
  }
  if(!ok||(needsYes(step.control)&&!last))return {refused:'I couldn’t do that safely. Nothing changed.'};
  checked.push({step,found:f});
 }
 return {checked};
}
/** Q3: a note adds the words to the end, on a new line; "replace" replaces it, "clear" empties it. */
export function noteAfter(note:string,mode:NoteMode,text:string):string{
 if(mode==='clear')return '';
 if(mode==='replace'||!note.trim())return text;
 return note.replace(/\s+$/,'')+'\n'+text;
}
