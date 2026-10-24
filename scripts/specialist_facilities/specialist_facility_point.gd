class_name SpecialistFacilityPoint
extends FrontierPoint

var facility_id := ""

func interact(_explorer:Node) -> void:
	if not is_instance_valid(adventure) or not adventure.has_method("specialist_facility_available"):
		return
	if not adventure.specialist_facility_available(facility_id):
		return
	if adventure.hud.has_method("open_specialist_facilities"):
		adventure.hud.open_specialist_facilities(facility_id)
