/** Keep a platform failure inside the adapter. The save is never passed through. */
import {evaluateAchievements} from './achievements.js';
import {normaliseSteamId} from './identity.js';
import {createWebAdapter} from './webAdapter.js';

function call(fn,fallback){
 try{
  if(typeof fn!=='function')return Promise.resolve(fallback);
  return Promise.resolve(fn()).then(value=>value,()=>fallback);
 }catch{return Promise.resolve(fallback);}
}
const statusText=value=>typeof value==='string'?value.slice(0,128):'';

export function isolate(adapter){
 const inner=adapter&&typeof adapter==='object'?adapter:createWebAdapter();
 const steam=inner.id==='steam';
 return {
  id:steam?'steam':'web',
  ready(){return call(()=>inner.ready(),false).then(value=>value===true);},
  async syncAchievements(save){
   let unlocked;
   try{unlocked=evaluateAchievements(save);}catch{unlocked=Object.freeze([]);}
   try{
    if(typeof inner.syncAchievements!=='function')return {ok:true,delivered:false,unlocked};
    const result=await inner.syncAchievements(unlocked);
    return {ok:true,delivered:result?.delivered===true,unlocked};
   }catch{return {ok:false,delivered:false,unlocked};}
  },
  async setPresence(text){
   const status=statusText(text);
   try{
    if(typeof inner.setPresence!=='function')return {ok:true,delivered:false};
    const result=await inner.setPresence(status);
    return {ok:true,delivered:result?.delivered===true};
   }catch{return {ok:false,delivered:false};}
  },
  async currentIdentity(){
   try{
    const hint=typeof inner.currentIdentity==='function'?await inner.currentIdentity():null;
    return {linked:false,steamId:normaliseSteamId(hint?.steamId)};
   }catch{return {linked:false,steamId:null};}
  }
 };
}
