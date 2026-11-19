import {normaliseUsername,validUsername} from './account-core.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Event scheduling is an explicit operator grant, independent of community moderation. */
export async function resolveEventAdministrators(pool,{ids='',usernames=''}={}){
 const resolved=new Set();
 for(const id of [...new Set(ids.split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!UUID.test(id))throw Error('Invalid event administrator account ID configuration.');
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE id=$1 LIMIT 2',[id]);
  if(rows.length!==1||rows[0].id!==id)throw Error('Event administrator ID must match exactly one existing account.');
  resolved.add(id);
 }
 for(const username of [...new Set(usernames.split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!validUsername(username))throw Error('Invalid event administrator username configuration.');
  const name=normaliseUsername(username);
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE username_lower=$1 LIMIT 2',[name]);
  if(rows.length!==1||typeof rows[0].id!=='string'||rows[0].username_lower!==name)throw Error('Event administrator username must match exactly one existing account.');
  resolved.add(rows[0].id);
 }
 if(!resolved.size)throw Error('Configure at least one existing event administrator account before enabling event controls.');
 return [...resolved];
}
