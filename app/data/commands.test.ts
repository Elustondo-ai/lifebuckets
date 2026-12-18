import {describe,it,expect} from 'vitest';
import {command,commandBody,AssistantError,MAX_COMMAND_BYTES,MAX_CONTROLS,type AssistantDeps,type ListedControl} from './assistant';
import {NOT_UNDERSTOOD,commandSteps,doneLine} from './commands';

function fake(reply:{status:number;body:unknown}){
 const paths:string[]=[],order:string[]=[],bodies:unknown[]=[];
 const deps:AssistantDeps={token:async()=>'t',regId:()=>null,online:()=>true,saveQueue:async()=>{order.push('queue')},
  fetch:async(path,init)=>{paths.push(path);order.push('fetch');bodies.push(JSON.parse(String(init.body)));return new Response(JSON.stringify(reply.body),{status:reply.status})}};
 return {deps,paths,order,bodies};
}
const about={screen:'planning',step:'a',itemIds:['A1']};
const CONTROLS:ListedControl[]=[{name:'frame.menu',enabled:true},{name:'square:A1',enabled:true,value:'white'},{name:'circle:B1',enabled:true,value:'red'}];

describe('the steps a command may run (SPRINT-015: a control by its stable name, with a value where it takes one)',()=>{
 it('keeps up to five steps of each kind, with only the fields that kind carries',()=>{
  const steps=[{control:'check-in.energy',value:3},{control:'check-in.mood',value:null},{control:'square:A1',value:'red'},
   {control:'check-in.note',value:'add',text:'slept badly'},{control:'check-in.start-planning'}];
  expect(commandSteps(steps)).toEqual(steps);
  expect(commandSteps([])).toEqual([]);
 });
 it('refuses the whole list for any other shape, or more than five steps (C8)',()=>{
  for(const bad of [[{do:'menu'}],[{control:''}],[{control:'Frame.menu'}],[{control:'frame.menu',label:'x'}],
   [{control:'check-in.energy',value:11}],[{control:'check-in.energy',value:2.5}],[{control:'square:A1',value:'purple'}],
   [{control:'check-in.note',value:3,text:'x'}],[{control:'check-in.note',value:'add',text:4}],['frame.menu'],
   Array(6).fill({control:'frame.menu'})])expect(commandSteps(bad),JSON.stringify(bad)).toBeNull();
  expect(commandSteps('frame.menu')).toBeNull();
 });
 it('says what was heard and what changed, in order (R5, C7)',()=>{
  expect(doneLine(' energy 3, note: slept badly ',['Energy 3 of 10','Note added: “slept badly”']))
   .toBe('“energy 3, note: slept badly” · Energy 3 of 10 · Note added: “slept badly”');
  expect(doneLine('go to do',['Do opened'])).toBe('“go to do” · Do opened');
  expect(doneLine('x',[])).toBe('“x” · Nothing to change');
 });
});

describe('sending a command',()=>{
 it('saves the queue first, then posts the words with the screen and its controls',async()=>{
  const f=fake({status:200,body:{steps:[{control:'frame.menu'}],answer:'I opened the menu.'}});
  expect(await command({...about,question:'open the menu'},CONTROLS,f.deps)).toEqual({steps:[{control:'frame.menu'}],answer:'I opened the menu.'});
  expect(f.order).toEqual(['queue','fetch']);expect(f.paths).toEqual(['/api/chatkit/command']);
  // A row a control names goes with the Item IDs, so the server reads it (C2).
  expect(f.bodies[0]).toEqual({question:'open the menu',screen:'planning',step:'a',itemIds:['A1','B1'],controls:CONTROLS});
 });
 it('refuses a list it can’t send: empty, a name twice, too many, or too large for the route',()=>{
  for(const controls of [[],[CONTROLS[0],CONTROLS[0]],Array.from({length:MAX_CONTROLS+1},(_,n)=>({name:'frame.go:s'+n,enabled:true as const}))])
   expect(()=>commandBody({...about,question:'x'},controls)).toThrow(AssistantError);
  const big=Array.from({length:MAX_CONTROLS},(_,n)=>({name:'frame.go:'+'s'.repeat(30)+n,enabled:true as const}));
  expect(()=>commandBody({...about,question:'x'.repeat(2000),itemIds:Array.from({length:200},(_,n)=>'I'.repeat(60)+n)},big)).toThrow('too large');
  expect(MAX_COMMAND_BYTES).toBe(24*1024);
 });
 it('turns steps of the wrong shape into “not understood”, with no step',async()=>{
  const f=fake({status:200,body:{steps:[{do:'delete_everything'}],answer:'Done.'}});
  expect(await command({...about,question:'x'},CONTROLS,f.deps)).toEqual({steps:[],answer:NOT_UNDERSTOOD,refused:true});
  const refused=fake({status:200,body:{steps:[],answer:'You can’t do that on this screen. Nothing changed.',refused:true}});
  expect(await command({...about,question:'x'},CONTROLS,refused.deps)).toEqual({steps:[],answer:'You can’t do that on this screen. Nothing changed.',refused:true});
 });
 it('passes a question’s answer through, and the server’s refusal as an error',async()=>{
  expect(await command({...about,question:'what is red?'},CONTROLS,fake({status:200,body:{steps:[],answer:'The worst.'}}).deps))
   .toEqual({steps:[],answer:'The worst.'});
  const error=await command({...about,question:'go'},CONTROLS,fake({status:429,body:{error:'Please wait a minute before asking again.'}}).deps)
   .then(()=>undefined,(e:unknown)=>e);
  expect(error).toBeInstanceOf(AssistantError);expect((error as Error).message).toBe('Please wait a minute before asking again.');
 });
});

describe('a command waits for a confirmed save (Codex, finding E)',()=>{
 it('stops, sending nothing, when the queue times out, fails, pauses or is offline',async()=>{
  for(const result of ['timeout','failed','paused','offline']){
   const f=fake({status:200,body:{steps:[{control:'frame.menu'}],answer:'Done.'}});
   f.deps.saveQueue=async()=>{f.order.push('queue');return result};
   const error=await command({...about,question:'open the menu'},CONTROLS,f.deps).then(()=>undefined,(e:unknown)=>e);
   expect(error,result).toBeInstanceOf(AssistantError);
   expect((error as Error).message,result).toMatch(/haven’t reached your tracker yet/);
   expect(f.paths,result).toEqual([]);
  }
 });
});
