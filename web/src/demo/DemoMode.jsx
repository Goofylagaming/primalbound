import React, {useEffect, useState} from "react";
import {biomes, campaignPosition, encounters} from "../game.js";
import {DEMO_GATE_SENTINEL, demoProgress} from "./demoRules.js";
import {loadDemoRuntime} from "./demoRuntime.js";
import "./demo.css";

const checklist = [
  ["expedition", "Win a campaign encounter"],
  ["operation", "Dispatch an operation"],
  ["guardian", "Clear the chapter guardian"],
  ["gear", "Fit recovered gear in the Armoury"],
  ["sanctuary", "Give a reserve a Sanctuary habitat"]
];

export default function DemoMode({save, onReady, onBegin}) {
  const [runtime, setRuntime] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    let live = true;
    loadDemoRuntime().then(value => {
      if (!live) return;
      setRuntime(value);
      onReady(value.api);
    }).catch(() => { if (live) setRuntime(null); });
    return () => { live = false; };
  }, [onReady]);
  if (!runtime) return null;
  const {api} = runtime;
  const progress = demoProgress(save, api.config);
  const position = campaignPosition(api.config.stageCap);
  const biome = biomes[position.biome]?.name || "the current biome";
  const boss = encounters[api.config.stageCap - 1];
  if (api.chapterCleared(save)) {
    return <section className="pb-demo" role="region" aria-label="Demo chapter complete" data-demo-gate={DEMO_GATE_SENTINEL}>
      <h2>This demo chapter is complete</h2>
      <p>{boss?.boss ? `You cleared ${boss.name}, ${boss.enemy}, at stage ${api.config.stageCap} in the ${biome}.` : `You cleared stage ${api.config.stageCap} in the ${biome}.`}</p>
      <p>Your progress is a normal save. The full game opens it without loss and continues from stage {api.config.stageCap + 1}. Creatures, gear, operations, Sanctuary habitats and any eggs stay with this save.</p>
      <p>Breeding uses the same Hatchery rules: two dinosaurs of the same diet, at least 25% growth, 1,400 Bones and 3 Herbs. An egg you create here is part of this save.</p>
      <ul>{checklist.map(([id, label]) => <li key={id}>{progress[id] ? "Done: " : "Still open: "}{label}</li>)}</ul>
    </section>;
  }
  if (dismissed || save.wins > 0 || save.stage > 1) return null;
  return <section className="pb-demo" role="region" aria-label="Demo onboarding" data-demo-gate={DEMO_GATE_SENTINEL}>
    <h2>Welcome to the {biome}</h2>
    <p>This demo follows one trail: your first expedition, an operation, the guardian at stage {api.config.stageCap}, the Armoury, Sanctuary and the Hatchery. When you finish, this same save continues in the full game.</p>
    <ul>
      <li>Fight the expedition trail through the first guardian.</li>
      <li>Dispatch a field operation and bring a result home.</li>
      <li>Fit gear in the Armoury, then give a reserve companion a habitat.</li>
      <li>Open the Hatchery and review a breeding pair. The growth and supply rules are unchanged.</li>
    </ul>
    <div className="pb-demo-actions">
      <button type="button" onClick={onBegin}>Start the expedition</button>
      <button type="button" className="pb-demo-secondary" onClick={() => setDismissed(true)}>Hide this introduction</button>
    </div>
  </section>;
}
