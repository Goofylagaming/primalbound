class_name UpdateCatalog
extends RefCounted
## M20.3 stable Windows updater validation/staging helpers.

const CHANNEL:="stable"
const MANIFEST_URL:="https://github.com/Goofylagaming/primalbound-downloads/releases/latest/download/update.json"
const DOWNLOAD_PREFIX:="https://github.com/Goofylagaming/primalbound-downloads/releases/download/"
const ASSET_NAME:="PrimalboundWorld-Windows.zip"
static func expected_files()->PackedStringArray:
	return PackedStringArray([
		"PrimalboundWorld.exe",
		"PrimalboundLauncher.exe",
		"README.txt",
		"PLAYTEST.txt",
		"BUILD_COMMIT.txt",
		"SHA256SUMS.txt",
		"TEST_RESULTS.txt",
		"THIRD_PARTY_NOTICES.txt",
		"ASSET_CREDITS.txt",
		"KAYKIT_LICENSE.txt",
		"QUATERNIUS_LICENSE.txt",
		"KAYKIT_DUNGEON_LICENSE.txt"
	])

static func version_key(value:String)->Vector2i:
	var clean:=value.strip_edges()
	if clean.begins_with("v"):clean=clean.substr(1)
	if clean.begins_with("0."):clean=clean.substr(2)
	var parts:=clean.split(".")
	if parts.size()<1 or not str(parts[0]).is_valid_int():return Vector2i(-1,-1)
	var major:=int(parts[0]);var point:=0
	if parts.size()>1:
		if not str(parts[1]).is_valid_int():return Vector2i(-1,-1)
		point=int(parts[1])
	return Vector2i(major,point)

static func hex_string(value:String,length:int)->bool:
	if value.length()!=length:return false
	var regex:=RegEx.new()
	if regex.compile("^[0-9a-fA-F]{%d}$"%length)!=OK:return false
	return regex.search(value)!=null

static func valid_commit(value:String)->bool:return hex_string(value,40)
static func valid_sha(value:String)->bool:return hex_string(value,64)

static func validate_manifest(raw:Variant)->Dictionary:
	if not raw is Dictionary:return {}
	var data:=raw as Dictionary
	for key in ["channel","version","build","commit","url","sha256","size"]:
		if not data.has(key):return {}
	if str(data.channel)!=CHANNEL:return {}
	if version_key(str(data.version)).x<16:return {}
	if not (data.build is int or data.build is float):return {}
	var build:=int(data.build)
	if build<=0 or float(build)!=float(data.build):return {}
	if not valid_commit(str(data.commit)):return {}
	if not valid_sha(str(data.sha256)):return {}
	if not (data.size is int or data.size is float):return {}
	var size:=int(data.size)
	if size<1000000 or size>1073741824 or float(size)!=float(data.size):return {}
	var url:=str(data.url)
	if not url.begins_with(DOWNLOAD_PREFIX) or not url.ends_with("/"+ASSET_NAME):return {}
	if url.contains("..") or url.contains("\\"):return {}
	var out:=data.duplicate(true)
	out.version=str(data.version)
	out.build=build
	out.size=size
	out.commit=str(data.commit).to_lower()
	out.sha256=str(data.sha256).to_lower()
	out.url=url
	return out

static func update_available(remote:Dictionary,local_version:String,local_commit:String)->bool:
	var manifest:=validate_manifest(remote)
	if manifest.is_empty():return false
	var r:=version_key(str(manifest.version));var l:=version_key(local_version)
	if r.x>l.x:return true
	if r.x<l.x:return false
	if r.y>l.y:return true
	if r.y<l.y:return false
	return local_commit.is_empty() or str(manifest.commit)!=local_commit.to_lower()

static func stage_path(commit:String,attempt:int)->String:
	if not valid_commit(commit) or attempt<=0:return ""
	return "user://updater/stage-%s-%d"%[commit.substr(0,12).to_lower(),attempt]

static func install_dir()->String:
	return OS.get_executable_path().get_base_dir()

static func local_commit(dir:String="")->String:
	var root:=dir if not dir.is_empty() else install_dir()
	var path:=root.path_join("BUILD_COMMIT.txt")
	if not FileAccess.file_exists(path):return ""
	return FileAccess.get_file_as_string(path).strip_edges().to_lower()

static func validate_zip(path:String,expected_sha:String)->bool:
	if not FileAccess.file_exists(path) or FileAccess.get_sha256(path).to_lower()!=expected_sha.to_lower():return false
	var reader:=ZIPReader.new()
	if reader.open(path)!=OK:return false
	var files:=reader.get_files();files.sort()
	var expected:=expected_files();expected.sort()
	var ok:=files==expected
	if ok:
		for name in files:
			if name.contains("/") or name.contains("\\") or name.contains("..") or name.contains(":"):
				ok=false;break
	if ok:
		var exe:=reader.read_file("PrimalboundWorld.exe")
		var launcher:=reader.read_file("PrimalboundLauncher.exe")
		ok=exe.size()>1000000 and exe[0]==77 and exe[1]==90 and launcher.size()>4096 and launcher[0]==77 and launcher[1]==90
	reader.close()
	return ok

static func erase_dir_contents(path:String)->bool:
	if not DirAccess.dir_exists_absolute(path):return DirAccess.make_dir_recursive_absolute(path)==OK
	var dir:=DirAccess.open(path)
	if dir==null:return false
	# Packages are flat and strictly allowlisted. Never recursively erase a
	# directory: reject unexpected contents and remove only known staged files.
	if not dir.get_directories().is_empty():return false
	var files:=dir.get_files()
	for file in files:
		if not file in expected_files() or dir.is_link(file):return false
	for file in files:
		if dir.remove(file)!=OK:return false
	return true

static func stage_zip(zip_path:String,stage_dir:String)->bool:
	if not erase_dir_contents(stage_dir):return false
	var reader:=ZIPReader.new()
	if reader.open(zip_path)!=OK:return false
	var files:=reader.get_files();files.sort()
	var expected:=expected_files();expected.sort()
	if files!=expected:
		reader.close();return false
	for name in files:
		if name.contains("/") or name.contains("\\") or name.contains("..") or name.contains(":"):
			reader.close();return false
		var out:=FileAccess.open(stage_dir.path_join(name),FileAccess.WRITE)
		if out==null:
			reader.close();return false
		out.store_buffer(reader.read_file(name));out.flush();out.close()
	reader.close()
	return FileAccess.file_exists(stage_dir.path_join("PrimalboundWorld.exe")) and FileAccess.file_exists(stage_dir.path_join("PrimalboundLauncher.exe"))

static func ps_quote(value:String)->String:
	return "'" + value.replace("'","''") + "'"

static func apply_script_text(install:String,stage:String,backup:String,expected_commit:String,pid:int)->String:
	var files:Array[String]=[]
	for name in expected_files():files.append(ps_quote(name))
	var list:=",".join(PackedStringArray(files))
	return """$ErrorActionPreference = 'Stop'
$install = %s
$stage = %s
$backup = %s
$expected = %s
$pidToWait = %d
$files = @(%s)
$log = Join-Path (Split-Path $backup -Parent) 'update.log'
function Log([string]$m) { Add-Content -LiteralPath $log -Value ((Get-Date -Format o) + ' ' + $m) }
try {
  Log 'Waiting for Primalbound to exit.'
  for ($i = 0; $i -lt 120; $i++) {
    if (-not (Get-Process -Id $pidToWait -ErrorAction SilentlyContinue)) { break }
    Start-Sleep -Milliseconds 500
  }
  if (Get-Process -Id $pidToWait -ErrorAction SilentlyContinue) { throw 'Primalbound did not exit before the update timeout.' }
  Start-Sleep -Milliseconds 500
  if (Test-Path -LiteralPath $backup) { Remove-Item -LiteralPath $backup -Recurse -Force }
  New-Item -ItemType Directory -Path $backup -Force | Out-Null
  foreach ($name in $files) {
    $src = Join-Path $install $name
    if (Test-Path -LiteralPath $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $backup $name) -Force }
  }
  foreach ($name in $files) {
    $src = Join-Path $stage $name
    if (-not (Test-Path -LiteralPath $src)) { throw ('Staged file missing: ' + $name) }
    Copy-Item -LiteralPath $src -Destination (Join-Path $install $name) -Force
  }
  $actual = (Get-Content -LiteralPath (Join-Path $install 'BUILD_COMMIT.txt') -Raw).Trim()
  if ($actual -ne $expected) { throw 'Installed build commit did not match verified update.' }
  Log ('Update installed: ' + $actual)
  # After replacing both verified executables, return to the unified
  # launcher rather than bypassing the Web/World game selection menu.
  Start-Process -FilePath (Join-Path $install 'PrimalboundLauncher.exe') -ArgumentList '--updated'
  exit 0
} catch {
  Log ('Update failed: ' + $_.Exception.Message)
  foreach ($name in $files) {
    $old = Join-Path $backup $name
    $dst = Join-Path $install $name
    if (Test-Path -LiteralPath $old) { Copy-Item -LiteralPath $old -Destination $dst -Force }
    elseif (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
  }
  if (Test-Path -LiteralPath (Join-Path $install 'PrimalboundWorld.exe')) {
    Start-Process -FilePath (Join-Path $install 'PrimalboundWorld.exe') -ArgumentList '--launcher','--update-failed'
  }
  exit 1
}
"""%[ps_quote(install),ps_quote(stage),ps_quote(backup),ps_quote(expected_commit),pid,list]

static func write_apply_script(install:String,stage:String,expected_commit:String,pid:int)->String:
	var root:=ProjectSettings.globalize_path("user://updater")
	if DirAccess.make_dir_recursive_absolute(root)!=OK and not DirAccess.dir_exists_absolute(root):return ""
	var backup:=root.path_join("backup")
	var path:=root.path_join("apply_update.ps1")
	var file:=FileAccess.open(path,FileAccess.WRITE)
	if file==null:return ""
	file.store_string(apply_script_text(install,stage,backup,expected_commit,pid));file.flush();file.close()
	return path
