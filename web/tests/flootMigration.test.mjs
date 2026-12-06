import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
import {inspectSaveImport,commitGuestImport} from '../src/saveTransfer.js';import {restore,newSave,art} from '../src/game.js';import {SPECIES_PORTRAITS} from '../src/speciesPortraits.js';
import {isPrimeActive,effectiveGrowthStats} from '../src/growth.js';
const now=1793012400000;
export const legacy=()=>({stage:7,bones:3456,essence:22,wins:18,sound:false,claimed:[1,2],active:['rex','tri','raptor'],dinos:[['rex',23,160],['tri',14,225],['raptor',19,118],['stego',17,250],['spino',28,180]].map(([id,atk,hp],i)=>({id,atk,hp,level:4,owned:i<3,prime:i===0}))});
class Storage {data=new Map();getItem(k){return this.data.get(k)??null}setItem(k,v){this.data.set(k,String(v))}removeItem(k){this.data.delete(k)}}
test('published five-creature Floot save preserves original bytes and progress after reload',()=>{
 const raw='\n'+JSON.stringify(legacy(),null,2)+'\n',a=inspectSaveImport(JSON.parse(raw),raw,now).restored,b=restore(a,now);
 for(const k of ['stage','bones','essence','wins','sound','claimed','active'])assert.deepEqual(b[k],legacy()[k]);
 assert.equal(b.flootMigration.original,raw);assert.equal(b.dinos.find(x=>x.id==='rex').prime,true);assert.equal(b.dinos.find(x=>x.id==='rex').level,4);
 assert.equal(isPrimeActive(b.dinos.find(x=>x.id==='rex')),true);assert.equal(effectiveGrowthStats(b.dinos.find(x=>x.id==='rex')).atk,23);
});
test('editor camp conversion settles old yields and earned quests once, preserves XP and fractional work',()=>{
 const source=legacy();source.dinos.push({id:'ovir',atk:26,hp:177,level:4,owned:true,prime:false});source.active=['rex','tri','ovir'];
 source.idle={active:'quarry',lastTick:now-32000,progressSeconds:16,unclaimed:{bones:40,herbs:3,stone:4},resources:{herbs:20,stone:30},xp:{forage:100,quarry:200,track:300},craft:{claws:2,guard:3}};
 source.daily={date:'2026-10-26',wins:3,trained:2,gathered:50,claimed:['hunt']};
 const raw=JSON.stringify(source),a=inspectSaveImport(source,raw,now).restored;
 assert.equal(a.bones,source.bones+40+250+550);assert.equal(a.essence,25);assert.equal(a.idle.herbs,23);assert.equal(a.idle.stones,36);assert.equal(a.campSkills.skills.stone.xp,206);assert.equal(a.campSkills.partial['stone-ridge'],60000);assert.deepEqual(a.active,['rex','tri','monolopho']);assert.equal(a.flootMigration.original,raw);
 assert.equal(restore(a,now).bones,a.bones);assert.equal(JSON.stringify(source),raw);
});
test('duplicate imports including whitespace changes cannot rewind progress; archives are verified before writes',async()=>{
 const s=new Storage(),key='test',old=JSON.stringify(newSave(now));s.setItem(key,old);s.setItem(key+'-backup-before-import','older bytes');
 await commitGuestImport(s,key,inspectSaveImport(legacy(),JSON.stringify(legacy()),now).restored);
 const advanced=JSON.stringify({...JSON.parse(s.getItem(key)),bones:99999});s.setItem(key,advanced);
 await assert.rejects(()=>commitGuestImport(s,key,inspectSaveImport(legacy(),JSON.stringify(legacy(),null,2),now).restored),/already imported/);
 assert.equal(s.getItem(key),advanced);assert.ok([...s.data.values()].includes(old));assert.ok([...s.data.values()].includes('older bytes'));
 const blocked=new Storage();blocked.setItem(key,old);blocked.setItem=(k,v)=>{if(!k.includes('floot-original'))blocked.data.set(k,String(v))};
 await assert.rejects(()=>commitGuestImport(blocked,key,inspectSaveImport(legacy(),JSON.stringify(legacy()),now).restored),/archive/);assert.equal(blocked.getItem(key),old);
});
test('invalid legacy values and unknown species fail without editing source',()=>{
 for(const mutate of [s=>s.bones=-1,s=>s.dinos[0].id='unknown',s=>s.dinos[0].level=101,s=>s.active=['missing'],s=>s.dinos.push(s.dinos[0])]){const s=legacy();mutate(s);const before=JSON.stringify(s);assert.throws(()=>inspectSaveImport(s,before,now));assert.equal(JSON.stringify(s),before);}
});
test('a converted Web backup remains restorable without crediting old rewards again',async()=>{
 const s=new Storage(),key='recovery',converted=inspectSaveImport(legacy(),JSON.stringify(legacy()),now).restored;
 await commitGuestImport(s,key,converted);
 const backup=inspectSaveImport(JSON.parse(JSON.stringify(converted))).restored;
 await commitGuestImport(s,key,backup);
 assert.equal(JSON.parse(s.getItem(key)).bones,legacy().bones);
 assert.equal(JSON.parse(s.getItem(key)).flootMigration.original,JSON.stringify(legacy()));
});
test('all current Floot artwork is served locally with matching hashes',()=>{
 const publicDir=fileURLToPath(new URL('../public/',import.meta.url)),manifest=JSON.parse(fs.readFileSync(path.join(publicDir,'art/floot/manifest.json')));
 for(const x of manifest){const b=fs.readFileSync(path.join(publicDir,'art/floot',x.name));assert.equal(b.length,x.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),x.sha256);}
 const urls=[...art.biome,...Object.values(art.creature),...Object.values(SPECIES_PORTRAITS)];
 for(const url of urls){assert.ok(!url.includes('floot.app'));if(url.startsWith('./'))assert.ok(fs.existsSync(new URL(url,new URL('../public/',import.meta.url))),url);}
});
