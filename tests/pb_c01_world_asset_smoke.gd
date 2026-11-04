extends SceneTree
func _initialize() -> void:
 var pass := PB_CreatureAssets.model_path("carnotaurus") == "res://assets/creatures/carnotaurus/model.glb"
 pass = pass and PB_CreatureAssets.model_path("tyrannosaurus").is_empty()
 pass = pass and PB_CreatureAssets.credit("carnotaurus").get("license", "") == "CC BY 4.0"
 pass = pass and ResourceLoader.exists(PB_CreatureAssets.model_path("carnotaurus"))
 if pass:
  var imported := load(PB_CreatureAssets.model_path("carnotaurus")) as PackedScene
  pass = imported != null
  if pass:
   var root := imported.instantiate() as Node3D
   pass = root != null and not root.find_children("*", "MeshInstance3D", true, false).is_empty()
   if root != null: root.free()
 print("PB-C01 WORLD "+("PASS" if pass else "FAIL")+": pinned candidate imported; extracted assets excluded")
 quit(0 if pass else 1)
