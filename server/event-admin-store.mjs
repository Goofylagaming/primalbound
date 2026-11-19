/** Dedicated, durable event-control records; these operations never edit player saves. */
export const EVENT_ADMIN_SQL=Object.freeze({
 schema:`CREATE TABLE IF NOT EXISTS pb_event_control (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pb_event_audit (revision INTEGER PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, data TEXT NOT NULL);`,
 seed:'INSERT INTO pb_event_control(id,data) SELECT 1,$1 WHERE NOT EXISTS(SELECT 1 FROM pb_event_audit) ON CONFLICT(id) DO NOTHING',
 lock:'SELECT data FROM pb_event_control WHERE id=1 FOR UPDATE',
 put:'UPDATE pb_event_control SET data=$1 WHERE id=1',
 audit:'INSERT INTO pb_event_audit(revision,request_id,data) VALUES($1,$2,$3)',
 request:'SELECT data FROM pb_event_audit WHERE request_id=$1',
 revision:'SELECT data FROM pb_event_audit WHERE revision=$1',
 page:'SELECT data FROM pb_event_audit WHERE revision<$1 ORDER BY revision DESC LIMIT $2'
});
const decode=result=>result.rows.map(row=>JSON.parse(row.data));
export async function initializeEventAdministration(pool,now=Date.now()){
 await pool.query(EVENT_ADMIN_SQL.schema);
 const state={version:1,managed:false,revision:0,createdAt:now,bootstrapSeason:null,published:null,draft:null,enrollmentPaused:false,lockedAt:null,closedAt:null};
 // Retained audit history means this database has already been managed. A lost
 // control row must be recovered coherently, never replaced by an unmanaged row.
 await pool.query(EVENT_ADMIN_SQL.seed,[JSON.stringify(state)]);
}
export class EventAdminStore{
 constructor(pool){this.pool=pool;}
 async transaction(work){
  const client=await this.pool.connect();
  try{
   await client.query('BEGIN');
   const locked=decode(await client.query(EVENT_ADMIN_SQL.lock));
   if(locked.length!==1)throw Error('The durable event-control record is unavailable.');
   const tx={
    state:locked[0],
    put:async state=>{const result=await client.query(EVENT_ADMIN_SQL.put,[JSON.stringify(state)]);if(result.rowCount!==1)throw Error('The durable event-control record changed unexpectedly.');tx.state=state;},
    append:entry=>client.query(EVENT_ADMIN_SQL.audit,[entry.revision,entry.requestId,JSON.stringify(entry)]),
    request:async id=>decode(await client.query(EVENT_ADMIN_SQL.request,[id]))[0]||null,
    revision:async id=>decode(await client.query(EVENT_ADMIN_SQL.revision,[id]))[0]||null,
    page:async(before,limit)=>decode(await client.query(EVENT_ADMIN_SQL.page,[before,limit]))
   };
   const result=await work(tx);
   await client.query('COMMIT');return result;
  }catch(error){try{await client.query('ROLLBACK');}catch{}throw error;}
  finally{client.release();}
 }
}
/** The compatibility layer accepts only this module's exact SQL vocabulary. */
export function sqliteEventAdminQuery(db,sql,args){
 if(sql===EVENT_ADMIN_SQL.schema){db.exec(sql);return {rows:[],rowCount:0};}
 if(sql===EVENT_ADMIN_SQL.lock){const row=db.prepare('SELECT data FROM pb_event_control WHERE id=1').get();return {rows:row?[{...row}]:[],rowCount:row?1:0};}
 if(!Object.values(EVENT_ADMIN_SQL).includes(sql))return null;
 const statement=db.prepare(sql.replace(/\$\d+/g,'?'));
 if(sql.startsWith('SELECT')){const rows=statement.all(...args).map(row=>({...row}));return {rows,rowCount:rows.length};}
 return {rows:[],rowCount:Number(statement.run(...args).changes)};
}
