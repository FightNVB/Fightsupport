import test from 'node:test';
import assert from 'node:assert/strict';
import {readSportschoolTable,schoolSnapshot} from '../ControlEngine/scrapers/fp_total/totalSportschoolRows.js';
const shape={getBoundingClientRect:()=>({width:100,height:20})};
const style={display:'table-row',visibility:'visible'};
const td=textContent=>({tagName:'TD',textContent});
function row(values,filler=false,hidden=false){
 return {...shape,getBoundingClientRect:()=>({width:hidden?0:100,height:20}),classList:{contains:s=>filler&&s==='filler'},children:values.map(td),querySelectorAll:()=>values.map(td),innerHTML:''};
}
function read(rows,headers=['','Organisatie naam','Plaats','Land','']){
 const grid={querySelectorAll:()=>rows};
 const table={...shape,querySelectorAll:()=>headers.map(td),closest:()=>grid};
 globalThis.document={querySelectorAll:()=>[table]};
 globalThis.getComputedStyle=()=>style;
 return readSportschoolTable();
}
test('real sportschool row with empty place and country is not mistaken for an unloaded table',()=>{
 const state=read([row(['','','','',''],true),row(['','Fixture Gym','','','Gym']),row(['','','','',''])]);
 assert.equal(state.ok,true);
 assert.equal(state.schools.length,1);
 assert.deepEqual(state.schools[0],{sportschool:'Fixture Gym',plaats:'',land:'',keurmerk_schild_gevonden:false,is_huidig:true});
 const snap=schoolSnapshot(state.schools);
 assert.equal(snap.incomplete,true);assert.equal(snap.source[0].sportschool,'Fixture Gym');assert.deepEqual(snap.verified,[]);
 assert.match(snap.message,/Plaats of land ontbreekt/);
});
test('loaded complete data preserves canonical snapshot and the latest school',()=>{
 const state=read([row(['','Fixture A','Arnhem','Nederland','Gym']),row(['','Fixture B','Antwerpen','België','Gym'])]);
 assert.equal(state.ok,true);assert.deepEqual(state.schools.map(s=>s.is_huidig),[false,true]);
 assert.deepEqual(schoolSnapshot(state.schools).verified,state.schools);
});
test('a blank, hidden or unrelated table stays a scrape failure, not a successful profile school read',()=>{
 assert.equal(read([row(['','','','','']),row(['','Hidden','Arnhem','Nederland','Gym'],false,true)]).ok,false);
 assert.equal(read([row(['','Other','Arnhem','Nederland','Gym'])],['','Naam','Plaats','Land','']).ok,false);
});
test('incomplete latest row does not make an older school the current canonical school',()=>{
 const state=read([row(['','Old Gym','Arnhem','Nederland','Gym']),row(['','New Gym','','','Gym'])]);
 assert.equal(state.schools.at(-1).sportschool,'New Gym');
 assert.deepEqual(schoolSnapshot(state.schools).verified,[]);
});
