extends Node
## Saves stills from a short film at chosen times, for checking framing.
## godot --path . res://tests/film_stills.tscn -- --film=res://... --times=1,8,15 [--vertical]
func _ready() -> void:
	call_deferred("run")
func run() -> void:
	var film_path := "res://cinematics/the_quiet_patch/the_quiet_patch.tscn"
	var times: Array = [3.0]
	var out := "user://film_stills"
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--film="): film_path = arg.trim_prefix("--film=")
		elif arg.begins_with("--times="): times = Array(arg.trim_prefix("--times=").split(",")).map(func(x): return float(x))
		elif arg.begins_with("--out="): out = arg.trim_prefix("--out=")
	DirAccess.make_dir_recursive_absolute(out)
	var film: Node = (load(film_path) as PackedScene).instantiate()
	add_child(film)
	film.set_process(false)
	film.quit_at_end = false
	for time in times:
		film.t = time
		film.direct(time)
		film._update_overlays()
		for _i in 4: await get_tree().process_frame
		await RenderingServer.frame_post_draw
		var name := "%s/still_%05.1f.png" % [out, time]
		get_viewport().get_texture().get_image().save_png(name)
		print("saved ", name)
	get_tree().quit()
