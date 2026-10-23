class_name MagicPlayer
extends RangedPlayer

func is_magic()->bool:return state is MagicState and (state as MagicState).combat_class()=="magic"

func combat_reach()->float:
 if not is_magic():return super.combat_reach()
 var d:=MagicCatalog.spell((state as MagicState).active_spell(0))
 return float(d.get("range",(state as MagicState).main_item().get("reach",11.0)))

func combat_interval()->float:
 if not is_magic():return super.combat_interval()
 return float((state as MagicState).main_item().get("interval",0.8))

func combat_hit_delay()->float:return combat_interval()*0.45 if is_magic() else super.combat_hit_delay()
func combat_animation()->String:return "magic" if is_magic() else super.combat_animation()

func can_start_attack(target:Node3D)->bool:
 if not is_magic():return super.can_start_attack(target)
 var s:=state as MagicState;var id:=s.active_spell(0);var d:=MagicCatalog.spell(id)
 if d.is_empty() or str(d.type) not in ["projectile","aoe"]:
  emit_status("Put an offensive spell in slot 1 to auto-cast.");cancel_action();return false
 if not s.can_cast(id):
  emit_status("Spell unavailable: check Aether, cooldown and campaign tier.");cancel_action();return false
 if str(d.type)=="projectile" and not clear_shot(target):
  emit_status("Spell path blocked by cover.");cancel_action();return false
 return true

func resolve_combat_hit(target:Node3D)->void:
 if not is_magic():super.resolve_combat_hit(target);return
 if is_instance_valid(adventure):adventure.cast_spell((state as MagicState).active_spell(0),target)

func _input(event:InputEvent)->void:
 if event is InputEventKey and event.pressed and not event.echo:
  var code:int=event.physical_keycode if event.physical_keycode!=0 else event.keycode
  if code in [KEY_1,KEY_2,KEY_3,KEY_4] and is_instance_valid(adventure) and adventure.has_method("cast_hotkey"):
   adventure.cast_hotkey(code-KEY_1);get_viewport().set_input_as_handled();return
 super._input(event)
