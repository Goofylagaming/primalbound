/** Browser platform. It records nothing and never talks to a store. */
export function createWebAdapter(){
 return {
  id:'web',
  async ready(){return true;},
  async syncAchievements(){return {delivered:false};},
  async setPresence(){return {delivered:false};},
  async currentIdentity(){return {};}
 };
}
