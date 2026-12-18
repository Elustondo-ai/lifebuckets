import {colors,type Color,type ColorField} from './model';

/** Voice commands (SPRINT-014's page 55, widened by SPRINT-015's voice catalog): the steps the server may return,
 *  checked for shape here before the page looks at them, and the line the bar shows afterwards. Nothing here touches
 *  the screen; the page checks each step again against the controls shown (`controls.ts` in the daily cycle). */

export type Mark='circle'|'square';
export type NoteMode='add'|'replace'|'clear';
/** For today's three choices, as a command names them (`today:{itemId}`, catalog page 05). */
export type TodayChoice='done'|'still'|'not-today';
/** One checked step: a control by its stable name (08's catalog), with a value where it takes one: a measure's 0 to 10
 *  or null for Not set, a mark's color, a note's or reflection's mode with the user's words as `text`, or a For today
 *  choice. */
export interface CommandStep {control:string;value?:number|null|Color|NoteMode|TodayChoice;text?:string}
/** `refused`: no step, because the server's check refused the answer; the bar shows it on its line, not in the sheet. */
export interface CommandAnswer {steps:CommandStep[];answer:string;refused?:boolean}
export const MAX_STEPS=3,MAX_STEPS_ON_FEEL=5;
export const NOT_UNDERSTOOD="I didn't understand that. Nothing changed.";
const NOTE_MODES:NoteMode[]=['add','replace','clear'];
export const TODAY_CHOICES:TodayChoice[]=['done','still','not-today'];
const NAME=/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*(:[A-Za-z0-9._-]{1,40})?|:.{1,1000})$/s;

/** The server's steps, checked for shape (page 55, C8): at most five, each a control name with only the fields its
 *  kind can carry. Anything else is null, and the page runs none of them. */
export function commandSteps(value:unknown):CommandStep[]|null{
 if(!Array.isArray(value)||value.length>MAX_STEPS_ON_FEEL)return null;
 const steps:CommandStep[]=[];
 for(const raw of value){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const step=raw as Record<string,unknown>,keys=Object.keys(step);
  if(typeof step.control!=='string'||!NAME.test(step.control)||keys.some(k=>!['control','value','text'].includes(k)))return null;
  const v=step.value;
  const okValue=!('value' in step)||v===null||(Number.isInteger(v)&&(v as number)>=0&&(v as number)<=10)||
   colors.includes(v as Color)||NOTE_MODES.includes(v as NoteMode)||TODAY_CHOICES.includes(v as TodayChoice);
  if(!okValue||('text' in step&&(typeof step.text!=='string'||!NOTE_MODES.includes(v as NoteMode))))return null;
  steps.push({control:step.control,...('value' in step?{value:v as CommandStep['value']}:{}),...('text' in step?{text:step.text as string}:{})});
 }
 return steps;
}

/** One thing a command changed, kept for Undo (C6): a mark's color, a field's value, the day it moved, or a panel a
 *  press opened or closed, undone by pressing `element` again or the control `control`. */
export type Change=
 {kind:'mark';itemId:string;name:string;field:ColorField;mark:Mark;from:Color;to:Color}|
 {kind:'value';control:string;label:string;from:number|string|null;to:number|string|null}|
 {kind:'day';from:'feel'|'plan'|'do'|'close'|null;to:'feel'|'plan'|'do'|'close'|null}|
 {kind:'press';label:string;control?:string;element?:HTMLElement};

/** The line after a command (R5, C7): the words as heard, then what changed, in order. */
export function doneLine(words:string,parts:string[]):string{
 return '“'+words.trim()+'” · '+(parts.filter(Boolean).join(' · ')||'Nothing to change');
}
