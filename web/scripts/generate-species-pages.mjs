/** Writes dist/species/<id>/index.html for every species, plus an index page and dist/sitemap.xml. Run after vite build. */
import fs from 'node:fs';
import path from 'node:path';
import {species} from '../src/game.js';
import {SPECIES_PORTRAITS} from '../src/speciesPortraits.js';
import {speciesPage,speciesIndexPage,sitemap,relatedSpecies,BASE,SITE} from './lib/species-pages.mjs';
const dist=path.resolve('dist');
if(!fs.existsSync(path.join(dist,'index.html')))throw new Error('Run vite build first.');
function image(id){
 const rel=SPECIES_PORTRAITS[id];
 if(typeof rel!=='string'||!rel.startsWith('./art/'))return null;
 const file=path.join(dist,rel.slice(2));
 return fs.existsSync(file)?`${SITE}${BASE}${rel.slice(2)}`:null;
}
for(const s of species){
 const dir=path.join(dist,'species',s.id);
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'index.html'),speciesPage(s,{related:relatedSpecies(species,s),image:image(s.id)}));
}
fs.writeFileSync(path.join(dist,'species','index.html'),speciesIndexPage(species));
fs.writeFileSync(path.join(dist,'sitemap.xml'),sitemap(species));
console.log(`SPECIES PAGES ${species.length} written, sitemap has ${species.length+2} URLs`);
