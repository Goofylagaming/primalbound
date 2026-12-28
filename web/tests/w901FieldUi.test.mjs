import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {newSave} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {HUBS, hubFor} from '../src/outpostNavigation.js';
import {gainLines} from '../src/gainLines.js';
import {HOMESTEAD_PAINTINGS, heroPainting} from '../src/homesteadArt.js';
import {railReady} from '../src/railReady.js';
import {pinJourney} from '../src/journeyState.js';
import {OFFLINE_CAP_MS} from '../src/campSkills.js';
import {shouldWelcomeBack, WELCOME_AWAY_MS} from '../src/welcomeBack.js';

const require = createRequire(import.meta.url);
async function loadComponent(path) {
  const built = await build({
    entryPoints: [fileURLToPath(new URL(path, import.meta.url))],
    bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'],
    loader: {'.css': 'empty', '.webp': 'dataurl'},
  });
  const module = {exports: {}};
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, module, module.exports);
  return module.exports.default;
}

const now = Date.UTC(2026, 11, 5, 1, 0, 0);

test('the field batch keeps the save format and does not add a save field', () => {
  const save = newSave(now);
  const before = JSON.stringify(save);
  railReady(save, now + OFFLINE_CAP_MS);
  gainLines({bones: 10, herbs: 0, stones: 2});
  assert.equal(SAVE_FORMAT_VERSION, 38);
  assert.equal(save.version, 38);
  assert.equal(JSON.stringify(save), before);
});

test('gain lines stack only the supplies that were actually previewed', () => {
  assert.deepEqual(gainLines({bones: 10, herbs: 0, stones: 2, essence: 1}), ['+10 Bones', '+2 Stone', '+1 Prime']);
  assert.deepEqual(gainLines(null), []);
});

test('welcome back opens after five minutes away and stays closed before that', () => {
  assert.equal(WELCOME_AWAY_MS, 300000);
  assert.equal(shouldWelcomeBack(1_000, 1_000 + WELCOME_AWAY_MS), true);
  assert.equal(shouldWelcomeBack(1_000, 1_000 + WELCOME_AWAY_MS - 1), false);
  assert.equal(shouldWelcomeBack(null, 1_000), false);
  assert.equal(shouldWelcomeBack(2_000, 1_000), false);
});

test('the bar is five hubs, with Homestead under Town & Home', () => {
  assert.equal(HUBS.length, 5);
  assert.equal(hubFor('camp').label, 'Town & Home');
  assert.equal(hubFor('genetics').label, 'Pack');
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const shell = readFileSync(new URL('../src/OutpostUI.jsx', import.meta.url), 'utf8');
  assert.match(app, /import\("\.\/fieldShell\.jsx"\)/);
  assert.equal(app.includes('gatheringPreview'), false);
  assert.equal(app.includes('OfflineActivityReport'), false);
  assert.match(shell, /import\('\.\/railReady\.js'\)/);
  assert.match(shell, /Browse all activities/);
  assert.match(readFileSync(new URL('../src/stoneWildNavigation.css', import.meta.url), 'utf8'), /content: "More"/);
});

test('ready badges use existing gathering and journey state without writing the save', () => {
  const fresh = newSave(now);
  const before = JSON.stringify(fresh);
  assert.deepEqual(railReady(fresh, now), {});
  const later = railReady(fresh, now + OFFLINE_CAP_MS);
  assert.equal(later.camp, '1');
  const progressed = newSave(now);
  progressed.stage = 11;
  assert.equal(railReady(progressed, now).journal, '1');
  assert.equal(JSON.stringify(fresh), before);
});

test('the gathering banner, pinned goal and gain stack render from existing data', async () => {
  const FieldShell = await loadComponent('../src/fieldShell.jsx');
  const pinned = pinJourney(newSave(now), 'first-trail');
  assert.equal(pinned.ok, true);
  const show = hub => renderToStaticMarkup(React.createElement(FieldShell, {
    hub, save: pinned.save, now, notices: [{id: 1, text: '+10 Bones'}, {id: 2, text: '+2 Stone'}],
    onCollect() {}, onCollectAway() {}, onNavigate() {}, onNotify() {},
  }));
  const html = show('town'), quests = show('quests'), pack = show('pack');
  assert.doesNotMatch(html, /Pinned goal/);
  assert.doesNotMatch(quests, /Current gathering/);
  assert.doesNotMatch(pack, /Current gathering|Pinned goal/);
  assert.match(pack, /\+10 Bones/);
  assert.match(html, /Current gathering/);
  assert.match(html, /Fossil Quarry/);
  assert.match(html, /role="progressbar"/);
  assert.match(html, />Collect</);
  assert.match(html, />Stop</);
  assert.match(quests, /Pinned goal/);
  assert.match(quests, /First Trail/);
  assert.match(html, /\+10 Bones/);
  assert.match(html, /\+2 Stone/);
  assert.doesNotMatch(html, /Welcome back/);
  const awayIn = hub => renderToStaticMarkup(React.createElement(FieldShell, {
    hub, save: newSave(now), now, forceWelcome: true, forceHidden: true,
    onCollect() {}, onCollectAway() {}, onNavigate() {}, onNotify() {},
  }));
  const away = awayIn('town');
  assert.match(away, /Welcome back/);
  assert.match(away, /Collect gains/);
  assert.match(away, /Show gathering/);
  assert.match(awayIn('quests'), /No goal is pinned/);
  assert.doesNotMatch(away, /aria-label="Current gathering"/);
});

test('the homestead studio uses the seven approved paintings and a storehouse', async () => {
  const CampPage = await loadComponent('../src/CampPage.jsx');
  assert.equal(HOMESTEAD_PAINTINGS.length, 7);
  assert.equal(new Set(HOMESTEAD_PAINTINGS.map(painting => painting.src)).size, 7);
  assert.equal(heroPainting('forage').src, './art/stone-wild/trike.webp');
  const html = renderToStaticMarkup(React.createElement(CampPage, {
    save: newSave(now), now, view: 'skills', onView() {}, onBuild() {}, onSelect() {}, onCollect() {},
    onQueue() {}, onGoal() {}, onClaim() {}, onCancel() {}, onTonic() {}, onNavigate() {},
  }));
  assert.match(html, /Build a stronger homestead\./);
  assert.match(html, /Homestead skills/);
  assert.match(html, /Gathering actions/);
  assert.match(html, /Storehouse/);
  for (const painting of HOMESTEAD_PAINTINGS) assert.match(html, new RegExp(painting.src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const store = renderToStaticMarkup(React.createElement(CampPage, {
    save: newSave(now), now, view: 'storehouse', onView() {}, onBuild() {}, onSelect() {}, onCollect() {},
    onQueue() {}, onGoal() {}, onClaim() {}, onCancel() {}, onTonic() {}, onNavigate() {},
  }));
  assert.match(store, /aria-label="Storehouse"/);
  assert.match(store, /Bones/);
  assert.match(store, /450/);
});
