// Exact-source W87 acceptance. Disposable guest saves against the mounted game server.
// The core loop is driven with the keyboard. A scripted standard gamepad checks shoulder tabs.
// No production accounts, databases, secrets or hardware controllers are used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave, restore, biomes, encounters} from '../src/game.js';
import {formationOrder} from '../src/packPresets.js';
import {operationReview} from '../src/expeditionOperations.js';
import {reviewExploration, applyExploration} from '../src/explorationActions.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {CONTROLLER_ACCESS_KEY, nextFocusTarget, parseControllerSettings, readGamepad, createInputMemory} from '../src/controllerAccess.js';

const SAVE_KEY = 'primalbound-independent-v2';
const out = new URL('../../evidence/', import.meta.url);
const results = [];

function guestSave() {
  const save = newSave(1_700_000_000_000);
  save.operations = {...save.operations, exploration: {version: 1, seen: -1, last: Array(20).fill(-1), total: 3, steps: [3, 0, 0], relics: 0, season: null}};
  return save;
}

function checkFixtures() {
  assert.equal(SAVE_FORMAT_VERSION, 36);
  assert.deepEqual(parseControllerSettings('{"version":1,"navigation":false,"hint":true}'), {version: 1, navigation: false, hint: true});
  assert.equal(nextFocusTarget({index: 0, left: 0, top: 0, right: 10, bottom: 10}, [{index: 0, left: 0, top: 0, right: 10, bottom: 10}, {index: 1, left: 20, top: 0, right: 30, bottom: 10}], 'right').index, 1);
  const state = createInputMemory();
  const buttons = Array.from({length: 16}, () => ({pressed: false, value: 0}));
  buttons[0] = {pressed: true, value: 1};
  assert.equal(readGamepad({mapping: 'standard', buttons, axes: [0, 0]}, state, 0).confirm, true);
  const save = guestSave();
  const loaded = restore(structuredClone(save));
  assert.equal(loaded.version, 36);
  assert.equal(loaded.bones, 450);
  assert.deepEqual(loaded.operations.exploration.steps, [3, 0, 0]);
  const review = reviewExploration(loaded, {kind: 'relic', index: 0}, null);
  const claimed = applyExploration(loaded, review, null);
  assert.equal(claimed.save.bones, 950);
  assert.equal(claimed.save.essence, 2);
  assert.equal(claimed.save.shards, 1);
  assert.equal(reviewExploration(claimed.save, {kind: 'relic', index: 0}, null).ok, false);
  const crew = formationOrder(loaded).slice(0, 3);
  assert.equal(operationReview(loaded, {typeId: 'survey', modifierId: 'none', supply: 'none', biomeId: biomes[0].id, crew}, {biomes, encounters, now: 1_700_000_000_000}).ok, true);
  console.log('PASS W87 settings, focus, gamepad edge, format 36 and one-time relic payout');
}

async function startServer() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const child = spawn(process.execPath, ['index.mjs'], {
    cwd: new URL('../../server/', import.meta.url),
    env: {...process.env, PORT: String(port), GAME_BASE_PATH: '/web', DATABASE_URL: '', PRIMALBOUND_DB_ENGINE: '', STAGING_TEST_ONLY: 'false', PRIMALBOUND_COMMUNITY_ENABLED: 'false', PRIMALBOUND_SEASON_ZERO_START: '', PRIMALBOUND_SEASON_CONFIG: ''},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  let spawnError = null;
  child.stdout.on('data', value => { log += value; });
  child.stderr.on('data', value => { log += value; });
  child.on('error', error => { spawnError = error; });
  const origin = 'http://127.0.0.1:' + port;
  async function close() {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit').catch(() => {});
      child.kill('SIGTERM');
      const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
      timer.unref();
      await exited;
      clearTimeout(timer);
    }
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(new URL('w87-server.log', out), log);
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (spawnError) throw spawnError;
      if (child.exitCode !== null) break;
      try { if ((await fetch(origin + '/web/api/exploration/calendar')).ok) { ready = true; break; } } catch {}
      await delay(100);
    }
    assert.ok(ready, 'Mounted server did not start: ' + log);
    return {origin, base: origin + '/web/', close};
  } catch (error) {
    await close();
    throw error;
  }
}

async function tabTo(page, locator) {
  await locator.waitFor({state: 'attached'});
  assert.equal(await locator.isVisible(), true, 'Keyboard target is not visible');
  for (let attempt = 0; attempt < 220; attempt++) {
    if (await locator.evaluate(element => document.activeElement === element).catch(() => false)) return;
    await page.keyboard.press('Tab');
  }
  const focus = await page.evaluate(() => {
    const element = document.activeElement;
    return (element?.getAttribute?.('aria-label') || element?.innerText || element?.tagName || '').slice(0, 180);
  });
  throw new Error('Tab did not reach the target. Focus: ' + focus);
}

async function press(page, locator) {
  await tabTo(page, locator);
  await page.keyboard.press('Enter');
}

async function ring(page) {
  return page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return {style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, shadow: style.boxShadow};
  });
}

function assertRing(value) {
  assert.equal(value.style, 'solid', 'Highlight is not solid');
  assert.equal(value.width, '3px', 'Highlight is not 3 px');
  assert.match(value.color, /242,\s*212,\s*138/);
  assert.match(value.shadow, /18,\s*26,\s*22/);
}

async function withinWidth(locator, viewport) {
  const box = await locator.boundingBox();
  assert.ok(box, 'Control has no box');
  assert.ok(box.x >= -1 && box.x + box.width <= viewport.width + 1, 'Control exceeds the viewport width');
  assert.equal(await locator.evaluate(element => element.scrollWidth <= element.clientWidth + 1), true, 'Control overflows horizontally');
  return box;
}

async function withinViewport(locator, viewport) {
  const box = await withinWidth(locator, viewport);
  assert.ok(box.y >= -1 && box.y + box.height <= viewport.height + 1, 'Control exceeds the viewport height');
  return box;
}

async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'Document overflows horizontally');
}

async function installGamepad(page) {
  await page.evaluate(() => {
    const buttons = Array.from({length: 16}, () => ({pressed: false, value: 0}));
    window.__PRIMALBOUND_TEST_GAMEPAD = {id: 'W87 test pad', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons, timestamp: 0};
    window.__testPad = window.__PRIMALBOUND_TEST_GAMEPAD;
  });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function holdPad(page, index, down) {
  await page.evaluate(({index, down}) => {
    const button = window.__testPad.buttons[index];
    button.pressed = down;
    button.value = down ? 1 : 0;
  }, {index, down});
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function chooseSection(page, id, label) {
  const button = page.getByRole('navigation', {name: 'Operations records', exact: true}).getByRole('button', {name: label, exact: true});
  if (await button.isVisible()) {
    await press(page, button);
    return;
  }
  const select = page.getByLabel('Operations section', {exact: true});
  await tabTo(page, select);
  for (let attempt = 0; attempt < 8; attempt++) {
    if (await select.inputValue() === id) return;
    await page.keyboard.press('ArrowUp');
  }
  throw new Error('The section menu did not reach ' + id);
}

async function drive(page, viewport) {
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
  const settingsButton = page.getByRole('button', {name: 'Controller settings', exact: true});
  const hint = page.locator('.controller-hint');
  await hint.waitFor();
  assert.match(await hint.innerText(), /Arrow keys move the highlight/);
  const hintBox = await withinViewport(hint, viewport);
  const railBox = await page.locator('.sw-primary-rail').boundingBox();
  if (viewport.width <= 760) assert.ok(hintBox.y + hintBox.height <= railBox.y + 2, 'Hint covers the activity bar');
  else assert.ok(hintBox.x >= railBox.x + railBox.width - 2, 'Hint covers the activity rail');
  await noOverflow(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  assert.equal(await settingsButton.evaluate(element => document.activeElement === element), true, 'Second tab stop should be Controller settings');
  assertRing(await ring(page));
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', {name: 'Controller settings', exact: true});
  await dialog.waitFor();
  await withinViewport(dialog, viewport);
  const navigation = dialog.getByRole('button', {name: 'Controller navigation', exact: true});
  const hintToggle = dialog.getByRole('button', {name: 'Control hint', exact: true});
  assert.equal(await navigation.evaluate(element => document.activeElement === element), true);
  await page.keyboard.press('Tab');
  assert.equal(await hintToggle.evaluate(element => document.activeElement === element), true);
  await page.keyboard.press('Enter');
  assert.equal(await hintToggle.getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'detached'});
  await hint.waitFor({state: 'detached'});
  assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), CONTROLLER_ACCESS_KEY), {version: 1, navigation: true, hint: false});
  assert.equal((await read()).version, 36);
  assert.equal((await read()).bones, 450);
  await press(page, settingsButton);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await hint.waitFor();

  const operations = page.getByRole('button', {name: 'Expedition Operations', exact: true});
  await tabTo(page, operations);
  const arrow = viewport.width > 760 ? 'ArrowDown' : 'ArrowRight';
  const before = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  await page.keyboard.press(arrow);
  const after = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  assert.notEqual(after, before, 'Arrow keys should move the highlight');
  assertRing(await ring(page));
  await page.keyboard.press(arrow === 'ArrowDown' ? 'ArrowUp' : 'ArrowLeft');
  if (!await operations.evaluate(element => document.activeElement === element)) await tabTo(page, operations);
  await page.keyboard.press('Enter');
  await page.getByRole('heading', {name: 'Plan your expedition', exact: true}).waitFor();

  const sectionButton = page.getByRole('navigation', {name: 'Operations records', exact: true}).getByRole('button', {name: 'Operations', exact: true});
  const sectionSelect = page.getByLabel('Operations section', {exact: true});
  if (await sectionButton.isVisible()) await tabTo(page, sectionButton);
  else await tabTo(page, sectionSelect);
  await installGamepad(page);
  await holdPad(page, 5, true);
  await page.waitForFunction(() => {
    const select = document.querySelector('select[data-controller-tabs]');
    if (select?.getClientRects().length) return select.value === 'challenges';
    return [...document.querySelectorAll('nav[aria-label="Operations records"] button')].find(button => button.getAttribute('aria-pressed') === 'true')?.innerText.includes('Challenge Board');
  });
  await holdPad(page, 5, false);
  await holdPad(page, 4, true);
  await page.waitForFunction(() => {
    const select = document.querySelector('select[data-controller-tabs]');
    if (select?.getClientRects().length) return select.value === 'operations';
    return [...document.querySelectorAll('nav[aria-label="Operations records"] button')].find(button => button.getAttribute('aria-pressed') === 'true')?.innerText.trim() === 'Operations';
  });
  await holdPad(page, 4, false);
  assert.match(await hint.innerText(), /LB and RB/);

  const dispatch = page.getByRole('button', {name: 'DISPATCH CREW', exact: true});
  await tabTo(page, dispatch);
  assert.equal(await dispatch.isEnabled(), true);
  const review = page.getByRole('region', {name: 'Operation dispatch review', exact: true});
  await withinWidth(review, viewport);
  await page.keyboard.press('Enter');
  await page.waitForFunction(key => Boolean(JSON.parse(localStorage.getItem(key)).operations.active), SAVE_KEY);
  assert.equal((await read()).bones, 450);
  await press(page, page.getByRole('button', {name: /RETREAT/}));
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).operations.active === null, SAVE_KEY);
  assert.equal((await read()).bones, 450);
  assert.deepEqual((await read()).operations.exploration.steps, [3, 0, 0]);

  await chooseSection(page, 'discoveries', 'Discoveries & Relics');
  await page.getByRole('heading', {name: 'Discoveries & Relics', exact: true}).waitFor();
  await press(page, page.getByRole('button', {name: 'Relic Hunts', exact: true}));
  await press(page, page.getByRole('button', {name: 'Review Wayfinder Compass claim', exact: true}));
  const claim = page.getByRole('region', {name: 'Discovery action review', exact: true});
  await claim.waitFor();
  await withinWidth(claim, viewport);
  assert.equal((await read()).bones, 450);
  await page.keyboard.press('Escape');
  await claim.waitFor({state: 'detached'});
  assert.equal((await read()).bones, 450);
  await press(page, page.getByRole('button', {name: 'Review Wayfinder Compass claim', exact: true}));
  await press(page, claim.getByRole('button', {name: 'Confirm discovery action', exact: true}));
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).bones === 950, SAVE_KEY);
  const claimed = await read();
  assert.equal(claimed.essence, 2);
  assert.equal(claimed.shards, 1);
  assert.equal(claimed.version, 36);
  assert.equal(await page.getByRole('button', {name: 'Relic claimed', exact: true}).first().isDisabled(), true);

  await press(page, page.getByRole('button', {name: 'Browse all activities', exact: true}));
  await page.getByRole('dialog', {name: 'All activities', exact: true}).waitFor();
  await press(page, page.getByRole('button', {name: 'Armoury', exact: true}));
  await page.getByRole('heading', {name: 'EQUIPMENT & INVENTORY', exact: true}).waitFor();
  const guide = page.getByRole('navigation', {name: 'Armoury views', exact: true}).getByRole('button', {name: 'Set Field Guide', exact: true});
  await press(page, guide);
  assert.equal(await guide.getAttribute('aria-pressed'), 'true');
  const inventory = page.getByRole('navigation', {name: 'Armoury views', exact: true}).getByRole('button', {name: 'Loadout & Inventory', exact: true});
  await press(page, inventory);
  assert.equal(await inventory.getAttribute('aria-pressed'), 'true');
  await noOverflow(page);

  await press(page, page.getByRole('button', {name: 'Sanctuary', exact: true}));
  await page.getByRole('heading', {name: 'Every creature has a story.', exact: true}).waitFor();
  await press(page, page.getByRole('button', {name: 'Pack & presets', exact: true}));
  await page.getByRole('region', {name: 'Saved pack presets', exact: true}).waitFor();
  await noOverflow(page);

  await press(page, settingsButton);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), CONTROLLER_ACCESS_KEY), {version: 1, navigation: false, hint: true});
  const stayed = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), stayed);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.controllerAccess || ''), '');
  assert.equal((await read()).bones, 950);
  assert.equal((await read()).version, 36);
  await page.screenshot({path: new URL('w87-' + viewport.width + '-keyboard.png', out).pathname});
}

async function runCase(browser, label, viewport, server, seed) {
  const context = await browser.newContext({viewport});
  const errors = [];
  await context.route('**/*', route => new URL(route.request().url()).origin === server.origin ? route.continue() : route.abort());
  await context.addInitScript(({key, seed}) => localStorage.setItem(key, JSON.stringify(seed)), {key: SAVE_KEY, seed});
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(server.base, {waitUntil: 'domcontentloaded'});
    await drive(page, viewport);
    assert.deepEqual(errors, [], 'Unhandled browser errors');
    results.push({browser: label, test: 'keyboard-core-loop', ok: true});
    console.log('PASS', label, 'keyboard-core-loop');
  } catch (error) {
    results.push({browser: label, test: 'keyboard-core-loop', ok: false, error: String(error)});
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(new URL('w87-' + label + '-failure.txt', out), String(error.stack || error) + '\n' + await page.locator('body').innerText().catch(() => ''));
    await page.screenshot({path: new URL('w87-' + label + '-failure.png', out).pathname, fullPage: true}).catch(() => {});
    throw error;
  } finally {
    await context.close();
  }
}

async function main() {
  fs.mkdirSync(out, {recursive: true});
  assert.ok(process.env.PLAYWRIGHT_MODULE, 'PLAYWRIGHT_MODULE must point to the pinned Playwright package');
  const {chromium, webkit} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
  const local = process.env.LOCAL_CHROMIUM;
  const server = await startServer();
  try {
    for (const [viewportName, engine, viewport] of [
      ['desktop', chromium, {width: 1440, height: 1000}],
      ['mobile', local ? chromium : webkit, {width: 390, height: 844}],
      ['narrow-mobile', local ? chromium : webkit, {width: 320, height: 720}],
    ]) {
      const label = local ? 'local-chromium-' + viewportName : viewportName;
      const browser = await engine.launch(local ? {executablePath: local, args: ['--no-sandbox']} : {});
      try {
        await runCase(browser, label, viewport, server, guestSave());
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server.close();
    fs.writeFileSync(new URL('w87-controller-browser-results.json', out), JSON.stringify({
      engine: local ? 'Local Chromium only: desktop, 390px and 320px; not native WebKit acceptance' : 'Native Chromium desktop; native WebKit 390px and 320px',
      hardwareController: 'Not used. Shoulder buttons are a scripted standard gamepad.',
      results,
    }, null, 2));
  }
}

if (process.argv.includes('--check-fixtures')) checkFixtures();
else await main();
