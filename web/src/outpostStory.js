/** The Lost Outpost: five chapters of scenes and the ranger's journal. Words and order only. */
import {STORY_OPENINGS} from './placeOpenings.js';

export const CHAPTERS = ['First Tracks', 'Lights On', 'The Grove Remembers', 'Smoke on the Ridge', 'The Flooded Page'];

/**
 * In order. `clear` is the stage that brings the scene. `biome` picks the painting and `cast` the
 * portraits. New scenes must keep this order: a device stores how many it has seen.
 */
export const SCENES = [
  {
    clear: 0, chapter: 1, biome: 0, cast: ['rex', 'tri', 'raptor'], title: 'Three sets of tracks',
    text: ['Ragnar found you first. Then Thorne, then Swift. They have walked beside you since dawn, and they keep looking up the trail.',
      'Beyond the trees stands a ranger outpost with its lamps out and its gate hanging open. Nobody answers when you call.'],
    action: {fight: 1, label: 'Fight stage 1'}, later: 'Look at the map first',
  },
  {
    clear: 1, chapter: 1, biome: 0, cast: ['comps'], repair: 'The old pens', title: 'Something small is watching',
    text: ['You stand the fallen fence back up. By evening a Compsognathus called Nibble has moved in, as if the place had only been closed for the season.'],
    tip: 'Nibble costs 410 Bones to recruit, and you have enough. You can also spend Bones here to grow your pack.',
    action: {tab: 'roster:comps', label: 'Meet Nibble'}, todo: 'Spend 410 Bones to recruit Nibble.',
  },
  {
    clear: 5, chapter: 1, biome: 0, cast: ['raptor'], repair: 'The main cabin', title: 'A light in the cabin',
    text: ['Swift noses the cabin door open. The bed is made. The kettle is full. On the table is a journal, and all but one of its pages have been torn out.'],
    page: {day: 41, text: 'The big horned one is back at the gate. I’ve stopped calling it a problem. It’s a guard. I just don’t know what it’s guarding.'},
    action: {tab: 'outpost', label: 'Go to the Outpost'}, todo: 'Collect any supplies and rewards that are ready.',
  },
  {
    clear: 10, chapter: 1, biome: 0, cast: ['carno'], repair: 'The gate and yard', title: 'The guard steps aside',
    text: ['The Alpha Carnotaurus lowers its head, looks past you at the lit cabin window, and walks into the trees. It was never keeping you out.',
      'With the gate back on its hinges, there is room in the yard to work. Behind the woodpile, stone steps lead down.'],
    page: {day: 44, text: 'It let me pass today. I had a lamp with me. I think it likes to know somebody is home.'},
    tip: 'The Grove Guardian at stage 20 hits hard. Grow your pack in the Sanctuary before you face it.',
    action: {tab: 'camp', label: 'Go to the Homestead'}, todo: 'Choose a gathering job. Your pack keeps working while you fight.',
  },
  {
    clear: 18, chapter: 2, biome: 0, cast: ['tri'], repair: 'The gear shed', title: 'Made to measure',
    text: ['Thorne leans on the shed door until it gives. Harnesses hang along the wall, each cut for a different dinosaur and each with a name burned into the strap.',
      'Three of the straps are blank.'],
    page: {day: 52, text: 'Finished three new harnesses. I don’t know who they’re for yet. Making them anyway.'},
    action: {tab: 'equipment', label: 'Go to the Armoury'}, todo: 'Choose a dinosaur, then give it your best gear.',
  },
  {
    clear: 25, chapter: 3, biome: 0, cast: ['rex'], repair: 'The training yard', title: 'Old footprints',
    text: ['Under the leaves, the training yard is packed hard by years of feet. Ragnar steps into the largest print and fits it exactly.'],
    page: {day: 60, text: 'The grove goes quiet before the giant comes. Birds first, then the frogs. Today even the wind stopped. I am teaching the pack to stand their ground.'},
    action: {tab: 'growth', label: 'Go to Growth'}, todo: 'Choose a dinosaur and help it grow.',
  },
  {
    clear: 35, chapter: 3, biome: 0, cast: ['ptera'], repair: 'The radio mast', title: 'Nobody on the line',
    text: ['The mast goes up and the radio crackles. No voices. Only a slow tapping that repeats every hour, coming from somewhere past the ridge.'],
    page: {day: 63, text: 'Sent the survey teams’ routes out on the hour, as always. No reply since the smoke started. I’ll keep sending.'},
    action: {tab: 'operations', label: 'Go to Operations'}, todo: 'Choose a crew and a route, then send them out.',
  },
  {
    clear: 50, chapter: 4, biome: 1, cast: ['giga'], repair: 'The nursery', title: 'What the giant left',
    text: ['When the Prime Giganotosaurus falls back, the birds start again all at once. Where it stood there is a ring of warm stones and an empty nest.',
      'Someone built that nest by hand. You carry the stones home and rebuild the nursery around them. To the east, the ridge is smoking.'],
    page: {day: 70, text: 'I had it wrong. It wasn’t hunting us. It was standing between the nest and the fire. I’m moving the eggs over the ridge tonight.'},
    action: {tab: 'hatchery', label: 'Go to the Hatchery'}, todo: 'Choose a pair to breed, or check on your eggs.',
  },
  {
    clear: 75, chapter: 4, biome: 1, cast: ['anky'], repair: 'The notice board', title: 'Work still waiting',
    text: ['Halfway across the Ashen Badlands you find the ranger’s camp: a cold fire, a line of small footprints, and a satchel of job notes that never made it back.',
      'You pin them up at the outpost. Most of the work still needs doing.'],
    page: {day: 74, text: 'Eleven eggs and one of me. If anyone finds these notes: the fences, the water, the lamps. Please do the lamps.'},
    action: {tab: 'contracts', label: 'Go to Field Contracts'}, todo: 'See this week’s jobs, and collect any that are done.',
  },
  {
    clear: 100, chapter: 5, biome: 2, cast: ['rex'], repair: 'The old lab', title: 'Ash and river water',
    text: ['The Ember Tyrant Rex sinks into the ash and the ridge finally cools. On the far side, the ranger’s trail runs straight down into the Drowned Delta.',
      'The key from the satchel opens the lab behind the cabin. Every shelf holds a labelled sample, and every label has a name instead of a number.'],
    page: {day: 81, text: 'All eleven hatched on the riverbank. They aren’t like the others. The old blood is awake in them. The lab notes will explain it better than I can.'},
    action: {tab: 'genetics', label: 'Go to the DNA Lab'}, todo: 'Look through the hybrid blueprints and the DNA each one needs.',
  },
  {
    clear: 150, chapter: 5, biome: 2, cast: ['deino'], title: 'The flooded page',
    text: ['The Abyssal Deinosuchus slides under and the water drops. Pressed flat beneath a river stone is the last page of the journal, still dry in its oilcloth.',
      'You read it twice. Then you go home and light every lamp in the outpost.'],
    page: {day: 90, text: 'They want to go on, so I’m going with them. The oldest one keeps facing the Obsidian Crown and won’t sleep. If the lamps are lit when you read this, thank you. Leave them on. We’ll see them from there.'},
    action: {tab: 'ranger', label: 'Read the whole journal'}, todo: 'Read the pages you have found.',
  },
];

/** Names of what a scene opens, taken from the lock rules so the two cannot disagree. */
export const sceneOpens = scene => Object.values(STORY_OPENINGS).filter(([, clear]) => clear === scene.clear).map(([name]) => name);
export const dueScenes = (seen, stage) => SCENES.map((scene, index) => ({...scene, index})).filter(scene => scene.index >= seen && stage > scene.clear);
export const foundPages = stage => SCENES.filter(scene => scene.page && stage > scene.clear);
/** The next repair for the map, or null when the outpost is finished. */
export function nextRepair(stage) {
  const scene = SCENES.find(entry => entry.repair && stage <= entry.clear);
  return scene ? {clear: scene.clear, repair: scene.repair, opens: sceneOpens(scene)} : null;
}
