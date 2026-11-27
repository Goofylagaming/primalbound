import {normaliseUsername,validUsername} from './account-core.mjs';
import {GRANT_SQL} from './grant-admin-store.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Resolve the gift-admin allowlist. A missing username does not stop startup.
 * The first time a configured username is seen, it is sealed to the account
 * that already has that name, or to nobody. A later signup cannot take it,
 * including after a restart. Use the account UUID for an account created later.
 */
export async function resolveGrantAdministrators(pool,{ids='',usernames='',now=Date.now()}={}){
 const resolved=[];
 const seen=new Set();
 const add=id=>{if(id&&!seen.has(id)){seen.add(id);resolved.push(id);}};
 for(const id of [...new Set(String(ids).split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!UUID.test(id))continue;
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE id=$1 LIMIT 2',[id]);
  if(rows.length===1&&rows[0].id===id)add(id);
 }
 for(const username of [...new Set(String(usernames).split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!validUsername(username))continue;
  const name=normaliseUsername(username);
  let sealed=(await pool.query(GRANT_SQL.usernameSeal,[name])).rows[0]||null;
  if(!sealed){
   const found=(await pool.query(GRANT_SQL.userName,[name])).rows;
   const current=found.length===1&&found[0].username_lower===name&&typeof found[0].id==='string'?found[0].id:null;
   await pool.query(GRANT_SQL.insertUsernameSeal,[name,current,new Date(now).toISOString()]);
   sealed=(await pool.query(GRANT_SQL.usernameSeal,[name])).rows[0]||null;
  }
  if(!sealed?.user_id)continue;
  const found=(await pool.query(GRANT_SQL.userName,[name])).rows;
  if(found.length===1&&found[0].id===sealed.user_id&&found[0].username_lower===name)add(sealed.user_id);
 }
 return resolved;
}
