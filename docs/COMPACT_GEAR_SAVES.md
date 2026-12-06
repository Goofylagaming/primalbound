# Compact gear saves

Private draft. This changes how equipment is stored. It does not raise the armoury limit, the 250,000-byte cloud cap, or the 260,000-byte request cap.

## Encoding

Save format **36** adds persistence envelope `saveEncoding: 4`. The running game still uses plain equipment objects: `uid`, `baseId`, `level`, `obtainedAt`, and `locked` only when it was saved.

The table is fixed and append-only in `gearSaveEncoding.js`. It does not follow a reordered equipment catalog. A new gear id is added at the end.

Each packable item stores:

- A standard lowercase UUID as 16 raw bytes inside one base64url blob, about 21 bytes per item. Other ids, including `starter-weapon` and any other string up to 100 characters, stay in a side list.
- The gear id as a catalog index. Identical ids are stored once. Unknown ids are kept beside the table and restored exactly.
- Level and time once when every item shares them, otherwise as fixed-width digits. Level 10, the same timestamp, and `locked: true` therefore add no per-item digits.
- Locks as one flag when every item agrees. Absent, `true`, and `false` stay distinct.
- Equipped slots and saved loadout slots that point at a unique item id store the item's index. Every other reference stays the original string. Snapshots inside held jobs are left unchanged.

Items with extra fields, unsafe numbers, or duplicate ids that would make an index ambiguous are not packed. Those saves keep the older envelope. Packing is used only when the gear section is smaller. Format 35 and older never write this envelope, so a current client can still emit a format 35 save for tests and history.

This is lossless storage for gear fields. It is not general JSON compression and it does not shorten companion records, Bonds, or names.

## Upgrade and cloud sync

Formats 34 and 35, plain or compact, upgrade on load. Gear, locks, levels, obtain times, equipped slots, and loadout id references come back unchanged. Format 35 ascent item tuples still expand before that upgrade.

The existing device backup copies the exact previous save the first time format 36 is written. An equal copy is not duplicated. A failed copy blocks the write. Cloud format upgrades still archive the previous `pb_saves` row into `pb_save_history` immediately, including inside the six-hour window. That archive and the update are one transaction. Explicit recovery from history remains available.

Normal cloud sync accepts format 36 and rejects a downgrade with the existing newer-game-version error. A format 36 payload labelled as format 35, or a broken gear table, is rejected as invalid compact data and does not replace the current cloud save. The server still refuses anything over 250,000 bytes. The request parser still refuses bodies over 260,000 bytes.

## Older clients

A build that only understands format 35 cannot open a format 36 save. Local and cloud loads ask for an update and leave the newer save in place. Rolling back the client without a format 35 backup means that device cannot read the upgraded save. The format backup and the cloud history row from before the upgrade are the recovery copies.

## Measured dense save

The fixture is the largest legal dense save on this branch: held jobs, the full Bonds table, retirement, favourite slots, three breeding plans, and level-10 locked copies of `set-venomheart-10-relic` with UUID ids. The dungeon review token is pinned to seven base-36 characters so the total does not flicker. Cloud limit: 250,000 bytes. Headroom target: 10,240 bytes.

| Bag | Format 35 bytes | Format 36 bytes |
| ---: | ---: | ---: |
| 180 | 248,968 | 222,339 |
| 500 | 292,916 | 229,814 |
| 1,000 | 359,916 | 240,482 |
| 2,000 | 493,916 | 261,815 |

An additional stored item, once every dinosaur is already equipped, costs 134 bytes before and 21 bytes after. The largest bag that stays at or under 239,760 bytes is **966** items (239,755 bytes). One thousand items fit under the hard cap, with 9,518 bytes to spare, which is short of the 10 KB headroom. Two thousand items do not fit in this dense save.

## Manual check

1. Open an existing local save, note a locked item, its level, and who has it equipped. Reload. The format backup appears beside the save, and the item, lock, level, and equip slot match.
2. Save a loadout that uses that item, reload, and apply the loadout. The same item id is equipped.
3. Sign in and let the upgraded save upload. Download it in a second session. The same gear is present.
4. Do not point an older build at the upgraded save. It should refuse to load and leave the save unchanged.
