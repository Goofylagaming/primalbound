import shipped from "./demo-config.json" with {type: "json"};
import {encounters} from "../game.js";
import {createDemoApi, resolveDemoConfig} from "./demoRules.js";

/** Chapter rules for a demo build. This does not load the demo screen. */
export function synchronousDemoApi(override) {
  const runtime = arguments.length ? override : (typeof globalThis !== "undefined" ? globalThis.__PB_DEMO_CONFIG__ : undefined);
  let resolved = resolveDemoConfig(shipped, runtime, encounters.length);
  if (!resolved.ok) resolved = resolveDemoConfig(shipped, null, encounters.length);
  if (!resolved.ok) {
    return {
      config: null,
      campaignBlocked() { return true; },
      offlineBlocked(action) { return action === "arm" || action === "settle" || action === "collect"; },
      campaignReason: resolved.reason,
      offlineReason: resolved.reason
    };
  }
  return createDemoApi(resolved.config);
}
