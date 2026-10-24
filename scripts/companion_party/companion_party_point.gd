class_name CompanionPartyPoint
extends ExpeditionPoint

func interact(explorer:Node)->void:
	if kind=="camp" and adventure is CompanionPartyWorld:
		(adventure as CompanionPartyWorld).start_party_recovery()
	super.interact(explorer)
