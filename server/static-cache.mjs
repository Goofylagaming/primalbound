/** Browser caching rules for the built game files. */
import fs from "node:fs";
import {createHash} from "node:crypto";

const HASHED_BUILD_FILE=/^assets\/[^/]+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
const PICTURE=/^(?:art|portraits)\/.+\.(?:png|webp|jpe?g|svg)$/i;

/** `file` is relative to the build folder, with forward slashes. */
export function cacheControlFor(file){
 if(file==="index.html"||file.endsWith("/index.html"))return "no-cache";
 // Vite puts a content hash in these names, so a changed file always has a new address.
 if(HASHED_BUILD_FILE.test(file))return "public, max-age=31536000, immutable";
 // Picture names are not hashed: keep them for a week, then check whether they changed.
 if(PICTURE.test(file))return "public, max-age=604800, stale-while-revalidate=86400";
 return "public, max-age=3600";
}

const tags=new Map();
/** Content-based, so an unchanged file keeps its tag across deploys. */
export function entityTag(file){
 const {size,mtimeMs}=fs.statSync(file),known=tags.get(file);
 if(known&&known.size===size&&known.mtimeMs===mtimeMs)return known.tag;
 const tag='"'+createHash("sha256").update(fs.readFileSync(file)).digest("base64url").slice(0,27)+'"';
 tags.set(file,{size,mtimeMs,tag});
 return tag;
}

/** Weak comparison: a CDN that compresses a file marks the same tag as weak. */
export function isUnchanged(ifNoneMatch,tag){
 if(typeof ifNoneMatch!=="string")return false;
 return ifNoneMatch.split(",").some(value=>{const candidate=value.trim();return candidate==="*"||candidate.replace(/^W\//,"")===tag;});
}
