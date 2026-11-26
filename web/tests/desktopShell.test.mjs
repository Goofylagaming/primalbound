import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {SAVE_FORMAT_VERSION} from "../src/saveVersion.js";
import {gameApiPath} from "../src/gameLocation.js";
import {
 ACCEPTANCE_VIEWPORTS, BROWSER_PLAY_URL, EXPECTED_SAVE_FORMAT, LEGACY_PREVIEW_ORIGIN, SHELL_HOST,
 acceptanceSurfaces, desktopShellPlan, isTrustedWebUrl, refuseShellAction, safeHttpsHost, webLauncherEntry,
} from "../src/desktopShell.js";
import {assertShellPackage, readBrowserBuild, writeShellPackage} from "../scripts/package-desktop-shell.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");

test("browser and desktop shell open the same public build",()=>{
 const plan=desktopShellPlan();
 const entry=webLauncherEntry();
 assert.equal(plan.browserPlayUrl,BROWSER_PLAY_URL);
 assert.equal(plan.shellEntryUrl,BROWSER_PLAY_URL);
 assert.equal(entry.navigate,BROWSER_PLAY_URL);
 assert.equal(entry.openInBrowser,BROWSER_PLAY_URL);
 assert.equal(entry.document,"index.html");
 assert.equal(entry.sameBuild,true);
 assert.equal(entry.nativeBridge,false);
 assert.equal(entry.worldProcess,false);
 assert.equal(entry.worldArguments,null);
 assert.equal(plan.host,SHELL_HOST);
 assert.deepEqual(plan.rejectedHosts,["electron","tauri"]);
});

test("trusted Web addresses match the existing launcher rules",()=>{
 assert.equal(isTrustedWebUrl(BROWSER_PLAY_URL),true);
 assert.equal(isTrustedWebUrl("https://www.primalboundgame.com/web/"),true);
 assert.equal(isTrustedWebUrl("https://WWW.PRIMALBOUNDGAME.COM/web/battle"),true);
 assert.equal(isTrustedWebUrl(LEGACY_PREVIEW_ORIGIN),true);
 assert.equal(isTrustedWebUrl("https://steamcommunity.com/openid/login"),true);
 assert.equal(isTrustedWebUrl("about:blank"),true);
 for(const blocked of [
  "https://primalbound-cloud-preview.onrender.com.evil.test/",
  "https://primalboundgame.com.evil.test/web/",
  "https://evil.test@primalboundgame.com/web/",
  "http://primalboundgame.com/web/",
  "file:///C:/secrets.txt",
  "https://primalboundgame.com:443/web/",
  "https://user:secret@primalboundgame.com/web/",
  "javascript:alert(1)",
 ])assert.equal(isTrustedWebUrl(blocked),false,blocked);
 assert.equal(safeHttpsHost("https://developer.microsoft.com/en-us/microsoft-edge/webview2/"),"developer.microsoft.com");
});

test("the shell refuses updater, Steam, save merge and format changes",()=>{
 for(const action of ["check-world-updates","steam-login","merge-saves","bump-save-format"]){
  const result=refuseShellAction(action);
  assert.equal(result.refused,true);
  assert.equal(result.action,action);
  assert.equal(typeof result.reason,"string");
  assert.ok(result.reason.length>0);
 }
 assert.equal(refuseShellAction("play-web"),null);
 const plan=desktopShellPlan();
 assert.equal(plan.updaterInvoked,false);
 assert.equal(plan.steamIntegrated,false);
 assert.equal(plan.worldSaveAccess,false);
 assert.equal(plan.saveFormatBumped,false);
});

test("the shell uses the current save format and does not select another",()=>{
 assert.equal(SAVE_FORMAT_VERSION,37);
 assert.equal(EXPECTED_SAVE_FORMAT,SAVE_FORMAT_VERSION);
 assert.equal(desktopShellPlan().saveFormatVersion,SAVE_FORMAT_VERSION);
 const source=fs.readFileSync(path.join(root,"src","saveVersion.js"),"utf8");
 assert.match(source,/export const SAVE_FORMAT_VERSION=37;/);
 assert.equal(fs.readFileSync(path.join(root,"src","main.jsx"),"utf8").includes("desktopShell"),false);
 assert.equal(fs.readFileSync(path.join(root,"vite.config.js"),"utf8").includes("desktopShell"),false);
});

test("desktop, mobile and narrow play use one address and the browser API mount",()=>{
 const surfaces=acceptanceSurfaces();
 assert.equal(surfaces.length,ACCEPTANCE_VIEWPORTS.length);
 for(const surface of surfaces){
  assert.equal(surface.href,BROWSER_PLAY_URL);
  assert.equal(surface.document,"index.html");
  assert.equal(surface.separateStylesheet,false);
 }
 assert.deepEqual(surfaces.map(surface=>surface.name),["desktop","mobile","narrow"]);
 assert.equal(gameApiPath("/web/","/api/auth/me"),"/web/api/auth/me");
 assert.equal(gameApiPath("/web","/api/cloud-save/restore"),"/web/api/cloud-save/restore");
 const index=fs.readFileSync(path.join(root,"index.html"),"utf8");
 assert.match(index,/name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/);
 assert.match(index,/id="root"/);
});

test("the shell package describes the browser build and copies no game files",()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"pb-w86-"));
 const dist=path.join(dir,"dist");
 const out=path.join(dir,"out");
 fs.mkdirSync(path.join(dist,"assets"),{recursive:true});
 fs.writeFileSync(path.join(dist,"assets","index-test.js"),"window.game=true\n");
 fs.writeFileSync(path.join(dist,"index.html"),'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>');
 const manifest={"index.html":{file:"assets/index-test.js",isEntry:true,src:"index.html"}};
 fs.writeFileSync(path.join(dist,"build-manifest.json"),JSON.stringify(manifest));
 const build=readBrowserBuild(dist);
 const packed=writeShellPackage(dist,out);
 assert.equal(packed.gameplayManifestSha256,build.manifestSha256);
 assert.equal(packed.browserEntryFile,"assets/index-test.js");
 assert.equal(packed.copiedAssetCount,0);
 assert.deepEqual(fs.readdirSync(out).sort(),["PLAY.txt","shell-manifest.json"]);
 assert.equal(fs.existsSync(path.join(out,"assets")),false);
 assert.match(fs.readFileSync(path.join(out,"PLAY.txt"),"utf8"),/https:\/\/primalboundgame.com\/web\//);
 assertShellPackage(out,build);
 fs.writeFileSync(path.join(dist,"build-manifest.json"),JSON.stringify({
  "index.html":{file:"assets/index-test.js",isEntry:true},
  "other.html":{file:"assets/other.js",isEntry:true},
 }));
 assert.throws(()=>readBrowserBuild(dist),/single existing browser entry/);
});
