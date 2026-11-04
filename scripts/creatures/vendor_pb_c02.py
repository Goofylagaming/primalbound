#!/usr/bin/env python3
"""PB-C02: pinned CC BY Triceratops and Allosaurus, private prototype only."""
from __future__ import annotations
import argparse, hashlib, json, urllib.request
from pathlib import Path
from vendor_carnotaurus import ROOT,validate_glb
SOURCES={
 "triceratops":{"url":"https://raw.githubusercontent.com/s010s/prehistoric-animal-museum/dbdb0a3fc1ec82c586f8aaa45667aac76c424669/src/content/animals/triceratops/model/model.glb","blob":"502f1f8929504255219a65b9fd5228827a3ea0b4","creator":"wojciechmiedziocha","license":"CC BY 4.0","source":"https://sketchfab.com/3d-models/triceratops-dinosaur-87527079bad44917ab1b98a456b46c7e","prepared_by":"Prehistoric Animal Museum"},
 "allosaurus":{"url":"https://raw.githubusercontent.com/drleandroalm/evo-dino-preview/fddc2283da2e9883494c8161e7d4c2c85645939e/site/assets/optimized/allosaurus-lod0.glb","blob":"74154451bcda7f5e1d0a8066b78edabb11ebe8b0","creator":"FunkoDrunko","license":"CC BY 4.0","source":"https://sketchfab.com/3d-models/allosaurus-fc2918c4ed474b99b8d61c73879c195c","prepared_by":"evo-dino-preview"}
}
DISALLOWED={"KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_mesh_quantization"}
def blobhash(data):return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
def staged(species):return ROOT/"build/creature-candidates"/(species+"-source.glb")
def prepare(species):
 item=SOURCES[species]
 req=urllib.request.Request(item["url"],headers={"User-Agent":"Primalbound-PB-C02/1"})
 with urllib.request.urlopen(req,timeout=45) as response:data=response.read(24*1024*1024+1)
 if len(data)>24*1024*1024 or blobhash(data)!=item["blob"]:raise ValueError(species+" source hash or size mismatch")
 info=validate_glb(data)
 dest=staged(species);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
 print(json.dumps({"species":species,"source":info},indent=2))
def finalize(species,target,path):
 original=staged(species).read_bytes()
 if blobhash(original)!=SOURCES[species]["blob"]:raise ValueError("Staged source changed")
 before=validate_glb(original);data=path.read_bytes();after=validate_glb(data)
 if not 0<after["estimated_triangles"]<=80000 or after["estimated_triangles"]>before["estimated_triangles"]:raise ValueError("Triangle budget exceeded")
 if any(ext in DISALLOWED for ext in after["extensions_required"]):raise ValueError("Unsupported compressed/quantized final geometry")
 directory=ROOT/("web/public/creatures" if target=="web" else "assets/creatures")/species
 directory.mkdir(parents=True,exist_ok=True)
 (directory/"model.glb").write_bytes(data)
 record={"species":species,"source":SOURCES[species],"original":before,"optimized":after,"modifications":"Decoded, welded, simplified, dequantized for Primalbound preview","status":"private candidate only"}
 (directory/"asset-info.json").write_text(json.dumps(record,indent=2)+"\n",encoding="utf-8")
 print(json.dumps({"species":species,"target":target,"original_triangles":before["estimated_triangles"],"optimized":after},indent=2))
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("--species",choices=sorted(SOURCES),required=True);p.add_argument("--target",choices=["web","world"],required=True);p.add_argument("--finalize",type=Path)
 a=p.parse_args()
 if a.finalize:finalize(a.species,a.target,a.finalize)
 else:prepare(a.species)
