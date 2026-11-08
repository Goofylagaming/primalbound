const list = value => Array.isArray(value) ? value : [];
const fail = reason => ({ok:false, reason});

/** Shared W60 equipment locks. Metadata-only save/remove actions do not use this gate. */
export function equipmentBuildEditReason(save, crew, context = {}) {
  if (context.battleActive || context.battlePreparing) return 'Close the current battle before changing equipment.';
  if (list(save.missions?.active).some(job => list(job.members).some(id => crew.includes(id)))) {
    return 'Collect or recall this crew’s Sanctuary Mission first.';
  }
  if ([save.operations?.active?.crew, save.dungeons?.active?.crew, save.ancientHunts?.active?.snapshot?.crew]
    .some(ids => list(ids).some(id => crew.includes(id)))) {
    return 'Finish and collect this crew’s frozen assignment before changing equipment.';
  }
  return null;
}

/**
 * Review only: no save mutation, gear changes, rewards, or new persisted schema.
 * Existing equipment-build crew order supplies Frontline / Centre / Rear.
 * Both outgoing and incoming companions are checked before a combined switch.
 */
export function reviewBuildActivation(save, crew, context = {}) {
  if (!Array.isArray(crew) || crew.length < 1 || crew.length > 3 ||
      !crew.every(id => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(id)) ||
      new Set(crew).size !== crew.length) {
    return fail('Choose one to three different companions for this battle build.');
  }
  const owned = new Map(list(save.dinos).filter(d => d?.owned === true).map(d => [d.id, d]));
  if (!crew.every(id => owned.has(id))) return fail('A saved companion is no longer owned. Your battle party and gear were not changed.');
  if (crew.some(id => owned.get(id).retired)) return fail('Return retired companions in their Sanctuary profiles before activating this build.');
  const before = [...list(save.active)];
  const beforeFormation = [...list(save.formation ?? save.active)];
  const reason = equipmentBuildEditReason(save, [...new Set([...before, ...beforeFormation, ...crew])], context);
  if (reason) return fail(reason);
  return {ok:true, activation:{before, beforeFormation, after:[...crew], afterFormation:[...crew]}};
}
