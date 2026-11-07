# Hollow Valley Medieval v0.5 — Modular Art Overhaul

This milestone moves the game visually away from Primalbound World while retaining the verified Godot animation, movement, combat, save and kingdom systems underneath.

## Character visual architecture

The imported Primalbound human model is no longer the visible medieval character.

It is retained invisibly as an animation skeleton only.

New Hollow Valley Medieval geometry is attached to the animated bones:
- low-poly head / face
- padded torso and faction tabard
- leather belt
- cloth arms and legs
- plated forearms
- leather boots
- faction cream trim

## Hollow Vale visual identity

Primary colours:
- slate / heraldic blue
- warm cream
- steel
- brown leather
- muted gold trim

## Ashcombe visual identity

Primary colours:
- burgundy / dark red
- warm cream
- darker steel
- brown leather
- muted gold trim

## Unit silhouettes

Infantry:
- kettle helm
- arming sword
- heater shield

Archers:
- hood / cowl
- low-poly bow
- quiver

Cavalry:
- great helm
- lance
- round cavalry shield
- faction caparison and saddle

Lords:
- great helm
- plume
- cloak / mantle
- longsword
- heater shield

## Horses

The previous block-built horse presentation is replaced by a dedicated low-poly horse visual:
- faceted body / neck / head
- proper muzzle
- separate legs and hooves
- mane and tail
- saddle
- bridle
- breast strap
- faction caparison
- optional cavalry armour / chamfron

## Scope

The visual overhaul applies to:
- player lord
- player warhorse
- Hollow Vale infantry
- Hollow Vale archers
- Hollow Vale cavalry
- Lord Ashcombe
- Ashcombe guards
- Ashcombe warbands
- ordinary medieval human enemies / raiders

The underlying animation rig remains hidden so the project keeps the existing animation clips and gameplay reliability.
