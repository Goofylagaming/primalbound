import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';

const built=await build({entryPoints:[fileURLToPath(new URL('../src/GrantAdminPage.jsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
const module={exports:{}};
new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
const {GrantAdminWorkspace,grantRequest}=module.exports;
const noticeBuilt=await build({entryPoints:[fileURLToPath(new URL('../src/PendingGrantNotice.jsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
const noticeModule={exports:{}};
new Function('require','module','exports',noticeBuilt.outputFiles[0].text)(createRequire(import.meta.url),noticeModule,noticeModule.exports);
const {PendingGrantNoticeView}=noticeModule.exports;

const fields={accountId:'admin',catalogue:null,grants:[],audit:[],busy:false,message:'',preview:null,target:'player',player:'',cutoff:'',amounts:{bones:''},gearId:'',gearCount:'1',selected:[],level:'1',reason:'',onPreview(){},onConfirm(){},onClose(){},onRefresh(){},setTarget(){},setPlayer(){},setCutoff(){},setAmounts(){},setGearId(){},setGearCount(){},setSelected(){},setLevel(){},setReason(){}};

test('the gift form previews before confirm and lists catalogue fields',()=>{
 const html=renderToStaticMarkup(React.createElement(GrantAdminWorkspace,fields));
 assert.match(html,/Who receives it/);
 assert.match(html,/Player/);
 assert.match(html,/All current accounts/);
 assert.match(html,/Compensation campaign/);
 assert.match(html,/aria-label="Bones"/);
 assert.match(html,/aria-label="Catalogue gear"/);
 assert.match(html,/Reason/);
 assert.match(html,/>Preview</);
 assert.match(html,/disabled="">Confirm/);
 assert.match(html,/No gifts recorded yet/);
});

test('a confirmed preview explains that nothing is saved yet',()=>{
 const html=renderToStaticMarkup(React.createElement(GrantAdminWorkspace,{...fields,preview:{summary:{players:2,laterSignups:true}}}));
 assert.match(html,/Preview only · Nothing saved yet/);
 assert.match(html,/2 current accounts/);
 assert.match(html,/later signups before the cutoff/);
 assert.match(html,/>Confirm</);
 assert.doesNotMatch(html,/disabled="">Confirm/);
});

test('a player username and an account id build different targets',()=>{
 assert.deepEqual(grantRequest({target:'player',player:'Ada',cutoff:'',amounts:{bones:'10'},selected:[],level:'4',reason:'Welcome back'}).target,{type:'player',username:'Ada'});
 assert.equal(grantRequest({target:'player',player:'11111111-1111-4111-8111-111111111111',amounts:{},selected:[],level:'1',reason:'x'}).target.userId,'11111111-1111-4111-8111-111111111111');
 assert.equal(grantRequest({target:'all',player:'',amounts:{bones:'0'},selected:[],level:'1',reason:'x'}).target.type,'all');
});

test('the claim notice appears for a waiting gift and stays after the device save changes',()=>{
 const gift={id:'gift-1',reason:'Compensation for the lost database'};
 let html=renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[gift],onClaim(){}}));
 assert.match(html,/A gift is waiting on your account/);
 assert.match(html,/Compensation for the lost database/);
 assert.match(html,/>Claim</);
 html=renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[gift],saveToken:'kept-this-device',onClaim(){}}));
 assert.match(html,/>Claim</);
 assert.equal(renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[],onClaim(){}})),'');
});

test('claim stays hidden until this device and the cloud save are confirmed',()=>{
 const html=renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[{id:'gift-1',reason:'Compensation'}],canClaim:false,onClaim(){}}));
 assert.match(html,/Choose which save to keep before claiming it/);
 assert.doesNotMatch(html,/>Claim</);
});

test('unsynced local progress hides claim until the cloud copy matches',()=>{
 const html=renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[{id:'gift-1'}],canClaim:false,hold:'sync',onClaim(){}}));
 assert.match(html,/Save this device to the cloud before claiming it/);
 assert.doesNotMatch(html,/>Claim</);
});

test('a capacity refusal keeps the claim button and explains the missing slots',()=>{
 const html=renderToStaticMarkup(React.createElement(PendingGrantNoticeView,{pending:[{id:'gift-1'}],message:'The bag needs 2 more slots. The gift is still waiting.',onClaim(){}}));
 assert.match(html,/2 more slots/);
 assert.match(html,/>Claim</);
});
