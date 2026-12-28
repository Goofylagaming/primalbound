/** Static, indexable pages for every companion species. Built from the same data as the game, nothing is invented. */
export const SITE='https://primalboundgame.com';
export const BASE='/web/';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const speciesUrl=id=>`${SITE}${BASE}species/${id}/`;
const STYLE='body{margin:0;background:#0b1911;color:#e8e4d4;font:16px/1.55 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:24px 16px 56px}a{color:#dbb66e}h1{font-size:2rem;margin:.2em 0}dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 18px}dt{color:#a9b8a4}.cta{display:inline-block;margin:18px 0;padding:12px 18px;background:#5f8b3c;color:#fff;text-decoration:none;font-weight:700}img{max-width:100%;height:auto}nav a{margin-right:14px}ul{padding-left:18px}';
const head=({title,description,url,image})=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image"><style>${STYLE}</style>`;
export function speciesDescription(s){
 return `${s.species} in Primalbound: a ${s.rarity.toLowerCase()} ${s.diet.toLowerCase()} ${s.role.toLowerCase()} companion from the ${s.group} family with the ${s.ability} ability, ${s.hp} HP and ${s.atk} attack. Raise one in your browser.`;
}
export function speciesPage(s,{related=[],image=null}={}){
 const url=speciesUrl(s.id),title=`${s.species} companion · Primalbound`,picture=image||`${SITE}${BASE}og-image.png`;
 const links=related.map(r=>`<li><a href="${BASE}species/${r.id}/">${esc(r.species)}</a></li>`).join('');
 return `${head({title,description:speciesDescription(s),url,image:picture})}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,url,description:speciesDescription(s),isPartOf:{'@type':'WebSite',name:'Primalbound',url:`${SITE}${BASE}`}}).replaceAll('<','\\u003c')}</script></head><body><main><nav><a href="${BASE}">Play Primalbound</a><a href="${BASE}species/">All species</a></nav><h1>${esc(s.species)}</h1><p>${esc(speciesDescription(s))}</p>${image?`<img src="${esc(image)}" alt="${esc(s.species)} portrait" width="512" height="512">`:''}<dl><dt>Family</dt><dd>${esc(s.group)}</dd><dt>Rarity</dt><dd>${esc(s.rarity)}</dd><dt>Diet</dt><dd>${esc(s.diet)}</dd><dt>Role</dt><dd>${esc(s.role)}</dd><dt>Ability</dt><dd>${esc(s.ability)}</dd><dt>Health</dt><dd>${s.hp}</dd><dt>Attack</dt><dd>${s.atk}</dd><dt>Unlocks</dt><dd>Campaign stage ${s.unlock}</dd></dl><a class="cta" href="${BASE}">Play free in your browser</a>${links?`<h2>More from the ${esc(s.group)} family</h2><ul>${links}</ul>`:''}</main></body></html>`;
}
export function speciesIndexPage(list){
 const groups=[...new Set(list.map(s=>s.group))],description=`Every companion species in Primalbound, grouped by family. ${list.length} species to recruit, raise and breed.`;
 const body=groups.map(g=>`<h2>${esc(g)}</h2><ul>${list.filter(s=>s.group===g).map(s=>`<li><a href="${BASE}species/${s.id}/">${esc(s.species)}</a> · ${esc(s.rarity)}</li>`).join('')}</ul>`).join('');
 return `${head({title:'All Primalbound companion species',description,url:`${SITE}${BASE}species/`,image:`${SITE}${BASE}og-image.png`})}</head><body><main><nav><a href="${BASE}">Play Primalbound</a></nav><h1>Companion species</h1><p>${esc(description)}</p>${body}<a class="cta" href="${BASE}">Play free in your browser</a></main></body></html>`;
}
export function sitemap(list){
 const urls=[`${SITE}${BASE}`,`${SITE}${BASE}species/`,...list.map(s=>speciesUrl(s.id))];
 return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}
export function relatedSpecies(list,s,count=6){
 return list.filter(x=>x.group===s.group&&x.id!==s.id).slice(0,count);
}
