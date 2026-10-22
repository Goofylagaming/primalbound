extends SceneTree
func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute("res://build")
	var file := FileAccess.open("res://build/THIRD_PARTY_NOTICES.txt",FileAccess.WRITE)
	if file == null:
		quit(1)
		return
	file.store_string("Primalbound World uses Godot Engine.\n\n" + Engine.get_license_text())
	file.store_string("\n\nDEPENDENCY COPYRIGHTS\n" + JSON.stringify(Engine.get_copyright_info(),"  "))
	var licenses := Engine.get_license_info()
	for name in licenses:
		file.store_string("\n\n" + str(name) + "\n" + str(licenses[name]))
	file.close()
	quit(0)
