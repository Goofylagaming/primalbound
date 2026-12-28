/** Read-only view and geometry for the trail map. Nothing here writes to the save. */
import {biomes, campaignPosition, encounters, EXPEDITION_TIERS, STAGES_PER_BIOME} from './game.js';
import {expeditionMapRegions} from './expeditionWorldMap.js';
import {placeOpening} from './placeOpenings.js';
import {TOWNS} from './worldTowns.js';

export const MAP_WIDTH = 360;
export const MAP_HEIGHT = 400;

/** The trail, from the camp at the bottom left to the next region at the top right. */
const TRAIL = [
  [[58, 340], [120, 368], [190, 368], [236, 340]],
  [[236, 340], [300, 300], [320, 268], [270, 240]],
  [[270, 240], [214, 210], [126, 256], [84, 212]],
  [[84, 212], [44, 168], [92, 126], [150, 138]],
  [[150, 138], [214, 150], [270, 140], [282, 84]],
];
export const TRAIL_PATH = `M${TRAIL[0][0].join(' ')}` + TRAIL.map(([, a, b, c]) => `C${a.join(' ')} ${b.join(' ')} ${c.join(' ')}`).join('');

function sampleTrail(count) {
  const line = TRAIL.flatMap(([a, b, c, d]) => Array.from({length: 40}, (_, i) => {
    const t = i / 40, u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  }));
  line.push(TRAIL.at(-1)[3]);
  const reach = [0];
  for (let i = 1; i < line.length; i++) reach.push(reach[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({length: count}, (_, n) => {
    const target = reach.at(-1) * n / (count - 1);
    const i = Math.max(1, reach.findIndex(value => value >= target - 1e-9));
    const t = (target - reach[i - 1]) / (reach[i] - reach[i - 1]);
    return {x: line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, y: line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t};
  });
}
/** One point per stage in a region, evenly spaced along the trail. */
export const TRAIL_POINTS = sampleTrail(STAGES_PER_BIOME);

const withStory = (place, lock) => lock ? {...place, open: false, note: lock.short} : place;

/** The Verdant Expanse map in each region's colours: ground, forest, treetop, water, rock. */
export const REGION_COLOURS = {
  'verdant-expanse': ['#3f5a35', '#2c4529', '#6d8f4a', '#3f7f86', '#737a68'],
  'ashen-badlands': ['#5b4237', '#412c27', '#a8603a', '#c4562c', '#5a4b48'],
  'drowned-delta': ['#3c5a50', '#29443f', '#5f9079', '#32789a', '#66776f'],
  'frostfang-reach': ['#8496a0', '#5d727e', '#c9d9dd', '#5b9dba', '#b1bfc6'],
  'obsidian-crown': ['#3d3548', '#292434', '#7a5a96', '#8a4fae', '#555061'],
  'crystalline-caverns': ['#36505f', '#263a4a', '#5fa6b5', '#69c7d0', '#6f8798'],
  'sunfire-savanna': ['#8a7139', '#665330', '#bd9f4a', '#4f91a0', '#a08a62'],
  'shattered-coast': ['#6d7258', '#4b5946', '#879a68', '#2f7f9f', '#8b8d83'],
  'thunderhead-highlands': ['#4b5862', '#35424e', '#718d86', '#6b8ec4', '#7a8490'],
  'twilight-mangroves': ['#3b4659', '#293247', '#5f7a86', '#5a6cab', '#5f687a'],
  'bonegrave-wastes': ['#857a62', '#625a4a', '#a89c74', '#6d8f8a', '#bcb294'],
  'celestial-plateau': ['#545a80', '#3c4164', '#8d92c4', '#87bfe0', '#9196b5'],
  'verdigris-abyss': ['#2f5c54', '#21433f', '#4fa08a', '#2f9a94', '#5a7c74'],
  'stormscar-archipelago': ['#4d6655', '#36503f', '#6f976f', '#2b6a94', '#74807c'],
  'eternal-prime-rift': ['#4e3a5c', '#372a46', '#a06ab5', '#d07ad0', '#6d5d7a'],
  'amber-temple': ['#7a5a2c', '#5a4022', '#c98f35', '#d9a03c', '#8f7650'],
  'ironroot-jungle': ['#46532f', '#313c22', '#7d8642', '#4d7f70', '#6d6650'],
  'sulfur-maw': ['#6b6730', '#4d4824', '#b0a43a', '#b8c33a', '#77704f'],
  'lunar-basin': ['#5b6374', '#434a5c', '#8f9bb0', '#a3b9dc', '#a7adba'],
  'primordial-throne': ['#5c3a34', '#422825', '#a5794a', '#d4a24c', '#77605a'],
};

export function trailMapView(save, gate) {
  const complete = save.stage > encounters.length;
  const {tierIndex, biome} = campaignPosition(save.stage);
  const region = expeditionMapRegions(save, tierIndex)[biome];
  const stage = Math.min(save.stage, encounters.length);
  const following = region.last < encounters.length ? region.last + 1 : null;
  const nextPosition = following && campaignPosition(following);
  const town = TOWNS[biome];
  return {
    complete, region, stage, tierIndex, town,
    encounter: encounters[stage - 1],
    tierName: EXPEDITION_TIERS[tierIndex].title,
    stages: TRAIL_POINTS.map((point, index) => {
      const number = region.first + index;
      return {
        ...point, number,
        landmark: number % 10 === 0,
        state: number < save.stage ? 'cleared' : number === save.stage ? 'current' : 'ahead',
      };
    }),
    outpost: withStory(placeOpening('outpost', save, {name: town.town}), gate?.('outpost')),
    sanctuary: withStory(placeOpening('sanctuary', save), gate?.('roster')),
    nextIsland: Boolean(following) && nextPosition.tierIndex !== tierIndex,
    next: following && placeOpening('region', save, {name: nextPosition.tierIndex === tierIndex ? biomes[nextPosition.biome].name : EXPEDITION_TIERS[nextPosition.tierIndex].title, stage: following}),
  };
}
