import {normaliseUsername,validUsername} from './account-core.mjs';
import {GRANT_SQL} from './grant-admin-store.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function configuredUsernames(usernames){
 return [...new Set(String(usernames).split(',').map(x=>x.trim()).filter(Boolean))].filter(validUsername).map(normaliseUsername);
}
/**
 * Seal every configured username at startup. A name with no account is stored
 * unbound. Later requests never create a seal, so a signup after boot cannot
 * become an operator, including after a restart. Startup still succeeds when
 * the name is missing. Use the account UUID for an account created later.
 */
export async function sealGrantAdministratorUsernames(pool,{usernames='',now=Date.now()}={}){
 const sealedAt=new Date(now).toISOString();
 for(const name of configuredUsernames(usernames)){
  if((await pool.query(GRANT_SQL.usernameSeal,[name])).rows[0])continue;
  const found=(await pool.query(GRANT_SQL.userName,[name])).rows;
  const current=found.length===1&&found[0].username_lower===name&&typeof found[0].id==='string'?found[0].id:null;
  await pool.query(GRANT_SQL.insertUsernameSeal,[name,current,sealedAt]);
 }
}
/** Read the startup seal. This does not bind a username that was not sealed yet. */
export async function resolveGrantAdministrators(pool,{ids='',usernames=''}={}){
 const resolved=[];
 const seen=new Set();
 const add=id=>{if(id&&!seen.has(id)){seen.add(id);resolved.push(id);}};
 for(const id of [...new Set(String(ids).split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!UUID.test(id))continue;
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE id=$1 LIMIT 2',[id]);
  if(rows.length===1&&rows[0].id===id)add(id);
 }
 for(const name of configuredUsernames(usernames)){
  const sealed=(await pool.query(GRANT_SQL.usernameSeal,[name])).rows[0];
  if(!sealed?.user_id)continue;
  const found=(await pool.query(GRANT_SQL.userName,[name])).rows;
  if(found.length===1&&found[0].id===sealed.user_id&&found[0].username_lower===name)add(sealed.user_id);
 }
 return resolved;
}
