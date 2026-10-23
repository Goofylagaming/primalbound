extends SceneTree
func _init()->void:
 var script:Script=load("res://scripts/magic/magic_catalog.gd")
 print("[M17 PARSE] ", "PASS" if script!=null else "FAIL")
 quit(0 if script!=null else 1)
