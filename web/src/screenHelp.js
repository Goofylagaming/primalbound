/**
 * Plain words for every screen: what it is, what to do first, and when it matters.
 * The "What is this?" button and the Help page both read this. Words only.
 */
export const SCREEN_HELP = {
  overview: {
    what: 'Your map, and the main game. Each dot on the trail is a fight, called a stage.',
    first: 'Press the Fight button. It always starts the next stage you haven’t beaten.',
    when: 'All the time. Winning here opens almost everything else.',
  },
  world: {
    what: 'The same trail as the map, with more control. You can pick any stage you’ve beaten and fight it again.',
    first: 'Choose a stage and compare its power with your pack’s, then press Fight.',
    when: 'When you want more Bones or gear, or want the game to keep fighting for you.',
  },
  codex: {
    what: 'A list of every dinosaur and creature in the game, and which ones you own.',
    first: 'Search for a creature to see what it’s good at and how to get it.',
    when: 'When you’re choosing who to get next. You can’t spend anything here.',
  },
  resources: {
    what: 'Explains each supply, such as Bones, Herbs and Stone: where it comes from and what it’s for.',
    first: 'Choose the supply you’re short of, then use its links.',
    when: 'Whenever something costs more than you have.',
  },
  journal: {
    what: 'Your long list of goals, with a reward for each one. It also keeps your trophies and the story so far.',
    first: 'Collect any goal marked as ready. Pin one goal to keep it in view.',
    when: 'Every so often. Goals fill up by themselves as you play.',
  },
  quests: {
    what: 'Jobs from the people you meet. They never run out of time.',
    first: 'Take a job and read what it asks for, then come back when it’s done.',
    when: 'When you want extra rewards for things you’re already doing.',
  },
  contracts: {
    what: 'A set of weekly jobs. You don’t need to accept them; they count by themselves.',
    first: 'Collect anything that’s ready.',
    when: 'Before each Monday, when the jobs reset and rewards you haven’t collected are lost.',
  },
  season: {
    what: 'An optional event with its own daily and weekly goals. It’s free, and skipping it costs you nothing.',
    first: 'Check whether the season is open, then choose whether to join.',
    when: 'Once you’re comfortable sending crews out from Expedition Operations.',
  },
  roster: {
    what: 'Home to all your dinosaurs. You get new ones here and choose the three that fight.',
    first: 'Fill all three places in your pack. Then send spare dinosaurs on a mission for free supplies.',
    when: 'Whenever you have Bones to spare or a new dinosaur has opened up.',
  },
  growth: {
    what: 'Spend Bones to make a dinosaur stronger, from 1% up to 100%.',
    first: 'Choose a dinosaur from your pack and press +1% or +10%.',
    when: 'Whenever you’re stuck. This is usually the first thing to try.',
  },
  equipment: {
    what: 'Weapons, armour and relics for your dinosaurs. Each one can wear one of each.',
    first: 'Choose a dinosaur, then press Auto Equip Selected to put on the best gear you own.',
    when: 'After you win new gear, or when a fight is just out of reach.',
  },
  talents: {
    what: 'Bonuses you choose for each dinosaur. It earns one point for every 10% of Growth.',
    first: 'Spend any unused points. Ferocity adds damage and Fortitude adds health.',
    when: 'Each time a dinosaur grows another 10%. You can move the points later for free.',
  },
  hatchery: {
    what: 'Breed two dinosaurs to get an egg, then hatch it into a new one that keeps some of its parents’ traits.',
    first: 'Choose two dinosaurs that eat the same food and are at least 25% grown.',
    when: 'Once your main pack is doing well. Eggs keep going while you’re away.',
  },
  genetics: {
    what: 'Make hybrid dinosaurs, using DNA won from mutant bosses.',
    first: 'Choose a hybrid to see which boss drops its DNA and what else it costs.',
    when: 'Later on. Mutant bosses start after stage 1,000.',
  },
  mutations: {
    what: 'Spend Mutation Shards to give a dinosaur up to three special traits.',
    first: 'Choose a dinosaur you plan to keep, then compare the traits it can have.',
    when: 'When you have spare Shards. Traits are permanent, so take your time.',
  },
  forge: {
    what: 'Turn a well-grown dinosaur into its stronger Prime form. The hardest late-game fights are here too.',
    first: 'Grow a dinosaur to 75% and save 10 Prime Essence, then awaken it.',
    when: 'As soon as a dinosaur in your pack reaches 75% Growth.',
  },
  outpost: {
    what: 'Your town. Daily rewards, daily jobs and stamina refills are all here.',
    first: 'Collect today’s login reward and any daily jobs you’ve finished.',
    when: 'Once a day.',
  },
  camp: {
    what: 'Your worker gathers Bones, Herbs or Stone here, even while you’re away. You can also craft and build.',
    first: 'Collect what’s been gathered, then choose what to gather next.',
    when: 'Each time you come back. Gathering stops when the store is full.',
  },
  operations: {
    what: 'Send up to three dinosaurs on a short trip with a few fights, then bring home what they find.',
    first: 'Choose a region and a crew, then send them out. Press Extract to bring the finds home.',
    when: 'When you want fossils and research. It’s a side activity, so it can wait.',
  },
  dungeons: {
    what: 'Five fights in a row. Win all five for gear, Prime Essence and Shards.',
    first: 'Practise a dungeon for free, then enter one your pack can finish.',
    when: 'When you have stamina to spend and need better gear.',
  },
  hunts: {
    what: 'One giant boss in each region. The first 15 different Titans you beat each make your whole pack a little stronger for good.',
    first: 'Finish all 50 stages of a region, then hunt its Titan.',
    when: 'When you have stamina to spare. Each Titan can be beaten once a day.',
  },
  training: {
    what: 'Practice fights. They cost nothing and give no rewards.',
    first: 'Choose the stage you’re stuck on and run 20 practice fights to see how often you win.',
    when: 'Before a hard boss, or when you’re comparing two packs.',
  },
  rift: {
    what: 'A run of fights that get harder as you go deeper. You choose the path and a bonus as you go.',
    first: 'Enter with three dinosaurs, then stop and keep your Bones before you lose.',
    when: 'When you want a challenge. If your pack loses, you keep half of the Bones.',
  },
  community: {
    what: 'Player profiles, groups and shared adventures. You need an account to join in.',
    first: 'Sign in, then choose what other players can see about you.',
    when: 'Only if you want to play with others. Nothing here is needed to progress.',
  },
  profile: {
    what: 'A page about your own progress: your records, trophies, titles and pack.',
    first: 'Choose a trophy or title to show.',
    when: 'For fun. Nothing here makes your pack stronger.',
  },
  legacy: {
    what: 'Download a copy of your progress, or load one back in.',
    first: 'Press Export Save to keep a copy somewhere safe.',
    when: 'Before you change browser or device, or clear your browser’s data.',
  },
};

export const helpFor = page => SCREEN_HELP[page] || null;

/** What to do, in the order that works for most players. */
export const QUICK_START = [
  ['Fight', 'Win stages on the Trail Map to earn Bones and open new places.', 'overview'],
  ['Fill your pack', 'Take three dinosaurs into every fight.', 'roster'],
  ['Grow them', 'When you lose, spend Bones on Growth. Then spend any talent points.', 'growth'],
  ['Gear up', 'Put on your best gear in the Armoury.', 'equipment'],
  ['Come back later', 'Your worker keeps gathering while you’re away. Collect it at the Homestead.', 'camp'],
];

/** Words the game uses a lot. */
export const WORDS = [
  ['Stage', 'One fight on the trail. There are 10,000.'],
  ['Tier', 'A thousand stages. Each tier is a new island with stronger enemies and better gear.'],
  ['Pack', 'The dinosaurs you take into a fight, up to three.'],
  ['Guardian', 'A boss. There’s one every ten stages, and it always drops gear.'],
  ['Mutant', 'A special boss from stage 1,020 on. It drops gear sets, and DNA the first time you beat it.'],
  ['Bones', 'The main money. You use it for almost everything.'],
  ['Prime Essence', 'Turns a well-grown dinosaur into its Prime form.'],
  ['Mutation Shards', 'Buy permanent traits and help make hybrids.'],
  ['Herbs and Stone', 'Used for crafting, building and upgrades. Your worker gathers them.'],
  ['Stamina', 'Used for dungeons, Titans and quick repeats. It refills by itself. Fighting new stages doesn’t use it.'],
  ['Sweep', 'Repeats a stage you’ve already beaten without watching the fight.'],
  ['Prime', 'A stronger form of a dinosaur, once it’s at least 75% grown.'],
];
