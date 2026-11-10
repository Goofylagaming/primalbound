/** Durable community records. Never reads or writes local/browser saves. */
export const COMMUNITY_SQL = Object.freeze({
 schema: `CREATE TABLE IF NOT EXISTS pb_community_gate (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL);
INSERT INTO pb_community_gate(id,revision) VALUES(1,0) ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS pb_community_records (
 kind TEXT NOT NULL, id TEXT NOT NULL, owner_id TEXT NOT NULL, group_id TEXT NOT NULL,
 data TEXT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY(kind,id)
);
CREATE INDEX IF NOT EXISTS pb_community_owner ON pb_community_records(kind,owner_id,updated_at);
CREATE INDEX IF NOT EXISTS pb_community_group ON pb_community_records(kind,group_id,updated_at);
CREATE INDEX IF NOT EXISTS pb_community_recent ON pb_community_records(kind,updated_at);`,
 lock:'SELECT revision FROM pb_community_gate WHERE id=1 FOR UPDATE',
 get:'SELECT data FROM pb_community_records WHERE kind=$1 AND id=$2',
 put:'INSERT INTO pb_community_records(kind,id,owner_id,group_id,data,updated_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(kind,id) DO UPDATE SET owner_id=excluded.owner_id,group_id=excluded.group_id,data=excluded.data,updated_at=excluded.updated_at',
 remove:'DELETE FROM pb_community_records WHERE kind=$1 AND id=$2',
 owner:'SELECT data FROM pb_community_records WHERE kind=$1 AND owner_id=$2 ORDER BY updated_at DESC,id LIMIT $3',
 group:'SELECT data FROM pb_community_records WHERE kind=$1 AND group_id=$2 ORDER BY updated_at DESC,id LIMIT $3',
 recent:'SELECT data FROM pb_community_records WHERE kind=$1 ORDER BY updated_at DESC,id LIMIT $2',
 prune:'DELETE FROM pb_community_records WHERE kind=$1 AND updated_at<$2',
 save:'SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1'
});
const parsed = result => result.rows.map(r=>JSON.parse(r.data));
export async function initializeCommunity(pool){ await pool.query(COMMUNITY_SQL.schema); }
export class CommunityStore {
 constructor(pool){this.pool=pool;}
 async transaction(work){
  const client=await this.pool.connect();
  try {
   await client.query('BEGIN');
   // One short community-only critical section; account/save transactions do not use it.
   await client.query(COMMUNITY_SQL.lock);
   const limit=n=>Math.max(1,Math.min(500,Number.isSafeInteger(n)?n:50));
   const tx={
    get:async(kind,id)=>(parsed(await client.query(COMMUNITY_SQL.get,[kind,id]))[0]||null),
    put:async(kind,id,value,owner='',group='',now=Date.now())=>{await client.query(COMMUNITY_SQL.put,[kind,id,owner,group,JSON.stringify(value),now]);return value;},
    remove:(kind,id)=>client.query(COMMUNITY_SQL.remove,[kind,id]),
    list:async(kind,{owner,group,limit:n=50}={})=>parsed(await client.query(owner!==undefined?COMMUNITY_SQL.owner:group!==undefined?COMMUNITY_SQL.group:COMMUNITY_SQL.recent,owner!==undefined?[kind,owner,limit(n)]:group!==undefined?[kind,group,limit(n)]:[kind,limit(n)])),
    prune:(kind,before)=>client.query(COMMUNITY_SQL.prune,[kind,before]),
    saved:async user=>(await client.query(COMMUNITY_SQL.save,[user])).rows[0]?.save_data||null
   };
   const result=await work(tx);
   await client.query('COMMIT');return result;
  } catch(error){try{await client.query('ROLLBACK');}catch{}throw error;}
  finally {client.release();}
 }
}
/** Extend the strict SQLite adapter only for these exact queries. */
export function sqliteCommunityQuery(db,sql,args){
 if(sql===COMMUNITY_SQL.schema){db.exec(sql);return {rows:[],rowCount:0};}
 if(sql===COMMUNITY_SQL.lock)return {rows:[db.prepare('SELECT revision FROM pb_community_gate WHERE id=1').get()],rowCount:1};
 if(!Object.values(COMMUNITY_SQL).includes(sql)||sql===COMMUNITY_SQL.save)return null;
 const statement=db.prepare(sql.replace(/\$\d+/g,'?'));
 if(sql.startsWith('SELECT')){const rows=statement.all(...args).map(r=>({...r}));return {rows,rowCount:rows.length};}
 return {rows:[],rowCount:Number(statement.run(...args).changes)};
}
