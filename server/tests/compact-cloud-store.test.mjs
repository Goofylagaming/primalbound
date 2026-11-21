import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {validateCloudSave,parseJsonPayload} from '../account-core.mjs';
import {newSave,restore,speciesForDino} from '../../web/src/game.js';
import {SPECIALISATION_ROLES} from '../../web/src/specialisationState.js';
import {FIELD_SPECIALISATIONS} from '../../web/src/fieldSpecialisationState.js';
import {encodeSave,decodeSave} from '../../web/src/saveEncoding.js';
import {request as clientRequest} from '../../web/src/cloudAccounts.js';
import {heldIdentityCapacityCases} from '../../web/scripts/lib/held-identity-capacity.mjs';
const now=1793133000000;
async function setup(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-compact-')),filename=path.join(dir,'primalbound.sqlite'),pool=openSqlitePool(filename);t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['u1','Dino','dino','hash']);return {pool,filename};}
function oldSave(){const save=newSave(now);save.version=22;save.stage=7;save.researchArchive.fossils={rex:{skull:1,vertebra:2,limb:3,'rare-specimen':4}};return save;}
const read=pool=>pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['u1']);
const history=pool=>pool.query("SELECT revision,saved_at,save_data->>'stage' AS stage,save_data->>'bones' AS bones,save_data->>'wins' AS wins FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10",['u1']);
test('compact cloud upgrade retains the exact previous revision despite a recent history checkpoint',async t=>{
 const {pool}=await setup(t),first=oldSave();assert.equal(validateCloudSave(first),null);assert.equal((await persistCloudSave(pool,'u1',0,first)).revision,1);const recent={...first,stage:8};await persistCloudSave(pool,'u1',1,recent);assert.equal((await history(pool)).rows.length,1);
 const runtime=restore(recent,now),encoded=encodeSave(runtime);assert.equal(encoded.saveEncoding,4);assert.equal(validateCloudSave(encoded),null);assert.equal((await persistCloudSave(pool,'u1',2,encoded)).revision,3);const stored=(await read(pool)).rows[0];assert.deepEqual(stored.save_data,encoded);assert.deepEqual(decodeSave(stored.save_data),runtime);assert.deepEqual((await pool.query('SELECT save_data FROM pb_save_history WHERE user_id=$1 AND revision=$2',['u1',2])).rows[0].save_data,recent);
 await persistCloudSave(pool,'u1',3,encodeSave({...runtime,stage:9}));assert.deepEqual((await history(pool)).rows.map(x=>x.revision),[2,1]);assert.equal(await persistCloudSave(pool,'u1',2,encoded),null);assert.equal((await persistCloudSave(pool,'u1',4,recent)).blocked,true);assert.equal((await read(pool)).rows[0].revision,4);
});
test('failed upgrade-history preservation rolls back the compact save and original revision together',async t=>{
 const {pool}=await setup(t),old=oldSave();await persistCloudSave(pool,'u1',0,old);const wrapped={connect:async()=>{const client=await pool.connect();return {query:(sql,args)=>{if(sql.startsWith('INSERT INTO pb_save_history'))throw Error('archive unavailable');return client.query(sql,args);},release:()=>client.release()};}};
 await assert.rejects(persistCloudSave(wrapped,'u1',1,encodeSave(restore(old,now))),/archive unavailable/);const row=(await read(pool)).rows[0];assert.equal(row.revision,1);assert.deepEqual(row.save_data,old);assert.equal((await history(pool)).rows.length,0);
});
test('cloud validation rejects malformed compact data before any revision can replace the original',()=>{
 const encoded=encodeSave(restore(oldSave(),now));encoded.researchArchive.fossils.rex=[1,2];assert.match(validateCloudSave(encoded),/invalid compact data/);assert.match(validateCloudSave({...encoded,version:22}),/invalid compact data/);
});
test('real client HTTP serialization stores dense Bonds, retirement, saved pairs and all specialisations compactly and reloads in another process',async t=>{
 const {pool,filename}=await setup(t),save=heldIdentityCapacityCases().stacked;const members=save.dinos.filter(d=>d.owned).map(d=>d.id);save.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};const specialise=(d,index)=>({...d,level:Math.max(25,d.level),behaviour:Object.keys(SPECIALISATION_ROLES).filter(key=>SPECIALISATION_ROLES[key].includes(speciesForDino(d)?.role))[index%2]});save.dinos=save.dinos.map(specialise);for(const run of [save.operations.active,save.dungeons.active,save.ancientHunts.active])run.snapshot.party=run.snapshot.party.map(specialise);for(const job of save.missions.active){job.edition=2;job.fieldRoles=job.members.map(id=>{const d=save.dinos.find(d=>d.id===id);d.behaviour=FIELD_SPECIALISATIONS.find(key=>SPECIALISATION_ROLES[key].includes(speciesForDino(d)?.role));return d.behaviour;});}assert.deepEqual([...new Set(save.dinos.map(d=>d.behaviour))].sort(),['excavator','finisher','herbalist','quartermaster','sentinel','triage']);save.hatchery.pairs=Array.from({length:3},(_,i)=>['龍'.repeat(23)+(i+1),...members.slice().sort((a,b)=>b.length-a.length).slice(0,2)]);save.hatchery.favorites=[...members].sort((a,b)=>b.length-a.length).slice(0,12);const protectedCrew=new Set([...save.active,...save.missions.active.flatMap(j=>j.members),...save.operations.active.crew,...save.dungeons.active.crew,...save.ancientHunts.active.snapshot.crew]);save.dinos.forEach(d=>{if(!protectedCrew.has(d.id))d.retired=true;});assert.ok(Buffer.byteLength(JSON.stringify(save))>250000);let observed;
 const server=createServer(async(req,res)=>{try{const parts=[];for await(const chunk of req)parts.push(chunk);const raw=Buffer.concat(parts).toString('utf8'),body=parseJsonPayload(raw);assert.equal(req.method,'PUT');assert.equal(req.headers['content-type'],'application/json');observed={raw,data:body.data};const problem=validateCloudSave(body.data);if(problem)throw Object.assign(Error(problem),{status:400});const result=await persistCloudSave(pool,'u1',body.revision,body.data);res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));}catch(error){res.writeHead(error.status||500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message}));}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const native=globalThis.fetch,base='http://127.0.0.1:'+server.address().port;globalThis.fetch=(url,options)=>native(base+url,options);t.after(()=>{globalThis.fetch=native;server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
 const response=await clientRequest('/api/cloud-save',{method:'PUT',body:{revision:0,data:save}});assert.equal(response.revision,1);assert.equal(observed.data.saveEncoding,4);assert.ok(observed.data.dinos.some(d=>typeof d.behaviour==='number'));assert.ok(Buffer.byteLength(observed.raw)<260000);assert.deepEqual((await read(pool)).rows[0].save_data,encodeSave(save));
 const code=`import{openSqlitePool}from ${JSON.stringify(new URL('../sqlite-pg-compat.mjs',import.meta.url).href)};import{decodeSave}from ${JSON.stringify(new URL('../../web/src/saveEncoding.js',import.meta.url).href)};const p=openSqlitePool(process.argv[1],{create:false});const r=await p.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['u1']);process.stdout.write(JSON.stringify(decodeSave(r.rows[0].save_data)));await p.end();`;const reloaded=spawnSync(process.execPath,['--input-type=module','-e',code,filename],{encoding:'utf8'});assert.equal(reloaded.status,0,reloaded.stderr);assert.deepEqual(JSON.parse(reloaded.stdout),save);
 await assert.rejects(clientRequest('/api/cloud-save',{method:'PUT',body:{revision:1,data:{...save,padding:'x'.repeat(260000)}}}),e=>e.status===413);assert.equal((await read(pool)).rows[0].revision,1);
});
