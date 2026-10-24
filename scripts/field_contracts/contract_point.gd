class_name ContractBoardPoint
extends FrontierPoint

func interact(explorer: Node) -> void:
	if not is_instance_valid(adventure) or not adventure.contract_board_available():
		if explorer is PlayerController:
			explorer.emit_status("Approach the Mosswatch Field Contract Board outside combat.")
		return
	adventure.service_point = self
	adventure.hud.open_contract_board()
