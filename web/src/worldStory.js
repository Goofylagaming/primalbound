/**
 * Primalbound World's story, chapters 1 to 3, from World build 63. Words and order only.
 * Lines are World's own, trimmed where they mention things Web does not have: the hero's weapons,
 * the nest raid and World's side quests. Scenes marked `note` were written for Web.
 */
import {STORY_OPENINGS} from './placeOpenings.js';

export const CHAPTERS = ['The Hollow Crown', 'The Burning Half', 'The Drowned Count'];

export const SPEAKERS = {
  'Warden Maren': {role: 'Warden of Mosswatch', color: '#e0b25c', art: 'maren'},
  'Pell Harrow': {role: 'Gate-counter of Mosswatch', color: '#cdbb95'},
  Sunleaf: {role: 'Keeper of the Grove', color: '#8fd17a', art: 'sunleaf'},
  Nightquill: {role: 'Grove scout', color: '#b9a2ea', art: 'nightquill'},
  Emberjaw: {role: 'Flameblade of the Badlands', color: '#ee8a50', art: 'emberjaw'},
  Razorcrest: {role: 'Twin Fang of the Delta', color: '#55bfa9', art: 'razorcrest'},
  'Thessaly Roe': {role: 'Harbourmaster of Windharbour', color: '#9fc4d8'},
  You: {role: 'Explorer', color: '#e8e2d0'},
};

const M = 'Warden Maren', P = 'Pell Harrow', S = 'Sunleaf', N = 'Nightquill', E = 'Emberjaw', R = 'Razorcrest', Y = 'You';

/**
 * In order. `clear` is the stage that brings the scene and `goal` finishes "Clear stage N to …".
 * `lines` are [speaker, words]; no speaker means narration. A scene without an `action` leads to the
 * next fight. New scenes go at the end: a device stores how many it has seen.
 */
export const SCENES = [
  {
    clear: 0, chapter: 1, biome: 0, title: 'A Hollow Wind',
    lines: [
      [M, 'You came back from the trail with clean boots. That makes you the first one this week.'],
      [M, 'Something is wrong in the Expanse. Compys that used to scatter at a shout now stand and stare. Their eyes have gone pale, like frost on a pond.'],
      [Y, 'Sick?'],
      [M, 'Sick animals hide. These hunt. We call it the Hollowing, because there is nothing left behind their eyes.'],
      [M, 'Clear the trail out to stage 5 and tell me what you find. Keep your pack close.'],
    ],
  },
  {
    clear: 1, chapter: 1, biome: 0, note: true, title: 'One That Still Blinks',
    lines: [
      [M, 'This one followed you home. A Compy, and her eyes are clear. The gate watch call her Nibble.'],
      [M, 'If the Hollowing passed her by, I want to know why. Take her in. The Sanctuary is yours to use.'],
    ],
    tip: 'Nibble costs 410 Bones to recruit, and you have enough. You can also spend Bones here to grow your pack.',
    action: {tab: 'roster:comps', label: 'Meet Nibble'}, todo: 'Spend 410 Bones to recruit Nibble.',
  },
  {
    clear: 5, chapter: 1, biome: 0, title: 'Tracks That Bleed',
    lines: [
      [Y, 'The tracks out here bleed. Black ichor in every print, and it’s still warm.'],
      [Y, 'Whatever left them walked straight through a raptor nest, and nothing fought back.'],
      [M, 'Black ichor... My grandmother told a story about that. A crown of bone, and a beast that wore it.'],
      [M, 'Stories don’t leave tracks. Follow them past stage 15. If the old grove still stands, its keeper will know more than I do.'],
    ],
    action: {tab: 'outpost', label: 'Go to Mosswatch'}, todo: 'Collect any supplies and rewards that are ready.',
  },
  {
    clear: 10, chapter: 1, biome: 0, note: true, title: 'In the Book',
    lines: [
      [P, 'Name? No, don’t tell me, I’ll put ‘new one’. I count you out. I count you in. The second part is up to you.'],
      [P, 'There’s a homestead by the wall with nobody in it. Put your pack to work there. Maren says so, and it’s in the book.'],
      [P, 'And mind the old stair behind it. Something down there keeps counting back.'],
    ],
    tip: 'The Grove Guardian at stage 20 hits hard. Grow your pack in the Sanctuary before you face it.',
    action: {tab: 'camp', label: 'Go to the Homestead'}, todo: 'Choose a gathering job. Your pack keeps working while you fight.',
  },
  {
    clear: 15, chapter: 1, biome: 0, title: 'The Grove Speaks', goal: 'reach the old grove',
    lines: [
      [S, 'Easy, explorer. I am Sunleaf. This grove has been mine to keep since before Mosswatch had walls.'],
      [S, 'The Hollowing is not a sickness. It is a call. Something deep in the Expanse is singing with a voice that came out of the Rift.'],
      [Y, 'The Eternal Prime Rift is half a world away.'],
      [S, 'A shard of it is not. It fell in the great storm three winters ago. A great hunter found the shard, and the shard found the hunter.'],
      [S, 'Clear the way to stage 30. My scout will meet you there with eyes on the beast.'],
    ],
  },
  {
    clear: 18, chapter: 1, biome: 0, note: true, title: 'The Armoury Key',
    lines: [
      [M, 'Sunleaf doesn’t frighten easily. If the grove is worried, so am I.'],
      [M, 'Here. The key to the armoury. It has been locked since the last pack that needed it. See that yours comes home.'],
    ],
    action: {tab: 'equipment', label: 'Go to the Armoury'}, todo: 'Choose a dinosaur, then give it your best gear.',
  },
  {
    clear: 25, chapter: 1, biome: 0, note: true, title: 'Room to Grow',
    lines: [
      [S, 'The great hunter was not born great. The shard made it so, all at once, and that is why it hurts.'],
      [S, 'Yours can grow the slow way. Teach them here, where a mistake costs nothing.'],
    ],
    action: {tab: 'growth', label: 'Go to Growth'}, todo: 'Choose a dinosaur and help it grow.',
  },
  {
    clear: 30, chapter: 1, biome: 0, title: 'Eyes on the Beast', goal: 'meet Sunleaf’s scout',
    lines: [
      [N, 'You’re louder than Sunleaf said. Good. Loud hunters live long enough to be useful.'],
      [N, 'I’ve seen it. A Prime Giganotosaurus, bigger than any guardian on the trail, with black bone grown through its skull like a crown. The hollow ones call it Skarn.'],
      [N, 'It’s hurt, and hurt things call for help. Expect the pack.'],
      [Y, 'Then I’ll be ready for the pack too.'],
      [N, 'Skarn’s den is at stage 45. Clear the way to it.'],
    ],
  },
  {
    clear: 35, chapter: 1, biome: 0, note: true, title: 'More Eyes',
    lines: [
      [N, 'I can’t watch every trail at once. You have dinosaurs sitting idle. I don’t.'],
      [N, 'Send a crew out. Pick the route, pack what they need, and listen when they come back.'],
    ],
    action: {tab: 'operations', label: 'Go to Operations'}, todo: 'Choose a crew and a route, then send them out.',
  },
  {
    clear: 44, chapter: 1, biome: 0, foe: 'skarn', title: 'The Hollow Crown', goal: 'reach Skarn’s den',
    lines: [
      [M, 'Every bell in Mosswatch is ringing. The hollow ones are gathering at the den.'],
      [S, 'Break the crown and the call goes quiet. Leave it, and every creature in the Expanse answers it by spring.'],
      ['', 'The earth shakes. Somewhere ahead, something enormous breathes in.'],
    ],
    fight: 'Face Skarn',
  },
  {
    clear: 45, chapter: 1, biome: 0, title: 'Crownbreaker', goal: 'break Skarn’s crown',
    lines: [
      ['', 'The crown splits with a sound like river ice breaking. Skarn falls, and for the first time in weeks the Expanse is quiet.'],
      [S, 'Listen. The call has stopped. The hollow ones will wake up confused, but they will wake.'],
      [Y, 'There was a shard in the crown.'],
      [N, 'And it’s cracked down the middle. Half of it is missing.'],
      [M, 'Mosswatch owes you a great deal.'],
      [S, 'The missing half burns somewhere to the south, in the Ashen Badlands. If the Hollowing starts again, it will start there.'],
    ],
    ends: 'End of Chapter One',
  },
  {
    clear: 50, chapter: 2, biome: 1, title: 'Ash on the Wind',
    lines: [
      [N, 'You can smell it from here, can’t you? Hot stone and burnt hide.'],
      [Y, 'The Badlands always smell like that.'],
      [N, 'Not like this. I counted six herds on the road north. They were not hunting. They were running.'],
      [M, 'Running from what?'],
      [N, 'From a light in the hills that does not go out at dawn. It is the colour of the shard you took from Skarn.'],
      [M, 'Then that is the missing half, and somebody is already wearing it. Clear the trail to stage 60, and look for a duelist called Emberjaw. Nobody knows that ash better.'],
      [M, 'The herds left eggs on the road. I’ve opened the hatchery for them.'],
    ],
    action: {tab: 'hatchery', label: 'Go to the Hatchery'}, todo: 'Choose a pair to breed, or check on your eggs.',
  },
  {
    clear: 60, chapter: 2, biome: 1, title: 'The Flameblade', goal: 'find Emberjaw',
    lines: [
      [E, 'Stop there. Anyone who walks out of that smoke on two legs gets one question. Are you Hollow?'],
      [Y, 'Would a Hollow one answer?'],
      [E, 'Ha! No. They only stare. I am Emberjaw. This was good hunting land until the fire learned to walk.'],
      [E, 'Her name is Cindra. She was the matriarch of the horned herds, and she guarded her eggs better than any wall could. Then she found something burning in the ash.'],
      [Y, 'Half a shard.'],
      [E, 'Now every nest in the Badlands answers to her. There is one close by, at stage 65. I want to know what she is hatching in there.'],
    ],
  },
  {
    clear: 65, chapter: 2, biome: 1, title: 'Warm Eggs', goal: 'reach the nest',
    lines: [
      [Y, 'The eggs are hot. Not warm. Hot enough to hiss in the rain.'],
      [S, 'Hold one to your ear. Do you hear it?'],
      [Y, 'It’s humming.'],
      [S, 'It is the call. Skarn’s half of the shard shouted at creatures who were already alive. Cindra’s half sings to the ones who are not born yet.'],
      [E, 'So we have until they hatch.'],
      [S, 'We have until then. She will not let you near her while the hills are hers. Take them back one camp at a time, up to stage 75.'],
    ],
  },
  {
    clear: 75, chapter: 2, biome: 1, title: 'A Line That Holds',
    lines: [
      [E, 'I tried her once, you know. Alone. She let me keep the axe.'],
      [Y, 'What went wrong?'],
      [E, 'I watched her teeth and forgot the ground. She sets fire to the place you want to stand, and then she waits.'],
      [M, 'Then don’t go alone. The hill camps are yours now, and they need holding. I’ve put the work up on the board.'],
      [E, 'Hold them. When you can keep your head while everything changes under your feet, you are ready for Cindra.'],
    ],
    action: {tab: 'contracts', label: 'Go to Field Contracts'}, todo: 'See this week’s jobs, and collect any that are done.',
  },
  {
    clear: 85, chapter: 2, biome: 1, title: 'The Caldera Road', goal: 'find where Cindra sleeps',
    lines: [
      [N, 'I found her. She sleeps on the caldera rim, in a ring of glass where the sand has melted.'],
      [N, 'She has a crown now. Skarn’s was bone. Hers is still burning.'],
      [S, 'The two halves are pulling at each other, and you are carrying the first. She will feel you coming.'],
      [Y, 'Good. Then she’ll come out to meet me.'],
      [N, 'That is either very brave or very loud. She is at stage 95. Clear the road, and I will light the last marker.'],
    ],
  },
  {
    clear: 94, chapter: 2, biome: 1, foe: 'cindra', title: 'The Ember Crown', goal: 'reach the caldera rim',
    lines: [
      [E, 'That’s her. Don’t look at the crown. Look at the ground.'],
      [S, 'She was a good mother once. The shard took that and made it into a weapon. Be quick, if you can.'],
      ['', 'The ash lifts off the ground and hangs in the air. Two eyes open behind it, bright as a forge.'],
    ],
    fight: 'Face Cindra',
  },
  {
    clear: 95, chapter: 2, biome: 1, title: 'Two Halves', goal: 'put out Cindra’s crown',
    lines: [
      ['', 'The crown goes dark. Cindra lowers her head to the ash, and all over the Badlands the humming stops.'],
      [E, 'Look at the nests. They’re hatching. And they’re crying like any other hungry little monsters.'],
      [S, 'Then we were in time.'],
      [Y, 'The two halves fit. But there’s a mark on the broken edge. A number.'],
      [N, 'That is not a number. It is a count. I have seen it carved on stones in the Drowned Delta. One of seven.'],
      [M, 'Seven crowns.'],
    ],
    ends: 'End of Chapter Two',
  },
  {
    clear: 100, chapter: 3, biome: 2, title: 'Reedhaven',
    lines: [
      ['', 'Reedhaven stands on stilts above brown water. Every door has a boat tied to it.'],
      [R, 'So you’re the one who broke two crowns. You’re shorter than the songs.'],
      [Y, 'Nightquill says you know the stones with the count on them.'],
      [R, 'I’m Razorcrest. I know where they were. The flood moves them every year.'],
      [R, 'My people carved seven stones before Reedhaven had a name. One for each crown.'],
      [Y, 'One of seven. It was cut into the shard.'],
      [R, 'Then someone counted before us. Dig the stones out before the water hides them again.'],
      [R, 'The flood brings up old blood as well as old stones. We keep it in the lab on the high stilts. Use what you can.'],
    ],
    action: {tab: 'genetics', label: 'Go to the DNA Lab'}, todo: 'Look through the hybrid blueprints and the DNA each one needs.',
  },
  {
    clear: 105, chapter: 3, biome: 2, title: 'Seven Stones', goal: 'dig out the seven stones',
    lines: [
      ['', 'Seven stones stand in a ring on the mud bank. Each one has the same mark and a different count.'],
      [R, 'One of seven, two of seven, all the way round.'],
      [Y, 'The first one is split down the middle.'],
      [S, 'Like the shard. Skarn and Cindra each wore half of it. The stone felt it break.'],
      [R, 'The second stone is whole, and it leans downriver. That way is the Sunken Archive.'],
      [R, 'Nobody goes in there with me unless they can keep up. We’ll see about you at the door.'],
    ],
  },
  {
    clear: 110, chapter: 3, biome: 2, title: 'The Archive Door', goal: 'reach the Sunken Archive',
    lines: [
      ['', 'The archive is dry inside. The river stands against the door like a wall of glass and does not come in.'],
      [R, 'You fight like the stones are watching. Fine. I keep my word. I go where you go.'],
      [Y, 'What is this place?'],
      [N, 'A record. Shelves of carved tablets, all counting the same thing. Somebody watched the seven crowns for a very long time.'],
      [R, 'The last tablet names the Tideglass Shrine. The next shard lies there, under the Deepwater Spinosaurus.'],
      [E, 'Then the water is about to get angry.'],
    ],
  },
  {
    clear: 115, chapter: 3, biome: 2, title: 'The Flood Tide', goal: 'hold Reedhaven against the flood',
    lines: [
      [R, 'The water has dropped and Reedhaven is still standing. That’s your doing as much as mine.'],
      [Y, 'The hollow ones came in with the tide. Like they knew.'],
      [S, 'They did. The shard under the shrine is calling them, and the Spinosaurus answers first.'],
      [N, 'It guards stage 120. Slow on the bank, very fast in the water. Do not fight it in the water.'],
      [R, 'Whenever you’re ready. We finish the count together.'],
    ],
  },
  {
    clear: 120, chapter: 3, biome: 2, title: 'The Third Shard', goal: 'defeat the Deepwater Spinosaurus',
    lines: [
      ['', 'The Spinosaurus sinks into the shallows. Up at the Tideglass Shrine the old bell rings once.'],
      [R, 'There. Under the altar. It’s glowing through the water.'],
      [Y, 'Two halves in my pack, and now a third piece. This one is not broken.'],
      [N, 'It has the mark. Two of seven.'],
      [S, 'Nobody wore this one. It was waiting for someone to come.'],
      [R, 'Five stones left. I’ve never been out of the Delta. I think I’ll start now.'],
      [E, 'North, then. Snowveil sent a rider. Their stones are under the ice.'],
    ],
    ends: 'End of Chapter Three. More of the story will come in a later update.',
  },
];

/** Names of what a scene opens, taken from the lock rules so the two cannot disagree. */
export const sceneOpens = scene => Object.values(STORY_OPENINGS).filter(([, clear]) => clear === scene.clear).map(([name]) => name);
export const dueScenes = (seen, stage) => SCENES.map((scene, index) => ({...scene, index})).filter(scene => scene.index >= seen && stage > scene.clear);
/** Every save can read the scenes for the stages it has cleared. */
export const readScenes = stage => SCENES.filter(scene => stage > scene.clear);
/** Runs of lines by one speaker, so a portrait is shown once for each turn. */
export function turns(lines) {
  const result = [];
  for (const [who, words] of lines) {
    if (result.at(-1)?.who === who) result.at(-1).words.push(words);
    else result.push({who, words: [words]});
  }
  return result;
}
