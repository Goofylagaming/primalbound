extends Node

var checks := 0
var failures: Array[String] = []
var world: M36World

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	check(M36Save.profile_id_valid("local-main") and M36Save.profile_id_valid("0123456789abcdef"), "local profile IDs support deterministic and random safe filenames")
	check(not M36Save.profile_id_valid("../outside") and not M36Save.profile_id_valid(""), "profile IDs reject traversal and empty values")
	world = load("res://scenes/m36_world.tscn").instantiate() as M36World
	world.testing = true
	add_child(world)
	for _frame in 900:
		await get_tree().physics_frame
		if world.ready_for_play:
			break
	check(world.ready_for_play and world.fstate is M33State, "M36 starts the inherited M33 campaign with its local profile store")
	check(world.frontier_store is M36Save and world.hud is M36HUD, "M36 world uses the checksummed per-profile save and recovery HUD")
	check(world.snapshot().version == M33Save.M33_VERSION, "the World payload stays schema 330 inside the M36 envelope")
	var payload := world.snapshot()
	var empty_cloud := M36CloudClient.decode_world_save({"payloadJson": null, "revision": 0, "checksum": null, "updatedAt": null})
	check(bool(empty_cloud.get("ok", false)) and empty_cloud.get("payload") == null, "an account with no cloud campaign can still sign in and choose a local save")
	var cloud_response := {"payloadJson": M36Save.payload_json(payload), "revision": 1, "checksum": M36Save.payload_checksum(payload), "updatedAt": "2026-10-25T00:00:00Z"}
	var decoded_cloud := M36CloudClient.decode_world_save(cloud_response)
	check(bool(decoded_cloud.get("ok", false)) and M33Save.valid(decoded_cloud.get("payload", {})), "a valid cloud campaign is parsed and verified against its canonical checksum")
	cloud_response.checksum = "0".repeat(64)
	check(not bool(M36CloudClient.decode_world_save(cloud_response).get("ok", false)), "a cloud campaign with a mismatched checksum is rejected")
	var test_key := Crypto.new().generate_random_bytes(8).hex_encode()
	var profile_id := "m36-unit-" + test_key
	var fixture_root := "user://m36_test_fixture/" + test_key
	var path := fixture_root + "/unit/world.json"
	var store := M36Save.new()
	check(M33Save.valid(payload), "the inherited campaign snapshot validates before profile wrapping")
	var first_write := store.write_profile(profile_id, payload, path)
	check(first_write, "M36 writes a new local profile envelope: " + store.last_error)
	if not first_write:
		M24Music.stop_for_exit()
		get_tree().quit(1)
		return
	var first := store.read_envelope(path, profile_id)
	check(M36Save.valid_envelope(first, profile_id) and int(first.revision) == 1, "profile envelope validates schema, revision and payload checksum")
	var bad := first.duplicate(true)
	bad.payload_sha256 = "0".repeat(64)
	check(not M36Save.valid_envelope(bad, profile_id), "a modified campaign payload cannot pass the envelope checksum")
	check(store.write_profile(profile_id, payload, path), "later local saves advance the profile revision: " + store.last_error)
	check(int(store.read_envelope(path, profile_id).revision) == 2, "local profile revisions increase monotonically")
	check(not store.history(profile_id, path).is_empty() and int(store.history(profile_id, path)[0].revision) == 1, "the previous valid save is retained as a local recovery point")
	var export_path := fixture_root + "/export.json"
	check(store.export_profile(profile_id, path, export_path), "a verified M36 save can be exported to a standalone JSON backup")
	var imported := store.import_profile(export_path)
	check(not imported.is_empty() and M36Save.valid_envelope(imported), "backup import validates the complete envelope before use")
	var legacy_path := fixture_root + "/legacy_m33.json"
	var legacy_store := M33Save.new()
	check(legacy_store.write_save(payload, legacy_path), "a disposable M33 migration fixture can be written")
	var legacy_file := FileAccess.open(legacy_path, FileAccess.READ)
	var legacy_before := legacy_file.get_as_text() if legacy_file != null else ""
	if legacy_file != null:
		legacy_file.close()
	var migration_store := M36Save.new()
	var migrated_path := fixture_root + "/migrated/world.json"
	var migration_profile_id := "m36-legacy-" + test_key
	var migrated := migration_store.load_profile(migration_profile_id, migrated_path, legacy_path)
	check(M33Save.valid(migrated) and migration_store.migrated_legacy, "M36 reads a legacy M33 save into a separate profile")
	check(migration_store.write_profile(migration_profile_id, migrated, migrated_path), "legacy progress is stored in the new profile envelope")
	legacy_file = FileAccess.open(legacy_path, FileAccess.READ)
	var legacy_after := legacy_file.get_as_text() if legacy_file != null else ""
	if legacy_file != null:
		legacy_file.close()
	check(legacy_before == legacy_after, "migration leaves the source M33 save byte-for-byte unchanged")
	var corrupt := FileAccess.open(path, FileAccess.WRITE)
	corrupt.store_string("damaged profile data")
	corrupt.close()
	var recovered := store.load_profile(profile_id, path, fixture_root + "/no_legacy.json")
	check(M33Save.valid(recovered) and store.recovered_backup, "a damaged primary recovers from the last valid local backup")
	var rejected := FileAccess.open(path, FileAccess.READ)
	var rejected_text := rejected.get_as_text() if rejected != null else ""
	if rejected != null:
		rejected.close()
	check(rejected_text == "damaged profile data", "loading a recovery copy leaves the rejected primary file untouched")
	var wrong_profile := store.read_envelope(path + ".bak", "another-profile")
	check(wrong_profile.is_empty(), "a save envelope cannot be loaded into a different local profile")
	print("[Primalbound World] M36 CORE PASS: %d checks / profiles, checksums, recovery, migration and export" % checks if failures.is_empty() else "FAIL: M36 CORE / %d failures" % failures.size())
	M24Music.stop_for_exit()
	world.queue_free()
	await get_tree().process_frame
	get_tree().quit(1 if not failures.is_empty() else 0)
