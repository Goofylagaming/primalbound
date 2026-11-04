extends SceneTree
func _initialize() -> void:
 var species := ["carnotaurus", "triceratops", "allosaurus"]
 var ok := PB_CreatureAssets.model_path("tyrannosaurus").is_empty()
 for species_id in species:
  var path := PB_CreatureAssets.model_path(species_id)
  ok = ok and not path.is_empty()
  ok = ok and PB_CreatureAssets.credit(species_id).get("license", "") == "CC BY 4.0"
  if not ResourceLoader.exists(path):
   ok = false
   continue
  var imported := load(path) as PackedScene
  if imported == null:
   ok = false
   continue
  var model := imported.instantiate() as Node3D
  if model == null:
   ok = false
   continue
  ok = ok and not model.find_children("*", "MeshInstance3D", true, false).is_empty()
  model.free()
 print("PB-C02 WORLD "+("PASS" if ok else "FAIL")+": 3 licensed candidates imported; extracted models excluded")
 quit(0 if ok else 1)
