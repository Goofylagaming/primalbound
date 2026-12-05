import shipped from "./demo-config.json" with {type: "json"};
import {encounters} from "../game.js";
import {DEMO_GATE_SENTINEL, createDemoApi, resolveDemoConfig} from "./demoRules.js";

/** Build flag includes this module. The stage cap is read again when the page loads. */
export async function loadDemoRuntime(override) {
  const runtime = override === undefined && typeof globalThis !== "undefined" ? globalThis.__PB_DEMO_CONFIG__ : override;
  let resolved = resolveDemoConfig(shipped, runtime, encounters.length);
  if (!resolved.ok) resolved = resolveDemoConfig(shipped, null, encounters.length);
  if (!resolved.ok) throw new Error(resolved.reason);
  return {sentinel: DEMO_GATE_SENTINEL, api: createDemoApi(resolved.config)};
}
