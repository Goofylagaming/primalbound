import test from "node:test";
import assert from "node:assert/strict";
import { newSave, restore } from "../src/game.js";
import { inspectSaveImport, commitGuestImport } from "../src/saveTransfer.js";
import { createCloudBackup } from "../src/cloudBackup.js";

class MemoryStorage {
  constructor() { this.data = new Map(); }
  getItem(key) { return this.data.get(key) || null; }
  setItem(key, value) { this.data.set(key, String(value)); }
}

test("cloud backup survives Legacy import and browser reload while preserving the prior device save", async () => {
  const save = newSave(Date.UTC(2026, 9, 26));
  save.stage = 741;
  save.bones = 98231;
  save.essence = 77;
  save.wins = 342;
  save.dinos = save.dinos.map(dino => dino.id === "rex" ? { ...dino, owned: true, level: 80, prime: true } : dino);
  const before = JSON.stringify(save);

  const storage = new MemoryStorage();
  const key = "primalbound-independent-v2";
  const currentDeviceSave = { ...newSave(Date.UTC(2026, 9, 25)), stage: 18, bones: 340 };
  storage.setItem(key, JSON.stringify(currentDeviceSave));
  const backup = createCloudBackup(save, 18, "2026-10-26T02:00:00.000Z");
  const parsed = JSON.parse(backup.contents);
  const { restored, summary } = inspectSaveImport(parsed);
  const previousSaveKey = await commitGuestImport(storage, key, restored);
  const reloaded = restore(JSON.parse(storage.getItem(key)), Date.UTC(2026, 9, 26, 3));

  assert.equal(backup.filename, "primalbound-cloud-save-r18.json");
  assert.equal(backup.revision, 18);
  assert.equal(parsed.exportedAt, "2026-10-26T02:00:00.000Z");
  assert.equal(summary.stage, 741);
  assert.equal(summary.bones, 98231);
  assert.equal(reloaded.stage, 741);
  assert.equal(reloaded.bones, 98231);
  assert.equal(reloaded.essence, 77);
  assert.equal(reloaded.wins, 342);
  assert.equal(reloaded.dinos.find(dino => dino.id === "rex").level, 80);
  assert.equal(reloaded.dinos.find(dino => dino.id === "rex").prime, true);
  assert.equal(JSON.parse(storage.getItem(previousSaveKey)).stage, 18);
  assert.equal(JSON.parse(storage.getItem(previousSaveKey)).bones, 340);
  assert.equal(JSON.stringify(save), before);
});

test("cloud backup rejects absent saves, invalid revisions, and invalid timestamps", () => {
  const save = newSave(1);
  assert.throws(() => createCloudBackup(null, 1), /save/i);
  assert.throws(() => createCloudBackup(save, 0), /revision/i);
  assert.throws(() => createCloudBackup(save, 1.5), /revision/i);
  assert.throws(() => createCloudBackup(save, 1, "not-a-date"), /timestamp/i);
});
