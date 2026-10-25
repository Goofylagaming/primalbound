extends Node

var checks:=0
var failures:Array[String]=[]

func check(ok:bool,message:String)->void:
	checks+=1
	if not ok:failures.append(message);push_error("FAIL: "+message)

func _ready()->void:
	check(M34AudioCatalog.FAMILIES.size()==8,"eight authored biome and settlement ambience families are registered")
	check(M34AudioCatalog.ambience_for_region(1,0,false)=="settlement","Mosswatch hub uses settlement ambience")
	check(M34AudioCatalog.ambience_for_region(1,0,true)=="forest","Mosswatch dungeon returns to biome ambience")
	check(M34AudioCatalog.ambience_for_region(1,2,false)=="wetland","marsh regions use wetland ambience")
	check(M34AudioCatalog.ambience_for_region(1,1,false)=="volcanic","lava regions use volcanic ambience")
	check(M34AudioCatalog.ambience_for_region(1,3,false)=="ice_crystal","ice regions use the ice and crystal ambience family")
	check(M34AudioCatalog.ambience_for_region(1,10,false)=="ruins_bones","bones regions use the ruins ambience family")
	check(M34AudioCatalog.ambience_for_region(1,14,false)=="rift","rift regions use rift ambience")
	check(M24Music.AMBIENCE_TRACKS.size()==M34AudioCatalog.FAMILIES.size(),"every ambience family has a dedicated generated loop")
	for path in M24Music.AMBIENCE_TRACKS.values():
		var stream:=load(str(path)) as AudioStreamWAV
		check(stream!=null and stream.data.size()>0 and stream.mix_rate>0,"ambience loop imports as playable audio: "+str(path))
	var audio:=FeedbackAudio.new()
	for cue in ["hatch","expedition_return","prime_awaken","guardian_telegraph","mutant_phase","mutant_special"]:
		check(audio.synthesize(cue) is AudioStreamWAV,"event cue %s has a synthesized offline sound"%cue)
	check(audio.synthesize("click").data.size()>0,"interface feedback has an offline sound")
	audio.free()
	M24Music.set_context("sanctuary");M24Music.set_ambience("settlement")
	var music_switches:=M24Music.switch_count;var ambience_switches:=M24Music.ambience_switch_count
	M24Music.set_context("sanctuary");M24Music.set_ambience("settlement")
	check(M24Music.switch_count==music_switches and M24Music.ambience_switch_count==ambience_switches,"re-entering existing music and ambience contexts does not restart their crossfades")
	check(AudioServer.get_bus_index("Music")>=0 and AudioServer.get_bus_index("Ambience")>=0 and AudioServer.get_bus_index("Effects")>=0 and AudioServer.get_bus_index("UI")>=0,"audio has independent Master, Music, Ambience, Effects and UI buses")
	M24Music.set_effects_volume(67);M24Music.set_effects_muted(false)
	check(M24Music.sfx_volume==67 and not M24Music.sfx_muted,"M24 SFX API remains compatible with the M34 Effects category")
	print("[Primalbound World] M34 CORE PASS: %d checks / ambience mapping, generated loops, audio buses, legacy category API and cue coverage"%checks if failures.is_empty() else "FAIL: M34 core / %d failures"%failures.size())
	get_tree().quit(1 if not failures.is_empty() else 0)
