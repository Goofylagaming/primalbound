extends Node

var checks:=0
var failures:Array[String]=[]
const ZIP_PATH:="user://launcher_fixture.zip"
const STAGE_PATH:="user://launcher_stage"

func check(ok:bool,message:String)->void:
	checks+=1
	if ok:print("  PASS: "+message)
	else:failures.append(message);push_error("FAIL: "+message)

func fixture_manifest(version:String="20.3",commit:String="0123456789abcdef0123456789abcdef01234567")->Dictionary:
	return {
		"channel":"stable",
		"version":version,
		"build":40000000000,
		"commit":commit,
		"url":"https://github.com/Goofylagaming/primalbound-downloads/releases/download/m20-3-build-40000000000/PrimalboundWorld-Windows.zip",
		"sha256":"a".repeat(64),
		"size":42000000,
		"release_url":"https://github.com/Goofylagaming/primalbound-downloads/releases/tag/m20-3-build-40000000000"
	}

func make_fixture_zip()->String:
	if FileAccess.file_exists(ZIP_PATH):DirAccess.remove_absolute(ZIP_PATH)
	var writer:=ZIPPacker.new()
	check(writer.open(ZIP_PATH)==OK,"fixture ZIP opens")
	for name in UpdateCatalog.expected_files():
		check(writer.start_file(name)==OK,"fixture ZIP starts "+name)
		var data:=PackedByteArray()
		if name=="PrimalboundWorld.exe":
			data.resize(1000001);data[0]=77;data[1]=90
		elif name=="PrimalboundLauncher.exe":
			data.resize(5000);data[0]=77;data[1]=90
		elif name=="BUILD_COMMIT.txt":
			data=("0123456789abcdef0123456789abcdef01234567\n").to_utf8_buffer()
		else:data=("fixture "+name+"\n").to_utf8_buffer()
		check(writer.write_file(data)==OK,"fixture ZIP writes "+name)
		check(writer.close_file()==OK,"fixture ZIP closes "+name)
	check(writer.close()==OK,"fixture ZIP finalizes")
	return FileAccess.get_sha256(ZIP_PATH)

func run()->void:
	print("[Primalbound World] M20.3 Launcher regression")
	check(UpdateCatalog.version_key("0.20.3")==Vector2i(20,3),"installed semantic version parses")
	check(UpdateCatalog.version_key("0.21.1")==Vector2i(21,1),"M21 patch releases parse for launcher updates")
	check(UpdateCatalog.version_key("0.22.0")==Vector2i(22,0),"M22 release parses for launcher updates")
	check(UpdateCatalog.version_key("21.4")==Vector2i(21,4),"future milestone version parses")
	check(UpdateCatalog.version_key("bad")==Vector2i(-1,-1),"invalid version fails closed")
	print("[Primalbound World] M20.3 PHASE manifest")
	var manifest:=fixture_manifest()
	check(not UpdateCatalog.validate_manifest(manifest).is_empty(),"verified stable manifest accepted")
	var parsed:Variant=JSON.parse_string(JSON.stringify(manifest))
	check(not UpdateCatalog.validate_manifest(parsed).is_empty(),"real JSON numeric manifest fields validate after parse")
	for key in ["channel","version","build","commit","url","sha256","size"]:
		var bad:=manifest.duplicate(true);bad.erase(key)
		check(UpdateCatalog.validate_manifest(bad).is_empty(),"manifest missing "+key+" rejected")
	var forged:=manifest.duplicate(true);forged.url="https://example.com/PrimalboundWorld-Windows.zip"
	check(UpdateCatalog.validate_manifest(forged).is_empty(),"arbitrary update host rejected")
	forged=manifest.duplicate(true);forged.url="https://github.com/Goofylagaming/primalbound-downloads/releases/download/../../evil/PrimalboundWorld-Windows.zip"
	check(UpdateCatalog.validate_manifest(forged).is_empty(),"path traversal update URL rejected")
	forged=manifest.duplicate(true);forged.sha256="bad"
	check(UpdateCatalog.validate_manifest(forged).is_empty(),"bad SHA-256 rejected")
	check(UpdateCatalog.update_available(manifest,"0.20.2","f".repeat(40)),"newer point release offered")
	check(not UpdateCatalog.update_available(fixture_manifest("20.2"),"0.20.3","f".repeat(40)),"older release never downgrades")
	check(UpdateCatalog.update_available(manifest,"0.20.3","f".repeat(40)),"same version hotfix with new verified commit offered")
	check(UpdateCatalog.update_available(manifest,"0.20.3",""),"missing local build identity repairs from verified release")
	check(not UpdateCatalog.update_available(manifest,"0.20.3",str(manifest.commit)),"same exact build is up to date")
	var stage_path_a:=UpdateCatalog.stage_path(str(manifest.commit),12345)
	var stage_path_b:=UpdateCatalog.stage_path(str(manifest.commit),12346)
	check(not stage_path_a.is_empty() and stage_path_a!=stage_path_b,"each update attempt gets an isolated staging directory")
	check(UpdateCatalog.stage_path("invalid",12345).is_empty() and UpdateCatalog.stage_path(str(manifest.commit),0).is_empty(),"invalid staging identity fails closed")
	print("[Primalbound World] M20.3 PHASE zip")
	var sha:=make_fixture_zip()
	check(UpdateCatalog.validate_zip(ZIP_PATH,sha),"ZIP SHA-256, exact contents and PE signatures validate")
	check(not UpdateCatalog.validate_zip(ZIP_PATH,"b".repeat(64)),"ZIP checksum mismatch rejected")
	print("[Primalbound World] M20.3 PHASE stage")
	var stage:=ProjectSettings.globalize_path(STAGE_PATH)
	check(UpdateCatalog.stage_zip(ZIP_PATH,stage),"verified flat package stages outside installation")
	check(UpdateCatalog.stage_zip(ZIP_PATH,stage),"a second update safely replaces existing staged files")
	var protected_file:=FileAccess.open(stage.path_join("unrelated.txt"),FileAccess.WRITE)
	protected_file.store_string("preserve");protected_file.close()
	check(not UpdateCatalog.stage_zip(ZIP_PATH,stage) and FileAccess.get_file_as_string(stage.path_join("unrelated.txt"))=="preserve","unexpected staging contents are preserved and rejected")
	DirAccess.remove_absolute(stage.path_join("unrelated.txt"))
	for name in UpdateCatalog.expected_files():check(FileAccess.file_exists(stage.path_join(name)),"staged "+name)
	print("[Primalbound World] M20.3 PHASE helper")
	var script:=UpdateCatalog.apply_script_text("C:\\Games\\Primalbound",stage,ProjectSettings.globalize_path("user://updater/backup"),str(manifest.commit),12345)
	check(script.contains("Get-Process -Id $pidToWait") and script.contains("did not exit before the update timeout"),"post-exit helper waits safely for running game")
	check(script.contains("BUILD_COMMIT.txt") and script.contains(str(manifest.commit)),"post-exit helper verifies installed commit")
	check(script.contains("Update failed") and script.contains("$backup"),"post-exit helper has rollback path")
	check(script.contains("Start-Process -FilePath (Join-Path $install 'PrimalboundLauncher.exe') -ArgumentList '--updated'"),"successful update reopens the unified Primalbound main menu")
	check(not script.contains("Start-Process -FilePath (Join-Path $install 'PrimalboundWorld.exe') -ArgumentList '--play'"),"updater does not bypass the unified menu after success")
	check(script.contains("PrimalboundWorld.exe') -ArgumentList '--launcher','--update-failed'"),"failed update keeps its existing rollback and recovery UI")
	print("[Primalbound World] M20.3 PHASE ui")
	var launcher:PrimalboundLauncher=load("res://scenes/launcher.tscn").instantiate() as PrimalboundLauncher
	add_child(launcher);await get_tree().process_frame
	check(launcher is PrimalboundLauncher and launcher.play_button!=null and launcher.update_button!=null,"production launcher scene builds without network in regression mode")
	launcher.remote=manifest.duplicate(true)
	launcher._offer_update()
	check(launcher.update_button.visible and not launcher.update_button.disabled and launcher.update_button.text=="UPDATE & PLAY","available update is presented as an explicit opt-in action")
	check(not launcher.play_button.disabled and launcher.play_button.text=="PLAY CURRENT VERSION","player can keep using the installed version")
	check(not launcher.busy and launcher.request_mode.is_empty(),"offering an update does not start a download automatically")
	check(launcher.current_game_scene()!=null,"PLAY CURRENT VERSION resolves an in-process game scene")
	launcher.play_current()
	await get_tree().process_frame
	await get_tree().process_frame
	check(get_node_or_null("LauncherGameFixture")!=null,"PLAY CURRENT VERSION replaces the launcher with the game in the same process")
	check(not is_instance_valid(launcher) or launcher.is_queued_for_deletion(),"launcher exits after the in-process game scene is attached")
	var fixture_node:=get_node_or_null("LauncherGameFixture")
	if is_instance_valid(fixture_node):fixture_node.free()
	print("[Primalbound World] M20.3 PHASE complete")
	print("[Primalbound World] M20.3 %s: %d checks completed"%["PASS" if failures.is_empty() else "FAIL",checks])
	get_tree().quit(0 if failures.is_empty() else 1)

func _ready()->void:call_deferred("run")
