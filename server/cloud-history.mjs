/** Recovery history is capped by revision. A device copy shares its revision and must not consume a slot.
 * On top of the cap, the last cloud checkpoint of every save format is kept for good, so the copy taken
 * just before a format change can always be restored. The SQLite adapter repeats this rule. */
export const CLOUD_HISTORY_REVISION_CAP=10;

const keptRevisions=`SELECT revision FROM (SELECT DISTINCT revision FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT ${CLOUD_HISTORY_REVISION_CAP}) AS kept_revisions UNION SELECT MAX(revision) FROM pb_save_history WHERE user_id=$1 AND archive_kind='checkpoint' GROUP BY save_data->>'version'`;

export async function trimCloudHistory(client,userId){
 await client.query(`DELETE FROM pb_save_history WHERE user_id=$1 AND revision NOT IN (${keptRevisions})`,[userId]);
}

export async function listCloudHistory(client,userId){
 return client.query(`SELECT revision,saved_at,save_data->>'stage' AS stage,save_data->>'bones' AS bones,save_data->>'wins' AS wins,save_data->>'version' AS version,archive_kind,archive_id FROM pb_save_history WHERE user_id=$1 AND revision IN (${keptRevisions}) ORDER BY revision DESC, archive_kind DESC, archive_id`,[userId]);
}

export function cleanArchiveId(value){
 if(value==null||value==="")return "";
 return typeof value==="string"&&/^[a-f0-9]{32}$/.test(value)?value:null;
}

/** Player history omits device ids. archive_id is only a way to pick one copy. */
export function publicHistoryEntry(row){
 const version=row.version===null||row.version===undefined?0:/^\d+$/.test(String(row.version))&&Number.isSafeInteger(Number(row.version))?Number(row.version):null;
 const entry={revision:row.revision,savedAt:row.saved_at,stage:Number(row.stage)||1,bones:Number(row.bones)||0,wins:Number(row.wins)||0,version,archiveKind:row.archive_kind==="device"?"device":"checkpoint"};
 if(typeof row.archive_id==="string"&&/^[a-f0-9]{32}$/.test(row.archive_id))entry.id=row.archive_id;
 return entry;
}

export async function selectArchivedSave(client,userId,revision,archiveKind,archiveId=""){
 if(archiveId)return client.query("SELECT save_data,archive_kind,archive_id FROM pb_save_history WHERE user_id=$1 AND revision=$2 AND archive_kind=$3 AND archive_id=$4",[userId,revision,archiveKind,archiveId]);
 const found=await client.query("SELECT save_data,archive_kind,archive_id FROM pb_save_history WHERE user_id=$1 AND revision=$2 AND archive_kind=$3",[userId,revision,archiveKind]);
 if(found.rowCount>1)return {rows:[],rowCount:0,ambiguous:true};
 return found;
}
