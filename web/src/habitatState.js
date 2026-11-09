/** Small habitat save normalization; actions and resident planning load on demand. */
export const HABITATS=['Forest','Wetlands','Plains','Desert','Alpine'];
export const HABITAT_DECORATIONS={
 Forest:'Fern Arch',Wetlands:'Reed Fountain',Plains:'Sunstone Circle',
 Desert:'Sandstone Totem',Alpine:'Frost Pine',
};
export const HABITAT_DECORATION_RESIDENTS=3;

export function normalizeHabitatDecorations(raw){
 return HABITATS.filter(habitat=>Array.isArray(raw)&&raw.includes(habitat));
}

export function normalizeHabitats(raw,dinos){
 return Object.fromEntries(dinos.filter(dino=>dino.owned&&HABITATS.includes(raw?.[dino.id]))
  .map(dino=>[dino.id,raw[dino.id]]));
}

