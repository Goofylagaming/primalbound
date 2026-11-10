import {validUsername,normaliseUsername} from './account-core.mjs';

// Resolve only operator-configured account names. Never expose an account lookup route,
// create accounts, or grant rights to community display names.
export async function resolveCommunityModerators(pool,{ids='',usernames=''}={}){
 const moderators=new Set(ids.split(',').map(value=>value.trim()).filter(Boolean));
 const names=[...new Set(usernames.split(',').map(value=>value.trim()).filter(Boolean).map(value=>{
  if(!validUsername(value))throw Error('Invalid community moderator username configuration.');
  return normaliseUsername(value);
 }))];
 for(const name of names){
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE username_lower=$1 LIMIT 2',[name]);
  if(rows.length!==1||typeof rows[0].id!=='string'||!rows[0].id||rows[0].username_lower!==name)
   throw Error('Community moderator username must match exactly one existing account.');
  moderators.add(rows[0].id);
 }
 if(!moderators.size)throw Error('Configure at least one existing moderator account before enabling the community.');
 return [...moderators];
}
