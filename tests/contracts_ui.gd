extends Node

var checks := 0
var failures: Array[String] = []
var world: ContractWorld

func check(ok: bool, message: String) -> void:
	checks += 1
	if not ok:
		failures.append(message)
		push_error("FAIL: " + message)

func frames(count: int) -> void:
	for _i in range(count): await get_tree().physics_frame

func _ready() -> void:
	call_deferred("run")

func run() -> void:
	world = load("res://scenes/contracts.tscn").instantiate() as ContractWorld
	add_child(world)
	for _i in range(900):
		await get_tree().physics_frame
		if world.ready_for_play: break
	check(world.ready_for_play, "M29 world starts in the normal Mosswatch scene")
	if not world.ready_for_play:
		get_tree().quit(1)
		return
	check(world.fstate is ContractState and world.hud is ContractHUD, "M29 state and HUD are connected")
	var board: ContractBoardPoint
	for point in world.points:
		if point is ContractBoardPoint: board = point as ContractBoardPoint
	check(is_instance_valid(board) and board.position == ContractWorld.CONTRACT_BOARD_POSITION, "physical contract board is placed at Tier 1 Mosswatch")
	var hud := world.hud as ContractHUD
	check(hud.journey_tab_index >= 0 and hud.journey_tab_index == hud.tabs.get_tab_count() - 1, "Journey status appears in the travel-accessible journal")
	if is_instance_valid(board):
		var approach := board.global_position + Vector3(0, 0.2, -2.0)
		world.player.global_position = approach
		await frames(3)
		check(world.contract_board_available(), "weekly claim actions become available beside the board")
		board.interact(world.player)
		check(hud.modal.visible and hud.contract_view == "weekly", "board opens categorized weekly contracts")
		var claim_all_found := false
		for node in hud.modal.find_children("*", "Button", true, false):
			if (node as Button).text == "CLAIM ALL READY": claim_all_found = true
		check(claim_all_found, "board offers a single Claim All action for ready contracts")
		hud.open_journey_journal()
		var journal_title_found := false
		for node in hud.modal.find_children("*", "Label", true, false):
			if (node as Label).text == "JOURNEY JOURNAL / PERMANENT MILESTONES": journal_title_found = true
		check(hud.modal.visible and hud.contract_view == "journey" and journal_title_found, "Journey Journal opens away from the contract board")
		check(world.pin_journey_goal("first_victory") and str((world.fstate as ContractState).contract_meta.journey.pinned_id) == "first_victory", "one Journey goal can be pinned from the Journal")
		world.player.global_position = board.global_position + Vector3(14, 0.2, 0)
		check(not world.contract_board_available(), "weekly claim access closes when the player leaves the board")
		var state := world.fstate as ContractState
		state.contract_meta.week_id = ContractCatalog.week_id_for_ms(MissionLodgeState.now_ms())
		state.mission_lodge.last_clock_ms = MissionLodgeState.now_ms()
		for _i in range(5): state.record_contract_event("campaign_win", 0, 0)
		world.player.global_position = approach
		var quote := state.quote_weekly_claim(["campaign_wins"])
		var before_coins := state.coins
		var before_bones := state.wallet_count("bones")
		world.frontier_store = FailingContractSave.new()
		world.testing = false
		check(not world.claim_weekly_contracts(["campaign_wins"], str(quote.get("token", ""))) and state.coins == before_coins and state.wallet_count("bones") == before_bones and "campaign_wins" not in state.contract_meta.claimed, "failed save rolls back the entire claim")
		world.testing = true
		world.frontier_store = ContractSave.new()
	for music_player in M24Music.players:
		music_player.stop()
		music_player.stream = null
	world.queue_free()
	await frames(3)
	print("[Primalbound World] M29 UI PASS: %d checks" % checks if failures.is_empty() else "FAIL: M29 board and journal UI %d / %d" % [checks, failures.size()])
	get_tree().quit(0 if failures.is_empty() else 1)

class FailingContractSave extends ContractSave:
	func write_save(_data: Dictionary, _path: String = CONTRACT_PATH) -> bool:
		last_error = "test write failure"
		return false
