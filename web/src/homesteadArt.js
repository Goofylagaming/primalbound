/** The seven approved Stone & Wild paintings. No new art. */
export const HOMESTEAD_PAINTINGS = Object.freeze([
  {id: 'raptor', skill: 'fossils', src: './art/stone-wild/raptor.webp', title: 'Raptor'},
  {id: 'trike', skill: 'forage', src: './art/stone-wild/trike.webp', title: 'Trike'},
  {id: 'anky', skill: 'stone', src: './art/stone-wild/anky.webp', title: 'Anky'},
  {id: 'ironhide', skill: 'crafting', src: './art/stone-wild/ironhide.webp', title: 'Ironhide'},
  {id: 'veilstalker', skill: 'fossils', src: './art/stone-wild/veilstalker.webp', title: 'Veilstalker'},
  {id: 'tidefang', skill: 'forage', src: './art/stone-wild/tidefang.webp', title: 'Tidefang'},
  {id: 'bicephalon', skill: 'crafting', src: './art/stone-wild/bicephalon.webp', title: 'Bicephalon'},
]);

export function heroPainting(skill) {
  return HOMESTEAD_PAINTINGS.find(painting => painting.skill === skill) || HOMESTEAD_PAINTINGS[0];
}
