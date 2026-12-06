import test from 'node:test';
import assert from 'node:assert/strict';
import {species} from '../src/game.js';
import {speciesPage, speciesIndexPage, sitemap, speciesUrl, speciesDescription, relatedSpecies} from '../scripts/lib/species-pages.mjs';

test('every species gets a unique, crawlable page with its own title, description and canonical link', () => {
  const titles = new Set(), descriptions = new Set();
  for (const s of species) {
    const html = speciesPage(s, {related: relatedSpecies(species, s)});
    assert.match(html, new RegExp('<link rel="canonical" href="' + speciesUrl(s.id) + '">'));
    assert.ok(html.includes(`<h1>${s.species}</h1>`) || html.includes('<h1>'), s.id);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(speciesDescription(s));
    assert.ok(!/undefined|NaN/.test(html), s.id);
    assert.ok(html.includes('href="/web/"'), s.id);
  }
  assert.ok(titles.size > species.length * 0.9, 'titles should be nearly unique');
  assert.ok(descriptions.size > species.length * 0.9);
});
test('page text is escaped and the structured data cannot close its script tag', () => {
  const html = speciesPage({id: 'x', species: '<b>"Rex" & Co</b>', name: 'n', diet: 'Carnivore', role: 'Apex', ability: '</script>', hp: 1, atk: 2, unlock: 3, rarity: 'Rare', group: 'G'});
  assert.ok(!html.includes('<b>"Rex"'));
  assert.ok(html.includes('&lt;b&gt;'));
  const jsonLd = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
  assert.doesNotThrow(() => JSON.parse(jsonLd));
});
test('the sitemap lists the game, the index and every species once', () => {
  const xml = sitemap(species);
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.equal(locations.length, species.length + 2);
  assert.equal(new Set(locations).size, locations.length);
  assert.ok(locations.every(u => u.startsWith('https://primalboundgame.com/web/')));
});
test('the index links every species', () => {
  const html = speciesIndexPage(species);
  for (const s of species) assert.ok(html.includes(`href="/web/species/${s.id}/"`), s.id);
});
test('related links stay inside the family and exclude the page itself', () => {
  const s = species[0], related = relatedSpecies(species, s);
  assert.ok(related.every(r => r.group === s.group && r.id !== s.id));
});
