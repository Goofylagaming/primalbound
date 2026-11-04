import React,{useEffect,useRef,useState} from "react";
import {modelPreviewForSpecies} from "./creatureModels.js";
import "./creatureModels.css";
export default function CreatureModelPreview({speciesId}){
 const info=modelPreviewForSpecies(speciesId),mount=useRef(null);
 const [open,setOpen]=useState(false),[status,setStatus]=useState("idle");
 useEffect(()=>{
  if(!open||!info||!mount.current)return;
  const host=mount.current;
  let disposed=false,frame=0,renderer,orbit,model;
  (async()=>{
   try{
    const THREE=await import("three");
    const [{GLTFLoader},{OrbitControls}]=await Promise.all([
     import("three/addons/loaders/GLTFLoader.js"),
     import("three/addons/controls/OrbitControls.js")
    ]);
    if(disposed)return;
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.05,100);
    scene.add(new THREE.HemisphereLight(0xd7e8dc,0x25362c,2));
    const light=new THREE.DirectionalLight(0xffdcaa,2.2);
    light.position.set(3,6,4);scene.add(light);
    orbit=new OrbitControls(camera,renderer.domElement);
    orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=2;orbit.maxDistance=12;
    const gltf=await new GLTFLoader().loadAsync(info.url);
    if(disposed)return;
    model=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
    const longest=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(longest)||longest<.001||longest>10000)throw Error("Invalid GLB bounds");
    model.scale.setScalar(3.4/longest);
    bounds.setFromObject(model);
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    scene.add(model);
    camera.position.set(3,2,6);orbit.target.set(0,0,0);orbit.update();
    const draw=()=>{
     if(disposed)return;
     const width=Math.max(160,host.clientWidth),height=Math.max(160,host.clientHeight);
     renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
     orbit.update();renderer.render(scene,camera);frame=requestAnimationFrame(draw);
    };
    draw();setStatus("ready");
   }catch(error){if(!disposed)setStatus("unavailable");}
  })();
  return ()=>{
   disposed=true;
   if(frame)cancelAnimationFrame(frame);
   orbit?.dispose();
   if(model)model.traverse(child=>{
    child.geometry?.dispose?.();
    for(const material of (Array.isArray(child.material)?child.material:[child.material])){
     if(!material)continue;
     for(const value of Object.values(material))if(value?.isTexture)value.dispose();
     material.dispose?.();
    }
   });
   renderer?.dispose();renderer?.domElement?.remove();
  };
 },[open,info?.url]);
 if(!info)return null;
 return <section className="pb-c01-viewer" aria-label={info.displayName+" 3D preview"}>
  <div className="pb-c01-head"><strong>3D creature preview</strong>
   <button type="button" onClick={()=>{setOpen(!open);setStatus("idle")}}>{open?"Close 3D":"View 3D"}</button>
  </div>
  {open&&<><div className="pb-c01-canvas" ref={mount} role="img" aria-label="Drag to rotate the model; scroll to zoom"/>
   {status==="idle"&&<p role="status">Loading optional 3D model…</p>}
   {status==="unavailable"&&<p role="status">Model unavailable on this device; the standard creature portrait remains available.</p>}</>}
  <small>{info.credit.creator} · {info.credit.license} · <a href={info.credit.url} target="_blank" rel="noopener noreferrer">Original source</a></small>
 </section>;
}
