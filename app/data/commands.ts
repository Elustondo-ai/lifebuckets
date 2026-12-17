import {colors,type Color,type ColorField} from './model';

/** Voice commands (SPRINT-014, page 55 of 07's planning): the steps the server may return, checked again here before
 *  the page runs any of them, and the words the bar shows afterwards. Nothing here touches the screen. */

export type Mark='circle'|'square';
export type CommandStep={do:'open';screen:CommandScreen}|{do:'menu'}|{do:'next'}|{do:'color';itemId:string;mark:Mark;color:Color};
export interface CommandAnswer {steps:CommandStep[];answer:string}

/** The menu's screens (GUI page 22) and the label of each menu item, which the page presses for an `open` step. */
export const COMMAND_SCREENS={awareness:'Awareness','check-in':'Feel',overview:'Whole-life overview',planning:'Daily planning A–G',
 thinking:'Detailed thinking',do:'Do',close:'Close',tree:'LifeBuckets tree'} as const;
export type CommandScreen=keyof typeof COMMAND_SCREENS;
/** A circle is the lucket's condition (`status`); a square is today's plan (`actionStatusDay`). */
export const MARK_FIELD:Record<Mark,ColorField>={circle:'status',square:'actionStatusDay'};
/** The color button's accessible name starts with this word (ColorPicker's `markLabel`). */
export const MARK_KIND:Record<Mark,'Status'|'Action'>={circle:'Status',square:'Action'};
export const MAX_STEPS=3;
export const NOT_UNDERSTOOD="I didn't understand that. Nothing changed.";

/** The server's steps, checked again (page 55, C8): anything not on the list, or more than three, is null, and the
 *  page runs none of them. */
export function commandSteps(value:unknown):CommandStep[]|null{
 if(!Array.isArray(value)||value.length>MAX_STEPS)return null;
 const steps:CommandStep[]=[];
 for(const raw of value){
  const step=raw&&typeof raw==='object'?raw as Record<string,unknown>:{};
  if(step.do==='menu')steps.push({do:'menu'});
  else if(step.do==='next')steps.push({do:'next'});
  else if(step.do==='open'&&typeof step.screen==='string'&&step.screen in COMMAND_SCREENS)
   steps.push({do:'open',screen:step.screen as CommandScreen});
  else if(step.do==='color'&&typeof step.itemId==='string'&&step.itemId&&(step.mark==='circle'||step.mark==='square')&&
   colors.includes(step.color as Color))steps.push({do:'color',itemId:step.itemId,mark:step.mark,color:step.color as Color});
  else return null;
 }
 return steps;
}

/** One color the command changed, kept for Undo (C6). */
export interface Change {itemId:string;name:string;field:ColorField;mark:Mark;from:Color;to:Color}

/** What the line says after a command ran (C7): the words as heard, then what changed; `pressed` names the forward
 *  button a `next` step pressed. */
export function doneLine(words:string,steps:CommandStep[],changes:Change[],pressed=''):string{
 const parts=steps.map(step=>{
  if(step.do==='menu')return 'Menu opened';
  if(step.do==='next')return (pressed||'Continue')+' pressed';
  if(step.do==='open')return COMMAND_SCREENS[step.screen]+' opened';
  const change=changes.find(c=>c.itemId===step.itemId&&c.mark===step.mark);
  return change?change.name+'’s '+step.mark+' is now '+change.to:'';
 }).filter(Boolean);
 return '“'+words.trim()+'” · '+(parts.join(' · ')||'Nothing to change');
}
