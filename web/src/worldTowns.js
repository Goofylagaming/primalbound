/**
 * The town, townsperson and special place of each region, in region order. Words only; nothing here
 * writes to the save. Names, jobs and greetings are from Primalbound World build 63. `after` is what
 * they say once the region's guardian has fallen: World has written the first three, the rest and
 * the lines about special places were written for Web.
 */
import {STAGES_PER_BIOME} from './game.js';

export const TOWNS = [
  {town: 'Mosswatch', person: 'Pell Harrow', role: 'Gate-counter of Mosswatch',
    first: 'Name? No, don’t tell me, I’ll put ‘new one’. I count you out. I count you in. The second part is up to you.',
    hello: ['You’re in the book. Stay in it.', 'Out before dawn, back before soup. That’s the whole trick.', 'Maren tells you where to go. I just note whether you came back.'],
    after: 'Skarn’s down? I’ll need a wider column.',
    special: 'Sanctuary Grove', about: 'Sunleaf’s grove. The trees here were old before Mosswatch had walls.'},
  {town: 'Cinderrest', person: 'Tansy Coil', role: 'Water carrier of Cinderrest',
    first: 'First cup’s free. Second cup’s a coin. If you’re standing there because you’re on fire, that’s also free.',
    hello: ['Drink before you’re thirsty. After is too late.', 'Emberjaw says water is for people who lose. Emberjaw drinks four cups a day.', 'Hot one. That’s a joke. They’re all hot ones.'],
    after: 'Cindra’s gone and the well came up a hand’s width. I’m not saying it’s connected. I’m saying I measured.',
    special: 'Fossil Observatory', about: 'Watchers once read the stars through these giant ribs.'},
  {town: 'Reedhaven', person: 'Lune Sallow', role: 'Ferry pilot of Reedhaven',
    first: 'Sit in the middle. If you fall in, I’ll wave. I can’t swim, so that’s all you’d get.',
    hello: ['Water’s up. Water’s always up.', 'I don’t take sides, I take passengers.', 'If the reeds go quiet, row faster.'],
    after: 'That great sail’s gone from the deep water? Then I’ll stop rowing the long way round. I’d got used to it, mind.',
    special: 'Tideglass Shrine', about: 'An old bell hangs over the water. It rings when something stirs below.'},
  {town: 'Snowveil', person: 'Sorrel', role: 'Sled rider of Snowveil',
    first: 'Softly. Walk where I walked. Talk after.', hello: ['Quiet today. Good quiet.'],
    after: 'The big one stopped stamping. Snow’s settling. Listen.',
    special: 'Frost Cairn', about: 'Every traveller adds a stone. The bottom ones have frozen together.'},
  {town: 'Blackspire', person: 'Corvin Slate', role: 'Stair mason of Blackspire',
    first: 'Four hundred and twelve steps to the top. I know because I’ve apologised to each one.', hello: ['Mind step nine. And ten.'],
    after: 'That crash shook step nine loose. I’ve forgiven it. Good work up there.',
    special: 'Crown Monolith', about: 'Black glass in the shape of a crown. Nobody agrees who put it there.'},
  {town: 'Glimmerhold', person: 'Ilse Facet', role: 'Lens grinder of Glimmerhold',
    first: 'Don’t move. You’re casting a very interesting shadow. All right, now you may move.', hello: ['You’re slightly out of focus. Better.'],
    after: 'The Crystal Emperor fell and the light stopped bending. I’ll have to grind every lens again. Worth it.',
    special: 'Prism Garden', about: 'Every crystal throws a different colour on the cave floor.'},
  {town: 'Dawncamp', person: 'Bram Tully', role: 'Caravan cook of Dawncamp',
    first: 'Sit! Eat! Then tell me who you are, if there’s time.', hello: ['You look thin! Everyone looks thin from here.'],
    after: 'The Sunfire Titan’s done? Then it’s a feast! It was going to be a feast anyway, but now there’s a reason!',
    special: 'Sunstone Circle', about: 'The stones line up with the sunrise on one morning each year.'},
  {town: 'Saltwatch', person: 'Nerys Combe', role: 'Wreck picker of Saltwatch',
    first: 'If you’ve lost something at sea, I’ve probably sold it.', hello: ['Tide’s out. So is my rent.'],
    after: 'That leviathan sank half my customers and supplied all my stock. I’ll miss the second bit.',
    special: 'Shell Beacon', about: 'Blow into the shell and the next bay answers.'},
  {town: 'Stormperch', person: 'Odo Crane', role: 'Keeper of the rods, Stormperch',
    first: 'Stand on the mat. No, the other mat. That one’s for visitors I don’t like.', hello: ['My ears are ringing. That’s how you know it’s working.'],
    after: 'The Skybreaker’s down? I thought it was just my ears. The rods haven’t hummed all morning.',
    special: 'Thunder Pillar', about: 'It has been struck more often than anyone has counted.'},
  {town: 'Duskwater', person: 'Vesper Loam', role: 'Glowcap grower of Duskwater',
    first: 'Keep your voice warm. They dim if you’re short with them.', hello: ['They glowed when you came round the corner.'],
    after: 'Every cap opened at once last night. They knew you’d won before I did.',
    special: 'Dusk Lantern', about: 'Someone lights it every evening. Nobody has seen who.'},
  {town: 'Bonegate', person: 'Marl Digby', role: 'Bone sorter of Bonegate',
    first: 'Mind your feet. That’s somebody.', hello: ['Lovely day for it. They all are, to be fair.'],
    after: 'So that’s the Colossus. I’ll need a longer row.',
    special: 'Ancient Skeleton', about: 'The largest skull anyone has found. The rest is still under the sand.'},
  {town: 'Skyrest', person: 'Juno Farlight', role: 'Star counter of Skyrest',
    first: 'Nine thousand and four, nine thousand and... hello. One. Two.', hello: ['Six thousand and... no, go on, I’ll start again.'],
    after: 'That guardian was standing in front of four stars. Four! I’ve had to start again, and I don’t mind.',
    special: 'Sky Lens', about: 'A still pool that shows the stars in daylight.'},
  {town: 'Deepgrove', person: 'Fenwick Moss', role: 'Engine tender of Deepgrove',
    first: 'Shh. It’s thinking. Or rusting. They sound alike.', hello: ['It hummed this morning. I hummed back.'],
    after: 'When the Ancient went down, the engine ticked. Once. I wrote down the time.',
    special: 'Mossbound Engine', about: 'A machine older than the towns, held together by roots.'},
  {town: 'Windharbour', person: 'Thessaly Roe', role: 'Harbourmaster of Windharbour',
    first: 'Name, cargo, and how long you mean to be a problem.', hello: ['You’re cleared to stand there. Briefly.'],
    after: 'Sovereign removed, shipping lane open. I’ve stamped it. That means I’m pleased.',
    special: 'Storm Compass', about: 'The light in the middle leans towards the next storm.'},
  {town: 'Riftwatch', person: 'Anselm Tock', role: 'Clock keeper of Riftwatch',
    first: 'You’re late. Or very early. Have we done this part?', hello: ['Good evening. Morning. One of those.'],
    after: 'You beat it? Yes, I remember you telling me tomorrow. Well done. Again.',
    special: 'Prime Rift', about: 'The stones hang in the air here, and only fall when you look away.'},
  {town: 'Amberfall', person: 'Dorrit Vane', role: 'Temple sweeper of Amberfall',
    first: 'Wipe your feet. It’s four thousand years old, and I’ve just done it.', hello: ['Mind the wet bit.'],
    after: 'The Archon’s gone? Good. It never wiped its feet.',
    special: 'Amber Obelisk', about: 'Warm to the touch, even at night. Nobody has read the carvings.'},
  {town: 'Ironbough', person: 'Hob Tannin', role: 'Charcoal burner of Ironbough',
    first: 'Don’t lean on that. It’s been on fire since Tuesday.', hello: ['It’s going nicely. Don’t blow on it.'],
    after: 'The Colossus went quiet and the whole wood sat down. Even my stack’s burning straighter.',
    special: 'Ironroot Heart', about: 'Roots as thick as houses. Press an ear to one and you’ll hear it beat.'},
  {town: 'Sulfurpost', person: 'Maud Brim', role: 'Air taster of Sulfurpost',
    first: 'Breathe through your sleeve. Now breathe through my sleeve. See? Better sleeve.', hello: ['Yes. That’s today’s answer. You can breathe.'],
    after: 'I took a breath this morning and couldn’t taste the Tyrant. Had to sit down. Lovely.',
    special: 'Sulfur Chimney', about: 'It breathes out every few minutes. Stand upwind.'},
  {town: 'Moonwell', person: 'Ansa Pale', role: 'Night baker of Moonwell',
    first: 'Can’t sleep? Nobody can. Have a bun.', hello: ['Kettle’s on. It’s always on.'],
    after: 'The Titan fell and half the town slept till morning. I’ve got buns left over. Take two.',
    special: 'Lunar Mirror', about: 'The crystals brighten and fade with the moon.'},
  {town: 'Firstlight', person: 'Grandmother Oriel', role: 'Keeper of the nests, Firstlight',
    first: 'You’re somebody’s hatchling. Sit down. When did you last eat?', hello: ['There you are. Have you grown?'],
    after: 'The Emperor has fallen and you came back. The second part is what I was counting on.',
    special: 'First Egg Monument', about: 'Firstlight says the first egg of all hatched here.'},
];
export const placeArt = name => `./art/places/${typeof name === 'number' ? String(name).padStart(2, '0') : name}.webp`;

/** Towns stay known once reached, on every island after the first as well. */
export const townsReached = stage => TOWNS.map((town, index) => ({...town, index})).filter(town => stage > town.index * STAGES_PER_BIOME);
/** What the townsperson says, in order. It starts again after the last line. */
export function townLines(index, stage) {
  const town = TOWNS[index], cleared = stage - 1 - index * STAGES_PER_BIOME;
  if (cleared >= STAGES_PER_BIOME) return [town.after, ...town.hello];
  return cleared < 10 ? [town.first, ...town.hello] : [...town.hello, town.first];
}
