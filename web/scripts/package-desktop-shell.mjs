/**
 * Package a Windows-first Web shell descriptor for the existing browser build.
 * The output names the PB-U01 WebView2 menu and the public /web/ address.
 * It does not copy game assets, write saves, or call the World updater.
 */
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {BROWSER_PLAY_URL, desktopShellPlan, isTrustedWebUrl} from "../src/desktopShell.js";
import {SAVE_FORMAT_VERSION} from "../src/saveVersion.js";

const PLAY_TEXT = `Primalbound Web — desktop shell (private draft)

Play in your browser at ${BROWSER_PLAY_URL}
The Windows shell opens that same address and the same build.

Web progress stays in this app's own browser profile. Sign in with your Primalbound account when you want cloud progress. World adventure saves stay in their own files.

World updates stay on the existing optional World updater. Steam sign-in is not part of this package.
`;

export function readBrowserBuild(distDir){
 const manifestPath=path.join(distDir,"build-manifest.json");
 const raw=fs.readFileSync(manifestPath);
 const manifest=JSON.parse(raw.toString("utf8"));
 const entries=Object.entries(manifest).filter(([,value])=>value&&value.isEntry);
 if(entries.length!==1)throw new Error("Desktop shell requires the single existing browser entry.");
 const indexPath=path.join(distDir,"index.html");
 const index=fs.readFileSync(indexPath,"utf8");
 if(!index.includes('name="viewport"'))throw new Error("The browser build is missing its viewport meta tag.");
 if(!index.includes('id="root"'))throw new Error("The browser build is missing the game root.");
 return {
  manifestSha256:createHash("sha256").update(raw).digest("hex"),
  entryKey:entries[0][0],
  entryFile:entries[0][1].file,
 };
}

export function shellManifest(build){
 const plan=desktopShellPlan();
 if(plan.shellEntryUrl!==BROWSER_PLAY_URL||plan.browserPlayUrl!==BROWSER_PLAY_URL){
  throw new Error("The shell entry must stay on the public browser address.");
 }
 if(!isTrustedWebUrl(plan.shellEntryUrl))throw new Error("The shell entry is not a trusted Web address.");
 if(plan.host!=="pb-u01-webview2")throw new Error("The shell must reuse the existing WebView2 menu.");
 if(plan.embeddedGameAssets!==false||plan.updaterInvoked!==false||plan.worldSaveAccess!==false){
  throw new Error("The shell plan would change packaging, updates or saves.");
 }
 return {...plan, gameplayManifestSha256:build.manifestSha256, browserEntryKey:build.entryKey, browserEntryFile:build.entryFile};
}

export function assertShellPackage(outDir, build){
 const names=fs.readdirSync(outDir);
 const allowed=new Set(["shell-manifest.json","PLAY.txt"]);
 if(names.length!==allowed.size||names.some(name=>!allowed.has(name))){
  throw new Error("The desktop shell package must contain only its manifest and play note.");
 }
 const manifest=JSON.parse(fs.readFileSync(path.join(outDir,"shell-manifest.json"),"utf8"));
 const play=fs.readFileSync(path.join(outDir,"PLAY.txt"),"utf8");
 if(manifest.gameplayManifestSha256!==build.manifestSha256)throw new Error("Shell manifest does not match this browser build.");
 if(manifest.browserEntryFile!==build.entryFile||manifest.browserEntryKey!==build.entryKey)throw new Error("Shell manifest points at a different browser entry.");
 if(manifest.embeddedGameAssets!==false||manifest.copiedAssetCount!==0)throw new Error("The shell package must not embed game assets.");
 if(manifest.saveFormatBumped!==false||manifest.saveFormatVersion!==SAVE_FORMAT_VERSION)throw new Error("The shell package must leave the current save format unchanged.");
 if(manifest.updaterInvoked!==false||manifest.steamIntegrated!==false||manifest.worldSaveAccess!==false){
  throw new Error("The shell package must not call the updater, Steam or World saves.");
 }
 if(manifest.shellEntryUrl!==manifest.browserPlayUrl||manifest.launcher?.navigate!==BROWSER_PLAY_URL){
  throw new Error("Desktop and browser play must use the same address.");
 }
 if(!play.includes(BROWSER_PLAY_URL)||!play.includes("World adventure saves stay in their own files.")){
  throw new Error("The shell play note is missing the browser address or save boundary.");
 }
 return manifest;
}

export function writeShellPackage(distDir, outDir){
 const build=readBrowserBuild(distDir);
 const manifest=shellManifest(build);
 fs.rmSync(outDir,{recursive:true,force:true});
 fs.mkdirSync(outDir,{recursive:true});
 fs.writeFileSync(path.join(outDir,"shell-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
 fs.writeFileSync(path.join(outDir,"PLAY.txt"),PLAY_TEXT);
 return assertShellPackage(outDir, build);
}

function option(name, fallback){
 const index=process.argv.indexOf(name);
 if(index===-1)return fallback;
 const value=process.argv[index+1];
 if(!value||value.startsWith("--"))throw new Error("Missing value for "+name);
 return value;
}

function main(){
 const known=new Set(["--dist","--out","--check"]);
 for(const arg of process.argv.slice(2)){
  if(arg.startsWith("--")&&!known.has(arg))throw new Error("Unknown argument "+arg);
 }
 const distDir=path.resolve(option("--dist","dist"));
 const outDir=path.resolve(option("--out","desktop-shell/out"));
 if(path.resolve(outDir).startsWith(path.resolve(distDir)+path.sep))throw new Error("Refusing to write the shell package inside the browser build.");
 const manifest=writeShellPackage(distDir, outDir);
 console.log("DESKTOP SHELL PACKAGE",JSON.stringify({outDir, gameplayManifestSha256:manifest.gameplayManifestSha256, entry:manifest.shellEntryUrl, host:manifest.host, checked:process.argv.includes("--check")}));
}

const invoked=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
 try{main();}
 catch(error){console.error(error instanceof Error?error.message:error);process.exit(1);}
}
