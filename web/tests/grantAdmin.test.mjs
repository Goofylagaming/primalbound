import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGrantAdminClient,claimPendingGrants,claimAllPending,giftClaimReady,giftClaimHold,rememberClaimRequestId,batchClaimRequestId} from '../src/grantAdminClient.js';

const ACCOUNT='11111111-1111-4111-8111-111111111111';
const response=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});

test('claim sends the save revision and confirmation header',async()=>{
 let sent;
 const client=createGrantAdminClient({pathname:'/web/',fetcher:async(path,options)=>{sent={path,options};return response({revision:2,save:{bones:1},claimedIds:['a']});}});
 const result=await client.claim(ACCOUNT,{grantIds:['a'],revision:1,requestId:'44444444-4444-4444-8444-444444444444'});
 assert.equal(sent.path,'/web/api/grants/claim');
 assert.equal(sent.options.headers['X-Primalbound-Grant-Admin'],'1');
 assert.equal(sent.options.headers['X-Primalbound-Account'],ACCOUNT);
 assert.equal(JSON.parse(sent.options.body).revision,1);
 assert.equal(result.revision,2);
});

test('a stale claim refreshes the save once and retries the same request',async()=>{
 const sent=[];
 const client=createGrantAdminClient({fetcher:async(path,options)=>{
  sent.push(JSON.parse(options.body));
  if(sent.length===1)return response({error:'The cloud save changed. The gift stays pending.',stale:true,pending:true,revision:4},409);
  return response({revision:5,save:{bones:70},claimedIds:sent[0].grantIds});
 }});
 let refreshed=0;
 const accepted=[];
 const result=await claimPendingGrants({
  client,accountId:ACCOUNT,grantIds:['gift-1'],revision:3,requestId:'55555555-5555-4555-8555-555555555555',
  refreshRevision:async()=>{refreshed++;return {revision:4};},
  acceptSave:async save=>accepted.push(save)
 });
 assert.equal(refreshed,1);
 assert.equal(sent[0].requestId,sent[1].requestId);
 assert.equal(sent[0].revision,3);assert.equal(sent[1].revision,4);
 assert.equal(result.save.bones,70);
 assert.equal(accepted.length,1);
});

test('a full bag is not retried and the gift stays waiting',async()=>{
 let calls=0;
 const client=createGrantAdminClient({fetcher:async()=>{calls++;return response({error:'The equipment bag needs 2 more slots. The gift stays pending.',pending:true,slotsNeeded:2},409);}});
 await assert.rejects(claimPendingGrants({client,accountId:ACCOUNT,grantIds:['gift-1'],revision:1,requestId:'66666666-6666-4666-8666-666666666666',refreshRevision:async()=>{throw Error('should not refresh');}}),error=>error.slotsNeeded===2&&error.pending===true);
 assert.equal(calls,1);
});

test('more than twenty gifts are claimed in stable batches',async()=>{
 const sent=[];
 const client=createGrantAdminClient({fetcher:async(path,options)=>{
  const body=JSON.parse(options.body);sent.push(body);
  return response({revision:1+sent.length,save:{bones:sent.length},claimedIds:body.grantIds});
 }});
 const ids=Array.from({length:21},(_,index)=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(index).padStart(12,'0'));
 const requestId='55555555-5555-4555-8555-555555555555';
 await claimAllPending({client,accountId:ACCOUNT,grantIds:ids,revision:1,requestId,acceptSave(){}});
 assert.equal(sent.length,2);
 assert.equal(sent[0].grantIds.length,20);
 assert.equal(sent[1].grantIds.length,1);
 assert.equal(sent[0].requestId,requestId);
 assert.equal(sent[1].requestId,batchClaimRequestId(requestId,1));
 assert.equal(sent[1].revision,2);
});

test('a lost claim keeps the same request id for the next click',()=>{
 const storage={items:new Map(),getItem(key){return this.items.get(key)||null;},setItem(key,value){this.items.set(key,value);},removeItem(key){this.items.delete(key);}};
 const first=rememberClaimRequestId(ACCOUNT,storage,['gift-1']);
 assert.equal(rememberClaimRequestId(ACCOUNT,storage,['gift-1']),first);
 assert.notEqual(rememberClaimRequestId(ACCOUNT,storage,['gift-2']),first);
 assert.equal(giftClaimReady({connected:true,decision:'continue',cloudSaveSettled:()=>true}),true);
 assert.equal(giftClaimReady({connected:true,decision:'continue',cloudSaveSettled:()=>false}),false);
 assert.equal(giftClaimHold({connected:true,decision:'continue',cloudSaveSettled:()=>false}),'sync');
 assert.equal(giftClaimReady({connected:false,decision:'choose'}),false);
 assert.equal(giftClaimReady({connected:true,decision:'choose'}),false);
 assert.equal(giftClaimReady({connected:true,decision:'link'}),false);
});

test('keep this device is not a path that clears pending gifts',()=>{
 const source=readFileSync(new URL('../src/cloudConflictClient.js',import.meta.url),'utf8');
 const choice=source.slice(source.indexOf('export async function applyConflictChoice'),source.indexOf('export async function applyConflictChoice')+1800);
 assert.equal(choice.includes('/api/grants'),false);
 assert.match(readFileSync(new URL('../src/PendingGrantNotice.jsx',import.meta.url),'utf8'),/client\.pending/);
 assert.match(readFileSync(new URL('../src/cloudAccounts.js',import.meta.url),'utf8'),/function acceptServerSave/);
 assert.match(readFileSync(new URL('../src/cloudAccounts.js',import.meta.url),'utf8'),/function cloudSaveSettled\(\)\{return [^}]*!sending\.current/);
});
