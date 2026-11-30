/** Demo rules stay in this module so a normal build can drop them. */
export const DEMO_GATE_SENTINEL = "PB-W90-DEMO-ONLY-GATE";

export function resolveDemoConfig(shipped, override, encounterCount) {
  const source = override && typeof override === "object" ? {...shipped, ...override} : {...shipped};
  const stageCap = source?.stageCap;
  if (!Number.isInteger(stageCap) || stageCap < 1 || stageCap > encounterCount) {
    return {ok: false, reason: "Demo stage cap must be a whole stage inside the campaign."};
  }
  return {ok: true, config: {stageCap}};
}

export function createDemoApi(config) {
  const stageCap = config.stageCap;
  return {
    config,
    campaignBlocked(index) {
      return Number.isInteger(index) && index > stageCap;
    },
    chapterCleared(save) {
      return Number.isInteger(save?.stage) && save.stage > stageCap;
    },
    offlineBlocked(action) {
      return action === "arm" || action === "settle" || action === "collect";
    },
    campaignReason: "This demo chapter ends at stage " + stageCap + ". Your save is kept, and the full game continues from the next trail.",
    offlineReason: "Offline Journey stays in the full game, so this demo cannot skip past the guardian. You can cancel a prepared journey and fight the trail on the expedition screen."
  };
}

const STARTER_GEAR = new Set(["starter-weapon", "starter-armor", "starter-relic"]);

/** True only after a piece earned on the trail is fitted. The starter kit does not count. */
function fittedRecoveredGear(save) {
  const equipped = save?.inventory?.equipped;
  if (!equipped || typeof equipped !== "object") return false;
  return Object.values(equipped).some(slots => slots && typeof slots === "object" && Object.values(slots).some(uid => typeof uid === "string" && !STARTER_GEAR.has(uid)));
}

export function demoProgress(save, config) {
  const history = Array.isArray(save?.operations?.history) ? save.operations.history.length : 0;
  return {
    expedition: (save?.wins || 0) > 0,
    guardian: Number.isInteger(save?.stage) && save.stage > config.stageCap,
    operation: Boolean(save?.operations?.active) || history > 0,
    gear: fittedRecoveredGear(save),
    sanctuary: Boolean(save?.sanctuaryHabitats) && Object.keys(save.sanctuaryHabitats).length > 0
  };
}
