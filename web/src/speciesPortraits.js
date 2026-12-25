/** Primalbound portrait batches, shared by the roster, loadout and battles.
 * Artwork is hosted with the existing art library; this does not publish the
 * separate Floot app. Existing portraits and stable species/save IDs stay intact.
 */
import {ROSTER_PORTRAITS} from "./rosterPortraits.generated.js";
const CDN="./art/floot/";
const PAINTED="./art/stone-wild/";
export const STONE_WILD_PORTRAITS=Object.freeze({
 raptor:PAINTED+"raptor.webp",tri:PAINTED+"trike.webp",anky:PAINTED+"anky.webp",
 "hybrid-apex-chimera":PAINTED+"veilstalker.webp","hybrid-abyss-splicer":PAINTED+"tidefang.webp",
 "hybrid-ironjaw":PAINTED+"ironhide.webp","hybrid-twin-rex":PAINTED+"bicephalon.webp"
});
export const SPECIES_PORTRAITS=Object.freeze({
 ...STONE_WILD_PORTRAITS,
 "ark-mammoth":"./art/ancients/pale-thunderer-v1.webp",
 bary:CDN+"2b10b56b-bfbf-43b2-a9fc-d492daa03b41-portrait-baryonyx.webp",
 "ark-amargasaurus":CDN+"2d1a5c08-49e6-4f3e-8112-a78a1c350550-portrait-amargasaurus.webp",
 "ark-brontosaurus":CDN+"2733d576-69de-4d9a-bf4b-367fa8182ef5-portrait-brontosaurus.webp",
 "ark-carcharodontosaurus":CDN+"37d17010-1e3d-4073-9977-3c0b09b818c4-portrait-carcharodontosaurus.webp",
 "ark-diplodocus":CDN+"bac6b1d5-fe45-4704-8364-1fee862810c7-portrait-diplodocus.webp",
 "ark-megalosaurus":CDN+"3d939218-0dbe-4361-933d-c1d97ed39cec-portrait-megalosaurus.webp",
 "ark-microraptor":CDN+"af1e5eb2-4cd5-4271-9560-c942c46d3b18-portrait-microraptor.webp",
 "ark-yutyrannus":CDN+"8bf7c30d-e18b-4678-b65e-f4206e741017-portrait-yutyrannus.webp",
 "ark-titanosaur":CDN+"8411859b-be93-4590-8916-0ddb6352cc85-portrait-titanosaur.webp",
 "ark-lystrosaurus":CDN+"8b147f6c-0c15-4a2c-9293-c2ab9ccd0f07-portrait-lystrosaurus.webp",
 "ark-dimetrodon":CDN+"9d6144c6-7996-4902-ab4f-9df9c86cae00-portrait-dimetrodon.webp",
 cerato:CDN+"166362d8-5562-4859-8f4b-62b39335e290.webp",
 herra:CDN+"8dd27f53-b24e-45bc-9389-1c1c5b440277.webp",
 troodon:CDN+"e1028c5d-ecbf-479a-a09b-9191e2946ced.webp",
 austro:CDN+"d9c5e03b-af17-428c-af24-613f00a6db55.webp",
 utah:CDN+"a2e1a242-06ae-451c-9f1d-2ca678fc012d.webp",
 achillo:CDN+"5eec6272-dfd7-476a-9534-e4cd44befff1.webp",
 acro:CDN+"ab311c62-5fab-4dd8-88c3-02f8f1e23379.webp",
 dryo:CDN+"2bf0cf44-64df-4883-9929-9b1638b41774.webp",
 hypsi:CDN+"6cb44c34-ad0b-4256-9e0e-a1e328a99476.webp",
 tenonto:CDN+"1dc18715-30ab-4c3a-b937-7b01129bccf4.webp",
 diablo:CDN+"5b35bcb9-7795-431a-80a3-c8d8c46a303d.webp",
 kentro:CDN+"4843e108-a53a-48f9-8246-e0034c0b35c8.webp",
 bei:CDN+"d612bfea-dd2a-4ef8-96cd-0a4dab716156.webp",
 oviraptor:CDN+"a89d8c92-ceac-476b-a8bf-a2bc2efc82a2.webp",
 ava:CDN+"cec2a4bd-93d7-4ed0-96c2-350df0dac850.webp",
 para:CDN+"5440a98b-5455-4f5d-8a20-2d7b9f72dfd6.webp",
 brachio:CDN+"b4544a12-faab-4a0a-9d4b-2225b1c7dcf0.webp",
 iguanodon:CDN+"628b69b6-f374-49c1-b03f-33af9195ede8.webp",
 shantu:CDN+"3947e683-1c4d-4c0c-a6eb-6e5f6d14d4ec.webp",
 quetr:CDN+"2131f30e-a909-44c0-9d51-b242b4282fd5.webp",
 ...ROSTER_PORTRAITS
});
/** Keep an explicit generation ledger so later batches do not duplicate art. */
export const PORTRAIT_BATCHES=Object.freeze({
 stoneWild:Object.freeze(Object.keys(STONE_WILD_PORTRAITS)),
 ancientHunts:Object.freeze(["ark-mammoth"]),
 example:Object.freeze(["bary"]),
 batch1:Object.freeze(["ark-amargasaurus","ark-brontosaurus","ark-carcharodontosaurus","ark-diplodocus","ark-megalosaurus","ark-microraptor","ark-yutyrannus","ark-titanosaur","ark-lystrosaurus","ark-dimetrodon"]),
 batch2:Object.freeze(["cerato","herra","troodon","austro","utah","achillo","acro","dryo","hypsi","tenonto"]),
 batch3:Object.freeze(["diablo","kentro","bei","oviraptor","ava","para","brachio","iguanodon","shantu","quetr"]),
 rosterCompletion:Object.freeze(Object.keys(ROSTER_PORTRAITS))
});
export function applySpeciesPortraits(art){
 if(!art?.creature||typeof art.creature!=="object")throw new TypeError("Creature art catalogue is required.");
 let added=0;
 for(const [id,url] of Object.entries(SPECIES_PORTRAITS)){
  if(art.creature[id]!==url&&(!art.creature[id]||STONE_WILD_PORTRAITS[id]||ROSTER_PORTRAITS[id])){art.creature[id]=url;added++;}
 }
 return added;
}
