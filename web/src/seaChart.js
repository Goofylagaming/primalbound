/** Each tier is an island. This is a view of the tiers; when they open is decided in game.js. */
import {EXPEDITION_TIERS, campaignPosition, encounters} from './game.js';

export const CHART_WIDTH = 360;
export const CHART_HEIGHT = 420;
/** From Tier 1 at the bottom to Tier 10 at the top. */
const SPOTS = [[74, 372], [196, 350], [298, 300], [196, 266], [76, 238], [66, 158], [180, 176], [294, 196], [292, 96], [160, 66]];

export function seaChartView(stage) {
  const current = campaignPosition(stage).tierIndex;
  return EXPEDITION_TIERS.map((tier, index) => ({
    index, number: index + 1, name: tier.title, first: tier.min, last: tier.max, x: SPOTS[index][0], y: SPOTS[index][1],
    open: stage >= tier.min, here: index === current,
    cleared: Math.max(0, Math.min(tier.max - tier.min + 1, stage - tier.min)),
  }));
}
export const chartRoute = islands => 'M' + islands.map(island => `${island.x} ${island.y}`).join('L');

/** Reaching the next island in play brings the boat scene once. Anything else, such as another save, does not. */
export const sailsNow = (known, stage) => known !== null && stage <= encounters.length && campaignPosition(stage).tierIndex === known + 1;

const harbour = 'Thessaly Roe';
const SHORES = [
  null,
  [harbour, 'Name, cargo, and how long you mean to be gone. No, I know the name. Get in.', 'The shore drops out of sight by dusk. In the morning there is land ahead, and something on it is roaring.'],
  [harbour, 'Back already? Same berth. Don’t touch the sail.', 'The water here is older and darker. Something very long swims beside the boat until noon.'],
  [harbour, 'I’ve stopped writing a return date. You make a mess of my book.', 'Cliffs rise straight out of the sea, with light along the top of them.'],
  [harbour, 'Cargo, dinosaurs. Behaviour, pending.', 'Great roars answer each other across the water. None of them sounds afraid.'],
  [harbour, 'There’s a storm out there with a name. I advise against it. Mind the step.', 'The sky ahead has not cleared in living memory. The sail goes up anyway.'],
  [harbour, 'My charts get vague about here. Draw me something when you’re back.', 'The birds stop following. The tracks on the beach are longer than the boat.'],
  [harbour, 'Anselm says you’ve already arrived. Don’t let it go to your head.', 'The stars are in the wrong places. The compass gives up on the second night.'],
  [harbour, 'If the boat comes home without you, I’m keeping the boat.', 'Everything on this shore hunts. Even the trees lean in.'],
  [harbour, 'That’s the last line on the chart. I’ve kept a berth free for the way home.', 'One more island, with the sun behind it. Past it there is only sea.'],
];
export function boatScene(tierIndex) {
  const [who, words, arrival] = SHORES[tierIndex];
  return {title: EXPEDITION_TIERS[tierIndex].title, number: tierIndex + 1, lines: [
    ['', tierIndex === 1 ? 'The Primalbound Emperor falls, and the wind turns. At Windharbour, a boat is ready to sail.' : 'The Emperor of this island falls, and the boat is waiting at Windharbour.'],
    [who, words], ['', arrival]]};
}
