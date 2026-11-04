import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {MODEL_PREVIEWS,modelPreviewForSpecies} from "../src/creatureModels.js";
test("PB-C01 only includes attributed Carnotaurus preview",()=>{
 assert.equal(modelPreviewForSpecies("carno"),MODEL_PREVIEWS.carno);
 assert.equal(modelPreviewForSpecies("rex"),null);
 assert.equal(modelPreviewForSpecies("deino"),null);
 assert.equal(MODEL_PREVIEWS.carno.credit.license,"CC BY 4.0");
 const source=fs.readFileSync(new URL("../src/CreatureModelPreview.jsx",import.meta.url),"utf8");
 assert.match(source,/import\("three"\)/);assert.match(source,/GLTFLoader/);
 assert.match(source,/Close 3D/);assert.match(source,/dispose/);
});
