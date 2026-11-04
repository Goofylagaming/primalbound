export const MODEL_PREVIEWS=Object.freeze({
 carno:Object.freeze({
  speciesId:"carno",displayName:"Carnotaurus",
  url:"/creatures/carnotaurus/model.glb",
  credit:Object.freeze({
   creator:"Cenker Turhan",license:"CC BY 4.0",
   url:"https://sketchfab.com/3d-models/carnotaurus-dinosaur-548c9a0575b14deaae1f12ca9a6c31ca"
  })
 }) ,
 tri:Object.freeze({speciesId:"tri",displayName:"Triceratops",url:"/creatures/triceratops/model.glb",credit:Object.freeze({creator:"wojciechmiedziocha",license:"CC BY 4.0",url:"https://sketchfab.com/3d-models/triceratops-dinosaur-87527079bad44917ab1b98a456b46c7e"})}),
 allo:Object.freeze({speciesId:"allo",displayName:"Allosaurus",url:"/creatures/allosaurus/model.glb",credit:Object.freeze({creator:"FunkoDrunko",license:"CC BY 4.0",url:"https://sketchfab.com/3d-models/allosaurus-fc2918c4ed474b99b8d61c73879c195c"})})

});
export function modelPreviewForSpecies(id){return MODEL_PREVIEWS[id]||null;}
