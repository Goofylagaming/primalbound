import test from "node:test";
import assert from "node:assert/strict";
import { newSave, restore } from "../src/game.js";
import { ACTIVITIES, OFFLINE_CAP_MS, collectGathering, gatheringPreview, selectGatheringActivity } from "../src/campSkills.js";
import { HOMESTEAD_PLOTS, homesteadPlotView } from "../src/homesteadPlots.js";

const now = Date.UTC(2026, 9, 26, 0);

test("Homestead shows three saved resource plots with one active worker", () => {
  const save = newSave(now);
  const before = JSON.stringify(save);
  const view = homesteadPlotView(save, now);

  assert.deepEqual(view.plots.map((plot) => plot.id), ["bones", "herbs", "stone"]);
  assert.equal(view.workerCount, 1);
  assert.equal(view.activePlotId, "bones");
  assert.equal(view.plots.filter((plot) => plot.working).length, 1);
  assert.equal(view.offlineCapMs, OFFLINE_CAP_MS);
  for (const plot of view.plots) {
    assert.equal(plot.activity, ACTIVITIES.find((activity) => activity.skill === plot.skill && activity.id === save.campSkills.nodes[plot.skill]));
  }
  assert.equal(JSON.stringify(save), before);
});

test("switching plots preserves the paused plot site and partial cycle across save reload", () => {
  const started = selectGatheringActivity(newSave(now), "fern-trail", now);
  assert.equal(started.ok, true);
  const switched = selectGatheringActivity(started.save, "stone-ridge", now + 30_000);
  assert.equal(switched.ok, true);

  const reloaded = restore(JSON.parse(JSON.stringify(switched.save)), now + 30_000);
  const view = homesteadPlotView(reloaded, now + 30_000);
  const herbs = view.plots.find((plot) => plot.id === "herbs");
  const stone = view.plots.find((plot) => plot.id === "stone");

  assert.equal(view.activePlotId, "stone");
  assert.equal(stone.activity.id, "stone-ridge");
  assert.equal(stone.working, true);
  assert.equal(herbs.activity.id, "fern-trail");
  assert.equal(herbs.working, false);
  assert.equal(herbs.progressPercent, 50);
});

test("only the active plot accrues production and its existing rate remains unchanged", () => {
  const started = selectGatheringActivity(newSave(now), "fern-trail", now);
  const switched = selectGatheringActivity(started.save, "stone-ridge", now + 30_000);
  const view = homesteadPlotView(switched.save, now + 150_000);
  const herbs = view.plots.find((plot) => plot.id === "herbs");
  const stone = view.plots.find((plot) => plot.id === "stone");

  assert.equal(stone.readyCycles, 1);
  assert.equal(stone.readyAmount, 1);
  assert.equal(herbs.readyCycles, 0);
  assert.equal(herbs.readyAmount, 0);
  assert.equal(herbs.progressPercent, 50);
});

test("a plot card can assign its remembered site through the existing worker switch", () => {
  const started = selectGatheringActivity(newSave(now), "fern-trail", now);
  const bones = homesteadPlotView(started.save, now + 30_000).plots.find((plot) => plot.id === "bones");

  const assigned = selectGatheringActivity(started.save, bones.activity.id, now + 30_000);
  assert.equal(assigned.ok, true);
  assert.equal(assigned.save.idle.job, "fossils");
  assert.equal(assigned.save.campSkills.nodes.fossils, bones.activity.id);
  assert.equal(assigned.save.campSkills.partial["fern-trail"], 30_000);
});

test("active plot collection matches the existing worker collection result", () => {
  const save = newSave(now);
  const plot = homesteadPlotView(save, now + OFFLINE_CAP_MS).plots.find((entry) => entry.id === "bones");
  const collected = collectGathering(save, now + OFFLINE_CAP_MS);

  assert.ok(plot.readyCycles > 0);
  assert.equal(collected.ok, true);
  assert.equal(collected.preview.cycles, plot.readyCycles);
  assert.equal(collected.preview.reward.bones, plot.readyAmount);
  assert.equal(collected.save.bones, save.bones + plot.readyAmount);
});

test("plot views follow existing resource rates and do not add a second offline cap", () => {
  const save = newSave(now);
  const time = now + OFFLINE_CAP_MS * 2;
  const view = homesteadPlotView(save, time);
  const existing = gatheringPreview(save, time);
  const bones = view.plots.find((plot) => plot.id === "bones");

  assert.equal(view.offlineCapMs, OFFLINE_CAP_MS);
  assert.equal(bones.capReached, true);
  assert.equal(bones.readyCycles, existing.cycles);
  assert.equal(bones.readyAmount, existing.reward.bones);
  assert.equal(bones.readyCycles, OFFLINE_CAP_MS / bones.activity.ms);
  assert.equal(view.plots.filter((plot) => plot.working).length, 1);
});
