/** Recovery history is capped by revision. A device copy shares its revision and must not consume a slot. */
export const CLOUD_HISTORY_REVISION_CAP=10;

const keptRevisions=`SELECT revision FROM (SELECT DISTINCT revision FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT ${CLOUD_HISTORY_REVISION_CAP}) AS kept_revisions`;

export async function trimCloudHistory(client,userId){
 await client.query(`DELETE FROM pb_save_history WHERE user_id=$1 AND revision NOT IN (${keptRevisions})`,[userId]);
}

export async function listCloudHistory(client,userId){
 return client.query(`SELECT revision,saved_at,save_data->>'stage' AS stage,save_data->>'bones' AS bones,save_data->>'wins' AS wins,save_data->>'version' AS version,archive_kind FROM pb_save_history WHERE user_id=$1 AND revision IN (${keptRevisions}) ORDER BY revision DESC, archive_kind DESC`,[userId]);
}
