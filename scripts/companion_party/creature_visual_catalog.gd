class_name CreatureVisualCatalog
extends RefCounted
## Registry-owned visual profiles. Save files keep species IDs, never model keys.

const SPECIES := {
	"tyrannosaurus": {"visual_role":"alpha", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.55,1.25,2.75], "head_style":"heavy", "features":["two_finger_arms","heavy_tail"], "color":"78634f", "accent":"c99563", "collision":[0.72,2.8], "mount_anchor":[0.0,1.95,0.05]},
	"allosaurus": {"visual_role":"field_allosaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.3,1.05,2.4], "head_style":"long_skull", "features":["three_finger_arms","brow_ridges","heavy_tail"], "color":"84644d", "accent":"bc8755", "collision":[0.68,2.25], "mount_anchor":[0.0,1.55,0.0]},
	"carnotaurus": {"visual_role":"field_carnotaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.2,1.05,2.15], "head_style":"short_skull", "features":["paired_brow_horns","vestigial_arms","deep_chest"], "color":"93614c", "accent":"d49a66", "collision":[0.64,2.15], "mount_anchor":[0.0,1.5,0.0]},
	"ceratosaurus": {"visual_role":"field_ceratosaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.15,0.96,2.0], "head_style":"long_skull", "features":["nose_horn","small_dorsal_scutes","three_finger_arms"], "color":"77634e", "accent":"c6a56e", "collision":[0.6,2.0], "mount_anchor":[0.0,1.42,0.0]},
	"deinosuchus": {"visual_role":"crocodile", "fallback_family":"crocodilian", "body_type":"crocodile", "body_dimensions":[1.95,0.82,2.75], "head_style":"broad_snout", "features":["dorsal_scutes","four_low_legs","heavy_tail"], "color":"596b3d", "accent":"b5a875", "collision":[0.95,1.45], "mount_anchor":[0.0,0.95,0.0]},
	"dilophosaurus": {"visual_role":"field_dilophosaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[0.98,0.8,1.85], "head_style":"slender", "features":["paired_head_crests","three_finger_arms","long_tail"], "color":"657c55", "accent":"d39a55", "collision":[0.52,1.8], "mount_anchor":[0.0,1.2,0.0]},
	"herrerasaurus": {"visual_role":"field_herrerasaurus", "fallback_family":"small_theropod", "body_type":"biped", "body_dimensions":[0.72,0.66,1.35], "head_style":"narrow", "features":["three_finger_arms","long_hindlegs","long_tail"], "color":"8b7457", "accent":"c3a477", "collision":[0.4,1.35], "mount_anchor":[0.0,0.92,0.0]},
	"omniraptor": {"visual_role":"field_omniraptor", "fallback_family":"raptor", "body_type":"biped", "body_dimensions":[0.82,0.72,1.52], "head_style":"raptor", "features":["feathered_arms","sickle_claws","long_tail"], "color":"536a51", "accent":"b8a66c", "collision":[0.46,1.55], "mount_anchor":[0.0,1.05,0.0]},
	"troodon": {"visual_role":"field_troodon", "fallback_family":"small_theropod", "body_type":"biped", "body_dimensions":[0.56,0.48,1.02], "head_style":"large_eyes", "features":["feathered_arms","sickle_claws","long_tail"], "color":"75604b", "accent":"d1b56e", "collision":[0.34,1.2], "mount_anchor":[0.0,0.72,0.0]},
	"pteranodon": {"visual_role":"pterosaur", "fallback_family":"winged", "body_type":"pterosaur", "body_dimensions":[0.82,0.82,1.7], "head_style":"beaked_crest", "features":["wings","long_beak"], "color":"806b54", "accent":"c5a977", "collision":[0.55,1.8], "mount_anchor":[0.0,1.15,0.1]},
	"diabloceratops": {"visual_role":"field_diabloceratops", "fallback_family":"ceratopsian", "body_type":"quadruped", "body_dimensions":[1.85,1.05,2.55], "head_style":"frilled", "features":["frill","brow_horns","rear_frill_horns","beak","heavy_tail"], "color":"70634d", "accent":"bb8e5f", "collision":[0.9,2.0], "mount_anchor":[0.0,1.55,0.2]},
	"dryosaurus": {"visual_role":"field_dryosaurus", "fallback_family":"ornithopod", "body_type":"biped", "body_dimensions":[0.72,0.68,1.35], "head_style":"beaked", "features":["small_beak","long_hindlegs","long_tail"], "color":"73805a", "accent":"bda06a", "collision":[0.42,1.4], "mount_anchor":[0.0,0.9,0.0]},
	"tenontosaurus": {"visual_role":"field_tenontosaurus", "fallback_family":"ornithopod", "body_type":"quadruped", "body_dimensions":[1.45,0.9,2.45], "head_style":"duckbill", "features":["broad_beak","strong_shoulders","heavy_tail"], "color":"667455", "accent":"c0a46b", "collision":[0.72,1.85], "mount_anchor":[0.0,1.3,0.15]},
	"maiasaura": {"visual_role":"field_maiasaura", "fallback_family":"ornithopod", "body_type":"quadruped", "body_dimensions":[1.5,0.92,2.45], "head_style":"duckbill", "features":["broad_beak","low_crest","herd_markings","heavy_tail"], "color":"7c7851", "accent":"d0ae70", "collision":[0.74,1.9], "mount_anchor":[0.0,1.35,0.15]},
	"pachycephalosaurus": {"visual_role":"field_pachycephalosaurus", "fallback_family":"ornithopod", "body_type":"biped", "body_dimensions":[1.05,0.92,1.9], "head_style":"dome", "features":["domed_skull","small_skull_bumps","short_forearms","heavy_tail"], "color":"78674e", "accent":"c2a978", "collision":[0.6,1.95], "mount_anchor":[0.0,1.35,0.0]},
	"stegosaurus": {"visual_role":"stegosaur", "fallback_family":"stegosaur", "body_type":"quadruped", "body_dimensions":[2.1,1.0,3.05], "head_style":"small", "features":["paired_back_plates","thagomizer","heavy_tail"], "color":"7f9056", "accent":"c2784c", "collision":[0.95,2.05], "mount_anchor":[0.0,1.6,0.25]},
	"triceratops": {"visual_role":"ceratopsian", "fallback_family":"ceratopsian", "body_type":"quadruped", "body_dimensions":[2.15,1.12,2.85], "head_style":"frilled", "features":["frill","nose_horn","brow_horns","beak","heavy_tail"], "color":"927b55", "accent":"e2d3a5", "collision":[1.0,2.25], "mount_anchor":[0.0,1.75,0.15]},
	"deinocheirus": {"visual_role":"deinocheirus", "fallback_family":"ornithomimid", "body_type":"quadruped", "body_dimensions":[2.25,1.5,3.0], "head_style":"broad_beak", "features":["shoulder_hump","long_arms","long_claws","broad_beak","heavy_tail"], "color":"878365", "accent":"d8c99a", "collision":[1.05,2.8], "mount_anchor":[0.0,2.15,0.15]},
	"gallimimus": {"visual_role":"field_gallimimus", "fallback_family":"ornithomimid", "body_type":"biped", "body_dimensions":[0.9,0.78,1.75], "head_style":"beaked", "features":["long_hindlegs","long_neck","small_beak","long_tail"], "color":"9a805a", "accent":"d0b476", "collision":[0.52,2.0], "mount_anchor":[0.0,1.42,0.0]},
	"hypsilophodon": {"visual_role":"field_hypsilophodon", "fallback_family":"small_ornithopod", "body_type":"biped", "body_dimensions":[0.58,0.5,1.02], "head_style":"beaked", "features":["small_beak","long_hindlegs","long_tail"], "color":"687c55", "accent":"c4a76e", "collision":[0.34,1.18], "mount_anchor":[0.0,0.72,0.0]},
	"beipiaosaurus": {"visual_role":"field_beipiaosaurus", "fallback_family":"therizinosaur", "body_type":"biped", "body_dimensions":[1.08,0.92,1.9], "head_style":"small", "features":["feathered_arms","long_claws","filament_feathers","long_tail"], "color":"756b53", "accent":"c59f66", "collision":[0.62,1.95], "mount_anchor":[0.0,1.4,0.0]},
	# Original Primalbound stylised guardian-only silhouettes; no new playable/save species IDs.
	"giganotosaurus": {"visual_role":"guardian_giganotosaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.95,1.6,3.5], "head_style":"heavy", "features":["heavy_tail","deep_chest","reinforced_jaw","three_finger_arms"], "color":"66534b", "accent":"bca181", "collision":[1.0,3.2], "mount_anchor":[0.0,2.4,0.0]},
	"therizinosaurus": {"visual_role":"guardian_therizinosaurus", "fallback_family":"therizinosaur", "body_type":"biped", "body_dimensions":[1.5,1.36,2.7], "head_style":"beaked", "features":["long_arms","long_claws","filament_feathers","shoulder_hump","heavy_tail"], "color":"6f775d", "accent":"d4b892", "collision":[0.92,3.0], "mount_anchor":[0.0,2.15,0.0]},
	"ankylosaurus": {"visual_role":"guardian_ankylosaurus", "fallback_family":"armoured", "body_type":"quadruped", "body_dimensions":[2.4,1.18,3.15], "head_style":"armoured", "features":["armour_scutes","small_dorsal_scutes","heavy_tail","tail_club"], "color":"596748", "accent":"ad9e68", "collision":[1.15,2.1], "mount_anchor":[0.0,1.55,0.0]},
	"suchomimus": {"visual_role":"guardian_suchomimus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.7,1.25,3.1], "head_style":"long_skull", "features":["three_finger_arms","long_arms","small_dorsal_scutes","heavy_tail"], "color":"527b71", "accent":"b0b68c", "collision":[0.91,2.65], "mount_anchor":[0.0,1.9,0.0]},
	"spinosaurus": {"visual_role":"guardian_spinosaurus", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.85,1.42,3.45], "head_style":"long_skull", "features":["sail_back","long_arms","heavy_tail","reinforced_jaw"], "color":"4c6971", "accent":"a3b2a4", "collision":[0.98,3.0], "mount_anchor":[0.0,2.2,0.0]},
	"world-velociraptor": {"visual_role":"raptor", "fallback_family":"raptor", "body_type":"biped", "body_dimensions":[0.84,0.74,1.55], "head_style":"raptor", "features":["feathered_arms","sickle_claws","long_tail"], "color":"687352", "accent":"c9ad70", "collision":[0.47,1.6], "mount_anchor":[0.0,1.1,0.0]},
	"world-austroraptor": {"visual_role":"stalker", "fallback_family":"raptor", "body_type":"biped", "body_dimensions":[1.05,0.88,1.95], "head_style":"long_skull", "features":["feathered_arms","sickle_claws","long_tail"], "color":"8c7760", "accent":"c9ad70", "collision":[0.58,1.9], "mount_anchor":[0.0,1.35,0.0]}
}

const HYBRIDS := {
	"hybrid-twin-rex": {"visual_role":"hybrid_bicephalon", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[1.8,1.38,2.9], "head_style":"heavy", "features":["twin_heads","paired_brow_horns","heavy_tail","reinforced_jaw"], "color":"493e50", "accent":"d09b70", "collision":[0.9,3.0], "mount_anchor":[0.0,2.1,0.0]},
	"hybrid-apex-chimera": {"visual_role":"hybrid_veilstalker", "fallback_family":"raptor", "body_type":"biped", "body_dimensions":[1.15,0.98,2.1], "head_style":"raptor", "features":["raptor_crest","sail_back","feathered_arms","sickle_claws","long_tail"], "color":"3b4b49", "accent":"8ac6b5", "collision":[0.64,2.1], "mount_anchor":[0.0,1.5,0.0]},
	"hybrid-abyss-splicer": {"visual_role":"hybrid_tidefang", "fallback_family":"crocodilian", "body_type":"crocodile", "body_dimensions":[1.75,0.82,2.6], "head_style":"broad_snout", "features":["dorsal_scutes","fin_spines","venom_fangs","four_low_legs","heavy_tail"], "color":"355454", "accent":"72c5b8", "collision":[0.9,1.55], "mount_anchor":[0.0,0.95,0.0]},
	"hybrid-ironjaw": {"visual_role":"hybrid_ironhide", "fallback_family":"armoured_theropod", "body_type":"biped", "body_dimensions":[1.7,1.38,2.8], "head_style":"armoured", "features":["armour_scutes","jaw_plates","brow_horns","heavy_tail","thick_legs"], "color":"454b4b", "accent":"bd9766", "collision":[0.86,2.95], "mount_anchor":[0.0,2.0,0.0]},
	"hybrid-void-stalker": {"visual_role":"hybrid_nightfall", "fallback_family":"rift_raptor", "body_type":"biped", "body_dimensions":[1.18,1.02,2.05], "head_style":"narrow", "features":["rift_crown","rift_ring","blade_tail","feathered_arms","sickle_claws"], "color":"332f4c", "accent":"a68cde", "collision":[0.65,2.2], "mount_anchor":[0.0,1.5,0.0]},
	"hybrid-frosthowl": {"visual_role":"hybrid_frostbane", "fallback_family":"frost_beast", "body_type":"quadruped", "body_dimensions":[1.9,1.28,2.8], "head_style":"frilled", "features":["frill","frost_horns","ice_spines","broad_beak","heavy_tail"], "color":"627d8d", "accent":"c9e6e5", "collision":[0.95,2.65], "mount_anchor":[0.0,1.95,0.15]}
}

const MUTANTS := {
	"two-headed-tyrant": {"visual_role":"mutant_two_headed_tyrant", "fallback_family":"theropod", "body_type":"biped", "body_dimensions":[2.0,1.55,3.25], "head_style":"heavy", "features":["twin_heads","paired_brow_horns","jaw_tusks","armour_scutes","heavy_tail"], "color":"4a3541", "accent":"e4a46d", "collision":[1.0,3.3], "mount_anchor":[0.0,2.35,0.0]},
	"rex-raptor-chimera": {"visual_role":"mutant_rex_raptor_chimera", "fallback_family":"chimera", "body_type":"biped", "body_dimensions":[1.8,1.38,3.0], "head_style":"raptor", "features":["raptor_crest","sail_back","hooked_claws","armour_scutes","blade_tail"], "color":"384b46", "accent":"a6d18c", "collision":[0.9,3.0], "mount_anchor":[0.0,2.05,0.0]},
	"abyss-splicer": {"visual_role":"mutant_abyss_splicer", "fallback_family":"crocodilian", "body_type":"crocodile", "body_dimensions":[2.0,0.95,3.15], "head_style":"broad_snout", "features":["dorsal_scutes","fin_spines","venom_fangs","armour_scutes","heavy_tail"], "color":"31585b", "accent":"71d2c2", "collision":[1.05,1.8], "mount_anchor":[0.0,1.05,0.0]},
	"ironjaw-abomination": {"visual_role":"mutant_ironjaw_abomination", "fallback_family":"armoured_theropod", "body_type":"biped", "body_dimensions":[2.15,1.62,3.2], "head_style":"armoured", "features":["armour_scutes","jaw_plates","paired_brow_horns","shoulder_spikes","heavy_tail"], "color":"464c50", "accent":"dbad75", "collision":[1.08,3.4], "mount_anchor":[0.0,2.4,0.0]},
	"void-stalker": {"visual_role":"mutant_void_stalker", "fallback_family":"rift_raptor", "body_type":"biped", "body_dimensions":[1.45,1.15,2.6], "head_style":"narrow", "features":["rift_crown","rift_ring","blade_tail","long_hindlegs","sickle_claws"], "color":"352c54", "accent":"bc8eff", "collision":[0.78,2.65], "mount_anchor":[0.0,1.85,0.0]},
	"frosthowl-leviathan": {"visual_role":"mutant_frosthowl_leviathan", "fallback_family":"frost_beast", "body_type":"quadruped", "body_dimensions":[2.3,1.5,3.45], "head_style":"frilled", "features":["frill","frost_horns","ice_spines","jaw_tusks","heavy_tail"], "color":"637e91", "accent":"e0f3f0", "collision":[1.16,3.0], "mount_anchor":[0.0,2.2,0.15]}
}

const LEGACY_ASSETS := {
	"alpha":"res://assets/models/Trex.fbx",
	"raptor":"res://assets/models/Velociraptor.fbx",
	"stalker":"res://assets/models/Velociraptor.fbx"
}

static func profile_for_species(id:String)->Dictionary:
	if SPECIES.has(id):
		var out:Dictionary=SPECIES[id].duplicate(true);out.id=id;out.species_id=id;return out
	if HYBRIDS.has(id):
		var hybrid:Dictionary=HYBRIDS[id].duplicate(true);hybrid.id=id;hybrid.species_id=id;return hybrid
	return {}

static func profile_for_mutant(id:String)->Dictionary:
	if not MUTANTS.has(id):return {}
	var out:Dictionary=MUTANTS[id].duplicate(true);out.id=id;out.species_id="mutant-"+id;out.name=MutantCatalog.profile(id).get("name",id);return out

static func profile_for_role(role:String)->Dictionary:
	# Separate Wild World silhouette without changing the legacy
	# world-austroraptor companion mapping or any persisted species IDs.
	if role == "field_austroraptor":
		var austroraptor: Dictionary = SPECIES["world-austroraptor"].duplicate(true)
		austroraptor.visual_role = role
		austroraptor.id = "world-austroraptor"
		return austroraptor
	for source in [SPECIES,HYBRIDS,MUTANTS]:
		for id in source:
			if str(source[id].get("visual_role",""))==role:
				var out:Dictionary=source[id].duplicate(true);out.id=str(id);return out
	return {}

static func role_for_species(id:String)->String:
	return str(profile_for_species(id).get("visual_role","raptor"))

static func role_for_mutant(id:String)->String:
	return str(profile_for_mutant(id).get("visual_role","alpha"))

static func visual_profile(id:String)->Dictionary:
	var data:=profile_for_species(id)
	if data.is_empty() and id.begins_with("mutant-"):
		data=profile_for_mutant(id.trim_prefix("mutant-"))
	if data.is_empty():return {}
	var role:=str(data.get("visual_role","raptor"))
	var preferred:=str(LEGACY_ASSETS.get(role,"procedural://"+id))
	var dimensions:Array=data.get("body_dimensions",[1.0,0.8,1.8])
	var collision:Array=data.get("collision",[0.55,1.8])
	var anchor:Array=data.get("mount_anchor",[0.0,1.2,0.0])
	return {"species_id":id,"visual_role":role,"preferred_model":preferred,"fallback_family":str(data.get("fallback_family","raptor")),"scale_profile":{"juvenile":0.82,"adult":1.0,"mature":1.18,"prime":1.22},"collision_profile":{"radius":float(collision[0]),"height":float(collision[1]),"body_dimensions":dimensions.duplicate(true)},"animation_family":str(data.get("body_type","biped")),"mount_anchor":Vector3(float(anchor[0]),float(anchor[1]),float(anchor[2]))}

static func species_ids()->Array[String]:
	var out:Array[String]=[]
	for id in SPECIES:out.append(str(id))
	return out

static func hybrid_ids()->Array[String]:
	var out:Array[String]=[]
	for id in HYBRIDS:out.append(str(id))
	return out

static func mutant_ids()->Array[String]:
	var out:Array[String]=[]
	for id in MUTANTS:out.append(str(id))
	return out
