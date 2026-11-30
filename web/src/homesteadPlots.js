import {
  ACTIVITIES,
  activeGathering,
  gatheringPreview,
  normalizeCampSkills,
  skillProgress,
} from "./campSkills.js";

export const HOMESTEAD_PLOTS = Object.freeze([
  { id: "bones", name: "Fossil Plot", skill: "fossils", resource: "bones", resourceName: "Bones" },
  { id: "herbs", name: "Herb Plot", skill: "forage", resource: "herbs", resourceName: "Herbs" },
  { id: "stone", name: "Stone Plot", skill: "stone", resource: "stones", resourceName: "Stone" },
]);

/**
 * The three Homestead plots are a player-facing view over existing saved
 * gathering nodes. A single field worker can work one plot at a time; inactive
 * plots keep their selected site and partial cycle without producing offline.
 */
export function homesteadPlotView(save, now = Date.now(), gathering = null) {
  const state = normalizeCampSkills(save?.campSkills);
  const active = activeGathering(save);
  const activePreview = gathering ?? gatheringPreview(save, now);
  const activePlotId = HOMESTEAD_PLOTS.find((plot) => plot.skill === active.activity.skill)?.id ?? null;

  return {
    activePlotId,
    workerCount: 1,
    offlineCapMs: (12+2*Math.min(6,((save?.stage|0)/1000)|0))*36e5,
    plots: HOMESTEAD_PLOTS.map((plot) => {
      const activity = ACTIVITIES.find((candidate) => candidate.id === state.nodes[plot.skill]);
      const working = plot.id === activePlotId;
      const level = skillProgress(state.skills[plot.skill]).level;
      const progressMs = working
        ? Math.round((activePreview.cyclePercent / 100) * activity.ms)
        : (state.partial[activity.id] ?? 0);
      const progressPercent = Math.max(0, Math.min(100, (progressMs / activity.ms) * 100));

      return {
        ...plot,
        activity,
        level,
        working,
        progressMs,
        progressPercent,
        readyCycles: working ? activePreview.cycles : 0,
        readyAmount: working ? activePreview.reward[plot.resource] : 0,
        capReached: working && activePreview.capReached,
      };
    }),
  };
}
