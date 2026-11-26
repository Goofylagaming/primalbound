// Exact-source W90 acceptance. Disposable guest saves and, when configured, a disposable account.
// The demo build is served for the loop. The same save is then opened in the normal build.
// No production database, production account, secret, deploy or store page is used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import https from 'node:https';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {encounters, newSave, restore} from '../src/game.js';
import {DEMO_GATE_SENTINEL, createDemoApi, resolveDemoConfig} from '../src/demo/demoRules.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {WORLD_SAVE_NOTE} from '../src/saveConflictSummary.js';

const SAVE_KEY = 'primalbound-independent-v2';
const webRoot = new URL('../', import.meta.url);
const out = new URL('../../evidence/', import.meta.url);
const shipped = JSON.parse(fs.readFileSync(new URL('../src/demo/demo-config.json', import.meta.url), 'utf8'));
const FIELD = 'w90fielddevice0001';
const KITCHEN = 'w90kitchendevice01';

function distPath(name) {
  return path.resolve(new URL(name, webRoot).pathname);
}

function checkFixtures() {
  assert.equal(SAVE_FORMAT_VERSION, 37);
  const resolved = resolveDemoConfig(shipped, null, encounters.length);
  assert.equal(resolved.ok, true);
  const api = createDemoApi(resolved.config);
  assert.equal(api.config.stageCap, 10);
  assert.equal(api.campaignBlocked(10), false);
  assert.equal(api.campaignBlocked(11), true);
  assert.equal(encounters[9].enemy, 'Alpha Carnotaurus');
  const save = newSave();
  save.stage = 11;
  save.wins = 10;
  save.sanctuaryHabitats = {rex: 'Forest'};
  const loaded = restore(structuredClone(save));
  assert.equal(loaded.version, 37);
  assert.equal(loaded.stage, 11);
  assert.equal(loaded.sanctuaryHabitats.rex, 'Forest');
  assert.equal(api.chapterCleared(loaded), true);
  assert.equal(loaded.demo, undefined);
  console.log('PASS W90 cap, format 37 and save round trip');
}

function checkProductionBundle(dir = process.argv[process.argv.indexOf('--check-production-bundle') + 1]) {
  assert.ok(dir && !dir.startsWith('--'), 'Pass the normal build directory after --check-production-bundle');
  const root = path.resolve(dir);
  const files = [];
  function walk(current) {
    for (const entry of fs.readdirSync(current, {withFileTypes: true})) {
      const item = path.join(current, entry.name);
      if (entry.isDirectory()) walk(item);
      else if (entry.name.endsWith('.js')) files.push(item);
    }
  }
  walk(root);
  assert.ok(files.length > 0, 'Normal build has no JavaScript');
  const source = files.map(file => fs.readFileSync(file, 'utf8')).join('\n');
  assert.equal(source.includes(DEMO_GATE_SENTINEL), false, 'Normal build contains the demo gate sentinel');
  assert.equal(source.includes('This demo chapter is complete'), false, 'Normal build contains the demo end screen');
  assert.equal(source.includes('cannot skip past the guardian'), false, 'Normal build contains demo offline gating');
  console.log('PASS W90 normal build excludes demo gating', files.length, 'scripts');
}

function requestJson(origin, pathname, {method = 'GET', cookie, body} = {}) {
  assert.match(origin, /^https:\/\/127\.0\.0\.1:\d+$/);
  const payload = body === undefined ? null : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const req = https.request(origin + pathname, {method, rejectUnauthorized: false, headers: {
      ...(cookie ? {Cookie: cookie} : {}),
      ...(payload !== null ? {'Content-Type': 'application/json', Origin: origin, 'Content-Length': Buffer.byteLength(payload)} : {}),
    }}, res => {
      let text = '';
      res.on('data', chunk => text += chunk);
      res.on('end', () => { let data; try { data = JSON.parse(text); } catch { data = text; } resolve({status: res.statusCode, data}); });
    });
    req.setTimeout(15000, () => req.destroy(Error('Isolated request timed out.')));
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

async function unusedPort() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return port;
}

async function preview(outDir, label) {
  const port = await unusedPort();
  const child = spawn(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', outDir], {
    cwd: path.resolve(webRoot.pathname), stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', value => log += value);
  child.stderr.on('data', value => log += value);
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
    fs.writeFileSync(new URL('w90-' + label + '-preview.log', out), log);
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) break;
      try { if ((await fetch(origin + '/')).ok) { ready = true; break; } } catch {}
      await delay(100);
    }
    assert.ok(ready, label + ' preview did not start: ' + log);
    return {origin, base: origin + '/', close};
  } catch (error) { await close(); throw error; }
}

async function openActivity(page, name) {
  const target = page.getByRole('button', {name, exact: true});
  const menu = page.getByRole('button', {name: 'Open navigation', exact: true});
  const browse = page.getByRole('button', {name: 'Browse all activities', exact: true});
  await menu.or(browse).or(target).first().waitFor({state: 'visible'});
  if (!(await target.isVisible())) {
    if (await menu.isVisible()) await menu.click();
    else await browse.click();
  }
  await target.click();
}

async function noOverflow(page, region, viewport) {
  const box = await region.boundingBox();
  assert.ok(box && box.x >= -1 && box.x + box.width <= viewport.width + 1, 'Region exceeds the viewport');
  assert.equal(await region.evaluate(element => element.scrollWidth <= element.clientWidth + 1), true, 'Region overflows horizontally');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'Document overflows horizontally');
}

async function fightUntil(page, done) {
  const deadline = Date.now() + 180000;
  let losses = 0;
  while (Date.now() < deadline) {
    if (await done()) return;
    const battle = page.locator('.pb-battle-modal');
    if (await battle.isVisible().catch(() => false)) {
      const speed = page.getByRole('button', {name: /^Battle speed /});
      if (await speed.isVisible().catch(() => false) && (await speed.getAttribute('aria-label')) !== 'Battle speed 4 times') await speed.click();
      if (await page.getByRole('heading', {name: 'DEFEAT', exact: true}).isVisible().catch(() => false)) {
        if (++losses > 12) throw new Error('The pack lost too many demo battles');
        const cont = page.locator('button.pb-continue');
        if (await cont.isVisible().catch(() => false)) await cont.click();
      } else {
        const cont = page.locator('button.pb-continue');
        if (await cont.isVisible().catch(() => false)) {
          const text = await cont.innerText();
          if (!text.includes('AUTO-ADVANCE') && !text.includes('RETURN TO OPERATION')) await cont.click();
        }
      }
    } else {
      const node = page.getByRole('button', {name: /^START NODE /});
      const enter = page.getByRole('button', {name: /ENTER AUTO BATTLE/});
      if (await node.isVisible().catch(() => false) && await node.isEnabled()) await node.click();
      else if (await enter.isVisible().catch(() => false) && await enter.isEnabled()) await enter.click();
    }
    await delay(200);
  }
  throw new Error('The demo battle did not finish in time');
}

async function clearOperation(page) {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    const extract = page.getByRole('button', {name: 'EXTRACT CARGO', exact: true});
    if (await extract.isVisible().catch(() => false) && await extract.isEnabled()) {
      await extract.click();
      return;
    }
    const battle = page.locator('.pb-battle-modal');
    if (await battle.isVisible().catch(() => false)) {
      const speed = page.getByRole('button', {name: /^Battle speed /});
      if (await speed.isVisible().catch(() => false) && (await speed.getAttribute('aria-label')) !== 'Battle speed 4 times') await speed.click();
      const victory = await page.getByRole('heading', {name: 'VICTORY', exact: true}).isVisible().catch(() => false);
      const cont = page.locator('button.pb-continue');
      if (await cont.isVisible().catch(() => false) && (victory || await page.getByRole('heading', {name: 'DEFEAT', exact: true}).isVisible().catch(() => false))) await cont.click();
    } else {
      const close = page.getByRole('button', {name: 'CLOSE OPERATION', exact: true});
      const node = page.getByRole('button', {name: /^START NODE /});
      const dispatch = page.getByRole('button', {name: /DISPATCH CREW/});
      if (await close.isVisible().catch(() => false)) await close.click();
      else if (await node.isVisible().catch(() => false) && await node.isEnabled()) await node.click();
      else if (await dispatch.isVisible().catch(() => false) && await dispatch.isEnabled()) await dispatch.click();
    }
    await delay(200);
  }
  throw new Error('The demo operation did not return cargo');
}

async function playLoop(page, viewport, label) {
  const intro = page.getByRole('region', {name: 'Demo onboarding', exact: true});
  await intro.waitFor();
  await intro.getByText('Verdant Expanse', {exact: false}).waitFor();
  await noOverflow(page, intro, viewport);
  await page.screenshot({path: new URL('w90-' + label + '-onboarding.png', out).pathname});
  await page.getByRole('button', {name: /DEVICE SAVE/}).waitFor();
  await intro.getByRole('button', {name: 'Start the expedition', exact: true}).click();
  await fightUntil(page, async () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).stage > 10, SAVE_KEY));
  const cont = page.locator('button.pb-continue');
  if (await cont.isVisible().catch(() => false)) await cont.click();
  const done = page.getByRole('region', {name: 'Demo chapter complete', exact: true});
  await done.waitFor();
  await done.getByText('Alpha Carnotaurus', {exact: false}).waitFor();
  await done.getByText('stage 11', {exact: false}).waitFor();
  await openActivity(page, 'Expedition Operations');
  await clearOperation(page);
  await page.waitForFunction(key => (JSON.parse(localStorage.getItem(key)).operations?.history || []).length > 0, SAVE_KEY);
  await openActivity(page, 'Armoury');
  await page.getByRole('region', {name: 'Armoury overview', exact: true}).waitFor();
  await page.getByRole('button', {name: 'AUTO EQUIP SELECTED', exact: true}).click();
  await openActivity(page, 'Sanctuary');
  await page.getByRole('button', {name: 'Pack & presets', exact: true}).click();
  const remove = page.getByRole('button', {name: 'Remove Ragnar from active pack', exact: true});
  if (!(await remove.isVisible().catch(() => false))) await page.getByRole('button', {name: 'Manage saved packs', exact: true}).click();
  await remove.click();
  await page.getByRole('button', {name: 'Habitats', exact: true}).click();
  await page.getByRole('combobox', {name: /Habitat for Ragnar/}).selectOption('Forest');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).sanctuaryHabitats?.rex === 'Forest', SAVE_KEY);
  await openActivity(page, 'Hatchery');
  await page.getByRole('heading', {name: 'HATCHERY & BREEDING', exact: true}).waitFor();
  await page.getByText('25% growth', {exact: false}).first().waitFor();
  assert.equal(await page.getByRole('button', {name: /REVIEW BREEDING/}).isDisabled(), true);
  await done.scrollIntoViewIfNeeded();
  await done.getByText('Done: Give a reserve a Sanctuary habitat', {exact: true}).waitFor();
  await noOverflow(page, done, viewport);
  await page.screenshot({path: new URL('w90-' + label + '-complete.png', out).pathname});
  const raw = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
  const loaded = restore(JSON.parse(raw));
  assert.equal(loaded.version, 37);
  assert.equal(loaded.stage, 11);
  assert.equal(loaded.wins >= 10, true);
  assert.equal(loaded.sanctuaryHabitats.rex, 'Forest');
  assert.ok(loaded.operations.history.length > 0);
  assert.ok(loaded.inventory.items.length > 0);
  assert.equal(loaded.demo, undefined);
  return raw;
}

async function runGuest(browser, previewServer, viewport, label) {
  const context = await browser.newContext({viewport});
  await context.route('**/*', route => new URL(route.request().url()).origin === previewServer.origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(previewServer.base, {waitUntil: 'domcontentloaded'});
    const raw = await playLoop(page, viewport, label);
    assert.deepEqual(errors, [], 'Unhandled browser errors');
    console.log('PASS', label, 'guest demo loop');
    return raw;
  } catch (error) {
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(new URL('w90-' + label + '-failure.txt', out), String(error.stack || error) + '\n' + await page.locator('body').innerText().catch(() => ''));
    await page.screenshot({path: new URL('w90-' + label + '-failure.png', out).pathname, fullPage: true}).catch(() => {});
    throw error;
  } finally { await context.close(); }
}

async function openInFullBuild(browser, fullPreview, raw, viewport) {
  const context = await browser.newContext({viewport});
  await context.addInitScript(({key, raw}) => localStorage.setItem(key, raw), {key: SAVE_KEY, raw});
  await context.route('**/*', route => new URL(route.request().url()).origin === fullPreview.origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(fullPreview.base, {waitUntil: 'domcontentloaded'});
    await page.getByRole('button', {name: 'Expedition', exact: true}).click();
    await page.getByRole('button', {name: /Stage 11/}).waitFor();
    assert.equal(await page.getByRole('region', {name: 'Demo chapter complete'}).count(), 0);
    assert.equal(await page.getByRole('region', {name: 'Demo onboarding'}).count(), 0);
    const loaded = restore(JSON.parse(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)));
    assert.equal(loaded.version, 37);
    assert.equal(loaded.stage, 11);
    assert.equal(loaded.sanctuaryHabitats.rex, 'Forest');
    assert.ok(loaded.operations.history.length > 0);
    assert.deepEqual(errors, []);
    console.log('PASS full build opens the demo save');
  } catch (error) {
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(new URL('w90-full-failure.txt', out), String(error.stack || error));
    await page.screenshot({path: new URL('w90-full-failure.png', out).pathname, fullPage: true}).catch(() => {});
    throw error;
  } finally { await context.close(); }
}

function isolatedDatabase(raw = process.env.CROSS_DEVICE_TEST_DATABASE_URL) {
  if (!raw) return null;
  const url = new URL(raw);
  assert.ok(['postgres:', 'postgresql:'].includes(url.protocol));
  assert.ok(['postgres', '127.0.0.1', 'localhost'].includes(url.hostname), 'Refusing a non-test database host');
  assert.equal(url.username, 'pb_test');
  assert.match(url.pathname, /^\/primalbound_[a-z0-9_]*test$/, 'Refusing a database whose name is not a Primalbound test database');
  assert.equal(url.search, '');
  assert.equal(url.hash, '');
  return url;
}

async function startAccountServer() {
  const require = createRequire(new URL('../../server/package.json', import.meta.url));
  const pg = require('pg');
  const database = isolatedDatabase();
  assert.ok(database, 'CROSS_DEVICE_TEST_DATABASE_URL is required for the account check');
  const schema = 'w90_' + randomUUID().replaceAll('-', '');
  assert.match(schema, /^[a-z][a-z0-9_]{1,62}$/);
  const admin = new pg.Pool({connectionString: database.href, max: 2});
  const directory = await mkdtemp(path.join(tmpdir(), 'pb-w90-mounted-'));
  let pool = null, proxy = null, child = null, upstreamPort = null, log = '', closed = false, origin = null;
  async function close() {
    if (closed) return;
    closed = true;
    if (proxy) { proxy.closeAllConnections(); await new Promise(resolve => proxy.close(resolve)); }
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit').catch(() => {});
      child.kill('SIGTERM');
      const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
      timer.unref();
      await exited;
      clearTimeout(timer);
    }
    if (pool) await pool.end();
    try { await admin.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE'); } finally { await admin.end(); await rm(directory, {recursive: true, force: true}); }
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(new URL('w90-server.log', out), log);
  }
  try {
    fs.rmSync(new URL('../dist', webRoot), {recursive: true, force: true});
    fs.cpSync(distPath('dist-w90-demo'), distPath('dist'), {recursive: true});
    await admin.query('CREATE SCHEMA ' + schema);
    const scoped = new URL(database.href);
    scoped.searchParams.set('options', '-c search_path=' + schema);
    pool = new pg.Pool({connectionString: scoped.href, max: 4});
    await pool.query(fs.readFileSync(new URL('../../server/schema.sql', import.meta.url), 'utf8'));
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(directory, 'key.pem'), '-out', path.join(directory, 'cert.pem'), '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1', '-days', '1'], {stdio: 'ignore'});
    proxy = https.createServer({key: fs.readFileSync(path.join(directory, 'key.pem')), cert: fs.readFileSync(path.join(directory, 'cert.pem'))}, (req, res) => {
      if (!upstreamPort) { res.writeHead(503); res.end('{"error":"starting"}'); return; }
      const forward = http.request({hostname: '127.0.0.1', port: upstreamPort, path: req.url, method: req.method, headers: req.headers}, incoming => { res.writeHead(incoming.statusCode, incoming.headers); incoming.pipe(res); });
      forward.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('{"error":"upstream"}'); });
      req.pipe(forward);
    });
    proxy.listen(0, '127.0.0.1');
    await once(proxy, 'listening');
    origin = 'https://127.0.0.1:' + proxy.address().port;
    const port = await unusedPort();
    child = spawn(process.execPath, ['index.mjs'], {cwd: new URL('../../server/', import.meta.url), env: {
      PATH: process.env.PATH, LANG: 'C.UTF-8', PORT: String(port), GAME_BASE_PATH: '/web', DATABASE_URL: scoped.href,
      PRIMALBOUND_DB_ENGINE: 'postgres', DATABASE_SSL: '', STAGING_TEST_ONLY: 'false', TEMP_DATABASE: 'false',
      PRIMALBOUND_COMMUNITY_ENABLED: 'false', PRIMALBOUND_EVENT_ADMIN_ENABLED: 'false', PRIMALBOUND_SEASON_ZERO_START: '', PRIMALBOUND_SEASON_CONFIG: '',
    }, stdio: ['ignore', 'pipe', 'pipe']});
    child.stdout.on('data', value => log += value);
    child.stderr.on('data', value => log += value);
    let ready = false;
    for (let attempt = 0; attempt < 150; attempt++) {
      if (child.exitCode !== null) break;
      try { if ((await fetch('http://127.0.0.1:' + port + '/web/api/health')).ok) { ready = true; break; } } catch {}
      await delay(100);
    }
    assert.ok(ready, 'Mounted server did not start: ' + log);
    upstreamPort = port;
    const capabilities = await requestJson(origin, '/web/api/capabilities');
    assert.equal(capabilities.status, 200);
    assert.equal(capabilities.data.accounts, true);
    return {origin, base: origin + '/web/', pool, close};
  } catch (error) { await close(); throw error; }
}

async function openAccount(page) {
  const dialog = page.getByRole('dialog', {name: 'Primalbound player account', exact: true});
  if (!(await dialog.isVisible())) await page.locator('.account-launch').click();
  await dialog.waitFor();
  return dialog;
}

async function signUp(page, username, password) {
  const dialog = await openAccount(page);
  await dialog.getByRole('button', {name: 'CREATE ACCOUNT', exact: true}).click();
  await dialog.getByPlaceholder('ExplorerName', {exact: true}).fill(username);
  await dialog.getByLabel('PASSWORD', {exact: true}).fill(password);
  await dialog.getByRole('button', {name: 'CREATE SECURE ACCOUNT', exact: true}).click();
  return dialog;
}

async function signIn(page, username, password) {
  const dialog = await openAccount(page);
  await dialog.getByRole('button', {name: 'SIGN IN', exact: true}).first().click();
  await dialog.getByPlaceholder('ExplorerName', {exact: true}).fill(username);
  await dialog.getByLabel('PASSWORD', {exact: true}).fill(password);
  await dialog.locator('button[type="submit"]').click();
  return dialog;
}

async function accountConflict(browser, server, raw) {
  const username = 'W90' + randomUUID().replaceAll('-', '').slice(0, 8);
  const password = 'isolated-w90-pass';
  const viewport = {width: 1440, height: 1000};
  const field = await browser.newContext({viewport, ignoreHTTPSErrors: true});
  await field.route('**/*', route => new URL(route.request().url()).origin === server.origin ? route.continue() : route.abort());
  await field.addInitScript(({key, raw, deviceId}) => {
    localStorage.setItem(key, raw);
    localStorage.setItem('primalbound-device-id', deviceId);
    localStorage.setItem('primalbound-device-label', 'Field tent');
  }, {key: SAVE_KEY, raw, deviceId: FIELD});
  const page = await field.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let kitchen;
  try {
    await page.goto(server.base, {waitUntil: 'domcontentloaded'});
    await page.getByRole('region', {name: 'Demo chapter complete', exact: true}).waitFor();
    const dialog = await signUp(page, username, password);
    await dialog.getByLabel('Device name', {exact: true}).fill('Field tent');
    await dialog.getByRole('region', {name: 'Link this device', exact: true}).waitFor();
    await dialog.getByText(WORLD_SAVE_NOTE, {exact: true}).first().waitFor();
    await dialog.getByRole('button', {name: "Link this device's save", exact: true}).click();
    await page.getByRole('button', {name: new RegExp(username)}).waitFor();
    const otherSave = newSave();
    otherSave.stage = 3;
    otherSave.bones = 200;
    kitchen = await browser.newContext({viewport, ignoreHTTPSErrors: true});
    await kitchen.route('**/*', route => new URL(route.request().url()).origin === server.origin ? route.continue() : route.abort());
    await kitchen.addInitScript(({key, seed, deviceId}) => {
      localStorage.setItem(key, JSON.stringify(seed));
      localStorage.setItem('primalbound-device-id', deviceId);
      localStorage.setItem('primalbound-device-label', 'Kitchen tablet');
    }, {key: SAVE_KEY, seed: otherSave, deviceId: KITCHEN});
    const other = await kitchen.newPage();
    other.setDefaultTimeout(20000);
    other.on('pageerror', error => errors.push(error.message));
    await other.goto(server.base, {waitUntil: 'domcontentloaded'});
    const chooser = await signIn(other, username, password);
    const choice = chooser.getByRole('region', {name: 'Choose a save', exact: true});
    await choice.waitFor();
    await choice.getByText('Stage 10', {exact: true}).waitFor();
    await choice.getByText('Stage 2', {exact: true}).waitFor();
    await choice.getByText('Field tent', {exact: true}).waitFor();
    await choice.getByText('Kitchen tablet', {exact: true}).waitFor();
    await noOverflow(other, choice, viewport);
    await choice.getByRole('button', {name: 'Keep both', exact: true}).click();
    await chooser.getByText('Both saves are kept. The cloud save is unchanged, and this device\'s save is in recovery history.', {exact: true}).waitFor();
    const held = await server.pool.query("SELECT s.revision, s.save_data->>'stage' AS stage FROM pb_saves s JOIN pb_users u ON u.id = s.user_id WHERE u.username = $1", [username]);
    assert.equal(Number(held.rows[0].revision), 1);
    assert.equal(held.rows[0].stage, '11');
    assert.deepEqual(errors, []);
    console.log('PASS W90 demo sign-in and keep both');
  } finally { await kitchen?.close(); await field.close(); }
}

async function main() {
  fs.mkdirSync(out, {recursive: true});
  assert.ok(process.env.PLAYWRIGHT_MODULE, 'PLAYWRIGHT_MODULE must point to the pinned Playwright package');
  assert.ok(fs.existsSync(distPath('dist-w90-demo/index.html')), 'Build the demo with VITE_PB_DEMO=1 --outDir dist-w90-demo');
  assert.ok(fs.existsSync(distPath('dist-w90-full/index.html')), 'Build the normal game to dist-w90-full');
  const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
  const local = process.env.LOCAL_CHROMIUM;
  const browser = await chromium.launch(local ? {executablePath: local, args: ['--no-sandbox']} : {});
  const demo = await preview('dist-w90-demo', 'demo');
  const full = await preview('dist-w90-full', 'full');
  let server;
  try {
    const desktop = await runGuest(browser, demo, {width: 1440, height: 1000}, 'desktop');
    await openInFullBuild(browser, full, desktop, {width: 1440, height: 1000});
    await runGuest(browser, demo, {width: 390, height: 844}, 'phone');
    await runGuest(browser, demo, {width: 320, height: 720}, 'narrow');
    if (process.env.CROSS_DEVICE_TEST_DATABASE_URL) {
      server = await startAccountServer();
      await accountConflict(browser, server, desktop);
    } else console.log('SKIP account conflict: CROSS_DEVICE_TEST_DATABASE_URL is not set');
  } finally {
    await server?.close();
    await demo.close();
    await full.close();
    await browser.close();
  }
}

if (process.argv.includes('--check-fixtures')) await checkFixtures();
else if (process.argv.includes('--check-production-bundle')) checkProductionBundle();
else await main();
