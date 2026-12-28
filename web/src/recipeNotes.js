/** Workshop recipe descriptions. Only the recipe book needs them, so they stay out of the startup bundle. */
const RECIPE_NOTES={
 'field-tonic':'+25 stamina when consumed. Shares the Herb Tonic cooldown.',
 'razor-claws':'+1 existing camp damage tier (+10% per tier).',
 'scale-guard':'+1 existing camp health tier (+12% per tier).',
 'flint-kit':'A simple weapon for an unequipped companion.',
 'bone-kit':'A stronger weapon shaped from ancient remains.',
 'stone-kit':'Basic armour for your frontline.',
 'iron-kit':'Rare armour reinforced at the workshop.',
 'emblem-kit':'A rare relic to round out a companion’s loadout.',
 'bark-kit':'Weave a light protective shell for a reserve companion.',
 'amber-kit':'Polish a simple relic for a new companion.',
 'fern-kit':'Bind herbs and fossil fragments into a woodland relic.',
 'talons-kit':'A rare weapon with a small Health contribution.',
 'ember-kit':'Shape an epic weapon for your growing hunting pack.',
 'lava-kit':'Forge epic armour with both Attack and Health.',
 'heart-kit':'Recover a balanced epic relic through patient workshop effort.',
 'tidal-kit':'An advanced epic weapon for more demanding encounters.',
 'glacier-kit':'Reinforce your frontline with advanced epic armour.',
 'winter-kit':'Craft an advanced epic relic with a strong Attack contribution.',
 'sovereign-kit':'A standard legendary weapon. Does not replace tier-exclusive artifacts.',
 'carapace-kit':'A standard legendary armour piece for a durable companion.',
 'crown-kit':'The master workshop’s standard legendary relic. Crafting at level 50 still earns mastery actions.',
 'archive-tonic':'Use Research Insight to halve the usual Herb cost of a stored Field Tonic. Requires Biology I.'
};
export const recipeNote=recipe=>RECIPE_NOTES[recipe.id]??recipe.description;
