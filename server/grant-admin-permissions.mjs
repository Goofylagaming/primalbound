import {normaliseUsername,validUsername} from './account-core.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Resolve the gift-admin allowlist against accounts that exist right now.
 * A configured username that has not registered yet is skipped. The server
 * still boots, and a later request can pick that account up after it exists.
 * Invalid entries are skipped. Nothing here creates an account.
 */
export async function resolveGrantAdministrators(pool,{ids='',usernames=''}={}){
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
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE username_lower=$1 LIMIT 2',[name]);
  if(rows.length===1&&typeof rows[0].id==='string'&&rows[0].username_lower===name)add(rows[0].id);
 }
 return resolved;
}
