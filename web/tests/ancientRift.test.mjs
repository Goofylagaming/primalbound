import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {beginRift,enterRiftRoute,chooseRiftPerk,bankRift,riftToken} from '../src/ancientRift.js';
import {riftRoutes} from '../src/ancientRiftRoutes.js';

test('Rift uses a frozen pack and deterministic fights, then banks held Bones once',()=>{
 const save=newSave(0);
 assert.equal(beginRift(save,0,1).ok,false);
 save.stage=10001;
 for(const dino of save.dinos.filter(dino=>dino.owned)){dino.hp=1e8;dino.atk=1e8;}
 const seed=Array.from({length:50},(_,i)=>i).find(i=>riftRoutes(i,0).includes('battle'));
 const started=beginRift(save,0,seed);
 assert.ok(started.ok,started.reason);
 const initial=started.save.ancientRift.active,token=riftToken(initial);
 const changed={...started.save,dinos:started.save.dinos.map(dino=>({...dino,atk:1,hp:1}))};
 const won=enterRiftRoute(changed,'battle',token);
 assert.ok(won.ok,won.reason);
 assert.deepEqual(won.save.ancientRift.active,enterRiftRoute(started.save,'battle',token).save.ancientRift.active);
 assert.equal(won.save.ancientRift.active.status,'perk');
 assert.equal(won.save.bones,save.bones);
 const reloaded=restore(JSON.parse(JSON.stringify(won.save)),0);
 assert.deepEqual(reloaded.ancientRift,won.save.ancientRift);
 assert.throws(()=>restore({...won.save,ancientRift:{...won.save.ancientRift,active:{...won.save.ancientRift.active,heldBones:-1}}},0),/Invalid Ancient Rift/);
 assert.equal(enterRiftRoute(won.save,'battle',token).ok,false);
 const perk=chooseRiftPerk(won.save,'fury',riftToken(won.save.ancientRift.active));
 assert.ok(perk.ok);
 const settlement=riftToken(perk.save.ancientRift.active),banked=bankRift(perk.save,settlement);
 assert.equal(banked.bones,100);
 assert.equal(banked.save.bones,save.bones+100);
 assert.equal(banked.save.ancientRift.weekly.depth,1);
 assert.equal(bankRift(banked.save,settlement).ok,false);
});
