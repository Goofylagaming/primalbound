import test from 'node:test';
import assert from 'node:assert/strict';
import {communityRequest,communityActionReview} from '../src/communityClient.js';
for(const pathname of ['/','/web/','/primalbound/'])test('community requests use mounted same-origin API on '+pathname,async()=>{
 let seen;const result=await communityRequest('/api/community/me',{pathname,fetcher:async(url,options)=>{seen={url,options};return {ok:true,json:async()=>({profile:null})};}});
 assert.equal(seen.url,pathname==='/'?'/api/community/me':pathname+'api/community/me');assert.equal(seen.options.credentials,'same-origin');assert.equal(seen.options.cache,'no-store');assert.equal(seen.options.body,undefined);assert.equal(result.profile,null);
});
test('review binds actions to the account used in the preview',()=>{const state={accountId:'own-account'},request={action:'pack-leave',revision:3},review=communityActionReview(state,request);assert.deepEqual(review,{...request,accountId:'own-account'});assert.equal(Object.hasOwn(request,'accountId'),false);assert.throws(()=>communityActionReview(null,request));});
test('unknown/external endpoints are never fetched',async()=>{for(const url of ['https://evil.example','/api/cloud-save','//evil.example/api/community/me'])await assert.rejects(()=>communityRequest(url,{fetcher:()=>{throw Error('should not run');}}),/Invalid community/);});
for(const status of [401,403,409,429,503])test('HTTP '+status+' preserves reason and does not claim a successful mutation',async()=>{await assert.rejects(()=>communityRequest('/api/community/actions',{body:{action:'pack-leave'},fetcher:async()=>({ok:false,status,json:async()=>({error:'Action blocked'})})}),e=>e.status===status&&e.message==='Action blocked');});
test('POST serializes only the explicit community command',async()=>{let sent;await communityRequest('/api/community/actions',{body:{action:'profile-hide',accountId:'owner'},fetcher:async(url,o)=>{sent=o;return {ok:true,json:async()=>({profile:{}})};}});assert.equal(sent.method,'POST');assert.deepEqual(JSON.parse(sent.body),{action:'profile-hide',accountId:'owner'});assert.equal(sent.headers['Content-Type'],'application/json');});
