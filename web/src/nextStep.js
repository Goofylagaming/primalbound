/**
 * One useful thing to do next, for campaigns the story guide does not cover.
 * It only reads the save. Every suggestion goes away once it is done, and the player can skip it.
 */
import {encounters, money, species, speciesForDino} from './game.js';
import {battleStrength} from './battleStrength.js';
import {quoteRecruitment} from './recruitment.js';
import {autoEquipBest, gearDefinition, gearUpgradeCost} from './equipment.js';
import {MAX_GROWTH, PRIME_ESSENCE_COST, PRIME_GROWTH, growthCost, growthPercent} from './growth.js';
import {availableTalentPoints} from './legacySystems.js';
import {missionAwayIds, missionSummary} from './missionState.js';
import {gatheringPreview} from './campSkills.js';
import {loginRewardView} from './dailyLogin.js';
import {outpostView} from './outpostView.js';
import {journeyStateView} from './journeyState.js';
import {weeklyReadyCount} from './weeklyContractCore.js';

/** Below this share of the enemy's strength the next fight is probably lost. */
const TOO_WEAK = .85;
const nameOf = dino => dino.name || speciesForDino(dino)?.name || 'your dinosaur';
const place = (id, tab, label, why, todo) => ({kind: 'tip', id, tab, page: tab.split(':')[0], label, why, todo});

/** Ways to make the pack stronger, best value first. */
function stronger(save, party, reason) {
  const points = party.find(dino => availableTalentPoints(dino) > 0);
  const ids = party.map(dino => dino.id);
  const weakest = party.filter(dino => growthPercent(dino) < MAX_GROWTH).sort((a, b) => growthPercent(a) - growthPercent(b))[0];
  const prime = save.essence >= PRIME_ESSENCE_COST && party.find(dino => !dino.prime && growthPercent(dino) >= PRIME_GROWTH);
  const upgrade = party.some(dino => Object.values(save.inventory?.equipped?.[dino.id] || {}).some(uid => {
    const item = save.inventory.items?.find(entry => entry.uid === uid), cost = item && gearDefinition(item.baseId) && gearUpgradeCost(item.level);
    return cost && save.bones >= cost.bones && (save.idle?.stones || 0) >= cost.stones;
  }));
  return [
    points && (() => place('talents', 'talents', 'Spend your talent points', `${reason} ${nameOf(points)} has points to spend.`, `Choose ${nameOf(points)}, then pick a bonus.`)),
    () => autoEquipBest(save, ids).ok && place('gear', 'equipment', 'Put on better gear', `${reason} You own better gear than your pack is wearing.`, 'Choose a dinosaur in your pack, then press Auto Equip Selected.'),
    prime && (() => place('prime', 'forge', 'Awaken a Prime', `${reason} ${nameOf(prime)} is ready for its Prime form.`, `Choose ${nameOf(prime)}, then awaken it.`)),
    weakest && save.bones >= growthCost(weakest) && (() => place('grow', 'growth:' + weakest.id, `Grow ${nameOf(weakest)}`, `${reason} Growth makes your pack stronger.`, `Spend Bones to grow ${nameOf(weakest)}.`)),
    upgrade && (() => place('upgrade', 'equipment', 'Upgrade your gear', `${reason} You can afford to upgrade what your pack is wearing.`, 'Choose something your pack is wearing, then upgrade it.')),
    () => place('earn', 'world', 'Earn more Bones', `${reason} Repeat a stage you can beat, then spend the Bones on Growth.`, 'Choose a stage you’ve already beaten and fight it again.'),
  ];
}

/** `lost` is true after a defeat on this stage, until the pack is stronger. `skipped` holds ids the player passed over. */
export function nextStep(save, now, {lost = false, skipped = []} = {}) {
  const owned = save.dinos.filter(dino => dino.owned && !dino.retired);
  const party = (save.formation || save.active).map(id => owned.find(dino => dino.id === id)).filter(Boolean);
  const {stage} = save, done = stage > encounters.length, view = outpostView(save, now);
  const away = missionAwayIds(save), spare = owned.some(dino => !party.includes(dino) && !away.has(dino.id));
  const short = party.length < 3;
  const strength = done ? null : battleStrength(party, encounters[stage - 1], save);
  const weak = strength && strength.pack < strength.enemy * TOO_WEAK;
  const steps = [
    short && spare && (() => place('fill', 'roster', 'Fill your pack', `You can take three dinosaurs into a fight, and you have ${party.length}.`, 'Choose a spare dinosaur and add it to your pack.')),
    short && !spare && species.some(entry => quoteRecruitment(save, entry.id).ok) && (() => place('recruit', 'roster', 'Get another dinosaur', `You can take three dinosaurs into a fight, and you have ${party.length}.`, 'Choose a dinosaur you can afford, then recruit it.')),
    gatheringPreview(save, now).capReached && (() => place('store', 'camp', 'Collect your supplies', 'Your store is full, so your worker has stopped.', 'Press Collect to start gathering again.')),
    view.readyEggs > 0 && (() => place('eggs', 'hatchery', 'Hatch your egg', view.readyEggs > 1 ? `${view.readyEggs} eggs are ready.` : 'An egg is ready.', 'Find the egg that’s ready, then hatch it.')),
    missionSummary(save, now).ready.length > 0 && (() => place('mission', 'roster', 'Collect from your mission team', 'A team is back with supplies.', 'Open Missions and collect what they found.')),
    (loginRewardView(save, now).ready || view.readyContracts > 0) && (() => place('daily', 'outpost', 'Collect today’s rewards', 'You have rewards waiting in town.', 'Collect your login reward and any finished daily jobs.')),
    weeklyReadyCount(save, now) > 0 && (() => place('weekly', 'contracts', 'Collect your weekly rewards', 'You’ve finished a weekly job.', 'Collect every job marked as ready.')),
    journeyStateView(save).ready.length > 0 && (() => place('goals', 'journal', 'Collect your goal rewards', 'You’ve reached a goal with a reward.', 'Find the goals marked as ready and collect them.')),
    ...(lost ? stronger(save, party, `Stage ${money(stage)} beat your pack.`) : weak ? stronger(save, party, `Stage ${money(stage)} looks too strong for now.`) : []),
  ];
  for (const make of steps) {
    const step = make && make();
    if (step && !skipped.includes(step.id)) return step;
  }
  if (done) return skipped.includes('end') ? null : place('end', 'forge', 'Take on the Prime Trials', 'You’ve cleared every stage. These are the hardest fights in the game.', 'Choose a trial and see what it needs.');
  return {kind: 'fight', page: 'overview', stage, label: `Fight stage ${money(stage)}`,
    why: weak || lost ? 'It will be a hard fight, but you can always try again.' : 'Your pack looks ready. Keep winning to earn Bones and open new places.'};
}
