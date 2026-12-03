// Rolling windows are inclusive of the cutoff instant. A save counts when
// pb_saves.updated_at or pb_save_history.saved_at falls inside the window.
// A device sync (pb_save_devices.last_synced_at) is not a save update.
const DAY=24*60*60*1000;

export const PLAYER_COUNT_SQLITE='SELECT /* primalbound-player-counts */ 1';

export const PLAYER_COUNT_POSTGRES=`SELECT
 (SELECT count(*)::int FROM pb_users) AS accounts_total,
 (SELECT count(*)::int FROM pb_users WHERE created_at >= $1::timestamptz) AS accounts_24h,
 (SELECT count(*)::int FROM pb_users WHERE created_at >= $2::timestamptz) AS accounts_7d,
 (SELECT count(*)::int FROM pb_users WHERE created_at >= $3::timestamptz) AS accounts_30d,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE updated_at >= $1::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE saved_at >= $1::timestamptz
 ) AS active_24h_users) AS active_24h,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE updated_at >= $2::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE saved_at >= $2::timestamptz
 ) AS active_7d_users) AS active_7d,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE updated_at >= $3::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE saved_at >= $3::timestamptz
 ) AS active_30d_users) AS active_30d,
 (SELECT count(*)::int FROM pb_sessions WHERE expires_at > $4::timestamptz) AS sessions,
 (SELECT count(*)::int FROM pb_users WHERE id = $5::uuid) AS self_accounts,
 (SELECT count(*)::int FROM pb_users WHERE id = $5::uuid AND created_at >= $1::timestamptz) AS self_accounts_24h,
 (SELECT count(*)::int FROM pb_users WHERE id = $5::uuid AND created_at >= $2::timestamptz) AS self_accounts_7d,
 (SELECT count(*)::int FROM pb_users WHERE id = $5::uuid AND created_at >= $3::timestamptz) AS self_accounts_30d,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE user_id = $5::uuid AND updated_at >= $1::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE user_id = $5::uuid AND saved_at >= $1::timestamptz
 ) AS self_active_24h_users) AS self_active_24h,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE user_id = $5::uuid AND updated_at >= $2::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE user_id = $5::uuid AND saved_at >= $2::timestamptz
 ) AS self_active_7d_users) AS self_active_7d,
 (SELECT count(*)::int FROM (
   SELECT user_id FROM pb_saves WHERE user_id = $5::uuid AND updated_at >= $3::timestamptz
   UNION
   SELECT user_id FROM pb_save_history WHERE user_id = $5::uuid AND saved_at >= $3::timestamptz
 ) AS self_active_30d_users) AS self_active_30d,
 (SELECT count(*)::int FROM pb_sessions WHERE user_id = $5::uuid AND expires_at > $4::timestamptz) AS self_sessions`;

export function playerCountArgs(userId,now){
 return [
  new Date(now-DAY).toISOString(),
  new Date(now-7*DAY).toISOString(),
  new Date(now-30*DAY).toISOString(),
  new Date(now).toISOString(),
  userId,
 ];
}

function tally(value){
 if(typeof value==='bigint')value=Number(value);
 if(typeof value==='string'&&/^[0-9]+$/.test(value))value=Number(value);
 if(!Number.isSafeInteger(value)||value<0)throw Object.assign(Error('Player counts are unavailable.'),{status:503});
 return value;
}
function subtract(total,part){
 const value=total-part;
 if(value<0)throw Object.assign(Error('Player counts are unavailable.'),{status:503});
 return value;
}

export function publicPlayerCounts(row){
 const n=key=>tally(row?.[key]);
 const accounts={total:n('accounts_total'),last24h:n('accounts_24h'),last7d:n('accounts_7d'),last30d:n('accounts_30d')};
 const activeAccounts={last24h:n('active_24h'),last7d:n('active_7d'),last30d:n('active_30d')};
 const unexpiredSessions=n('sessions');
 return {
  accounts,
  activeAccounts,
  unexpiredSessions,
  excludingYou:{
   accounts:{
    total:subtract(accounts.total,n('self_accounts')),
    last24h:subtract(accounts.last24h,n('self_accounts_24h')),
    last7d:subtract(accounts.last7d,n('self_accounts_7d')),
    last30d:subtract(accounts.last30d,n('self_accounts_30d')),
   },
   activeAccounts:{
    last24h:subtract(activeAccounts.last24h,n('self_active_24h')),
    last7d:subtract(activeAccounts.last7d,n('self_active_7d')),
    last30d:subtract(activeAccounts.last30d,n('self_active_30d')),
   },
   unexpiredSessions:subtract(unexpiredSessions,n('self_sessions')),
  },
 };
}

function activeCount(db,cutoff,userId){
 if(userId)return db.prepare(`SELECT count(*) AS n FROM (
   SELECT user_id FROM pb_saves WHERE user_id=? AND updated_at>=?
   UNION
   SELECT user_id FROM pb_save_history WHERE user_id=? AND saved_at>=?
  )`).get(userId,cutoff,userId,cutoff).n;
 return db.prepare(`SELECT count(*) AS n FROM (
   SELECT user_id FROM pb_saves WHERE updated_at>=?
   UNION
   SELECT user_id FROM pb_save_history WHERE saved_at>=?
  )`).get(cutoff,cutoff).n;
}

export function sqlitePlayerCountRow(db,args){
 const [day,week,month,instant,userId]=args;
 const n=(sql,...params)=>db.prepare(sql).get(...params).n;
 return {
  accounts_total:n('SELECT count(*) AS n FROM pb_users'),
  accounts_24h:n('SELECT count(*) AS n FROM pb_users WHERE created_at>=?',day),
  accounts_7d:n('SELECT count(*) AS n FROM pb_users WHERE created_at>=?',week),
  accounts_30d:n('SELECT count(*) AS n FROM pb_users WHERE created_at>=?',month),
  active_24h:activeCount(db,day),
  active_7d:activeCount(db,week),
  active_30d:activeCount(db,month),
  sessions:n('SELECT count(*) AS n FROM pb_sessions WHERE expires_at>?',instant),
  self_accounts:n('SELECT count(*) AS n FROM pb_users WHERE id=?',userId),
  self_accounts_24h:n('SELECT count(*) AS n FROM pb_users WHERE id=? AND created_at>=?',userId,day),
  self_accounts_7d:n('SELECT count(*) AS n FROM pb_users WHERE id=? AND created_at>=?',userId,week),
  self_accounts_30d:n('SELECT count(*) AS n FROM pb_users WHERE id=? AND created_at>=?',userId,month),
  self_active_24h:activeCount(db,day,userId),
  self_active_7d:activeCount(db,week,userId),
  self_active_30d:activeCount(db,month,userId),
  self_sessions:n('SELECT count(*) AS n FROM pb_sessions WHERE user_id=? AND expires_at>?',userId,instant),
 };
}

function usesSqlite(pool){
 return typeof pool?.raw?.prepare==='function';
}

export async function readPlayerCounts(pool,userId,now=Date.now()){
 const args=playerCountArgs(userId,now);
 const result=await pool.query(usesSqlite(pool)?PLAYER_COUNT_SQLITE:PLAYER_COUNT_POSTGRES,args);
 return publicPlayerCounts(result?.rows?.[0]);
}
