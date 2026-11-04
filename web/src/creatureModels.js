export const MODEL_PREVIEWS=Object.freeze({
 carno:Object.freeze({
  speciesId:"carno",displayName:"Carnotaurus",
  url:"/creatures/carnotaurus/model.glb",
  credit:Object.freeze({
   creator:"Cenker Turhan",license:"CC BY 4.0",
   url:"https://sketchfab.com/3d-models/carnotaurus-dinosaur-548c9a0575b14deaae1f12ca9a6c31ca"
  })
 })
});
export function modelPreviewForSpecies(id){return MODEL_PREVIEWS[id]||null;}
