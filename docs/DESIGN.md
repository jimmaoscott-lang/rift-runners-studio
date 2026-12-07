# Rift Runners: Game Design and World Roadmap

This document holds the core game design, pedagogical rules, economy numbers, tower roster, and multi-world roadmap for Rift Runners. Update this file whenever gameplay numbers, unlocked content, or planned levels change.

## 1. Core Pillars and Pedagogical Guardrails

- **Target Audience**: High school struggling readers who deserve a mature dark-fantasy tower-defense game with respectful tone and real strategy.
- **Reading Powers Defense**: Decoding real words and nonsense runes in the Rune Forge generates crystals to place and upgrade defenders while enemy waves advance.
- **Zero Reading Timers**: Students never face a ticking clock on an individual word card. They decode at their own pace while managing battlefield waves.
- **Zero Negative Feedback**: Missed reads never deduct crystals, damage the Anchor, or trigger harsh failure buzzers. Calm retry cues and guided sound help keep students moving forward.
- **Sticky Rift Locks**: Each level displays target phonics locks in the bottom-left bar. Once sealed, a lock stays sealed for that run and never regresses unless manually cleared. While open locks remain, 75% of Rune Forge draws focus on the remaining open locks.
- **Emergent Bilingual and Accessibility Support**: Includes optional Spanish translations, cognate hints, human audio pronunciation (preferring `Leda` for all new word banks and narration), pure phoneme Sound Rule cards, selectable mentor voices, and high-contrast readable typography.
- **Adaptive Quick Voice Check (Shipped)**: Keeps Speak Mode completely frictionless for students who pass words cleanly. Only after 3 consecutive spoken misses on the same phonics pattern does the game pause waves and offer a quick single-sound check with plain-English coaching, optional per-sound Mic Grace for accents or noisy Chromebooks, and one-tap switching to Listen & Pick. Also available on demand from Settings.

## 2. Difficulty Tiers (`DIFFICULTIES` in `src/data/level1.ts`)

| Tier | Enemy HP Mult | Enemy Speed Mult | Notes |
| :--- | :---: | :---: | :--- |
| Easy | `0.76` | `0.92` | About 30% lighter waves so students can focus on decoding |
| Normal | `0.84` | `0.95` | About 20% lighter than Expert; balanced steady runs |
| Hard | `0.92` | `0.98` | About 10% lighter than Expert; rewards smart upgrades |
| Expert | `1.00` | `1.00` | Full original wave strength for veteran Rift Runners |

## 3. Rune Forge Economy (`FORGE_CONFIG` in `src/data/level1.ts`)

- **Real word reward**: `12` crystals
- **Nonsense rune reward**: `25` crystals
- **Speak Mode bonus**: `18` crystals
- **Guided help share**: `0.3` (30% crystal payout when audio help is used)
- **Word cards displayed**: `3` simultaneous options
- **Mega Charge**: Triggers at `8` streak pips (`megaPips: 8`), granting `115` crystals plus a `25`-damage battlefield blast (`megaBlast: 25`)
- **Rift Lock Seal Bonus**: Sealing any Rift Lock immediately awards `+100` bonus crystals (`lockBonus: 100`) with a gold-and-cyan crystal burst at the Anchor, a chime, and a floating bonus badge above the Rift Locks bar
- **Fast-guess guard**: `1500ms` threshold, cooldown `5s` first / `10s` later
- **Wave Pacing Cap (`waveEvery <= 15`) & 5-to-7 Wave Siege Arc**: Campaign levels trigger a fresh wave every `8` words (`w1-l1` through `w2-l3`) or `7` words (`w2-l4`, `w2-l5`, `w3-l1`) across `5` to `7` handcrafted escalating waves (`minWaves`: `5` on `w1-l1` to `w1-l3`, `6` on `w1-l4` to `w2-l3`, `7` on `w2-l4`, `w2-l5`, and `w3-l1`) paired with calibrated Rift Lock targets so students have time to build and upgrade full Free Placement defenses.
- **Combat Tempo Rebalance (One-Third Slower & Proportional Damage)**: All 13 enemy types march one-third slower (`~0.67x` speed, with Stone Golem melee hits scaled `~0.75x`) and all 8 defenders' base, upgrade, and Level 3 Specialty damage values are scaled down proportionally by one-third (`~0.67x`), preserving total damage per tile traveled while making battles calmer and easier to read.
- **Playtest Simulation Tools**: Keep the per-wave Playtest buttons (`Fluent`, `Steady`, `Guided`) available in the Rune Forge for fast pacing and crystal balance testing.

## 4. Defenders and Hero Powers

### Active Defenders (`src/data/level1.ts`)

1. **Archer Tower** (`Sharpshooter Tower` / `Volley Tower`)
2. **Spike Pit** (`Blade Pit` / `Tar Pit`)
3. **Stone Golem** (`Mountain Golem` / `Quake Golem`)
4. **Frost Totem** (`Glacier Totem` / `Blizzard Totem`)
5. **Ember Cannon** (`Inferno Mortar` / `Cinder Repeater`, unlocked after World 1, Level 1)
6. **Tesla Spire** (`Storm Conduit` / `Overcharge Beam`, unlocked after World 1, Level 4)
7. **Rail Turret** (`Piercing Rail` / `Shatter Coil`, armor-piercing electromagnetic turret + 6-slot Side Loadout Selector, unlocked in World 2, Level 2)
8. **Gravity Snare** (`Singularity Well` / `Stasis Anchor`, vortex trail trap pulling ground and flying enemies backward, unlocked in World 2, Level 4)

### Hero Powers

- **Rally** (tower attack speed boost)
- **Meteor** (targeted area damage strike)
- **Time Freeze** (temporary global enemy freeze)

## 5. World 1: The Thornwood (Short Vowels)

Status: **Complete (Levels 1 to 5 Shipped)**

| Level | ID | Name | Phonics Focus | Enemies | Unlocks / Notes |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `w1-l1` | Thornwood Edge | Short `a`, short `i` + runes | Rift Wisps, Thornbacks | Core 4 defenders; unlocks Ember Cannon |
| 2 | `w1-l2` | Bramble Crossing | Short `o`, short `u` + runes | Rift Wisps, Thornbacks, Bramble Stalkers | Opens Hollow Bridge |
| 3 | `w1-l3` | Hollow Bridge | Short `e`, short `i` + runes | Rift Bats (flying), Thornbacks, Bramble Stalkers | Anti-air pressure; opens Sunless Ruins |
| 4 | `w1-l4` | Sunless Ruins | All 5 short vowels (`a, e, i, o, u`) + runes | Rift Splitters, Rift Bats, Bramble Stalkers | Unlocks Tesla Spire and Boss stage |
| 5 | `w1-l5` | Thornking's Heart | Boss Finale: all 5 short vowels + runes | Ironbark Brutes, Rift Splitters, The Thornking | Unlocks World 2: The Sunken Foundry |

## 6. World 2: The Sunken Foundry (Digraphs and Blends)

Status: **Complete (Levels 1 to 5 Shipped)**

| Level | ID | Name | Status | Phonics Focus | Enemies | Unlocks / Notes |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| 1 | `w2-l1` | Ashgate Outpost | **Shipped** | `sh`, `ch` digraphs + runes | Cinder Imps, Rift Bats, Bramble Stalkers | Playtested and cleared on Hard. Pure Leda `snd:sh` and `snd:ch` phoneme clips shipped; multi-voice Azure calibrated. |
| 2 | `w2-l2` | Smelter Causeway | **Shipped** | `th` (unvoiced + voiced), `wh`, `-ck` digraphs + runes | Shieldbearers (armored), Cinder Imps, Bramble Stalkers | Unlocks Rail Turret + 6-slot Side Loadout Selector. Leda audio, Spanish ELL support, and multi-voice Azure cutoffs active. |
| 3 | `w2-l3` | Ironrift Crossing | **Shipped** | Initial L-blends and R-blends (`bl`, `cl`, `fr`, `gr`) + runes | Rift Shriekers (armored flyers), Shieldbearers, Cinder Imps | Anti-air + armor challenge across all 7 defenders. Multi-voice Azure blend calibration, Leda audio, painterly cutscenes, and Spanish ELL support active. |
| 4 | `w2-l4` | Crucible Bastion | **Shipped** | Initial S-blends and final blends (`sp`, `st`, `nd`, `mp`) + runes | Forge Weavers (healers/shielders), Rift Shriekers, Shieldbearers | Unlocks Gravity Snare and The Furnace Core boss finale. Multi-voice Azure S-blend/final-blend calibration, Leda audio, painterly cutscenes, and Spanish ELL support active. |
| 5 | `w2-l5` | The Furnace Core | **Shipped** | Boss Finale: World 2 digraphs and blends (`sh`, `th`, `bl`, `st`, `mp`) + runes | The Iron Warden (Boss), Forge Weavers, Rift Shriekers, Shieldbearers | Full 8-defender World 2 toolkit finale with Iron Aegis shield slams and Cinder Imp summons. Unlocks World 3: The Silver Spires. |

## 7. World 3: The Silver Spires (Silent-E, Long Vowels, Blends and Endings)

Status: **In Progress (Levels 1 to 6 Shipped)**

| Level | ID | Name | Status | Phonics Focus | Enemies | Unlocks / Notes |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| 1 | `w3-l1` | Dawnbreak Terrace | **Shipped** | Silent-E long vowels (`a_e`, `i_e`) + VCe runes | Gale Wraiths (Wind Dash), Shieldbearers, Rift Shriekers, Forge Weavers | Uses **Free Placement** (`freePlacement: true`), now enabled across all campaign levels and Runner Basic Training. Multi-voice Azure Silent-E calibration, Leda audio, painterly cutscenes, and Spanish ELL support active. |
| 2 | `w3-l2` | Stonewatch Pass | **Shipped** | Silent-E long `o` (`o_e`), with `a_e` and `i_e` review + VCe runes | Crag Trolls, Granite Shellbacks, Gale Wraiths, Shieldbearers, Cinder Imps, Rift Shriekers, Forge Weavers, Brutes | Free Placement on the Stonewatch Pass switchback map with Acid Sprayer unlocked. Leda `o_e` word bank, pure `snd:o_e` phoneme clip, Voice Check profile, and Spanish ELL support active. |
| 3 | `w3-l3` | Skyreach Bridge | **Shipped** | Silent-E long `u` (`u_e`, both `/yoo/` and `/oo/`) and long `e` (`e_e`), with `a_e`, `i_e`, `o_e` review + VCe runes | Rime Hounds, Spire Wyverns, Crag Trolls, Granite Shellbacks, Gale Wraiths, Shieldbearers, Rift Shriekers, Forge Weavers, Brutes | Three-spire rope bridge map with Rift Crystal Launcher unlocked. Two Rift Locks (`u_e`, `e_e`); 6 review words have no lock; `rupe` and `vede` marked `noSpeak: true`. |
| 4 | `w3-l4` | Mistveil Gorge | **Shipped (Words & Clips)** | Endings `ng`, `nk`, `tch`, and double letters (`ff`, `ll`, `ss`), with end blends (`lp`, `ft`, `xt`, `sk`, `st`) and silent-e review + runes | Borrows Skyreach Bridge map and waves until its own map, defender, and creatures arrive | 62 real words (12 `ng`); four Rift Locks (`ng`, `nk`, `tch`, `floss`); 12 review words have no lock. Leda word bank, pure `snd:ng`, `snd:nk`, `snd:lp`, `snd:ft`, `snd:sk`, `snd:xt`, sound aliases, four rule clips, and Spanish ELL support active; `theng`, `tenk`, and `jonk` marked `noSpeak: true` from Azure benchmark. |
| 5 | `w3-l5` | The Silver Crown | **Shipped (Words & Clips)** | Soft `c` (`soft_c`), soft `g` (`soft_g`), three-letter blends (`blend3`), and long vowels with no silent e (`long_closed`), with start-blend review (`br`, `dr`, `gl`, `sm`, `fl` and remaining start blends inside locked words) + runes | Borrows W3-L4 (Skyreach Bridge) map and waves until its own map, Flak Cannon, Storm Hawk, and Ice Gargoyle arrive | 60 real words, 25 runes; four Rift Locks (`soft_c`, `soft_g`, `blend3`, `long_closed`); 5 start-blend review words have no lock. 199 new Leda clips, 21 new pure sounds plus aliases (`snd:sc`, `snd:ce`, `snd:ge`, `snd:dge`), four rule clips, and Spanish ELL support active; `thace` marked `noSpeak: true` from Azure benchmark. |
| 6 | `w3-l6` | Stormspire Keep | **Shipped (Words & Clips)** | Boss Finale: silent-e long vowels (`a_e`, `i_e`, `o_e`, `u_e`) with World 2 and 3 blends and digraphs + runes (no new pattern) | Borrows The Silver Crown map and waves until its own boss map, Flamethrower, boss creature, battle orders, and Rift Seal arrive | 61 real words, 23 runes; four Rift Locks (`a_e`, `i_e`, `o_e`, `u_e`). 115 new Leda word/choice/rune clips packed into `sprite.mp3`, 32 new Spanish word glosses, and 3 Spanish cutscene lines; multi-voice Azure benchmark passed 244/244 real words, 92/92 runes, and 136/136 short-vowel swaps. |

## 8. Runner Basic Training (Adaptive Skill Placement)

Status: **Shipped (`id: 'placement'`)**

- **Adaptive 8-Tier Staircase (`src/data/placement.ts`)**: Runs a live Free Placement proving-grounds defense battle while probing skills in sequence (`a/i`, `o/u`, `e/CVC`, `sh/ch`, `th/wh/-ck`, `L/R Blends`, `S & End Blends`, `Silent-E a_e/i_e`) with 4 curated words per tier (3 real words plus 1 nonsense rune from existing Leda-voiced banks).
- **Tier Mastery & Level Unlocking**: Achieving `>= 3/4` clean first-try reads passes a tier, awards `+75` bonus crystals with an Anchor burst, immediately opens the corresponding campaign level(s), and advances to the next tier. Scoring `< 3/4` settles with zero shame, opens the matched starting level, launches the Final Graduation Wave, and records a full `PlacementReport` with a copyable IEP/PLAAF teacher note.
- **Teacher Preview Toggle**: Settings includes an **Unlock All Levels** toggle (`settings.unlockAllLevels`) plus a **Reset Placement** button so teachers can jump to any stage immediately.

## 9. Approved Feature Backlog

1. **World 2, Level 1 Painterly Cutscene Refresh**: Regenerate the `w2-l1` opening, victory, and defeat cutscenes using `/src/assets/images/cutscene_opening_warden_1795457392314.jpg` as the visual anchor so they match World 1's painterly style and canonical Rift Warden/Runner cast.
2. **Optional World 1 Level 1 Word Voice Refresh**: Because Mr. Scott prefers the Leda voice used in World 2 word readings, World 1 Level 1's older recorded words can be refreshed to Leda in a future pass if desired.
3. **World 3 Expansion**: Build World 3, Level 2 (`o_e`, `u_e`) and remaining Silver Spires levels.
4. **Replace Background Music Drone (`src/lib/audio.ts`)**: S-114 raised the static chord drone an octave (147/220/294/349 Hz) and opened the lowpass filter, which made the continuous hum sound louder and buzzier on laptop speakers. Replace the static oscillator drone in `setMusic` with genuine calm and battle background music (looping ambient tracks or a gentle moving musical progression) with zero continuous hum.
