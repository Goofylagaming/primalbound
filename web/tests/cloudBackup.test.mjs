import test from "node:test";
import assert from "node:assert/strict";
import { newSave } from "../src/game.js";
import { inspectSaveImport } from "../src/saveTransfer.js";
import { createCloudBackup } from "../src/cloudBackup.js";

test("cloud backup downloads the confirmed revision in the existing Legacy import format", () => {
  const save = newSave(Date.UTC(2026, 9, 26));
  save.stage = 741;
  save.bones = 98231;
  const before = JSON.stringify(save);

  const backup = createCloudBackup(save, 18, "2026-10-26T02:00:00.000Z");
  const parsed = JSON.parse(backup.contents);
  const imported = inspectSaveImport(parsed);

  assert.equal(backup.filename, "primalbound-cloud-save-r18.json");
  assert.equal(backup.revision, 18);
  assert.equal(parsed.exportedAt, "2026-10-26T02:00:00.000Z");
  assert.equal(imported.summary.stage, 741);
  assert.equal(imported.summary.bones, 98231);
  assert.equal(JSON.stringify(save), before);
});

test("cloud backup rejects absent saves, invalid revisions, and invalid timestamps", () => {
  const save = newSave(1);
  assert.throws(() => createCloudBackup(null, 1), /save/i);
  assert.throws(() => createCloudBackup(save, 0), /revision/i);
  assert.throws(() => createCloudBackup(save, 1.5), /revision/i);
  assert.throws(() => createCloudBackup(save, 1, "not-a-date"), /timestamp/i);
});
