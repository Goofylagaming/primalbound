extends Node

var checks := 0
var failures: Array[String] = []

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	var next := GrowthCatalog.next_milestone(42)
	check(str(next.get("name", "")) == "Vital Endurance" and int(next.get("growth", 0)) == 45, "growth 42 points to the next 45% milestone")
	next = GrowthCatalog.next_milestone(75)
	check(str(next.get("name", "")) == "Apex Reflexes" and int(next.get("growth", 0)) == 85, "Prime-capable growth points to the next post-75% milestone")
	check(GrowthCatalog.next_milestone(100).is_empty(), "fully grown creatures have no remaining milestone")

	var art := MissionLodgeArt.new()
	add_child(art)
	await get_tree().process_frame
	art.set_facility_state(1, [
		{"route_id": "fernwood", "rank": 1},
		{"route_id": "fossil", "rank": 2},
		{"route_id": "supply", "rank": 3}
	])
	await get_tree().process_frame
	var visible := 0
	for display in art.trophy_displays:
		if display.visible:
			visible += 1
	check(visible == 2, "Tier 1 Lodge displays up to two mastered-route trophies")
	var fossil_index := art.trophy_route_ids.find("fossil")
	check(fossil_index >= 0 and str(art.trophy_labels[fossil_index].text).ends_with("RANK II"), "physical Lodge trophy records the route mastery rank")
	art.set_facility_state(3, [
		{"route_id": "fernwood", "rank": 1},
		{"route_id": "fossil", "rank": 2},
		{"route_id": "supply", "rank": 3},
		{"route_id": "guardian-recon", "rank": 1},
		{"route_id": "amber-trail", "rank": 2},
		{"route_id": "ancient-quarry", "rank": 3},
		{"route_id": "riftwatch", "rank": 1}
	])
	await get_tree().process_frame
	visible = 0
	for display in art.trophy_displays:
		if display.visible:
			visible += 1
	check(visible == 6, "Tier 3 Lodge displays up to six mastered-route trophies")
	art.queue_free()
	await get_tree().process_frame
	print("[Primalbound World] M36.1 CORE PASS: %d checks / growth milestones and ranked Lodge trophies" % checks if failures.is_empty() else "FAIL: M36.1 CORE / %d failures" % failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
