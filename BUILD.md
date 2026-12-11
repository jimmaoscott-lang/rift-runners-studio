# Rift Runners: Project Directions

Read this file together with `docs/DESIGN.md` and `docs/SESSION-LOG.md` before building any new level, cutscene, defender, enemy, or phonics skill. Whenever a rule, cutoff, art standard, or level milestone changes, update these files in the same turn so decisions carry cleanly from level to level.

## Mr. Scott's decisions

Settled. Do not change them unless Mr. Scott says so.

- Claude directs and tests; AI Studio builds. Claude never edits the Studio repo. (Nov 27)
- Level 1 difficulty on Hard and Expert is right. Keep those numbers. (Nov 27)
- Students may skip the Level 1 walkthrough. (Nov 27)
- A few crystals per creature kill and a small wave-clear bonus are fine. Reading stays the main income. (Nov 27)
- A miss lowering a lock's count is fine. (Nov 27)
- Sync to GitHub once per batch, after the batch's last prompt. Sync right away only when a prompt says 'Sync now' (prompts that add art or audio, or change many files). Everything in one sync stays under 150 files and 15 MB. (Mr. Scott, Dec 2; replaces 'sync after every build')
- Cutscene pause: no new cutscene images, narration or story scripts until the rest of the build is finished. All story scripts and cutscenes will be redone as static files as the last step. (Nov 27)
- Student screens show no test or setup tools; those go behind Teacher Mode. (Nov 27)
- No student data in either repo, ever. Both repos are public. (Nov 27)
- Phone layout, cross-device progress and the Unreal Engine move are on hold. (Nov 27)
- Leda is the voice for new word readings and narration. (Studio decision, kept)
- Difficulty dials are a builder-only tool behind Builder Mode. Teachers and students never see them. Good dial values get written into the game as the real numbers, then dials go back to default. Builder Mode and the dials are removed before release. (Nov 27)
- Nov 27: standard difficulty for all levels is Easy health 0.38 and speed 0.828; Normal health 0.504 and speed 0.855; Hard health 0.92 and speed 0.98; Expert health 1.0, speed 1.1 and creature count 1.1. This replaces the earlier note to keep the Level 1 Hard and Expert numbers.
- Nov 27: the 150 file and 15 MB numbers apply to each sync, not to the whole repo. See the GitHub Sync Rules in section 6.
- Nov 27: Expert grace part 1: on Expert, a word read right on the second try earns half crystals (real word 6, rune 13). Misses never cost crystals. One miss never ends a level; missing many words can, and that is intended.
- Nov 27: word list rules (Claude): tap choices are heard, so a choice never sounds like its word, never sounds like a crude or hurtful word, and never pairs short i with short e before m or n (pin and pen sound alike for many Gulf Coast students). Words on screen use only patterns taught so far. Claude checks every word list before a level ships. Use only words that already have a clip in public/assets/audio/words, or record new ones in Leda's voice.
- Nov 27 (updated Dec 1): one approved exception to the cutscene pause: the finished intro video at public/assets/video/rift-intro.mp4 plays the first time World 1 Level 1 starts (and from Watch Intro on the title screen). The cutscene pause still applies to all other cutscenes, images, narration and scripts.
- World 1 Level 1 is the tutorial: dimmed screen, one spotlighted spot, Leda voice reading the same words as the card. Runner Basic Training is out of the student path; its code stays unused. Every student starts at World 1 Level 1; the teacher can open levels up to a chosen level in Teacher Mode. (Dec 1)
- Nov 28: when a level has more than 6 unlocked defenders, the bottom quick-pick bar automatically shows the 6 most recent weapons, and the Loadout menu shows all remaining weapons ready to select and place with one click (no manual toggling on or off).
- W3-L1 balance test: per-level health scale Easy 0.58, Normal 0.54, Hard 0.49, Expert 0.43 (formula test, Nov 28).
- Words read during a wave count toward the next wave; every word still pays in full. A fast reader gets the next wave sooner instead of extra crystals per wave. (Nov 28)
- At most 2 Golems, 2 Spike Pits and 3 Rail Turrets; no trail defenders in the first quarter of the trail. (Nov 28; Rail limit Dec 4, S-79)
- World 3 Level 2 (Stonewatch Pass) teaches silent-e long o (o_e) with a_e and i_e as review locks. Its word list is Claude's and must not change without Claude. (Nov 28)
- Word clips are recorded in Leda's voice from the exact sounds in docs/word-ipa.json (jimmaoscott-lang/rift-runners). New words get their sounds from Claude first. Run npm run check:audio after any clip change; it must show 0 problem clips. (Nov 29)
- The Balance Lab robot plays like Mr. Scott: Fluent between waves, buys during waves with kill crystals, spends everything. (Nov 29)
- W3-L2 Expert as it is now is close to the ceiling for Expert. Do not make Expert harder than this; the Lab uses it as the top of the Expert scale. (Nov 29)
- Voice Check and voice fits stay on. A student could train a voice fit to accept a wrong reading; Mr. Scott judges the benefit worth that risk. (Nov 29)
- Made-up runes Azure cannot judge (baf, yit) are tap only. Rune misses never open Voice Check; voice fits come only from real-word misses. (Nov 29)
- Spoken Runes is on by default. Speech checking was balanced well enough to turn it back on. (Nov 29)
- The Balance Lab grades every level on the difficulty ramp, not against W1-L1: a little harder each level, each new world a bit easier than the last world's final level. Every Expert level stays about as hard as W3-L2 Expert (Anchor 70 to 85%). (Nov 29)
- Losing is part of the fun. The Lab reports the share of random plans that win as a stand-in for a student's first try. Targets: Easy 90 to 75%, Normal 60 to 40%, Hard 30 to 15%, Expert 10 to 2%, from World 1 to World 8. (Nov 29)
- Level balance is set from the Lab so each difficulty matches its tries-to-win target: Easy 1 to 2 tries, Normal 2 to 3, Hard 3 to 5, Expert 8 to 12, while a good plan still wins. W3-L2 Expert stays the Expert reference. (Nov 30)
- Tries to win is the main balance target. The Lab's any plan wins targets come from Mr. Scott's own games: Easy 95 to 80%, Normal 65 to 50%, Hard 50 to 36%, Expert 27 to 21%. (Nov 30)
- Speak mode fails a word when Azure clearly hears a different consonant (its first guess 85 or higher, the right sound under 60 and not a close second at 60 or higher). s and z, and ch and j, count as the same; in Spanish L1 mode b and v, and d and th, also count as the same. When Azure returns noise (every sound guessed the same) or loses part of a simple word, the student gets a free redo. (Claude, Nov 30, from Mr. Scott's mic test)
- A word voice fit never accepts the target word's own text, so it can widen the checker for a student's voice but never switch it off. Consonant swap misses do not count toward Voice Check. (Claude, Nov 30)
- Speak mode fails a short vowel word when Azure's first vowel guess is a different vowel at 95 or higher and the right vowel scores under 80 or is not in its top two, unless the vowel follows j, ch, sh or y. When the right vowel is a close second (90 or higher), it is not called a swap. (Claude, Nov 30, from Mr. Scott's second mic test)
- Rift Locks start empty every time a level is started or restarted, so the lock bonus can be earned again. (Nov 30)
- Rift Intel button beside Loadout shows a card for every creature in the level (Dec 1). Card audio follows ARSENAL.md: Read all plus tap a word in Worlds 1 and 2, tap a word only in Worlds 3 and 4, no audio from World 5 on.
- Teacher setting Read intel cards aloud, off by default, gives full card audio in every world (accommodation).
- When health alone cannot balance a level on one difficulty, Claude may set countScale (fewer, tougher creatures) for that difficulty. The game and the Balance Lab both read it. (Dec 2, S-40)
- Dec 2 balance (Claude, S-41): W1-L4 Hard 0.66 with its own Hard waves (S-47); W1-L2 Hard 0.63 with its own Hard waves (S-48); W1-L3 Expert 0.72 (S-49); W1-L5 Expert 0.56 and W2-L1 Expert 0.57 (S-50); W2-L2 Expert 0.53, W2-L3 Expert 0.56, W2-L4 Expert 0.39, W2-L5 Expert 0.39, each with an Expert list that changes only Wave 1 (S-51); W1-L5 Hard 0.48; W2-L4 Normal 0.51, W2-L5 Normal 0.56 and W3-L2 Normal 0.45, each with countScale 0.77; W3-L1 Normal 0.44. Do not change these without Claude.
- A level may give one difficulty its own wave list (wavesByDifficulty). It uses only creatures already in the level's main waves, so Intel cards stay right. Claude designs these lists from the Balance Lab. (Claude, Dec 2, S-46)
- W1-L4 Hard has its own wave list: a light opening so a student without an early Mega Forge can hold, and a Rift Splitter rush at the end of the Final Wave that a planned defense handles. Do not change it without Claude. (Claude, Dec 2, S-47)
- W1-L2 Hard has its own wave list: lighter Waves 1 to 3, heavier Waves 4 to 6, and a Bramble Stalker rush closing Waves 5 and 6. Do not change it without Claude. (Claude, Dec 2, S-48)
- World 2 Expert lists (W2-L2 to W2-L5) are the main waves with a lighter Wave 1, so Cinder Imps do not leak before any plan can build. If a main wave changes, Expert follows it except Wave 1. Do not change without Claude. (Claude, Dec 2, S-51)
- The Balance Lab plays each random plan once on its own word roll and counts only that result for random plans win, so one lucky or unlucky roll cannot swing it. Ranking, the best plan, the good plan and Anchor stay on the shared roll. (Claude, Dec 2, S-52)
- Dec 2 retune (Claude, S-53, from the Lab after S-52): W1-L2 Normal 0.87; W1-L3 Normal 0.81 and Hard 0.59; W1-L5 Normal 0.74; W2-L1 Hard 0.45; W2-L2 Hard 0.39; W2-L3 Normal 0.57; W2-L5 Hard 0.33. These replace the older numbers for those cells. Do not change them without Claude.
- Victory finish (Mr. Scott, Nov 30; Claude, S-55): after the last creature falls the battle holds 1.5 seconds, then shows stars, then fades into the victory cutscene when the student continues. No countdown.
- Every level has its own map; no reused maps (Mr. Scott, Dec 2). Stonewatch Pass (W3-L2) map: switchbacks down the pass, two hairpins, a gorge and a bridge (S-56). EXPERT_CEILING keeps the old Stonewatch Pass numbers (100% win, 78% Anchor) as the Expert reference.
- Acid Sprayer (S-57): World 3 Level 2's new defender. Acid damage ignores armor, never hits fliers, strips armor (armorShredTimer) and sets corrodeTimer. Starting numbers; Claude tunes them. One new defender and two new creatures in every new level (Mr. Scott, Dec 2).
- Crag Troll (regen 6% a second, stopped by fire or acid for 2 seconds after a hit) and Granite Shellback (armor 0.6, resists fire, shock and gravity) are Stonewatch Pass's new creatures (S-58). Starting numbers; Claude tunes them and places them in waves (S-59).
- Stonewatch Pass (W3-L2) has its own waves (S-59): a Crag Troll scouts alone in Wave 1, a Granite Shellback in Wave 2, and Wave 7 closes with a Crag Troll rush. Balance easy 0.20, normal 0.44, hard 0.28, expert 0.30 (Claude, Dec 2). The new Expert lands in the EXPERT_CEILING range. Do not change them without Claude.
- Silent e long u has two sounds, /yoo/ (cube) and /oo/ (rule); each u_e word that says /oo/ sets vowelSound 'u_e_oo' so its tiles, blend and rule card play /oo/. Silent e long e (e_e) is checked like the other silent e vowels. (Claude, Dec 3, S-64)
- World 3 Level 3 (Skyreach Bridge) teaches silent-e long u (u_e, both /yoo/ and /oo/) and long e (e_e) as its two locks, with a_e, i_e and o_e review words that have no lock. Its word list is Claude's and must not change without Claude. It borrows the Stonewatch Pass map until its own map is built. (Dec 3)
- The title page shows which difficulties each level has been won on (E N H EX badges, won/not yet on the difficulty buttons). Wins from before Dec 3 count as Easy wins. A painted world map may replace the level cards later; it would read the same save data. (Mr. Scott, Dec 3, S-67)
- Skyreach Bridge (W3-L3) map: three spires above the clouds joined by two rope bridges; the road loops around the center spire; bridges are trail only (S-69).
- Fire Foam Tower (S-70): Mr. Scott's tower idea, World 3 Level 3's new defender. Sticky foam slows ground creatures and lasts 2.5 to 3.5 seconds after a hit; Wildfire Foam burns and stops Regen; Mega Splatter coats up to 12. Starting numbers; Claude tunes them.
- Rime Hound (fast packs, frostproof: Frost Totem, Glacier freeze and Time Freeze do not slow it; foam, spikes and gravity still do) and Spire Wyvern (flier, armor 0.3) are Skyreach Bridge's new creatures (S-71). Starting numbers; Claude tunes them and places them in waves (S-72).
- The Lab robot's fast-pack answer (Fire Foam, Golem, Tesla) applies only to fast frostproof creatures, so World 1 to World 3 Level 2 Lab numbers match their tuning (S-72).
- Skyreach Bridge (W3-L3) has its own waves (S-73): Rime Hound scout in Wave 1, Spire Wyvern scout in Wave 2, hound packs from Wave 2, a Rime Hound rush closes Wave 7; no Cinder Imps or Splitters. Balance easy 0.34, normal 0.49, hard 0.31, expert 0.35 (Claude, Lab robot, 8 rolls). Do not change without Claude.
- Fire Foam look (S-74): foam coats the creature (cream skin over the sprite, goo cap, drips, puddle) and leaves splats on the ground. Look only; numbers unchanged.
- Teacher Mode playtest row (S-77, Mr. Scott, Dec 3): three one-word buttons, 1st try, 2nd try and 2 misses, run through the real word code. They replace Wave 3s, Fluent, Steady and Guided.
- Fire Foam Tower is now the Rift Crystal Launcher (Mr. Scott, Dec 3, S-78): same code name 'foam' and the same numbers; crystals grow on ground creatures and weigh them down; Ember Crystals burn 2 seconds after the crystals grow; Crystal Bloom covers a crowd. S-74 and S-75 are replaced.
- Rail Turret field limit 3 (Mr. Scott, Dec 4, S-79): replaces the S-76 Rail trial, which is cancelled. Game and Balance Lab share DEFENDER_FIELD_LIMITS. Level health is not changed here; Claude retunes every level once after the Lab robot is fixed.
- Any prompt that changes how the Lab robot plans, buys, places or measures raises LAB_ROBOT_VERSION. Numbers from different robot versions are never compared.
- Lab robot fix plan step 2 (Dec 4, S-80 and S-81): new Lab measures are report lines only until Claude's one retune pass (step 7).
- Lab random plans win carries an error bar; the Lab adds seeds (up to 8) when a band edge is inside it (S-81).
- Balance Lab test plans (S-82) and tower checks 17 to 21 with tower alarms (S-83) are report only. They change no level number until Claude's one retune pass.
- Dec 4: the robot's scripted Rail openings are no longer counted as random plans. They stay in the search as starting plans and print as their own Rail openings row (S-84).
- Dec 4: the Lab robot works out counters from the tower and creature numbers with the sim's own armor and resist math. No hand lists and no Rail or Acid bonus (S-85).
- Dec 4: the Lab robot builds its kill zone first in 9 of 10 plans and keeps 3 reserve towers it builds once every tower is maxed, so it spends everything (S-86).
- Dec 4: the Lab robot's search also starts from the test plans and tries other specialties and targeting. The Lab shows the best plan without Rails on Rail levels (S-87). New robot measures stay report only until Claude's retune pass.
- Dec 4: each creature's health varies at random by up to 8% either way when it spawns, in the game and the Lab. Bosses and creatures born from a split get no roll (robot fix plan step 6, S-88).
- World 1 and 2 Expert stay where they play now (Mr. Scott's playtest, Dec 4). World 3 Expert gets harder: Stonewatch Pass Expert 0.31, Skyreach Bridge Expert 0.38 (S-89). Dawnbreak Terrace Expert stays 0.40 until Mr. Scott plays it again. The robot fix plan step 8 (Rail question) waits until after this playtest.
- Power Plan Lab (Claude, Dec 5): Rail damage takes the physical resist under Power Plan rules; Hard rule 3 is judged against a control run without Archer, on 8 seeds.
- sim.ts getDefenderStats returns the data's own stats object (read only, S-108). Creatures carry cfg from spawnCreature.
- sim.ts range checks use within() and withinStrict() (S-109). They must keep the Math.hypot fallback.
- Lab speed S-108 to S-110 are in sim.ts. Any later sim.ts change must keep them.
- Power Plan seeds are worked out by computePowerPlanSeedPart and combined in seed order (S-111). Any change to the robot search or the replays goes in computePowerPlanSeedPart.
- Power Plan runs one worker per core (S-112). Seed parts are combined in seed order. Never combine in finish order. The code came from studio-code/S-112 in jimmaoscott-lang/rift-runners.
- Lab runs hold a Web Lock and a screen wake lock (S-113, src/balance/keepAwake.ts). A failed Power Plan save shows a red message. The code came from studio-code/S-113 in jimmaoscott-lang/rift-runners.
- Reading extras (S-124): src/balance/readingExtras.ts. Battle orders 1.5 word reads (from W3-L5), scout reports 2 to 3 word reads plus a 1-word question (from W5-L2). Cards (orders and scout reports together) a level: 3 in World 3, 4 in World 4, 5 in World 5, every gap from Wave 2 in Worlds 6 to 8 (Mr. Scott, Dec 6); at most one a gap, none before Wave 1, spread evenly with the early gaps free first, a fixed count a level; once scout reports start the cards take turns, scout report first. Rift Seal 5 to 10 word reads (boss levels, before the last wave, same pay at every Teacher length). Crystals only: no battle effect, no streak, no locks, no hero charge. Paid after the gap's words in sim.ts runPreWaveReading.
- Fix round 3 (S-127, December 7, 2026): Tune to ramp uses the 8 alarm seeds and stops within 2.5 points. Ion Beam breaks phase for 3 seconds (Power Plan rules only). Jet Trooper speed 2.0. New starting health for Hard and Expert, W4-L1 to W8-L5, in plannedLevels.ts. Saved Power Plan results use the _fr3 keys; old _s100 results are not read.
- The endings ng, nk, tch, ff, ll, ss and the end blends lp, ft, xt, sk, st are taught in World 3 Level 4 (Mistveil Gorge). A word with a doubled ending sets vowelSound to ff, ll or ss so its rule card and tile play the single sound. Keys sk_end and st_end mean the end blends; sk and st mean the start blends. (Claude, Dec 6, S-101)
- World 3 Level 4 (Mistveil Gorge) teaches the endings ng, nk, tch and double letters (ff, ll, ss) as its four locks, with the end blends lp, ft, xt, sk, st and six silent e words as review with no lock. Its word list is Claude's and must not change without Claude. It borrows the Skyreach Bridge map and waves until its own are built. (Dec 6)
- length was dropped from World 3 Level 4 (Claude, Dec 6, S-105): Azure accepts lenth for it, and many students say it that way. Mistveil Gorge has 62 real words; the -ng lock has 12.
- Soft c, soft g, three-letter blends and long vowels with no silent e are taught in World 3 Level 5 (The Silver Crown). A soft c word sets vowelSound to s and a soft g word sets it to j; a long vowel with no e sets it to i_e or o_e. The other start blends (br cr dr tr pr gl pl sl sm sn sw sk sc fl tw) are taught there with no lock. (Claude, Dec 6, S-106)
- The Silver Crown (W3-L5) locks soft c, soft g, three-letter blends and long vowels with no silent e. It borrows the W3-L4 map for now. Battle orders wait for the Lab rule. (Claude, Dec 6, S-107)
- The Sound Rule card for soft c, soft g and long vowels with no silent e looks up its rule by the word's pattern, not its vowelSound. (Claude, Dec 6, S-115)
- The Level Report's Next, Map and Play again buttons stay pinned at the bottom of the screen so they are always visible (S-123).
- The Forge hint for silent e words says 'silent e', never a_e or u_e. The s tile before a final silent e plays z in use, fuse, these, chose, rise and rose (VOICED_S_E_WORDS in audio.ts; add a word there when a new silent e word has a z sound spelled s). The title screen shows Boss only for the ids in BOSS_LEVEL_IDS. (Claude, Dec 6, S-119)
- World 3 Level 6 (Stormspire Keep), the World 3 boss level, locks a_e, i_e, o_e and u_e with 61 real words and 23 runes. Its word list is Claude's and must not change without Claude. It borrows the Silver Crown map and waves until its own are built. The Flamethrower, a boss creature, battle orders and the Rift Seal come later. Mr. Scott confirmed the name (Dec 6). (Claude, Dec 6, S-120)
- Stage 1 (school IT approval): 'Tap only mode (no microphone)' is a teacher-locked setting, OFF by default; a teacher turns it on for Stage 1 school approval or if IT asks for no microphone. It is saved on the device. When on, the game shows no speak or mic button, never starts the microphone or Chrome's speech engine, and makes no call to the speech worker (including /health) or Azure. Only jimmaoscott-lang.github.io, fonts.googleapis.com and fonts.gstatic.com are contacted. With it off, the mic works as before, including the one /health call on load. Tutorial step 6 has no narration while it is on, until a Leda clip is recorded. (Mr. Scott and Claude, Dec 6, S-121)
- Teacher code: teachers change it in Settings, Teacher Tools, with the current code plus the new code typed twice. It is stored only on the device, never sent or shown again. There is no in-game reset; a forgotten code is recovered by clearing the site's data in Chrome, which also erases that device's progress and restores the starting code rift2026. The Builder code works only while the starting teacher code is in place. The lock keeps students out of teacher tools in normal play and is not a security control. (Mr. Scott and Claude, Dec 6, S-122)
- Battle orders, scout reports and the Rift Seal pay crystals counted as a fixed number of word reads; the Seal pays the same at every Teacher length. Reading cards start at 3 a level in World 3 and ramp up through the worlds (Mr. Scott and Claude, Dec 6, S-124).
- Speak mode (Claude, Dec 6, from Mr. Scott's mic test, S-125): the first consonant of a word counts as a wrong sound only under 45, because the mic often clips the start; ch, sh and tch pass when Azure's own first guess is the right sound at 90 or more and the sound scored 40 or more; a word with x misses when its k scores under 70 and Azure did not guess k or g. The runes veng and freng are tap only, like theng (Azure hears ng after short e as n).
- Tap check (Claude, Dec 7, S-128): with the Spanish voice fit on, a word that passed only because of the fit on the sound the level teaches (sh, ch, tch or th lock), or that missed only on short a/o or short i/e (never before m or n), gets two sound choices: the word and the swap word, if it is on TAP_CHECK_PARTNERS in src/lib/tapCheck.ts; otherwise the word's own three choices. A right tap counts as that try read aloud; a wrong tap is a normal miss. Only Claude adds to TAP_CHECK_PARTNERS. Azure only. Code from studio-code/S-128.
- Spanish help (Mr. Scott and Claude, Dec 7, S-129): the student controls the Spanish supports. Every student sees one question once per device at first launch ('Want Spanish help? You can change this any time.'). Yes turns on all five switches; No and closing change nothing. Each switch stays separate. No student screen says ELL or L1; the preset is called Spanish help / Ayuda en español. Teacher-facing text says emergent bilingual. Logic in src/lib/languageQuestion.ts, from studio-code/S-129.
- Teacher note (Claude, Dec 7, S-130): the results support box and the Settings progress snapshot show only in Teacher Mode; students see only a Teacher note button that opens Settings. Teacher-facing support names: Spanish voice fit, Slow Blend, Spanish word meanings, Spanish sound tips, Spanish captions, under 'Spanish help on (emergent bilingual supports)'. The note counts sound checks (asked, right), Spanish voice fit words (only when the fit changed a miss to a pass) and personal voice fit words, and ends with the caution line. Code from studio-code/S-130.
- Forge score readout (Claude, Dec 7, S-131): the speech score line under the Forge feedback shows only in Teacher Mode. Students never see Azure numbers.
- Mistveil Gorge (W3-L4) map: a deep gorge with a waterfall pool at the top left; the road leaves a cave in the right cliff and winds in an S along the gorge floor to the Anchor at the bottom right. Mist only at the cliff edges; Mist Stalkers are hidden everywhere unless a Sentinel Lens ring covers them (S-135).
- Camo (Claude, Dec 7, S-134): a camo creature can be targeted only inside a Sentinel Lens ring (the Lens's current range). Splash, trail defenders, Frost, acid, foam and hero powers still reach it; Tesla chains do not jump to it; a Rail must aim at a visible creature but its beam still hurts hidden ones it passes.
- Lab camo (Claude, Dec 7, S-136): the Lab uses the same camo rule as the game. Levels with no camo creatures give the same results as before.
- Mistveil Gorge waves (Claude, Dec 7, S-137): its own seven waves; balance Easy 0.32, Normal 0.44, Hard 0.33, Expert 0.355. W3-L5 and W3-L6 keep W3-L3's waves and balance until they get their own.
- Drawing speed (Claude, Dec 7, S-138): never set ctx.filter on a per-creature or per-frame draw; tint a sprite once and cache it.
- Kill crystal cap (Mr. Scott, Dec 8): kills pay at most 40 crystals a wave in Worlds 1 to 3, then 46, 53, 61, 70 and 80 in Worlds 4 to 8 (waveKillCapForWorld in sim.ts). When the cap is reached, kills pay nothing more until the next wave. Reading has no cap.
- Rail damage (Mr. Scott, Dec 8): Rail hits 15% less hard (x0.85 on every damage number). Range and speed unchanged.
- One retune (Mr. Scott, Dec 8): the Rail cut and the kill cap shipped together with a single health retune of Worlds 1 to 3. Do not change level balance numbers without Claude.
- Kill gauge (Mr. Scott, Dec 8): a speedometer gauge on the left of the battle screen shows kill crystals this wave against the cap; full shows 'Read to earn more!'. A one-time tip (seenKillCapTip) explains it the first time it fills.
- Power Plan stand-in levels (Claude, Dec 9, S-141): every planned level offers every tower unlocked before it, including the Sentinel Lens from World 4 on. Starting health and wave fixes come from Claude's Lab runs; do not change them without Claude.
- Long-range damage (fix D; Mr. Scott Dec 5, in the game Dec 9, S-142): a tower that reaches farther than 8.6 hits softer to match its extra time in reach. The numbers live in DEFENDERS; the Power Plan uses them as they are. Piercing Rail hits up to 3 creatures in a line. Do not change them without Claude.
- Power Plan locked (Dec 9). Mr. Scott: Piercing Rail stays open from W2-L2; each new tower's first upgrade path (specialty A) opens at Level 1 of the next world and shows 'Opens in World N' until then (Storm Flak and Firestorm open at W4-L1); no breather waves. Claude: W4-L1's first two waves use one rift opening each, then both. Numbers for every new level come from the Balance Lab's planned data, copied by Claude's prompt for that level. Nothing here is built until a prompt names it.
- One retune (Claude, Dec 9, S-142): World 1 to 3 health set once after fix D so each level plays about as hard as before. Do not change level balance numbers without Claude.
- The Silver Crown (W3-L5) map (Claude, Dec 9, S-143): a summit fortress; the road enters a broken gate on the left and climbs three terraces in a switchback to the Anchor at the bottom right, with open grass between the terraces. Coverage score target 0.9 to 1.1 (sketch scored 0.95). Stormspire Keep keeps Mistveil Gorge's road and now shows Mistveil's picture until its own map.
- Power Plan step 5 health stays (Mr. Scott, Dec 9 Expert play after S-142): W1-L5 about right, W2-L4 a little easy but acceptable, W3-L4 feels good.
- Flak Cannon (Claude, Dec 10, S-144): numbers from the Lab's planned data. Air only: it aims at fliers and its splash hurts fliers only. Seeker Flak hits one flier. Do not change without Claude.
- Reward lock (Mr. Scott, Dec 9; built in S-144): a level's lockedSpecs shows a specialty with 'Opens in World N' and it cannot be bought. Storm Flak opens at W4-L1.
- Battle orders (Mr. Scott Dec 9; Claude's design Dec 10, S-146): from W3-L5, 3 a battle in World 3 between waves (rules and pay in src/data/battleOrders.ts, matching the Balance Lab). The student reads the order, then taps the missing word. Crystals only: never changes the battle, the Forge word count, locks, the Mega Forge streak or hero powers. No timer. Orders, keys and choices are Claude's; do not change them without Claude.
- The Silver Crown waves and health (Claude, S-145): fliers are about half of the creature health; health set on the robot to play a little under Mistveil Gorge. Do not change W3-L5 waves or balance without Claude. Stormspire Keep pins its own waves until its level brief.
- Mic end-of-speech line (Claude, S-147): learned from room noise between words, never below 0.013 or above 0.04. Do not change the speech timing numbers without Claude.
- Crystal limit (Mr. Scott, Dec 10; S-148): at 1,000 crystals or more the whole Rune Forge closes, mic and tap, and reopens below 1,000, with the message 'Crystals full! Build or upgrade to earn more.' Rewards pay in full (no clamping). Nothing left to buy: the Forge stays open and words pay 0. Same paused or not. Known and accepted for now: a paused student can read to 1,000, spend and repeat. Rules in src/lib/crystalLimit.ts; do not change them without Claude.
- Stormspire Keep (W3-L6) map (Claude, Dec 10, S-151): a ruined keep; the rift opens in a breach in the north-east wall; the road runs west along the battlements and drops through the keep in two switchbacks to the Anchor in the inner courtyard. Coverage score target 0.9 to 1.1 (sketch scored 0.94).
- Frostfang Wyrm (Mr. Scott, Dec 10): it comes once, in the Final Wave after the Rift Seal. Frost Breath stays: it freezes the closest tower for 2.5 seconds every 9 seconds and the Wyrm swoops to the ground for 3 seconds. All its numbers are in FROSTFANG_RULES in src/data/level1.ts; do not change them without Claude.
- Rift Seal (Mr. Scott, Dec 6 and Dec 10; S-153): boss levels have a Seal passage read before the Final Wave. No timer on screen. Students see their reading speed; the first read aloud is the baseline and each later read shows beside it. Speeds stay on the device. Tap only is a full path. Seal length (short, normal, long) is a Teacher setting. Rules in src/data/riftSeal.ts and src/lib/sealReading.ts; do not change them without Claude.
- Stormspire Keep health (Claude, Dec 10, Test 80): final at Easy 0.156, Normal 0.30, Hard 0.247, Expert 0.22, set on the traced road. The Frostfang Wyrm's rules stay as built (it lands for good under 3/4 health).
- Frostfang Wyrm look (Mr. Scott, Dec 10): the first sprite looked like a seahorse and the health bar said THORNKING. S-157: a heavy four-legged ice dragon sprite, drawn 144 tall (Iron Warden 136, Thornking 124), and boss titles come from each boss's own name. Looks only; the Balance Lab does not read them.
- World 4 Level 1 Saltglass Shore teaches ee, ea, ai and ay. Each team word sets vowelSound to e_e or a_e. (Claude, Dec 10, S-159)
- W4-L1 (Mr. Scott, Dec 10): the new creature keeps the name Reef Crab; the Harpoon Gun pins a flier for 1.5 seconds and aims at fliers first; when the second rift first opens, the line 'A second rift is open!' plays in a recorded human-sounding voice, never the computer voice.
- Two rift openings (S-161): extraPathsUv and extraRiftsUv on a level; a wave group's path is 0, 1 or 'both' (alternating). Creatures keep their road; placement uses the nearest road. The second rift's warning plays only as a recorded clip (hud.riftOpen). (Claude, Dec 10)
- Saltglass Shore map (S-162): two roads traced on the painting; they share every point from the join to the lighthouse.
- Harpoon Gun (S-163): fliers first; a hit pins a flier (never a boss) for 1.5 seconds, again only 4 seconds after the pin starts; 1.6 times damage on fliers; Chain Harpoon opens in World 5. World 4 rules (World 4 and later): reading pay and lock bonus x1.15, Overcharge Beam pierces armor, Storm Flak and Firestorm open. Firestorm has no burn (the Lab never modeled one); its card says 'A wider blast of fire that hits harder.' (Claude, Dec 10)
- Saltglass Shore health (S-165, final on the traced roads): Easy 0.11, Normal 0.245, Hard 0.285, Expert 0.265. Do not change without Claude.
- World 4 Level 2 The Mirror Shoals teaches igh, oa, ow and ou. Each team word sets vowelSound to i_e, o_e or ow_cow; ow words use o_e (show, low, grow, slow, throw, snow, bowl, own) or ow_cow (how, now, down, town, brown, crown, crowd). No ow runes. (Claude, Dec 11, S-166)
- W4-L2 (Mr. Scott, Dec 11): the Laser never aims at a Mirror Crab, and the Mirror Crab's intel card says why; towers can be built on the island in the Mirror Pool; both rifts open from Wave 1.
- The Mirror Shoals map (S-168): two roads traced on the painting; they share every point at the top of the Mirror Pool and from the bottom of the pool to the tide tower; the island and the pool are buildable.
- Laser Turret (S-169): beam on one creature, +40% damage each hit on the same creature, up to 7 steps; Focus Laser +65%; Twin Laser opens in World 5. A laser never aims at a creature it cannot hurt (laserCannotHurt: laser resist 1, the Mirror Crab), in the game and the Balance Lab. Mirror Crab: armor 0.35, lasers do nothing. Deep Lurker: 1,100 health, slow resist 0.4, gravity resist 0.8. (Claude and Mr. Scott, Dec 11)
- The Mirror Shoals waves and health (S-170): draft numbers, Easy 0.25, Normal 0.33, Hard 0.285, Expert 0.30, start 580; Claude sets final health on the traced roads. Do not change without Claude.

## 1. Mandatory Pre-Build and Post-Build Workflow

Build prompts come from docs/STUDIO-PROMPTS.md in jimmaoscott-lang/rift-runners. Run a prompt only when Mr. Scott names it, and check that repo's AI-STUDIO.md for new decisions before each task.

1. **Before building**: Read `BUILD.md`, `docs/DESIGN.md`, and the latest entries in `docs/SESSION-LOG.md`.
2. **During building**: Follow every art, gameplay, speech, audio, and writing lock in this file.
3. **Before calling a level complete**:
   - Run the multi-voice Azure speech benchmark (Section 4) for every new phonics sound.
   - Extract and verify zero-schwa pure human phoneme clips (Section 5).
   - Run `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`).
4. **After building**: Record shipped work, visual or scoring adjustments, and next steps in `docs/SESSION-LOG.md`, and update `docs/DESIGN.md` and `README.md` status.
5. **After every build**: if the prompt says Sync now, or it is the last prompt of the batch, remind Mr. Scott to sync.

## 2. Art Direction Lock

Rift Runners uses two intentional visual styles. Keep cutscenes and battlefield assets strictly separated.

### A. Story Cutscenes (Paused Until Final Static Pass)

**Cutscene pause**: do not create or regenerate any cutscene images, narration or scripts until Mr. Scott says the rest of the build is finished. Cutscenes will be redone as static files as the last step.

Reference art lock for that final cutscene pass (anchored by `/src/assets/images/cutscene_opening_warden_1795457392314.jpg`):

- **Style**: Semi-realistic dark-fantasy painterly digital illustration with smooth atmospheric brushwork, cinematic lighting, and rich depth.
- **Hard Ban**: Zero thick black comic-book ink outlines, zero cel-shading, zero cartoon proportions.
- **Mandatory Image Reference**: When the final static cutscene pass begins, every cutscene generation call MUST pass `/src/assets/images/cutscene_opening_warden_1795457392314.jpg` in `ImagePaths` so character faces, clothing, and brushwork remain locked.
- **Canonical Cast and Props**:
  - **The Rift Warden**: Red-haired woman with hair pulled back, faint facial scars, steel shoulder pauldrons over a dark teal-green hooded ranger coat with crossed brown leather straps, carrying a twisted wooden staff topped with a glowing cyan crystal.
  - **The Runner (Player)**: Hooded teenager seen from behind or three-quarter back, wearing a dark backpack and a glowing cyan runic wristband on the left wrist.
  - **The Rift Anchor**: Tall carved dark stone obelisk monolith with a glowing cyan runic orb set into its center.
- **Known Drift Note**: World 2, Level 1 (`Ashgate Outpost`) cutscenes were initially generated with thick black comic outlines before this rule was written down; any refresh waits for the final static cutscene pass.

### B. Battlefield Maps (2.5D Hand-Inked Illustrated)

- **Format**: 16:9 widescreen top-down 2.5D hand-inked illustrated battlefield matching the active biome (lush dark forest for World 1, glowing volcanic iron foundry and lava channels for World 2, sunlit alpine emerald terraces for World 3).
- **Road and Free Placement (`freePlacement: true`)**: Clear winding path from Rift Spawn to the Rift Anchor. All levels across Worlds 1, 2, and 3 use open-terrain Free Placement so ranged towers can be built anywhere on valid off-road ground (respecting `riverUv` and per-level `noBuildZones`) and trail defenders snap smoothly anywhere along the path. New maps from World 3 onward should be illustrated with open buildable terrain and zero painted stone pads.
- **HUD Clearance**: Leave the bottom-left area free of key road curves or tower pads so the horizontal Rift Locks bar stays clear.
- **Letterbox Color**: Match the outer canvas letterbox in `src/App.tsx` to the active biome (`#1b3a22` for World 1, `#1c1210` for World 2, `#0e1c2b` for World 3).

### C. Battlefield Sprites (Enemies and Towers)

- **Format**: 1:1 square hand-inked sprite isolated on a pure `#FFFFFF` white background so canvas white-keying removes the backdrop cleanly.
- **Facing Direction**: Verify facing orientation against `CanvasBattleEngine.ts` (`flipX`) so enemies march facing forward along the lane.

## 3. Writing, Copy, and Classroom-Safety Rules

Follow these rules in all game text, cutscene scripts, UI labels, docs, and chat replies:

1. **Zero em dashes**: Never use the em dash character anywhere. Use commas, colons, parentheses, or separate sentences.
2. **Avoid "not X, it's Y" phrasing**: State what something is directly instead of using "not X, it's Y" contrasts.
3. **Never begin a paragraph with the word "On"**: Rephrase paragraph openings so none start with "On".
4. **Classroom-Safe Word Audit**: Review every real word and nonsense rune for unintended slang, profanity, or awkward homophones before shipping (for example, `shid`, `chem`, and `chod` were replaced with `shib`, `chep`, and `chot` in World 2 Level 1).
5. **Wave Pacing Lock (`waveEvery <= 15`)**: Keep `waveEvery` at `7` to `8` words (strictly `15` maximum) between waves across campaign levels across `5` to `7` escalating waves (`minWaves`), with one-third slower attacker speeds and matching one-third lower defender weapon damage so students get time to build up Free Placement defenses while keeping reading momentum brisk.
6. **Teacher Mode Lock**: Student screens show no test or setup tools. Every new test, preview or unlock tool goes behind Teacher Mode.

## 4. Speech Verification and Calibration Rules (`src/lib/speech.ts`)

Spoken reading is checked live via `/api/speech/check` in `server.ts`, which proxies server-to-server to the Cloudflare Worker (`https://rift-runners-speech.jimmaoscott.workers.dev`) running Azure Pronunciation Assessment. Zero student audio is ever stored or logged.

### A. Mic Capture and Zero-Penalty Recovery

- **Instant SFX Mute**: Opening the mic immediately silences ringing Web Audio battle SFX via `fxMasterGain` (`duck(2)` in `src/lib/audio.ts`) so game sounds never trigger the mic.
- **VAD Hardening**: 80ms pre-roll buffer, ignore first 90ms click transient, 6-frame cold-mic warmup, require 3 consecutive voice frames to start, `650ms` trailing silence (`endSilenceMs`), and `4200ms` max capture (`maxListenMs`).
- **Alignment-Drop Protection**: If Azure returns a forced-alignment collapse or clipped onset (`word <= 30`, `vowel <= 30`, `maxCons <= 35`, `minCons <= 5`), trigger a clean zero-penalty retry (`again`) that preserves the student's streak and crystals.

### B. Multi-Voice Pre-Ship Benchmark Protocol

Before marking any new phonics target complete, test spoken words against live Azure Speech across at least four voice and mic profiles (standard female, deeper male `-4` semitones, higher teen `+3` semitones, and noisy Chromebook mic) plus adversarial sound-swap pairs to confirm real reads pass and target-sound mistakes are caught.

### C. Calibrated Scoring Cutoffs (`scoreAzureWord`)

- **Base Short Vowels (`SPEECH_SCORE_CONFIG`)**: `vowelMin: 52`, `vowelClearMiss: 60`, `consonantAvgMin: 35`, `consonantEachMin: 8`, `wordMin: 40`. Includes Gulf Coast `pin`/`pen` nasal merger support and soft unreleased final stop/nasal support (`SOFT_FINAL_NEIGHBORS`).
- **`sh` (`/ʃ/`) and `ch` (`/tʃ/`)**: Miss if score `< 70`, or if swapped with a neighbor (`tʃ`/`s`/`ʒ` for `sh`; `ʃ`/`s`/`t`/`dʒ` for `ch`) and score `< 82`.
- **Unvoiced `th` (`/θ/`, e.g., `thin`)**: Miss if score `< 48`, or if heard as `t` and score `< 65`.
- **Voiced `th` (`/ð/`, e.g., `this`)**: Miss if score `< 55`, or if heard as `d`/`z`/`v`/`t` and score `< 75`.
- **`wh` (`/w/`, e.g., `whip`)**: Miss if score `< 50`, or if heard as anything other than `w` and score `< 70`.
- **Final `-ck` (`/k/`, e.g., `lock`)**: Miss if score `< 55`, or if heard as `g`/`t`/`p`/`d` and score `< 72`.
- **Initial L-blends and R-blends (`bl`, `cl`, `fr`, `gr`, etc.)**: Checks both the opening consonant (`leadFloor: 34`, `24` with grace; `leadSwapFloor: 95`, `84` with grace when top heard consonant differs) and liquid `/l/` or `/ɹ/` (`liqBaseFloor: 42`, `30` with grace; `liqSwapFloor: 92`, `82` with grace when top heard liquid differs; plus dropped-liquid single-consonant transcription catch such as `back` for `black` or `fog` for `frog` when liquid score `< 84`), honoring Personal Voice Profiles and Speech Accommodations.
- Start blends (S-103, Claude's numbers): when Azure hears the first letter as the l or r after it, the first letter needs 92 in every mode, and the reading misses if Azure heard the word without its first letter. When Azure hears the first letter as another sound and the l or r is clean (95 or more), the first letter needs 75, except real swaps (b for p or d, f for v, k for g and the like), which keep 95 (grace 84).
- **Initial S-blends (`sp`, `st`, `sc`, `sk`, `sm`, `sn`, `sw`)**: Checks both `/s/` (`sFloor: 40`, `28` with grace) and the second consonant (`secondFloor: 42`, `30` with grace; `swapFloor: 86`, `76` with grace), plus single-consonant drop catches (`pin`/`sin` for `spin`, `top`/`sop` for `stop` when score `< 88`), honoring Spanish L1 epenthesis and Personal Voice Profiles.
- **Final Blends (`-nd`, `-mp`, `-nt`, `-nk`, `-ft`, `-lt`)**: Checks both the first coda consonant (`firstFloor: 36`, `26` with grace) and final stop (`secondFloor: 28`, `20` with grace; `swapFloor: 84`, `74` with grace), allowing soft unreleased final stops when top-2 NBest matches place of articulation, plus dropped-consonant catches (`had` for `hand`, `cap` for `camp`, `bam` for `bamp`).
- **Silent-E Long Vowels (`a_e`, `e_e`, `i_e`, `o_e`, `u_e`)**: Maps VCe targets directly to long-vowel IPA (`eɪ`, `i`, `aɪ`, `oʊ`, `u`), forbids short-vowel swaps (`æ`, `ɛ`, `ɪ`, `ɑ`, `ʌ`), and explicitly catches dropped-e short-vowel transcriptions (`cap` for `cape`, `tap` for `tape`, `bit` for `bite`, `pin` for `pine`, `kit` for `kite`, `mad` for `made`, `cub` for `cube`, `them` for `theme`) when the long vowel scores `< 84` (`< 74` with grace). Long u may be `/ju/` (`cube`) or `/u/` (`rule`), and each word names its sound with `vowelSound` (setting `'u_e_oo'` when it says `/oo/`). Azure's combined 'ju' sound (cube, use) is scored as the vowel u.
- **Mistveil Gorge Endings (`ng`, `nk`, `tch`, `ff`/`ll`/`ss`, `-lp`, `-ft`, `-xt`, `-sk`, `-st`)**: `ng` and `nk` are checked for the `n` swap (`ŋ` heard as `n`/`m`/`ɲ`; baseFloor 52 / 40 with grace, swapFloor 70 / 66 with grace); `tch` rides on the `ch` check; double letters and the end blends use ordinary per-sound scoring.
- **The Silver Crown Patterns (`soft_c`, `soft_g`, `blend3`, `long_closed`, and start blends `br`/`cr`/`dr`/`tr`/`pr`/`gl`/`pl`/`sl`/`sm`/`sn`/`sw`/`sk`/`sc`/`fl`/`tw`) (S-106)**: `soft_c` (`/s/` in `ce`/`ci`/`cy`) and `soft_g` (`/dʒ/` in `ge`/`dge`) are checked for the `k` and `g` swap (baseFloor 52 / 40 with grace, swapFloor 70 / 66 with grace); three-letter blends (`str`, `spr`, `scr`, `spl`, `thr`, `shr`, `squ`) and `tw` use ordinary scoring plus the S-103 start-blend rules; long_closed is never inferred, only set by a word's own pattern, and its wanted vowel is aɪ for an i word and oʊ for an o word.
- Vowel teams (ee, ea, ai, ay) (S-159): a team word wants long e (ee, ea) or long a (ai, ay) from its own pattern, never from Azure's guess; the team tile plays the long vowel clip (vowelSound e_e or a_e); a final se tile says z.
- Vowel teams igh, oa, ow, ou (S-166): igh wants long i, oa long o, ou the ow of cow (/aʊ/), all from the word's own pattern, never Azure's guess. ow has two sounds: each ow word's vowelSound says which (o_e for snow, ow_cow for cow), and speech, the tile sound and the sound card follow it. A final se tile says s (house, mouse).

### D. Adaptive Quick Voice Check and Personal Voice Profiles

- **Zero Upfront Friction**: Students who pass words cleanly never see voice calibration screens.
- **Trigger Rule**: After 3 cumulative genuine spoken misses on the same phonics pattern in the current level (ignoring silence, mic errors, and alignment drops), `RuneForgePanel.tsx` pauses the wave cleanly (`onRuleHold(true)`) and opens `QuickVoiceCheckModal.tsx` focused on that sound and the missed word. It opens automatically at most once per sound per battle.
- **2-Step Contrast Calibration (`calibratePatternFromSamples`)**: If a student misses the target word (for example, `ship`), Step 2 asks them to say its contrast word (`chip`). If their voice clearly separates the two sounds (for example, a lisp, regional accent, or quiet Chromebook mic scoring lower than standard Azure norms while keeping `ch` distinct), the game saves a personalized `PatternVoiceProfile` (`rift_runners_voice_profiles_v1`) with a custom scoring floor and verified non-contrast speech signature.
- **Explicit Speech & ELL Accommodations (`saveSpeechAccommodation` and `saveWordVoiceOverride`)**: When a student has a consistent speech articulation pattern (for example, saying `"rust"` for `"rush"`) or an L1 transfer pattern (for example, a native Spanish speaker whose `"ch"` comes out as `"sh"`), `QuickVoiceCheckModal.tsx` offers two clear one-click adaptations right after a miss:
  1. **Word-Level Voice Fit** (`rift_runners_word_voices_v1`): Saves that exact spoken variant (`"rust"` -> `"rush"`) so future encounters with that word pass automatically and display `[word voice fit]`.
  2. **Sound-Level Voice Fit** (`mode: 'accommodation'`, `allowContrastOverlap: true`): Adapts all words sharing that phonics sound (for example, accepting `"sh"` on `"ch"` words like `chip`, `chop`, `chum`) while STILL grading the vowel and every other consonant strictly (so saying `"shop"` for `"chip"` still misses on the vowel).
- **Clear Notifications & Management**: Saving any voice fit shows an immediate confirmation banner, displays `Voice fit on` / `Word voice fit on` in the Rune Forge voice bar, notes `(matched your voice profile)` when triggered, and lists every active sound and word adaptation with individual `Remove` controls inside `SettingsModal -> Voice Verification`.
- **Dedicated `Español / ELL Support` Menu (`EllSupportModal.tsx`, `src/data/ellSpanish.ts`)**: Accessible from a compact `Español` button beside `RUNE FORGE`, in the Title header, inside the Cutscene header, and in Settings (keeping Settings uncluttered). All Spanish translations and plain-English glosses live in a single reviewable file (`src/data/ellSpanish.ts`) for easy review by native Spanish speakers. Includes a one-tap `Full Spanish ELL Support` preset plus five live individual controls:
  - **Spanish L1 Voice Fit** (`rift_runners_spanish_l1_v1`): Adapts `ch`/`sh`, short `i`/`ee` (`/ɪ/` -> `/i/`), `v`/`b`, `th` (`/θ/` -> `t`/`s`/`f`, `/ð/` -> `d`/`z`/`t`), and initial `s`-blend epenthesis (`estop` for `stop`) while grading every other sound in the word strictly (`[Spanish L1 fit]`).
  - **Slow Blend Audio (`sound.speakWordSlow`)**: Adds a compact `Slow` sound-by-sound blend button next to the word speaker inside the Rune Forge that highlights each letter tile as its pure human phoneme plays, then plays the blended whole word.
  - **Spanish Meanings & Tap-for-Meaning Glosses**: Shows tappable Spanish translations and cognates under real words inside the Rune Forge, reveals a compact plain-English meaning on tap, and marks nonsense runes as `Runa mágica · palabra inventada`.
  - **Bilingual Sound Rule Tips (`SoundRuleModal.tsx`)**: Adds a `Puente en español` mouth-placement and English-to-Spanish sound bridge card with Spanish audio inside every Sound Rule popup.
  - **Dual-Language Captions (`CutscenePlayer.tsx`, `BattleHUD.tsx`, `App.tsx`)**: Displays Spanish subtitles beneath English lines across all shipped cutscenes, Level 1 walkthrough steps (with Spanish tap-to-hear audio), defender cards, upgrade and specialty popovers, hero power tooltips, placement guidance, and victory milestone prompts.
  - **Accommodation Snapshot & Copyable Teacher Notes (`metrics.ts`, `ResultsScreen.tsx`, `SettingsModal.tsx`)**: Records active ELL supports, reading/display supports, saved voice adaptations, and in-battle support usage (`Audio help`, `Slow Blend`, `Spanish meanings`, `Voice-fit matches`) on every battle record, with one-click `Copy Teacher Note` / `Copy Progress Note` buttons formatted for IEP, ELL, and PLAAF logs.

## 5. Audio, Voice Acting, and Direct Instruction Rules

- **Preferred Voice for Narration and Word Readings (`Leda`)**: Use `Leda` as the default voice for ALL new word readings (World 2 onward and any future word bank additions), walkthrough narration, and zero-schwa pure phonemes (new cutscene narration is paused until the final static cutscene pass). Mr. Scott explicitly prefers Leda over the older World 1 Level 1 word voice. Store pre-cached Gemini TTS clips as 64 kbps mono `.mp3` files in `public/assets/audio/tts-cache/` (with `.wav` fallback supported at runtime) and pack all word clips into `public/assets/audio/words/sprite.mp3`.
- **TTS Quota Hygiene**: Batch words into a single Gemini TTS request with pauses and split locally with Python to avoid `429 RESOURCE_EXHAUSTED` cooldowns, then convert to 64 kbps mono `.mp3` and store permanently in `public/assets/audio/`.
- **Zero-Schwa Pure Phoneme Clips**: Sound Rule cards must play clean isolated human phonemes with zero trailing "uh" schwa. Slice pure phonemes directly from Leda's spoken word audio, verify at 95+ on live Azure Speech, and register `snd:<pattern>` in `public/assets/audio/words/manifest.json` (which supports both packed `sprite.mp3` slices and standalone `.mp3` paths).
- **Sound Rule Narration**: Keep rule scripts focused on the sound and anchor word with zero trailing letter-spelling cues.
- **Rune TTS Overrides**: Register phonetic TTS overrides in `src/lib/audio.ts` whenever a nonsense rune might be misread by TTS.
- Tile sounds come from tileSoundKey; vowelSound is the sound of the target tile (c or g for soft c and soft g, the vowel for long_closed). (Claude, Dec 6, S-116)

## 6. Repository Hygiene and GitHub Sync Rules

- **Primary Public Repo**: `jimmaoscott-lang/rift-runners-studio` (`main`). Both `jimmaoscott-lang/rift-runners-studio` and `jimmaoscott-lang/rift-runners` are public; never commit any student data to either repo.
- **GitHub Sync Rules**: Each sync (one task) changes fewer than 150 files and less than 15 MB, counting the full size of every added or changed file. These are cautious project numbers; the exact limit is not published. Split bigger work into more than one task and sync. The 150 file and 15 MB numbers do not apply to the whole repo. Keep the whole repo under 1,000 files (the reported AI Studio GitHub import limit), every file under 50 MB (GitHub blocks files over 100 MiB), and the published site under 1 GB. Project history: a 653 file commit failed; a 106 file, 9.0 MB commit worked.
- **Audio Sprite Packing Rule**: Pack word clips, pure phonemes, and UI cues into the two Web Audio sprites (`public/assets/audio/words/sprite.mp3` and `public/assets/audio/ui/sprite.mp3`) using `[startSec, durationSec]` entries in their `manifest.json` files instead of adding dozens of loose individual MP3 files.
- **Image and Voice Compression Rule**: Optimize new images before pushing (maps max `1400px` wide, cutscenes max `1280px` wide, sprites max `512px` square) and convert cached `.wav` narrations in `public/assets/audio/tts-cache/` to 64 kbps mono `.mp3`.
- **Screenshot Cleanup**: Keep `public/assets/aistudio/` in `.gitignore` and delete temporary chat screenshots before pushing.
- **Secrets Rule**: Never commit API keys or secrets; reference variables only through `.env.example`.
- **Push Reminder Rule**: If the prompt says Sync now, or it is the last prompt of the batch, remind Mr. Scott to sync.

