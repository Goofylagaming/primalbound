import {normaliseUsername,validUsername} from './account-core.mjs';
import {GRANT_SQL} from './grant-admin-store.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const createdAt=value=>{
 if(value instanceof Date)return value.getTime();
 const parsed=typeof value==='number'?value:Date.parse(value);
 return Number.isFinite(parsed)?parsed:NaN;
};

/**
 * Resolve the gift-admin allowlist against accounts that already exist.
 * A missing username is skipped, so startup still succeeds. A username does
 * not reserve that name: an account created at or after usernameAccountCreatedBefore
 * (the server start) is not an administrator. Use the account UUID for an
 * account created later. Invalid entries are skipped. Nothing here creates an account.
 */
export async function resolveGrantAdministrators(pool,{ids='',usernames='',usernameAccountCreatedBefore=null}={}){
 const resolved=[];
 const seen=new Set();
 const add=id=>{if(id&&!seen.has(id)){seen.add(id);resolved.push(id);}};
 for(const id of [...new Set(String(ids).split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!UUID.test(id))continue;
  const {rows}=await pool.query('SELECT id,username_lower FROM pb_users WHERE id=$1 LIMIT 2',[id]);
  if(rows.length===1&&rows[0].id===id)add(id);
 }
 if(!Number.isFinite(usernameAccountCreatedBefore))return resolved;
 for(const username of [...new Set(String(usernames).split(',').map(x=>x.trim()).filter(Boolean))]){
  if(!validUsername(username))continue;
  const name=normaliseUsername(username);
  const {rows}=await pool.query(GRANT_SQL.userName,[name]);
  const row=rows.length===1?rows[0]:null;
  if(!row||row.username_lower!==name||typeof row.id!=='string')continue;
  if(!(createdAt(row.created_at)<usernameAccountCreatedBefore))continue;
  add(row.id);
 }
 return resolved;
}
