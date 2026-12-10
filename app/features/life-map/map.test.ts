import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import LifeMap,{Avatar,StatusIndicator,LinkTracker} from './LifeMap';
import {markLabel} from './ColorPicker';
import {makeMapView,type TrackerRow} from '../../data/model';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',extra:Partial<TrackerRow>={}):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status:'white',actionStatusDay:'white',currentFocus:'',...extra});
const rows=[r('A','category','Life'),r('A1','bucket','Life','A1-Mind','',{status:'blue',actionStatusDay:'green',currentFocus:'Read before bed'}),
 r('A1a','sub-bucket','Life','A1-Mind','Pages',{status:'yellow'}),r('A3','bucket','Life','We','',{status:'unknown'})];
const cycle=(openDay:string|null)=>({phase:openDay?'plan' as const:'new-day' as const,revision:0,changedAt:null,openedAt:null,
 lastClosedDay:null,closedAt:null,checkIn:openDay?{energy:null,mood:null,stress:null,motivation:null,note:null}:null});
const view=(openDay:string|null='2026-12-01',list=rows)=>makeMapView({openDay,cycle:cycle(openDay),rows:list,readAt:'2026-12-01T12:00:00Z'});
const none=async()=>{};
function render(props:Record<string,unknown>={}){
 return renderToStaticMarkup(createElement(LifeMap,{view:view(),readOnly:false,onStep:none,onEdit:none,...props} as any));
}
function rowMarkup(html:string,code:string){
 const start=html.indexOf('data-code="'+code+'" data-level');
 return html.slice(start,html.indexOf('</div>',start));
}
describe('the life map',()=>{
 it('labels colors, unknown values and a missing day distinctly',()=>{
  expect(renderToStaticMarkup(createElement(StatusIndicator,{kind:'Status',value:'white'}))).toContain('Status: white');
  expect(renderToStaticMarkup(createElement(StatusIndicator,{kind:'Status',value:'unknown'}))).toContain('Status: unknown value');
  expect(renderToStaticMarkup(createElement(StatusIndicator,{kind:'Action',value:'green',available:false}))).toContain('Action: no day open');
 });
 it('names each mark with its color now, a square’s meaning, and the color a tap asks for (GUI page 02)',()=>{
  expect(markLabel('Action','Mind','yellow')).toBe('Action for Mind: yellow, warning. Tap for green.');
  expect(markLabel('Action','Mind','white')).toBe('Action for Mind: white, not planned. Tap for yellow.');
  expect(markLabel('Action','Mind','red')).toBe('Action for Mind: red, bad if missed. Tap for yellow.');
  expect(markLabel('Action','Mind','green')).toBe('Action for Mind: green, under control. Tap for blue.');
  expect(markLabel('Action','Mind','blue')).toBe('Action for Mind: blue, done.');
  expect(markLabel('Status','Mind','green')).toBe('Status for Mind: green. Tap for blue.');
  expect(markLabel('Status','Fasting','blue')).toBe('Status for Fasting: blue, best condition.');
  expect(markLabel('Action','Mind','yellow',true,true)).toBe('Action for Mind: yellow, warning, not yet saved. Tap for green.');
  expect(markLabel('Status','We','unknown')).toBe('Status for We: unknown value.');
  expect(markLabel('Action','Mind','green',false)).toBe('Action for Mind: no day open.');
 });
 it('shows the circle, the square, the code, the name without its code, the toggle and Current Focus, in that order',()=>{
  const row=rowMarkup(render({onOpenRow:()=>{}}),'A1');
  const order=['aria-label="Status for Mind: blue, best condition."','aria-label="Action for Mind: green, under control. Tap for blue."',
   'class="row-code">A1','aria-label="Open A1 Mind&#x27;s page">Mind</button>','aria-label="Show A1 Mind&#x27;s 1 sub-bucket"',
   'class="row-focus">Read before bed'].map(t=>row.indexOf(t));
  expect(order.every(i=>i>=0)).toBe(true);
  expect([...order].sort((a,b)=>a-b)).toEqual(order);
  expect(row).not.toMatch(/<input|contenteditable/);
 });
 it('gives every mark a hidden "More colors" button for the palette',()=>{
  const row=rowMarkup(render(),'A1');
  expect(row).toContain('class="more-colors" aria-label="More colors, status for Mind">More colors</button>');
  expect(row).toContain('class="more-colors" aria-label="More colors, action for Mind">More colors</button>');
 });
 it('collapses a bucket’s sub-buckets behind a 44 px toggle at the row’s end, ▸ with their count (GUI page 23)',()=>{
  const html=render();
  expect(html).toMatch(/class="children-toggle" aria-expanded="false" aria-controls="([^"]+)"[^>]*>▸ 1<\/button>/);
  const id=html.match(/children-toggle" aria-expanded="false" aria-controls="([^"]+)"/)![1];
  expect(html).toContain('<ul class="sub-rows" id="'+id+'" hidden="">');
  expect(rowMarkup(html,'A1a')).toContain('aria-label="Status for Pages: yellow. Tap for green."');
 });
 it('opens the category the user came from, and shows the waiting dot and a refusal',()=>{
  const html=render({openCategory:'a',queued:[{itemId:'A1',field:'day'}],unsaved:[{itemId:'A3',field:'actionStatusDay'}]});
  expect(html).toContain('class="category-row" data-code="A" aria-label="Life" aria-expanded="true"');
  expect(rowMarkup(html,'A1')).toContain('data-waiting="true" aria-label="Action for Mind: green, under control, not yet saved. Tap for blue."');
  expect(html).toContain('Not saved. Your tracker shows white.');
 });
 it('sends nothing for an unknown value and opens no palette for it',()=>{
  const row=rowMarkup(render(),'A3');
  expect(row).toMatch(/<button type="button" class="color-trigger" aria-label="Status for We: unknown value\." aria-disabled="true" title="Change this value in the tracker\."/);
  expect(row).toContain('aria-label="More colors, status for We" aria-disabled="true"');
 });
 it('disables the squares when no day is open',()=>{
  const html=render({view:view(null)});
  expect(rowMarkup(html,'A1')).toContain('aria-label="Action for Mind: no day open." aria-disabled="true"');
  expect(rowMarkup(html,'A1')).not.toContain('aria-label="Status for Mind: blue, best condition." aria-disabled');
 });
 it('is read-only where the phase says so',()=>{
  const html=render({readOnly:true});
  expect((html.match(/class="color-trigger"/g)||[]).length).toBe((html.match(/class="color-trigger"[^>]*aria-disabled="true" title="Read-only here"/g)||[]).length);
 });
 it('says when the Daily tab has no rows',()=>{
  expect(render({view:view('2026-12-01',[])})).toContain('Your tracker&#x27;s Daily tab has no rows yet.');
 });
 it('counts buckets, not sub-buckets, in the category matrix',()=>{
  const many=[r('A','category','Life'),...Array.from({length:11},(_,i)=>r('A'+i,'bucket','Life','B'+i))];
  expect(render({view:view('2026-12-01',many)})).toContain('More than 10 buckets');
  expect((render().match(/class="matrix-column pair"/g)||[]).length).toBe(2);
 });
 it('explains how to link a tracker, in numbered steps that name the address once',()=>{
  const address='lifebuckets-chat@demo.iam.gserviceaccount.com';
  const html=renderToStaticMarkup(createElement(LinkTracker,{shareWith:address,message:'No tracker is linked to this account yet.',onLink:none}));
  expect(html).toContain('<strong>Editor</strong> with <code class="share-with">'+address+'</code>');
  expect(html.split(address).length-1).toBe(1);
  expect(html).toMatch(/<ol><li>In Google Sheets[^]*<\/li><li>Paste the spreadsheet[^]*<\/li><\/ol>/);
  expect(html).toContain('Sharing gives LifeBuckets edit access to that spreadsheet.');
  expect(html).toContain('Paste your tracker&#x27;s link');
 });
 it('shows the user’s own initial in the avatar, and a plain circle without one',()=>{
  const avatar=(initial?:string)=>renderToStaticMarkup(createElement(Avatar,{initial,'aria-expanded':false,'aria-controls':'account-panel'}));
  expect(avatar('Z')).toBe('<button class="avatar" aria-label="Account" aria-expanded="false" aria-controls="account-panel">Z</button>');
  expect(avatar()).toBe('<button class="avatar" aria-label="Account" aria-expanded="false" aria-controls="account-panel"></button>');
  expect(avatar('')).not.toMatch(/class="avatar"[^>]*>P</);
 });
});
