import React from "react";
import { ArrowRight, Backpack, Bone, Leaf, Pickaxe, Users } from "lucide-react";
import { homesteadPlotView } from "./homesteadPlots.js";
import "./homesteadPlots.css";

const icons = { fossils: Bone, forage: Leaf, stone: Pickaxe };
const number = (value) => Math.floor(value || 0).toLocaleString("en-AU");

export default function HomesteadPlotsPanel({ save, now, gathering, onOpenPlot, onAssignPlot, onCollect }) {
  const view = homesteadPlotView(save, now, gathering);

  return (
    <section className="hs-plots" aria-labelledby="hs-plots-title">
      <div className="hs-plots-heading">
        <div>
          <span className="op-kicker">THE HOMESTEAD · PERSISTENT PLOTS</span>
          <h2 id="hs-plots-title">Choose where your worker gathers.</h2>
          <p>Each plot remembers its site and saved partial cycle. Assign the shared worker or collect from its card; opening locations only previews them.</p>
        </div>
        <span className="hs-worker-count"><Users size={16} /> 1 shared worker</span>
      </div>

      <div className="hs-plot-grid">
        {view.plots.map((plot) => {
          const Icon = icons[plot.skill];
          const progressLabel = plot.capReached
            ? "Offline cap reached · collect to resume"
            : plot.readyCycles
              ? `${number(plot.readyCycles)} cycles ready · ${number(plot.readyAmount)} ${plot.resourceName}`
              : `${Math.floor(plot.progressPercent)}% cycle${plot.working ? " in progress" : " saved"}`;

          return (
            <article className={`hs-plot-card${plot.working ? " is-working" : ""}`} key={plot.id}>
              <div className="hs-plot-topline">
                <span className="hs-plot-icon"><Icon size={18} /></span>
                <span className="hs-plot-resource">{plot.resourceName.toUpperCase()} PLOT</span>
                <span className={`hs-plot-status${plot.working ? " is-working" : ""}`}>
                  {plot.working ? "WORKER HERE" : "PAUSED"}
                </span>
              </div>
              <h3>{plot.activity.name}</h3>
              <p className="hs-plot-skill">{plot.name} · {plot.activity.skill === "fossils" ? "Fossil Excavation" : plot.activity.skill === "forage" ? "Foraging" : "Quarrying"} Lv {plot.level}</p>
              <div className="hs-plot-rate"><strong>{plot.activity.amount} {plot.resourceName}</strong><span>per {plot.activity.ms / 60000} min</span></div>
              <div className="hs-plot-progress" role="progressbar" aria-label={`${plot.name} cycle progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(plot.progressPercent)}>
                <span style={{ width: `${plot.progressPercent}%` }} />
              </div>
              <p className="hs-plot-ready">{progressLabel}</p>
              <div className="hs-plot-actions">
                <button type="button" className="hs-plot-details" onClick={() => onOpenPlot(plot)}>
                  View locations <ArrowRight size={14} />
                </button>
                {plot.working ? (
                  <button
                    type="button"
                    className="hs-plot-collect"
                    disabled={!plot.readyCycles}
                    aria-label={plot.readyCycles ? `Collect ${number(plot.readyAmount)} ${plot.resourceName} and gathering experience` : `No ${plot.resourceName} ready to collect`}
                    onClick={onCollect}
                  >
                    <Backpack size={14} /> {plot.readyCycles ? `Collect ${number(plot.readyAmount)}` : "Collect supplies"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hs-plot-assign"
                    aria-label={`Assign worker to ${plot.resourceName} plot`}
                    onClick={() => onAssignPlot(plot)}
                  >
                    Assign worker <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <p className="hs-plots-note">Changing plots collects completed cycles, then pauses the previous plot and keeps its partial cycle. Offline production remains limited to {view.offlineCapMs/36e5} hours, and total gathering output is unchanged.</p>
    </section>
  );
}
