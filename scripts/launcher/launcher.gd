class_name PrimalboundLauncher
extends Control
## M20.3 lightweight stable-channel updater. Saves remain in user:// and are never touched.

const UPDATE_ZIP:="user://updater/PrimalboundWorld-Windows.zip"

var http:HTTPRequest
var status_label:Label
var version_label:Label
var detail_label:Label
var progress:ProgressBar
var update_button:Button
var play_button:Button
var retry_button:Button
var release_button:Button
var request_mode:=""
var remote:Dictionary={}
var busy:=false

func _ready()->void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_build_ui()
	http=HTTPRequest.new();http.use_threads=not OS.get_cmdline_user_args().has("--launcher-test");http.timeout=10.0;add_child(http)
	http.request_completed.connect(_request_completed)
	if OS.get_cmdline_user_args().has("--updated"):
		_set_status("Update installed successfully.","Checking the verified stable channel…")
	elif OS.get_cmdline_user_args().has("--update-failed"):
		_set_status("The update could not be installed.","Your previous working build was restored. You can play it now or retry.")
	else:
		_set_status("Checking for updates…","Primalbound verifies every public Windows build before it can be offered here.")
	if not OS.get_cmdline_user_args().has("--launcher-test"):call_deferred("check_updates")

func _build_ui()->void:
	var bg:=ColorRect.new();bg.color=Color("10161a");bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);add_child(bg)
	var panel:=PanelContainer.new();panel.custom_minimum_size=Vector2(620,390);panel.set_anchors_preset(Control.PRESET_CENTER);panel.position=Vector2(-310,-195);add_child(panel)
	var box:=VBoxContainer.new();box.add_theme_constant_override("separation",16);panel.add_child(box)
	var title:=Label.new();title.text="PRIMALBOUND";title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;title.add_theme_font_size_override("font_size",36);box.add_child(title)
	var subtitle:=Label.new();subtitle.text="WORLD / DESKTOP";subtitle.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;subtitle.add_theme_font_size_override("font_size",16);box.add_child(subtitle)
	version_label=Label.new();version_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;version_label.text="Installed M%s  •  %s"%[_display_local_version(),_short_commit(UpdateCatalog.local_commit())];box.add_child(version_label)
	var sep:=HSeparator.new();box.add_child(sep)
	status_label=Label.new();status_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;status_label.add_theme_font_size_override("font_size",20);box.add_child(status_label)
	detail_label=Label.new();detail_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;detail_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;detail_label.custom_minimum_size.y=72;box.add_child(detail_label)
	progress=ProgressBar.new();progress.min_value=0;progress.max_value=100;progress.value=0;progress.show_percentage=true;progress.visible=false;box.add_child(progress)
	var row:=HBoxContainer.new();row.alignment=BoxContainer.ALIGNMENT_CENTER;row.add_theme_constant_override("separation",12);box.add_child(row)
	update_button=Button.new();update_button.text="UPDATE & PLAY";update_button.visible=false;update_button.disabled=true;update_button.pressed.connect(download_update);row.add_child(update_button)
	play_button=Button.new();play_button.text="PLAY CURRENT VERSION";play_button.disabled=false;play_button.pressed.connect(play_current);row.add_child(play_button)
	retry_button=Button.new();retry_button.text="CHECK AGAIN";retry_button.disabled=true;retry_button.pressed.connect(check_updates);row.add_child(retry_button)
	release_button=Button.new();release_button.text="WHAT'S NEW";release_button.visible=false;release_button.pressed.connect(open_release);row.add_child(release_button)
	var footer:=Label.new();footer.text="Stable channel • Updates are optional and SHA-256 verified • Save files are stored separately and are never replaced";footer.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;footer.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;footer.add_theme_font_size_override("font_size",11);box.add_child(footer)

func _display_local_version()->String:
	var value:=str(ProjectSettings.get_setting("application/config/version","0.0.0"))
	if value.begins_with("0."):value=value.substr(2)
	return value

func _short_commit(value:String)->String:return value.substr(0,8) if value.length()>=8 else "local"

func _set_status(title:String,detail:String)->void:
	if is_instance_valid(status_label):status_label.text=title
	if is_instance_valid(detail_label):detail_label.text=detail

func check_updates()->void:
	if busy:return
	busy=true;request_mode="manifest";remote={}
	update_button.visible=false;update_button.disabled=true
	play_button.disabled=false;play_button.text="PLAY CURRENT VERSION"
	retry_button.disabled=true;release_button.visible=false;progress.visible=false
	_set_status("Checking for updates…","Contacting the verified Primalbound stable channel.")
	http.download_file="";http.timeout=10.0
	var err:=http.request(UpdateCatalog.MANIFEST_URL,PackedStringArray(["User-Agent: PrimalboundLauncher/20.3"]))
	if err!=OK:_network_failure("Could not start the update check.")

func _request_completed(result:int,response_code:int,_headers:PackedStringArray,body:PackedByteArray)->void:
	if request_mode=="manifest":_manifest_completed(result,response_code,body)
	elif request_mode=="download":_download_completed(result,response_code)

func _manifest_completed(result:int,response_code:int,body:PackedByteArray)->void:
	busy=false
	if result!=HTTPRequest.RESULT_SUCCESS or response_code<200 or response_code>=300:
		_network_failure("The update server is unavailable.")
		return
	var json:=JSON.new()
	if json.parse(body.get_string_from_utf8())!=OK:
		_network_failure("The update manifest was invalid.")
		return
	remote=UpdateCatalog.validate_manifest(json.data)
	if remote.is_empty():
		_network_failure("The update manifest failed verification.")
		return
	release_button.visible=remote.has("release_url")
	var local_version:=str(ProjectSettings.get_setting("application/config/version","0.0.0"))
	var local_commit:=UpdateCatalog.local_commit()
	if not UpdateCatalog.update_available(remote,local_version,local_commit):
		_set_status("Primalbound is up to date.","Installed M%s • %s"%[_display_local_version(),_short_commit(local_commit)])
		update_button.visible=false;update_button.disabled=true
		play_button.disabled=false;play_button.text="PLAY"
		retry_button.disabled=false
		return
	_offer_update()

func _offer_update()->void:
	var size_mb:=float(int(remote.get("size",0)))/1048576.0
	_set_status("Update available — M%s"%str(remote.version),"A verified update is available (%.1f MB). Update now, or keep playing M%s and install it later."%[size_mb,_display_local_version()])
	update_button.visible=true;update_button.disabled=false
	play_button.disabled=false;play_button.text="PLAY CURRENT VERSION"
	retry_button.disabled=false

func download_update()->void:
	if busy or remote.is_empty():return
	var root:=ProjectSettings.globalize_path("user://updater")
	if DirAccess.make_dir_recursive_absolute(root)!=OK and not DirAccess.dir_exists_absolute(root):
		_network_failure("Could not create the updater staging folder.")
		return
	busy=true;request_mode="download";progress.visible=true;progress.value=0
	update_button.disabled=true
	play_button.disabled=false;play_button.text="PLAY CURRENT VERSION";retry_button.disabled=true
	http.timeout=0.0;http.download_file=UPDATE_ZIP
	var err:=http.request(str(remote.url),PackedStringArray(["User-Agent: PrimalboundLauncher/20.3"]))
	if err!=OK:_network_failure("Could not start the update download.")

func _process(_delta:float)->void:
	if request_mode!="download" or not busy or not is_instance_valid(http):return
	var total:=int(remote.get("size",0));var downloaded:=http.get_downloaded_bytes()
	if total>0:progress.value=clampf(float(downloaded)*100.0/float(total),0.0,99.0)
	detail_label.text="Downloading M%s… %.1f / %.1f MB"%[str(remote.get("version","")),float(downloaded)/1048576.0,float(total)/1048576.0]

func _download_completed(result:int,response_code:int)->void:
	busy=false;progress.value=100
	if result!=HTTPRequest.RESULT_SUCCESS or response_code<200 or response_code>=300:
		_network_failure("The update download did not complete.")
		return
	var expected_size:=int(remote.get("size",0))
	if expected_size>0 and FileAccess.get_size(UPDATE_ZIP)!=expected_size:
		_network_failure("The downloaded update size did not match the verified release.")
		return
	_set_status("Verifying update…","Checking SHA-256 and package contents before anything is installed.")
	if not UpdateCatalog.validate_zip(UPDATE_ZIP,str(remote.sha256)):
		_network_failure("The downloaded update failed SHA-256/package verification.")
		return
	var stage_path:=UpdateCatalog.stage_path(str(remote.commit),Time.get_ticks_usec())
	if stage_path.is_empty():
		_network_failure("Could not prepare a safe update staging folder.")
		return
	var stage:=ProjectSettings.globalize_path(stage_path)
	if not UpdateCatalog.stage_zip(UPDATE_ZIP,stage):
		_network_failure("The verified update could not be staged safely.")
		return
	var script:=UpdateCatalog.write_apply_script(UpdateCatalog.install_dir(),stage,str(remote.commit),OS.get_process_id())
	if script.is_empty():
		_network_failure("The post-exit updater could not be prepared.")
		return
	_set_status("Installing M%s…"%str(remote.version),"Primalbound will close briefly, replace the verified game files, and reopen automatically.")
	var pid:=OS.create_process("powershell.exe",PackedStringArray(["-NoProfile","-ExecutionPolicy","Bypass","-File",script]),false)
	if pid<0:
		_network_failure("Windows could not start the post-exit updater.")
		return
	get_tree().quit()

func _network_failure(message:String)->void:
	busy=false;request_mode="";progress.visible=false
	_set_status("Update check unavailable",message+" Your installed build is still safe and playable.")
	update_button.visible=false;update_button.disabled=true
	play_button.disabled=false;play_button.text="PLAY CURRENT VERSION";retry_button.disabled=false

func current_game_scene()->PackedScene:
	if OS.get_cmdline_user_args().has("--launcher-test"):
		return load("res://tests/launcher_game_fixture.tscn") as PackedScene
	return load("res://scenes/mutant_guardians.tscn") as PackedScene

func enter_current_game()->bool:
	var parent:=get_parent()
	var scene:=current_game_scene()
	if parent==null or scene==null:return false
	var game:=scene.instantiate()
	if game==null:return false
	parent.add_child(game)
	queue_free()
	return true

func play_current()->void:
	if busy and request_mode=="download":
		http.cancel_request()
		busy=false;request_mode=""
	play_button.disabled=true
	if is_instance_valid(update_button):update_button.disabled=true
	if is_instance_valid(retry_button):retry_button.disabled=true
	_set_status("Starting Primalbound…","Loading your installed version without changing any game files.")
	if not enter_current_game():
		play_button.disabled=false
		_set_status("Could not start Primalbound","The installed game scene could not be loaded. Your files and saves were not changed.")

func open_release()->void:
	if remote.has("release_url"):OS.shell_open(str(remote.release_url))
