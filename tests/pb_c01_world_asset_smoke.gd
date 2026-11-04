extends SceneTree
func _initialize() -> void:
 var ok := PB_CreatureAssets.model_path("carnotaurus") == "res://assets/creatures/carnotaurus/model.glb"
 ok = ok and PB_CreatureAssets.model_path("tyrannosaurus").is_empty()
 ok = ok and PB_CreatureAssets.credit("carnotaurus").get("license", "") == "CC BY 4.0"
 ok = ok and ResourceLoader.exists(PB_CreatureAssets.model_path("carnotaurus"))
 if ok:
  var imported := load(PB_CreatureAssets.model_path("carnotaurus")) as PackedScene
  ok = imported != null
  if ok:
   var root := imported.instantiate() as Node3D
   ok = root != null and not root.find_children("*", "MeshInstance3D", true, false).is_empty()
   if root != null: root.free()
 print("PB-C01 WORLD "+("PASS" if ok else "FAIL")+": pinned candidate imported; extracted assets excluded")
 quit(0 if ok else 1)
