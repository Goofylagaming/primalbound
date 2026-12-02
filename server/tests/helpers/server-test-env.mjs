// Child env for a spawned production server. Render injects the service env into
// the build, and a copied process.env turns operator flags on without a database.
// Strip those flags, database credentials, and other secret or host variables,
// then leave gift, event, and community administration off unless the test opts in.
const RUNTIME_KEYS=new Set([
 'DATABASE_URL','DATABASE_SSL','DATABASE_RECOVERY_WINDOW_DAYS','TEMP_DATABASE',
 'STAGING_TEST_ONLY','GAME_BASE_PATH','PORT',
]);

function inheritedRuntimeOrSecret(key){
 if(key.startsWith('PRIMALBOUND_'))return true;
 if(RUNTIME_KEYS.has(key))return true;
 if(/^(DATABASE_|PG|REDIS_|AWS_|S3_|MINIO_|RENDER_)/.test(key))return true;
 if(/(SECRET|PASSWORD|PASSWD|TOKEN|CREDENTIAL|API_KEY|ACCESS_KEY|PRIVATE_KEY)/i.test(key))return true;
 if(/(^|_)(URL|URI|DSN|HOST|HOSTNAME|ENDPOINT|PROXY|KEY)($|_)/i.test(key))return true;
 return false;
}

export function serverTestEnv(overrides={}){
 const env={};
 for(const [key,value] of Object.entries(process.env)){
  if(typeof value==='string'&&!inheritedRuntimeOrSecret(key))env[key]=value;
 }
 env.PRIMALBOUND_GRANT_ADMIN_ENABLED='false';
 env.PRIMALBOUND_EVENT_ADMIN_ENABLED='false';
 env.PRIMALBOUND_COMMUNITY_ENABLED='false';
 for(const [key,value] of Object.entries(overrides)){
  if(value===undefined)delete env[key];
  else env[key]=String(value);
 }
 return env;
}
