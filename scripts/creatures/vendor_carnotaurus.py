#!/usr/bin/env python3
"""PB-C01: vend a pinned CC BY Carnotaurus GLB; never vendor extracted Isle assets.

This builds a private candidate. The source URL and Git blob hash are fixed.
The script writes no account, gameplay, skin, or save data.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import struct
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PINNED_COMMIT = "dbdb0a3fc1ec82c586f8aaa45667aac76c424669"
EXPECTED_GIT_BLOB = "b581941b92a37d6d254b8aea2b66efd49724afb2"
SOURCE_URL = (
    "https://raw.githubusercontent.com/s010s/prehistoric-animal-museum/"
    + PINNED_COMMIT + "/src/content/animals/carnotaurus/model/model.glb"
)
CREDIT = {
    "species": "carnotaurus",
    "web_id": "carno",
    "world_id": "carnotaurus",
    "creator": "Cenker Turhan",
    "creator_model": "CARNOTAURUS DİNOSAUR",
    "license": "CC BY 4.0",
    "original_url": "https://sketchfab.com/3d-models/carnotaurus-dinosaur-548c9a0575b14deaae1f12ca9a6c31ca",
    "web_preparation": "Prehistoric Animal Museum (modified/repacked web model)",
    "upstream": "https://github.com/s010s/prehistoric-animal-museum",
    "source_commit": PINNED_COMMIT,
    "source_blob": EXPECTED_GIT_BLOB,
    "changes_by_primalbound": "Private preview import only; no mesh or texture edits",
    "redistribution_status": "CC BY with attribution and recorded upstream modifications",
}

def validate_glb(data: bytes) -> dict:
    if len(data) < 32 or data[:4] != b"glTF":
        raise ValueError("Expected glTF binary magic; refusing unknown model")
    version,total=struct.unpack_from("<II",data,4)
    if version != 2 or total != len(data):
        raise ValueError("GLB header length/version mismatch")
    chunk_len,chunk_type=struct.unpack_from("<II",data,12)
    if chunk_type != 0x4E4F534A or chunk_len > len(data)-20:
        raise ValueError("Missing GLB JSON chunk")
    spec=json.loads(data[20:20+chunk_len].decode("utf-8").rstrip(" \0"))
    if str(spec.get("asset",{}).get("version")) != "2.0":
        raise ValueError("Invalid glTF asset version")
    if not spec.get("meshes") or not spec.get("nodes"):
        raise ValueError("GLB missing meshes/nodes")
    triangles=0
    accessors=spec.get("accessors",[])
    for mesh in spec["meshes"]:
        for primitive in mesh.get("primitives",[]):
            if primitive.get("mode",4) != 4:
                continue
            idx=primitive.get("indices")
            if isinstance(idx,int) and 0 <= idx < len(accessors):
                triangles+=int(accessors[idx].get("count",0))//3
    return {
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "mesh_count": len(spec.get("meshes",[])),
        "estimated_triangles": triangles,
        "animations": len(spec.get("animations",[])),
        "materials": len(spec.get("materials",[])),
        "textures": len(spec.get("textures",[])),
        "extensions_required": spec.get("extensionsRequired",[])
    }

def vendor(target: str, cache: Path | None = None) -> list[Path]:
    if cache is not None:
        data=cache.read_bytes()
    else:
        request=urllib.request.Request(SOURCE_URL,headers={"User-Agent":"Primalbound-PB-C01/1"})
        with urllib.request.urlopen(request,timeout=45) as response:
            data=response.read(24*1024*1024+1)
    if len(data) > 24*1024*1024:
        raise ValueError("Model exceeds 24 MiB cap")
    blob=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    if blob != EXPECTED_GIT_BLOB:
        raise ValueError("Pinned licensed source Git blob mismatch; build stopped")
    source_info=validate_glb(data)
    # The pinned source uses mesh compression; it is decoded by the pinned
    # glTF Transform CLI into a standard, uncompressed game-ready GLB.
    # Only the FINAL optimized asset is rejected if decoder extensions remain.
    # Preserve unmodified, hash-verified original OUTSIDE the published
    # Web/Godot asset tree. Only the reduced result enters either game.
    stage=ROOT/"build/creature-candidates/carnotaurus-source.glb"
    stage.parent.mkdir(parents=True,exist_ok=True)
    stage.write_bytes(data)
    print(json.dumps({"stage":str(stage.relative_to(ROOT)),"original":source_info},indent=2))
    return [stage]


def finalize(target: str, optimized: Path) -> list[Path]:
    data=optimized.read_bytes()
    info=validate_glb(data)
    if not (0 < info["estimated_triangles"] <= 80000):
        raise ValueError("Optimized candidate must have 1–80,000 triangles; got "+str(info["estimated_triangles"]))
    if any(ext in ["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_mesh_quantization"] for ext in info["extensions_required"]):
        raise ValueError("Compressed geometry needs a platform-specific decoder")
    original=ROOT/"build/creature-candidates/carnotaurus-source.glb"
    original_data=original.read_bytes()
    if hashlib.sha1(b"blob "+str(len(original_data)).encode()+b"\0"+original_data).hexdigest()!=EXPECTED_GIT_BLOB:
        raise ValueError("Original source hash changed since preparation")
    source_info=validate_glb(original_data)
    if info["estimated_triangles"] >= source_info["estimated_triangles"]:
        raise ValueError("Optimized candidate did not reduce triangle count")
    destinations=[]
    if target in ("web","both"): destinations.append(ROOT/"web/public/creatures/carnotaurus/model.glb")
    if target in ("world","both"): destinations.append(ROOT/"assets/creatures/carnotaurus/model.glb")
    if not destinations: raise ValueError("Missing target")
    updated_credit=CREDIT.copy()
    updated_credit["changes_by_primalbound"]="Geometry welded and simplified with pinned glTF Transform CLI; preserved attributed source"
    record={"source":updated_credit,"original":source_info,"optimized":info}
    for dest in destinations:
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_bytes(data)
        dest.with_name("asset-info.json").write_text(json.dumps(record,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"files":[str(x.relative_to(ROOT)) for x in destinations],"optimized":info,"original_triangles":source_info["estimated_triangles"]},indent=2))
    return destinations

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--target",choices=["web","world","both"],required=True)
    parser.add_argument("--cache",type=Path,default=None,help="Optional existing GLB file for offline hash-verification")
    parser.add_argument("--finalize",type=Path,default=None,help="Path to glTF Transform simplified result")
    args=parser.parse_args()
    if args.finalize is None:
        vendor(args.target,args.cache)
    else:
        finalize(args.target,args.finalize)
