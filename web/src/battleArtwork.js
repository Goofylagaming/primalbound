// Presentation-only facts about creature pictures, used to stand them on the battle ground.

/** Empty space below the feet of each cut-out picture, as a percentage of its height.
 * Measured from the image alpha channel; add a row when a new cut-out portrait ships. */
const rows="alberto:14 anky:3 argent:5 ark-abyssal-reaver:17 ark-achatina:13 ark-amber-harvester:8 ark-ammonite:21 ark-andrewsarchus:19 ark-anglerfish:8 ark-araneo:6 ark-archaeopteryx:22 ark-argentavis:21 ark-arthropluera:23 ark-basilisk:7 ark-basilosaurus:24 ark-beelzebufo:9 ark-brainleech:8 ark-carbonemys:19 ark-castoroides:14 ark-chalicotherium:13 ark-cindertail:7 ark-coelacanth:21 ark-daeodon:14 ark-dawnspike:4 ark-desmodus:23 ark-dimorphodon:18 ark-dinopithecus:10 ark-dire-bear:15 ark-direwolf:4 ark-dodo:14 ark-doedicurus:19 ark-duneback-ceratops:16 ark-dung-beetle:9 ark-dunkleosteus:25 ark-electrophorus:36 ark-equus:12 ark-eurypterid:23 ark-fenrir:5 ark-feral-morph:21 ark-frostmaw-drifter:10 ark-frostwing-hunter:25 ark-gigantopithecus:9 ark-glowmuzzle:7 ark-griffin:15 ark-hesperornis:13 ark-hollow-wraith:8 ark-hyaenodon:19 ark-ichthyornis:27 ark-ichthyosaurus:22 ark-ironwalker-titan:8 ark-kairuku:12 ark-kaprosuchus:19 ark-karkinos:9 ark-leedsichthys:21 ark-liopleurodon:19 ark-lumenfeather:8 ark-lymantria:21 ark-magmajaw-colossus:14 ark-manta:25 ark-mantis:5 ark-megachelon:15 ark-megalania:32 ark-megaloceros:8 ark-megalodon:18 ark-megatherium:9 ark-mesopithecus:18 ark-mosasaurus:26 ark-moschops:20 ark-nebular-titan:20 ark-nightshade-prowler:8 ark-nightward-stalker:8 ark-obsidian-glider:18 ark-otter:24 ark-ovis:12 ark-paraceratherium:9 ark-pegomastax:21 ark-pelagornis:27 ark-phiomia:19 ark-phoenix:13 ark-piranha:18 ark-plesiosaurus:19 ark-prism-wyvern:7 ark-procoptodon:8 ark-pulmonoscorpius:6 ark-purlovia:21 ark-rhyniognatha:5 ark-riftclaw-hunter:3 ark-rock-elemental:3 ark-runestrider:5 ark-sabertooth:14 ark-sabertooth-salmon:28 ark-sanguine-weaver:4 ark-sarcosuchus:31 ark-sentinel-construct:3 ark-sinomacrops:27 ark-skybellower:4 ark-snow-owl:25 ark-spineshot-hunter:6 ark-starwake-leviathan:28 ark-tapejara:24 ark-thylacoleo:22 ark-titanoboa:16 ark-titanomyrma:6 ark-trilobite:25 ark-tusoteuthis:18 ark-voidscale-drake:5 ark-windglide-beast:9 ark-woolly-rhino:16 ark-wyvern:7 bicephalon:1 comps:11 deinocheirus:2 deinonychus:6 hybrid-frosthowl:5 hybrid-void-stalker:10 ironhide:2 minmi:20 monolopho:24 pachyrhino:3 protoceratops:11 raptor:2 styraco:3 sucho:11 tidefang:3 trike:1 veilstalker:6";
const GROUND=new Map(rows.split(" ").map(row=>{const at=row.lastIndexOf(":");return [row.slice(0,at),Number(row.slice(at+1))];}));
const fileOf=src=>String(src||"").split("?")[0].split("/").pop();

/** Older portraits are square paintings with their own scenery; the stone-wild set are cut-outs. */
export function hasPaintedBackground(src){return /\/art\/(?:floot|ancients)\//.test(String(src||""));}

/** Percentage of its own height to lower a picture so its feet meet the ground. */
export function groundOffset(src){
 if(hasPaintedBackground(src))return 9;
 return GROUND.get(fileOf(src).replace(/\.webp$/i,""))??0;
}
