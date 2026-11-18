/** Local weekly field contracts. Progress is credited by successful game actions,
 * not rendering, currency balances or lifetime totals. Cloud saves persist this
 * state; this module is not a server-authoritative multiplayer economy. */
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const AEST_OFFSET_MS=10*60*60*1000;
const MONDAY_EPOCH = Date.UTC(1970, 0, 4, 14); // Monday 00:00 AEST.
const LEGACY_UTC_MONDAY_EPOCH = Date.UTC(1970, 0, 5);
const MAX_COUNT = 1_000_000;
const KEYS = ['wins', 'gather', 'craft', 'hatches', 'survey', 'mutants'];
export const WEEKLY_TARGETS=[{"id":"trailblazer","key":"wins","target":20},{"id":"supply-line","key":"gather","target":120},{"id":"workshop","key":"craft","target":8},{"id":"new-life","key":"hatches","target":1},{"id":"survey","key":"survey","target":10},{"id":"anomaly","key":"mutants","target":2,"minStage":1001}];
const count = n => Number.isSafeInteger(n) ? Math.max(0,Math.min(MAX_COUNT,n)) : 0;
const validTime = n => Number.isSafeInteger(n) && n>=0 && n<8_000_000_000_000_000;
export function weekStart(now=Date.now()) {
  if (!validTime(now)) throw new TypeError('Invalid contract timestamp.');
  return MONDAY_EPOCH + Math.floor((now-MONDAY_EPOCH)/WEEK_MS)*WEEK_MS;
}
function biomeForWeek(week,stage) {
  const unlocked = Math.max(1, Math.min(20, stage>=1001 ? 20 : Math.floor((Math.max(1,Number(stage)||1)-1)/50)+1));
  return ((Math.floor((week-MONDAY_EPOCH)/WEEK_MS)%unlocked)+unlocked)%unlocked;
}
export function freshWeekly(now=Date.now(),stage=1,startedAt=now) {
  const week=weekStart(now);
  return {version:2,week,startedAt:Math.max(week,Math.min(now,startedAt)),biome:biomeForWeek(week,stage),
    counters:Object.fromEntries(KEYS.map(k=>[k,0])),claimed:[]};
}
export function normalizeWeekly(raw,now=Date.now(),stage=1) {
  const current=weekStart(now);
  const validCurrentWeek=Number.isSafeInteger(raw?.week) && raw.week>=-259200000 && raw.week<8_000_000_000_000_000 && (raw.week-MONDAY_EPOCH)%WEEK_MS===0;
  const validLegacyWeek=Number.isSafeInteger(raw?.week) && raw.week>=-259200000 && raw.week<8_000_000_000_000_000 && (raw.week-LEGACY_UTC_MONDAY_EPOCH)%WEEK_MS===0;
  let week=raw?.week,startedAt=raw?.startedAt;
  if(raw?.version===1&&validLegacyWeek){
    // Old weeks began Monday 00:00 UTC (10:00 AEST). Preserve this week's progress
    // when moving to Monday 00:00 AEST instead of discarding counters/claims.
    if(Math.abs(raw.week-current)<=AEST_OFFSET_MS){
      week=current;
      if(validTime(startedAt))startedAt=Math.max(current,startedAt);
    }else return freshWeekly(now,stage,current);
  }else if(raw?.version!==2||!validCurrentWeek)return freshWeekly(now,stage);
  if(week<current)return freshWeekly(now,stage,current);
  // Never roll back a stored week. A backwards clock cannot reopen old rewards.
  const ids=new Set(WEEKLY_TARGETS.map(c=>c.id));
  return {version:2,week,
    startedAt:validTime(startedAt)?Math.max(week,Math.min(week+WEEK_MS-1,startedAt)):week,
    biome:Number.isInteger(raw.biome)&&raw.biome>=0&&raw.biome<20?raw.biome:biomeForWeek(week,stage),
    counters:Object.fromEntries(KEYS.map(k=>[k,count(raw.counters?.[k])])),
    claimed:[...new Set((Array.isArray(raw.claimed)?raw.claimed:[]).filter(id=>ids.has(id)))]};
}
/** Startup navigation needs a ready count, not reward amounts or display rows. */
export function weeklyReadyCount(save,now=Date.now()) {
  const state=normalizeWeekly(save?.weekly,now,save?.stage);
  if(state.week!==weekStart(now)||now<state.startedAt)return 0;
  return WEEKLY_TARGETS.filter(c=>!((save.stage||1)<(c.minStage||1))&&!state.claimed.includes(c.id)&&state.counters[c.key]>=c.target).length;
}
