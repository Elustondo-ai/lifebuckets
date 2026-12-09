import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import LifeMap,{StatusIndicator,LinkTracker} from './LifeMap';
import {makeMapView,type TrackerRow} from '../../data/model';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',extra:Partial<TrackerRow>={}):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status:'white',actionStatusDay:'white',currentFocus:'',...extra});
const rows=[r('A','category','Life'),r('A1','bucket','Life','Mind','',{status:'blue',actionStatusDay:'green',currentFocus:'Read before bed'}),
 r('A1a','sub-bucket','Life','Mind','Pages',{status:'yellow'}),r('A3','bucket','Life','We','',{status:'unknown'})];
const cycle=(openDay:string|null)=>({phase:openDay?'plan' as const:'new-day' as const,revision:0,changedAt:null,openedAt:null,
 lastClosedDay:null,closedAt:null,checkIn:openDay?{energy:null,moods:[],note:null}:null});
const view=(openDay:string|null='2026-12-01',list=rows)=>makeMapView({openDay,cycle:cycle(openDay),rows:list,readAt:'2026-12-01T12:00:00Z'});
const none=async()=>{};
function render(props:Record<string,unknown>={}){
 return renderToStaticMarkup(createElement(LifeMap,{view:view(),onSignOut:()=>{},onEdit:none,onCloseDay:none,onLink:none,...props} as any));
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
 it('shows the circle, the square, the code, the name and Current Focus, in that order',()=>{
  const row=rowMarkup(render(),'A1');
  const order=['Edit status for Mind','Edit action for Mind','class="row-code">A1','Mind<span class="chevron"','class="row-focus">Read before bed'].map(t=>row.indexOf(t));
  expect(order.every(i=>i>=0)).toBe(true);
  expect([...order].sort((a,b)=>a-b)).toEqual(order);
  expect(row).not.toMatch(/<input|contenteditable/);
 });
 it('collapses a bucket’s sub-buckets behind its own control',()=>{
  const html=render();
  expect(html).toMatch(/class="row-name bucket-toggle" aria-expanded="false" aria-controls="([^"]+)"/);
  const id=html.match(/bucket-toggle" aria-expanded="false" aria-controls="([^"]+)"/)![1];
  expect(html).toContain('<ul class="sub-rows" id="'+id+'" hidden="">');
  expect(rowMarkup(html,'A1a')).toContain('Edit status for Pages: yellow');
 });
 it('offers no palette for an unknown value',()=>{
  const row=rowMarkup(render(),'A3');
  expect(row).toMatch(/<button class="color-trigger" disabled="" aria-label="Edit status for We: unknown value"[^>]*title="Change this value in the tracker\."/);
 });
 it('disables the squares when no day is open',()=>{
  const html=render({view:view(null)});
  expect(html).toContain('No day is open. A new day opens on your next visit.');
  expect(rowMarkup(html,'A1')).toMatch(/disabled="" aria-label="Edit action for Mind: no day open"/);
  expect(rowMarkup(html,'A1')).not.toMatch(/disabled="" aria-label="Edit status/);
 });
 it('is read-only offline, with the time the copy was loaded',()=>{
  const html=render({offline:'2026-12-01T12:05:00Z'});
  expect(html).toContain('Offline · loaded ');
  expect(html).toContain(' · read-only');
  expect((html.match(/class="color-trigger"/g)||[]).length).toBe((html.match(/class="color-trigger" disabled=""/g)||[]).length);
 });
 it('counts buckets, not sub-buckets, in the category matrix',()=>{
  const many=[r('A','category','Life'),...Array.from({length:11},(_,i)=>r('A'+i,'bucket','Life','B'+i))];
  expect(render({view:view('2026-12-01',many)})).toContain('More than 10 buckets');
  expect((render().match(/class="matrix-column"/g)||[]).length).toBe(2);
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
  expect(render({initial:'Z'})).toContain('<button class="avatar" aria-label="Account" aria-expanded="false" aria-controls="account-panel">Z</button>');
  expect(render()).toContain('<button class="avatar" aria-label="Account" aria-expanded="false" aria-controls="account-panel"></button>');
  expect(render({initial:''})).not.toMatch(/class="avatar"[^>]*>P</);
 });
});
