import {describe,it,expect} from 'vitest';
import {command,AssistantError,type AssistantDeps} from './assistant';
import {COMMAND_SCREENS,NOT_UNDERSTOOD,commandSteps,doneLine,type Change} from './commands';

function fake(reply:{status:number;body:unknown}){
 const paths:string[]=[],order:string[]=[];
 const deps:AssistantDeps={token:async()=>'t',regId:()=>null,online:()=>true,saveQueue:async()=>{order.push('queue')},
  fetch:async(path)=>{paths.push(path);order.push('fetch');return new Response(JSON.stringify(reply.body),{status:reply.status})}};
 return {deps,paths,order};
}
const about={screen:'plan',step:'a',itemIds:['A1','B1']};

describe('the steps a command may run (SPRINT-014, page 55)',()=>{
 it('keeps the three listed steps and nothing else',()=>{
  expect(commandSteps([{do:'open',screen:'overview'},{do:'menu'},{do:'color',itemId:'A1',mark:'square',color:'red'}]))
   .toEqual([{do:'open',screen:'overview'},{do:'menu'},{do:'color',itemId:'A1',mark:'square',color:'red'}]);
  expect(commandSteps([])).toEqual([]);
  expect(commandSteps([{do:'next'}])).toEqual([{do:'next'}]);
 });
 it('refuses the whole list for any unknown step, field or color, or more than three steps (C8)',()=>{
  for(const bad of [[{do:'close_day'}],[{do:'open',screen:'account'}],[{do:'color',itemId:'A1',mark:'both',color:'red'}],
   [{do:'color',itemId:'A1',mark:'square',color:'purple'}],[{do:'color',itemId:'',mark:'square',color:'red'}],['menu'],
   [{do:'menu'},{do:'menu'},{do:'menu'},{do:'menu'}]])expect(commandSteps(bad)).toBeNull();
  expect(commandSteps('menu')).toBeNull();
 });
 it('says what was heard and what changed (C7)',()=>{
  const change:Change={itemId:'A1',name:'Health',field:'actionStatusDay',mark:'square',from:'white',to:'red'};
  expect(doneLine(' mark health red ',[{do:'color',itemId:'A1',mark:'square',color:'red'}],[change]))
   .toBe('“mark health red” · Health’s square is now red');
  expect(doneLine('go to plan',[{do:'open',screen:'overview'}],[])).toBe('“go to plan” · '+COMMAND_SCREENS.overview+' opened');
  expect(doneLine('open the menu',[{do:'menu'}],[])).toBe('“open the menu” · Menu opened');
  expect(doneLine('continue',[{do:'next'}],[],'Continue: Feel')).toBe('“continue” · Continue: Feel pressed');
 });
});

describe('sending a command',()=>{
 it('saves the queue first, then posts the words with the screen, as a question does',async()=>{
  const f=fake({status:200,body:{steps:[{do:'menu'}],answer:'I opened the menu.'}});
  expect(await command({...about,question:'open the menu'},f.deps)).toEqual({steps:[{do:'menu'}],answer:'I opened the menu.'});
  expect(f.order).toEqual(['queue','fetch']);expect(f.paths).toEqual(['/api/chatkit/command']);
 });
 it('turns steps that fail the page’s check into “not understood”, with no step',async()=>{
  const f=fake({status:200,body:{steps:[{do:'delete_everything'}],answer:'Done.'}});
  expect(await command({...about,question:'x'},f.deps)).toEqual({steps:[],answer:NOT_UNDERSTOOD});
 });
 it('passes a question’s answer through, and the server’s refusal as an error',async()=>{
  expect(await command({...about,question:'what is red?'},fake({status:200,body:{steps:[],answer:'The worst.'}}).deps))
   .toEqual({steps:[],answer:'The worst.'});
  const error=await command({...about,question:'go'},fake({status:429,body:{error:'Please wait a minute before asking again.'}}).deps)
   .then(()=>undefined,(e:unknown)=>e);
  expect(error).toBeInstanceOf(AssistantError);expect((error as Error).message).toBe('Please wait a minute before asking again.');
 });
});
