/** Desktop stub. No store library, App ID, key or network call lives here.
 * With no bridge, or when the bridge fails, the caller still receives a normal result. */
export function createSteamAdapter(options={}){
 if(options.appId!=null||options.bridge?.appId!=null)throw new Error('This build does not accept a Steam App ID.');
 const bridge=options.bridge??null;
 const reported=new Set();
 return {
  id:'steam',
  async ready(){
   if(typeof bridge?.ready!=='function')return false;
   return (await bridge.ready())===true;
  },
  async syncAchievements(ids){
   const next=(Array.isArray(ids)?ids:[]).filter(id=>typeof id==='string'&&!reported.has(id));
   if(typeof bridge?.setAchievements!=='function')return {delivered:false};
   if(next.length)await bridge.setAchievements(next);
   for(const id of next)reported.add(id);
   return {delivered:true};
  },
  async setPresence(status){
   if(typeof bridge?.setPresence!=='function')return {delivered:false};
   await bridge.setPresence(typeof status==='string'?status:'');
   return {delivered:true};
  },
  async currentIdentity(){
   if(typeof bridge?.currentUser!=='function')return {steamId:null};
   const value=await bridge.currentUser();
   return {steamId:typeof value==='string'?value:typeof value?.steamId==='string'?value.steamId:null};
  }
 };
}
