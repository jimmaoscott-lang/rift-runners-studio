// S-146 (Claude, Dec 10, 2026): battle orders. A short command the student reads between waves, then a check: the
// order comes back with one word hidden and the student taps the missing word (3 choices). Crystals only: an order
// never changes the battle, the Mega Forge streak, the Rift Locks, hero power charge or the words that bring a wave.
// The pay and the gaps match the Balance Lab rule (src/balance/readingExtras.ts, S-124), so the Lab and the game agree.
import { DifficultyId, FORGE_CONFIG, getLevelWaves, LevelConfig, LevelId } from './level1';
import { getGapExtra, getReadingExtrasRule, ORDER_WORD_EQ } from '../balance/readingExtras';
import { withCheckFixes } from './battleOrderCheckFixes';

export interface BattleOrder {
  id: string;
  /** The order exactly as the student reads it. */
  text: string;
  /** The word hidden in the check (lower case; its first match in the order is hidden). */
  key: string;
  /** The two wrong choices. */
  others: [string, string];
}

// S-146 (Claude, Dec 10, 2026): World 3 battle orders, from docs/W3-ORDERS-AND-SEAL.md section 1 (48, checked
// decodable for W3-L5 with tools/word_plan/check_passages.py). key = the word hidden in the check; others = the two
// wrong choices. Do not change an order, key or choice without Claude.
export const W3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w3o01', text: "Hold the bridge.", key: 'bridge', others: ['ridge', 'ledge'] },
  { id: 'w3o02', text: "Stop the troll at the gate.", key: 'gate', others: ['bend', 'ridge'] },
  { id: 'w3o03', text: "Lock the gate. Lock it twice.", key: 'twice', others: ['fast', 'back'] },
  { id: 'w3o04', text: "Set a Spike Pit at the bend.", key: 'bend', others: ['gate', 'cliff'] },
  { id: 'w3o05', text: "Spot the imp in the mist.", key: 'imp', others: ['troll', 'bat'] },
  { id: 'w3o06', text: "Strike it fast, then step back.", key: 'strike', others: ['smash', 'chase'] },
  { id: 'w3o07', text: "Smash the ice on the bridge.", key: 'ice', others: ['rock', 'stone'] },
  { id: 'w3o08', text: "Crush them at the ledge.", key: 'ledge', others: ['ridge', 'bridge'] },
  { id: 'w3o09', text: "Block the path with stone.", key: 'stone', others: ['rock', 'flame'] },
  { id: 'w3o10', text: "Trap the pack on the ledge.", key: 'trap', others: ['chase', 'stun'] },
  { id: 'w3o11', text: "Drive them back to the cliff.", key: 'cliff', others: ['gate', 'bend'] },
  { id: 'w3o12', text: "Stun the troll, then strike.", key: 'stun', others: ['trap', 'chase'] },
  { id: 'w3o13', text: "Hit the troll with flame.", key: 'flame', others: ['stone', 'rock'] },
  { id: 'w3o14', text: "Shake it off. Get back in line.", key: 'line', others: ['bend', 'ridge'] },
  { id: 'w3o15', text: "Scan the cliff on the left.", key: 'scan', others: ['spot', 'stun'] },
  { id: 'w3o16', text: "Chase them up the ridge.", key: 'ridge', others: ['bridge', 'ledge'] },
  { id: 'w3o17', text: "Fling a rock at the imp.", key: 'rock', others: ['stone', 'flame'] },
  { id: 'w3o18', text: "Slice them at the bridge.", key: 'slice', others: ['smash', 'crush'] },
  { id: 'w3o19', text: "Get set for the big one.", key: 'big', others: ['next', 'old'] },
  { id: 'w3o20', text: "That troll is huge. Hit it twice.", key: 'huge', others: ['wild', 'cold'] },
  { id: 'w3o21', text: "The imp is fast. Hit it fast.", key: 'imp', others: ['troll', 'bat'] },
  { id: 'w3o22', text: "Shut the gap on the left.", key: 'gap', others: ['gate', 'path'] },
  { id: 'w3o23', text: "Hold fast. Help is on the ridge.", key: 'help', others: ['ice', 'rock'] },
  { id: 'w3o24', text: "Stretch the line to the cliff.", key: 'stretch', others: ['split', 'strap'] },
  { id: 'w3o25', text: "Split them at the bend.", key: 'split', others: ['splash', 'slice'] },
  { id: 'w3o26', text: "Splash the path with flame.", key: 'splash', others: ['split', 'spring'] },
  { id: 'w3o27', text: "Strap in. It is time.", key: 'strap', others: ['step', 'spring'] },
  { id: 'w3o28', text: "Hold the ridge to the end.", key: 'end', others: ['gate', 'left'] },
  { id: 'w3o29', text: "Most of them will hit the left.", key: 'left', others: ['bridge', 'gate'] },
  { id: 'w3o30', text: "Find the gap and shut it.", key: 'find', others: ['mind', 'scan'] },
  { id: 'w3o31', text: "Mind the ice on the ridge.", key: 'mind', others: ['find', 'spot'] },
  { id: 'w3o32', text: "Not one of them will get past.", key: 'past', others: ['back', 'in'] },
  { id: 'w3o33', text: "Old plan. Trap them at the ledge.", key: 'old', others: ['cold', 'big'] },
  { id: 'w3o34', text: "Since the gate is shut, hold the bridge.", key: 'shut', others: ['cold', 'huge'] },
  { id: 'w3o35', text: "Strike the troll, then the imp.", key: 'imp', others: ['bat', 'rock'] },
  { id: 'w3o36', text: "The wind is cold. The line is strong.", key: 'cold', others: ['wild', 'fast'] },
  { id: 'w3o37', text: "Strong strike. Next one.", key: 'strong', others: ['nice', 'wild'] },
  { id: 'w3o38', text: "Nice strike. Get the next one.", key: 'nice', others: ['wild', 'strong'] },
  { id: 'w3o39', text: "Wild shot. Set up the next one.", key: 'wild', others: ['nice', 'strong'] },
  { id: 'w3o40', text: "Spring the trap.", key: 'spring', others: ['split', 'splash'] },
  { id: 'w3o41', text: "Scrape the ice off the bridge.", key: 'scrape', others: ['smash', 'crush'] },
  { id: 'w3o42', text: "Fling the stone off the ledge.", key: 'fling', others: ['block', 'smash'] },
  { id: 'w3o43', text: "Strike the bat on the wing.", key: 'bat', others: ['imp', 'troll'] },
  { id: 'w3o44', text: "Bolt the gate and hold it.", key: 'bolt', others: ['block', 'lock'] },
  { id: 'w3o45', text: "Spot the gap, then shut it.", key: 'spot', others: ['scan', 'find'] },
  { id: 'w3o46', text: "Pack them in at the bend.", key: 'pack', others: ['lock', 'block'] },
  { id: 'w3o47', text: "Kind of a mess. Hold the line.", key: 'kind', others: ['mind', 'find'] },
  { id: 'w3o48', text: "Hit the troll in the back.", key: 'back', others: ['gate', 'end'] },
];

// S-149 (Claude, Dec 10, 2026): Stormspire Keep's own bank, from docs/W3-ORDERS-AND-SEAL.md section 2 (34 boss
// orders, checked decodable for the boss level) plus 13 W3-L5 orders that hold silent e or review the W3-L5
// locks: 47. "boss" stands for the Frostfang Wyrm ("Frostfang" and "Wyrm" do not decode in World 3).
// Do not change an order, key or choice without Claude.
export const W3_BOSS_ORDERS: BattleOrder[] = [
  { id: 'w3b01', text: "Hold the line at the gate.", key: 'gate', others: ['ridge', 'ledge'] },
  { id: 'w3b02', text: "This is it. The big one.", key: 'big', others: ['last', 'next'] },
  { id: 'w3b03', text: "Get set for the boss.", key: 'boss', others: ['troll', 'imp'] },
  { id: 'w3b04', text: "Strike the boss on the side.", key: 'side', others: ['ridge', 'back'] },
  { id: 'w3b05', text: "Take the left side. Make it safe.", key: 'safe', others: ['same', 'wide'] },
  { id: 'w3b06', text: "Drive the imp back to the gate.", key: 'imp', others: ['troll', 'boss'] },
  { id: 'w3b07', text: "Smoke on the ridge. Hold fast.", key: 'smoke', others: ['stone', 'ice'] },
  { id: 'w3b08', text: "Fill the line. Not one gap.", key: 'gap', others: ['gate', 'path'] },
  { id: 'w3b09', text: "Shake it off and strike.", key: 'strike', others: ['smash', 'chase'] },
  { id: 'w3b10', text: "Use flame on the troll at the gate.", key: 'flame', others: ['smoke', 'stone'] },
  { id: 'w3b11', text: "Time to strike.", key: 'time', others: ['line', 'side'] },
  { id: 'w3b12', text: "Wide shot. Take the next one.", key: 'wide', others: ['nice', 'wild'] },
  { id: 'w3b13', text: "Smash the ice on the ridge.", key: 'ice', others: ['rock', 'smoke'] },
  { id: 'w3b14', text: "Five left. Hold the line.", key: 'five', others: ['one', 'two'] },
  { id: 'w3b15', text: "Hold still. Then strike.", key: 'still', others: ['fast', 'back'] },
  { id: 'w3b16', text: "Stride up the ridge.", key: 'stride', others: ['strike', 'slide'] },
  { id: 'w3b17', text: "Make the line wide.", key: 'wide', others: ['safe', 'thick'] },
  { id: 'w3b18', text: "Take the gate. Hold the ledge.", key: 'gate', others: ['ridge', 'path'] },
  { id: 'w3b19', text: "Rise up. Strike the boss.", key: 'rise', others: ['rose', 'line'] },
  { id: 'w3b20', text: "Use flame on the witch.", key: 'witch', others: ['troll', 'boss'] },
  { id: 'w3b21', text: "Fling the rock at it.", key: 'rock', others: ['stone', 'ice'] },
  { id: 'w3b22', text: "Hope is not a plan. Strike fast.", key: 'hope', others: ['smoke', 'time'] },
  { id: 'w3b23', text: "Same plan. Strike the side.", key: 'same', others: ['safe', 'old'] },
  { id: 'w3b24', text: "The smoke is thick. Stick to the plan.", key: 'thick', others: ['cold', 'wide'] },
  { id: 'w3b25', text: "Line up at the gate.", key: 'line', others: ['rise', 'time'] },
  { id: 'w3b26', text: "Blaze a path to the boss.", key: 'blaze', others: ['make', 'find'] },
  { id: 'w3b27', text: "Take the shot.", key: 'shot', others: ['side', 'gate'] },
  { id: 'w3b28', text: "Get up top and strike.", key: 'top', others: ['back', 'fast'] },
  { id: 'w3b29', text: "Strike the side, then strike the back.", key: 'back', others: ['gate', 'top'] },
  { id: 'w3b30', text: "Five on the left, two on the ridge.", key: 'two', others: ['one', 'most'] },
  { id: 'w3b31', text: "The troll froze. Smash it.", key: 'froze', others: ['rose', 'broke'] },
  { id: 'w3b32', text: "Spike Pit at the gate. Then strike.", key: 'gate', others: ['ridge', 'bend'] },
  { id: 'w3b33', text: "Shake the ridge. Let the rock slide.", key: 'slide', others: ['side', 'stride'] },
  { id: 'w3b34', text: "Strike the witch, then the boss.", key: 'witch', others: ['troll', 'imp'] },
];

/** The W3-L5 orders Stormspire Keep reuses (their numbers in docs/W3-ORDERS-AND-SEAL.md section 1). */
export const W3_BOSS_REUSED_L5 = [2, 3, 9, 11, 13, 14, 20, 26, 27, 28, 36, 38, 44] as const;

export const W3_L6_BATTLE_ORDERS: BattleOrder[] = [
  ...W3_BOSS_ORDERS,
  ...W3_BOSS_REUSED_L5.map((n) => W3_BATTLE_ORDERS[n - 1]),
];

// S-160 (Claude, Dec 10, 2026): Saltglass Shore's own battle orders, from docs/W4-L1-ORDERS.md (48, checked
// decodable for W4-L1 with tools/word_plan/check_passages.py). The Reef Crab is "the beast" (crab fails the
// classroom-safe check) and the two rifts are east and west. Do not change an order, key or choice without Claude.
export const W4_L1_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w4a01', text: "Freeze the beast at the reef.", key: 'reef', others: ['bay', 'dock'] },
  { id: 'w4a02', text: "Keep the east trail clean.", key: 'east', others: ['west', 'main'] },
  { id: 'w4a03', text: "Hold the west path. Wait for me.", key: 'west', others: ['east', 'main'] },
  { id: 'w4a04', text: "Hit the gull with flame.", key: 'gull', others: ['eel', 'beast'] },
  { id: 'w4a05', text: "Seal the gap in the reef.", key: 'seal', others: ['sweep', 'heal'] },
  { id: 'w4a06', text: "Sweep the beach, then hold the rock.", key: 'beach', others: ['reef', 'dock'] },
  { id: 'w4a07', text: "A rift is in the east. Hold the main trail.", key: 'main', others: ['west', 'deep'] },
  { id: 'w4a08', text: "The east rift is wide. Stay back.", key: 'wide', others: ['deep', 'green'] },
  { id: 'w4a09', text: "A beast is on the reef. Hit it.", key: 'beast', others: ['gull', 'eel'] },
  { id: 'w4a10', text: "Zap the eel in the deep sea.", key: 'eel', others: ['gull', 'squid'] },
  { id: 'w4a11', text: "Drain the tide, then strike.", key: 'drain', others: ['seal', 'freeze'] },
  { id: 'w4a12', text: "Do not let the gull reach the dock.", key: 'dock', others: ['reef', 'bay'] },
  { id: 'w4a13', text: "Block the trail at the west rock.", key: 'rock', others: ['reef', 'dock'] },
  { id: 'w4a14', text: "Each team, hold your line.", key: 'team', others: ['beam', 'wave'] },
  { id: 'w4a15', text: "Meet me at the steel wheel.", key: 'wheel', others: ['chain', 'beam'] },
  { id: 'w4a16', text: "Speed up! The beast is close.", key: 'close', others: ['deep', 'wide'] },
  { id: 'w4a17', text: "Aim at the gray gull.", key: 'gray', others: ['green', 'main'] },
  { id: 'w4a18', text: "Stay on the east side.", key: 'side', others: ['trail', 'line'] },
  { id: 'w4a19', text: "Keep the flame on the beast.", key: 'flame', others: ['beam', 'rain'] },
  { id: 'w4a20', text: "Sink the ship in the bay.", key: 'sink', others: ['freeze', 'drain'] },
  { id: 'w4a21', text: "Catch the eel. Toss it back.", key: 'toss', others: ['heal', 'seal'] },
  { id: 'w4a22', text: "Heal the main line.", key: 'heal', others: ['seal', 'drain'] },
  { id: 'w4a23', text: "Freeze the wave, then smash it.", key: 'wave', others: ['beam', 'gull'] },
  { id: 'w4a24', text: "Clean up the west trail.", key: 'clean', others: ['sweep', 'keep'] },
  { id: 'w4a25', text: "Scan the sea for a gull.", key: 'sea', others: ['bay', 'reef'] },
  { id: 'w4a26', text: "A gull is on the east wind. Zap it.", key: 'wind', others: ['tide', 'rain'] },
  { id: 'w4a27', text: "Spot the beast, then freeze it.", key: 'spot', others: ['meet', 'reach'] },
  { id: 'w4a28', text: "Stay in the green zone.", key: 'green', others: ['gray', 'main'] },
  { id: 'w4a29', text: "The tide is in. Stand fast.", key: 'tide', others: ['wave', 'rain'] },
  { id: 'w4a30', text: "Grab the chain. Hold it.", key: 'chain', others: ['wheel', 'beam'] },
  { id: 'w4a31', text: "Wait for the wave. Then strike.", key: 'wait', others: ['stay', 'play'] },
  { id: 'w4a32', text: "Do not chase the gull. Hold the line.", key: 'chase', others: ['feed', 'meet'] },
  { id: 'w4a33', text: "Bring the beam to the east rift.", key: 'beam', others: ['chain', 'wheel'] },
  { id: 'w4a34', text: "Stay off the deep reef.", key: 'deep', others: ['green', 'gray'] },
  { id: 'w4a35', text: "Hit the beast in the soft spot.", key: 'soft', others: ['main', 'deep'] },
  { id: 'w4a36', text: "Stop the gull at the bay.", key: 'bay', others: ['reef', 'dock'] },
  { id: 'w4a37', text: "Rain on the beach. Keep on.", key: 'rain', others: ['tide', 'steam'] },
  { id: 'w4a38', text: "Play it safe. Stay back.", key: 'safe', others: ['clean', 'free'] },
  { id: 'w4a39', text: "Pay them back at the reef.", key: 'pay', others: ['play', 'stay'] },
  { id: 'w4a40', text: "Speak up if you see a beast.", key: 'speak', others: ['reach', 'sweep'] },
  { id: 'w4a41', text: "We need speed on the east trail.", key: 'speed', others: ['heat', 'steam'] },
  { id: 'w4a42', text: "Lead them to the trap.", key: 'trap', others: ['dock', 'reef'] },
  { id: 'w4a43', text: "Feed the flame. Keep it hot.", key: 'hot', others: ['free', 'deep'] },
  { id: 'w4a44', text: "Squid at the main rift! Freeze it.", key: 'squid', others: ['eel', 'gull'] },
  { id: 'w4a45', text: "Sweep the sand, then the reef.", key: 'sand', others: ['bay', 'sea'] },
  { id: 'w4a46', text: "Reach the dock and hold.", key: 'reach', others: ['speak', 'sweep'] },
  { id: 'w4a47', text: "The sea is still. Do not trust it.", key: 'trust', others: ['reach', 'feed'] },
  { id: 'w4a48', text: "Stay and hold till the end of day.", key: 'day', others: ['wave', 'team'] },
];

// S-167 (Claude, Dec 11, 2026): The Mirror Shoals' own battle orders, from docs/W4-L2-ORDERS.md (48, checked decodable
// for W4-L2 with tools/word_plan/check_passages.py; keys from tools/battle-orders/w4l2_orders.py). The Mirror Crab is
// "the glass beast" (crab fails the classroom-safe check) and the Deep Lurker "the big beast" or "the big one" (lurk
// has ur, not taught yet). Do not change an order, key or choice without Claude.
export const W4_L2_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w4b01', text: "Hold the road at the sand.", key: 'road', others: ['coast', 'ground'] },
  { id: 'w4b02', text: "Slow the beast down, then strike.", key: 'slow', others: ['hit', 'throw'] },
  { id: 'w4b03', text: "The beam does not hit the glass beast. Use flame.", key: 'glass', others: ['big', 'gray'] },
  { id: 'w4b04', text: "Light the south road. Keep it bright.", key: 'south', others: ['east', 'west'] },
  { id: 'w4b05', text: "The big beast is slow. Keep the beam on it.", key: 'beam', others: ['light', 'flame'] },
  { id: 'w4b06', text: "Hit the gull up high.", key: 'gull', others: ['crow', 'hound'] },
  { id: 'w4b07', text: "Hold the east road. Wait for me.", key: 'east', others: ['west', 'south'] },
  { id: 'w4b08', text: "A crowd of them is on the way. Stand fast.", key: 'crowd', others: ['flock', 'load'] },
  { id: 'w4b09', text: "Stay low and hold the ground.", key: 'ground', others: ['road', 'coast'] },
  { id: 'w4b10', text: "The tide is high. Hold the coast.", key: 'high', others: ['low', 'out'] },
  { id: 'w4b11', text: "Fight on all night.", key: 'night', others: ['day', 'light'] },
  { id: 'w4b12', text: "Find the beast in the mist, then hit it.", key: 'mist', others: ['snow', 'cloud'] },
  { id: 'w4b13', text: "Throw the net at the gull.", key: 'net', others: ['rock', 'rope'] },
  { id: 'w4b14', text: "Keep the boat off the sand.", key: 'boat', others: ['ship', 'dock'] },
  { id: 'w4b15', text: "Shout if you see a hound.", key: 'hound', others: ['gull', 'crow'] },
  { id: 'w4b16', text: "Scout the west road for me.", key: 'scout', others: ['count', 'show'] },
  { id: 'w4b17', text: "Hold the town. Do not let them out.", key: 'town', others: ['house', 'coast'] },
  { id: 'w4b18', text: "A beast is on the right side. Light it up.", key: 'right', others: ['left', 'south'] },
  { id: 'w4b19', text: "Freeze the beast, then fight.", key: 'freeze', others: ['soak', 'slow'] },
  { id: 'w4b20', text: "Load the beam and wait.", key: 'load', others: ['show', 'throw'] },
  { id: 'w4b21', text: "The glass beast is close. Use flame or zap.", key: 'zap', others: ['shout', 'throw'] },
  { id: 'w4b22', text: "Stand on the high rock and aim.", key: 'rock', others: ['road', 'boat'] },
  { id: 'w4b23', text: "The big one is down! Hold on.", key: 'down', others: ['out', 'low'] },
  { id: 'w4b24', text: "Keep the light on the road at night.", key: 'light', others: ['beam', 'flame'] },
  { id: 'w4b25', text: "A gull flock is on the east wind!", key: 'flock', others: ['crowd', 'load'] },
  { id: 'w4b26', text: "Blast the gull out of the cloud.", key: 'cloud', others: ['snow', 'mist'] },
  { id: 'w4b27', text: "Count them when they come out.", key: 'count', others: ['scout', 'shout'] },
  { id: 'w4b28', text: "Do not let the beast reach the south road.", key: 'reach', others: ['load', 'show'] },
  { id: 'w4b29', text: "Hold the main road. I will find you.", key: 'main', others: ['south', 'high'] },
  { id: 'w4b30', text: "Soak the beast, then zap it.", key: 'soak', others: ['roast', 'toast'] },
  { id: 'w4b31', text: "Toss a rock at the crow.", key: 'crow', others: ['gull', 'hound'] },
  { id: 'w4b32', text: "Float the boat to the dock.", key: 'dock', others: ['coast', 'road'] },
  { id: 'w4b33', text: "Keep the sand clean.", key: 'clean', others: ['bright', 'tight'] },
  { id: 'w4b34', text: "The sea is loud. Stay on the road.", key: 'loud', others: ['proud', 'slow'] },
  { id: 'w4b35', text: "Show me the way out.", key: 'show', others: ['throw', 'count'] },
  { id: 'w4b36', text: "Hold the line at the south gate.", key: 'gate', others: ['house', 'town'] },
  { id: 'w4b37', text: "A deep beast is on the road. Slow it.", key: 'deep', others: ['brown', 'gray'] },
  { id: 'w4b38', text: "Mind the gap on the west road.", key: 'gap', others: ['mouth', 'bowl'] },
  { id: 'w4b39', text: "Hold tight. The tide is out.", key: 'tight', others: ['low', 'proud'] },
  { id: 'w4b40', text: "Lead them down the coast road.", key: 'coast', others: ['south', 'main'] },
  { id: 'w4b41', text: "Spot the beast, then shout.", key: 'spot', others: ['count', 'scout'] },
  { id: 'w4b42', text: "Round them up at the sand.", key: 'round', others: ['count', 'load'] },
  { id: 'w4b43', text: "Shine the beam on the big one.", key: 'shine', others: ['throw', 'load'] },
  { id: 'w4b44', text: "Keep the beast off the coast road.", key: 'off', others: ['out', 'down'] },
  { id: 'w4b45', text: "Stay in the light. Do not stray.", key: 'stray', others: ['sway', 'grow'] },
  { id: 'w4b46', text: "Snow is on the high road. Be safe.", key: 'snow', others: ['rain', 'mist'] },
  { id: 'w4b47', text: "Stand proud and hold the line.", key: 'proud', others: ['loud', 'slow'] },
  { id: 'w4b48', text: "Hold the sand till the sun is down.", key: 'sun', others: ['tide', 'light'] },
];

// S-176 (Claude, Dec 12, 2026): Siren Reef's own battle orders, from docs/W4-L3-ORDERS.md (48, checked decodable for
// W4-L3 with tools/word_plan/check_passages.py; keys from tools/battle-orders/w4l3_orders.py). The Siren is "the song
// beast" and the Tide Runner "the quick beast" (siren and runner are not decodable yet). The Mortar's shell is lobbed;
// no order says gun. Do not change an order, key or choice without Claude.
export const W4_L3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w4c01', text: "Hold the reef. Do not let them in.", key: 'reef', others: ['coast', 'road'] },
  { id: 'w4c02', text: "Aim a shell at the song beast.", key: 'shell', others: ['net', 'rock'] },
  { id: 'w4c03', text: "The song beast can heal them. Hit it fast.", key: 'heal', others: ['slow', 'stop'] },
  { id: 'w4c04', text: "Join me at the reef.", key: 'join', others: ['point', 'boil'] },
  { id: 'w4c05', text: "The quick beast is fast. Slow it with frost.", key: 'frost', others: ['flame', 'zap'] },
  { id: 'w4c06', text: "Lob a shell at the crowd.", key: 'crowd', others: ['flock', 'hawk'] },
  { id: 'w4c07', text: "Wait for the dawn, then strike.", key: 'dawn', others: ['night', 'day'] },
  { id: 'w4c08', text: "Do not pause. Hold the line.", key: 'pause', others: ['haul', 'cause'] },
  { id: 'w4c09', text: "Knock the beast back to the sea.", key: 'knock', others: ['knot', 'kneel'] },
  { id: 'w4c10', text: "A hawk is on the wind. Hit it high.", key: 'hawk', others: ['crow', 'gull'] },
  { id: 'w4c11', text: "Make a choice: flame or zap.", key: 'choice', others: ['voice', 'noise'] },
  { id: 'w4c12', text: "I know that voice. It is the song beast.", key: 'voice', others: ['choice', 'noise'] },
  { id: 'w4c13', text: "Crawl to the rock and wait.", key: 'crawl', others: ['haul', 'draw'] },
  { id: 'w4c14', text: "Hold fast. Do not let the beast past.", key: 'past', others: ['cast', 'last'] },
  { id: 'w4c15', text: "The big beast is slow. Shell it from the back.", key: 'back', others: ['side', 'top'] },
  { id: 'w4c16', text: "Wreck the beast at the gate.", key: 'wreck', others: ['wrap', 'write'] },
  { id: 'w4c17', text: "Write down how many came.", key: 'write', others: ['wreck', 'wrap'] },
  { id: 'w4c18', text: "Kneel low and aim.", key: 'kneel', others: ['knock', 'crawl'] },
  { id: 'w4c19', text: "The sea wind is raw and cold. Stay on the road.", key: 'raw', others: ['law', 'paw'] },
  { id: 'w4c20', text: "A shell can hit a long way. Set up at the back.", key: 'long', others: ['strong', 'wrong'] },
  { id: 'w4c21', text: "Keep the beam off the glass beast.", key: 'glass', others: ['big', 'song'] },
  { id: 'w4c22', text: "Do not let the quick beast slip past.", key: 'slip', others: ['slow', 'stop'] },
  { id: 'w4c23', text: "Haul the net to the west road.", key: 'haul', others: ['crawl', 'draw'] },
  { id: 'w4c24', text: "Boil the sea with flame!", key: 'boil', others: ['spoil', 'join'] },
  { id: 'w4c25', text: "The song beast is weak. Hit it now.", key: 'weak', others: ['strong', 'quick'] },
  { id: 'w4c26', text: "Spoil the plan. Hit the song beast at once.", key: 'spoil', others: ['boil', 'join'] },
  { id: 'w4c27', text: "Draw them to the reef, then strike.", key: 'draw', others: ['haul', 'crawl'] },
  { id: 'w4c28', text: "The claw of the glass beast is strong. Stay back.", key: 'claw', others: ['paw', 'jaw'] },
  { id: 'w4c29', text: "Joy! The reef is safe. Hold on.", key: 'joy', others: ['toy', 'boy'] },
  { id: 'w4c30', text: "Do not toy with them. Hit fast.", key: 'toy', others: ['joy', 'boy'] },
  { id: 'w4c31', text: "That is the wrong road. Go back.", key: 'wrong', others: ['long', 'strong'] },
  { id: 'w4c32', text: "Make a knot in the net.", key: 'knot', others: ['knock', 'rope'] },
  { id: 'w4c33', text: "Launch a shell at the big beast.", key: 'launch', others: ['haul', 'pause'] },
  { id: 'w4c34', text: "The frost will thaw. Hit them now.", key: 'thaw', others: ['draw', 'raw'] },
  { id: 'w4c35', text: "Hoist the flag at the gate.", key: 'hoist', others: ['point', 'join'] },
  { id: 'w4c36', text: "The noise is loud. Stay on the line.", key: 'noise', others: ['voice', 'choice'] },
  { id: 'w4c37', text: "Mind the east road and the west road.", key: 'east', others: ['south', 'main'] },
  { id: 'w4c38', text: "A hawk is on the dive. Aim high.", key: 'dive', others: ['sink', 'slip'] },
  { id: 'w4c39', text: "Launch the boat. Haul it off the sand.", key: 'boat', others: ['ship', 'dock'] },
  { id: 'w4c40', text: "A shell is slow, but strong.", key: 'strong', others: ['weak', 'quick'] },
  { id: 'w4c41', text: "Strike at dawn. Stand proud.", key: 'proud', others: ['loud', 'slow'] },
  { id: 'w4c42', text: "Do you know the way? Point to it.", key: 'point', others: ['join', 'coin'] },
  { id: 'w4c43', text: "A sea hawk is on the hunt. Hit it high.", key: 'hunt', others: ['dive', 'crawl'] },
  { id: 'w4c44', text: "The quick beast is on the way. Slow it down.", key: 'quick', others: ['weak', 'big'] },
  { id: 'w4c45', text: "It is not my fault. Hold on!", key: 'fault', others: ['haul', 'pause'] },
  { id: 'w4c46', text: "The song beast is at the back. Lob a shell at it.", key: 'song', others: ['quick', 'glass'] },
  { id: 'w4c47', text: "Pause, then aim. Wait for them to bunch up.", key: 'bunch', others: ['crowd', 'flock'] },
  { id: 'w4c48', text: "Hold the reef till the sun is down.", key: 'sun', others: ['tide', 'light'] },
];

// S-188 (Claude, Dec 12): Barnacle Wreck (W4-L4). Text: docs/W4-L4-ORDERS.md in the rift-runners repo, 0 flags.
export const W4_L4_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w4d01', text: "Hold the wreck. Do not let them past the hull.", key: 'hull', others: ['mast', 'keel'] },
  { id: 'w4d02', text: "Set the fog on the road. The brute will not heal in it.", key: 'fog', others: ['flame', 'frost'] },
  { id: 'w4d03', text: "The brute has a thick shell. Look for a crack.", key: 'crack', others: ['hole', 'gap'] },
  { id: 'w4d04', text: "A float beast flew in. Zap will not do a thing to it.", key: 'flew', others: ['grew', 'drew'] },
  { id: 'w4d05', text: "Hook the float beast and drag it down.", key: 'hook', others: ['net', 'rope'] },
  { id: 'w4d06', text: "The mist beast is back. Get an eye on it soon.", key: 'soon', others: ['now', 'next'] },
  { id: 'w4d07', text: "You can not hit what you do not see. Keep an eye on it.", key: 'see', others: ['spot', 'find'] },
  { id: 'w4d08', text: "Keep your head down and wait for the crew.", key: 'head', others: ['hand', 'foot'] },
  { id: 'w4d09', text: "Spread the fog on the bend.", key: 'spread', others: ['set', 'drop'] },
  { id: 'w4d10', text: "The brute grew back. Hit it with the fog.", key: 'grew', others: ['flew', 'drew'] },
  { id: 'w4d11', text: "Good. Now look to the east road.", key: 'east', others: ['west', 'south'] },
  { id: 'w4d12', text: "The crew stood by the wreck. Join them.", key: 'stood', others: ['shook', 'took'] },
  { id: 'w4d13', text: "A few of them got past. Stop them at the bend.", key: 'bend', others: ['gate', 'hill'] },
  { id: 'w4d14', text: "A new wave is due. Get set.", key: 'due', others: ['true', 'blue'] },
  { id: 'w4d15', text: "Take a breath. Then hit them fast.", key: 'breath', others: ['bread', 'thread'] },
  { id: 'w4d16', text: "Do not dread the brute. Fog will melt the shell.", key: 'melt', others: ['crack', 'split'] },
  { id: 'w4d17', text: "Look up. A float beast is on the wind.", key: 'wind', others: ['tide', 'rain'] },
  { id: 'w4d18', text: "Shoot the float beast. Do not let it get to the bell.", key: 'bell', others: ['ship', 'boat'] },
  { id: 'w4d19', text: "The fog will spread. Set it on the bend in the road.", key: 'road', others: ['reef', 'hull'] },
  { id: 'w4d20', text: "That was true. The brute is slow but strong.", key: 'slow', others: ['quick', 'weak'] },
  { id: 'w4d21', text: "Use the fog and a flame on the same bend.", key: 'flame', others: ['frost', 'zap'] },
  { id: 'w4d22', text: "Keep the song beast off the brute. It can heal it.", key: 'heal', others: ['help', 'feed'] },
  { id: 'w4d23', text: "The mist beast is a threat. Keep an eye out for it.", key: 'threat', others: ['thread', 'treat'] },
  { id: 'w4d24', text: "Save a shell. We will need it.", key: 'need', others: ['keep', 'find'] },
  { id: 'w4d25', text: "Stand on the roof of the wreck and aim.", key: 'roof', others: ['mast', 'hull'] },
  { id: 'w4d26', text: "The wood is wet, but it will hold.", key: 'wood', others: ['wool', 'rope'] },
  { id: 'w4d27', text: "Get the crew off the wreck and to the bell.", key: 'crew', others: ['team', 'band'] },
  { id: 'w4d28', text: "Chew on that, brute!", key: 'chew', others: ['chop', 'chase'] },
  { id: 'w4d29', text: "A big beast is due on the last wave.", key: 'last', others: ['next', 'main'] },
  { id: 'w4d30', text: "Do not let a beast slip past the gap in the hull.", key: 'gap', others: ['hole', 'crack'] },
  { id: 'w4d31', text: "Hold the line. The tide will shift soon.", key: 'shift', others: ['drop', 'rise'] },
  { id: 'w4d32', text: "Look at the fog. It is green and thick.", key: 'green', others: ['blue', 'gray'] },
  { id: 'w4d33', text: "The brute took a hit and kept on.", key: 'took', others: ['shook', 'stood'] },
  { id: 'w4d34', text: "Spread out. Do not stand in a bunch.", key: 'bunch', others: ['crowd', 'line'] },
  { id: 'w4d35', text: "The quick beast is on the road. Slow it down.", key: 'quick', others: ['weak', 'big'] },
  { id: 'w4d36', text: "A float beast drew close to the bell. Hit it!", key: 'drew', others: ['flew', 'grew'] },
  { id: 'w4d37', text: "Lob a shell at the back of the pack.", key: 'pack', others: ['crowd', 'flock'] },
  { id: 'w4d38', text: "The moon is up. Do not sleep.", key: 'moon', others: ['sun', 'tide'] },
  { id: 'w4d39', text: "Look for a clue. Where will they strike?", key: 'clue', others: ['note', 'map'] },
  { id: 'w4d40', text: "A good shot! The brute fell.", key: 'fell', others: ['fled', 'sank'] },
  { id: 'w4d41', text: "Stand by the wreck and keep your post.", key: 'post', others: ['spot', 'place'] },
  { id: 'w4d42', text: "The fog is set. Let the brute go in it.", key: 'set', others: ['spread', 'lit'] },
  { id: 'w4d43', text: "A blue glow in the fog? The mist beast is close.", key: 'blue', others: ['green', 'gray'] },
  { id: 'w4d44', text: "Wait for them to bunch up, then lob a shell.", key: 'lob', others: ['drop', 'toss'] },
  { id: 'w4d45', text: "The crew drew a map of the wreck.", key: 'map', others: ['plan', 'list'] },
  { id: 'w4d46', text: "A shell can not hit the float beast. Use a hook.", key: 'hook', others: ['net', 'spike'] },
  { id: 'w4d47', text: "Keep your health up. Hold the bell.", key: 'health', others: ['wealth', 'breath'] },
  { id: 'w4d48', text: "The wreck is safe. Hold it till the moon is high.", key: 'safe', others: ['still', 'free'] },
];

// S-202 (Claude, Dec 13): The Leviathan Deep (W4-L5), the World 4 boss level. Its own 12 cards come from
// docs/W4-L5-ORDERS-AND-SEAL.md in the rift-runners repo (0 flags); 36 more are reused from the four World 4 banks (9 each).
// The first order of a battle always comes from the 12 own cards (BOSS_OWN_ORDER_COUNT). Do not change without Claude.
export const W4_L5_OWN_ORDERS: BattleOrder[] = [
  { id: 'w4e01', text: "The sea beast is on the east road. Meet it there.", key: 'east', others: ['west', 'south'] },
  { id: 'w4e02', text: "Hit the sea beast fast. Do not let it get to the bell.", key: 'bell', others: ['boat', 'reef'] },
  { id: 'w4e03', text: "The dead crew flew in. Keep an eye on them.", key: 'flew', others: ['grew', 'threw'] },
  { id: 'w4e04', text: "You can not hit the dead crew if you do not see them.", key: 'see', others: ['spot', 'find'] },
  { id: 'w4e05', text: "Set the net boat in deep water.", key: 'deep', others: ['cool', 'slow'] },
  { id: 'w4e06', text: "Net the dead crew and drag them down.", key: 'drag', others: ['sink', 'toss'] },
  { id: 'w4e07', text: "An eel can leap past a trap. Hit it with a beam.", key: 'leap', others: ['seal', 'loop'] },
  { id: 'w4e08', text: "The eel is quick. Do not count on a pit to stop it.", key: 'quick', others: ['slow', 'weak'] },
  { id: 'w4e09', text: "Keep an eye on the west road and the east road.", key: 'west', others: ['south', 'main'] },
  { id: 'w4e10', text: "The sea beast will bring an eel pack. Get set.", key: 'pack', others: ['crew', 'wave'] },
  { id: 'w4e11', text: "Hold the west road. The east road is next.", key: 'next', others: ['last', 'then'] },
  { id: 'w4e12', text: "This is the last fight. Hold the line.", key: 'line', others: ['gate', 'post'] },
];

/** The earlier World 4 orders the boss level reuses (ids from the four World 4 banks). */
export const W4_BOSS_REUSED_IDS = [
  'w4a02', 'w4a04', 'w4a09', 'w4a10', 'w4a19', 'w4a23', 'w4a26', 'w4a29', 'w4a32',
  'w4b03', 'w4b05', 'w4b07', 'w4b13', 'w4b19', 'w4b21', 'w4b25', 'w4b30', 'w4b37',
  'w4c02', 'w4c03', 'w4c05', 'w4c15', 'w4c22', 'w4c25', 'w4c33', 'w4c44', 'w4c46',
  'w4d02', 'w4d03', 'w4d04', 'w4d05', 'w4d14', 'w4d15', 'w4d17', 'w4d29', 'w4d34',
] as const;

const W4_EARLIER_ORDERS: BattleOrder[] = [
  ...W4_L1_BATTLE_ORDERS,
  ...W4_L2_BATTLE_ORDERS,
  ...W4_L3_BATTLE_ORDERS,
  ...W4_L4_BATTLE_ORDERS,
];

export const W4_L5_BATTLE_ORDERS: BattleOrder[] = [
  ...W4_L5_OWN_ORDERS,
  ...W4_BOSS_REUSED_IDS.map((id) => W4_EARLIER_ORDERS.find((o) => o.id === id) as BattleOrder),
];

/** Cinder Gate (W5-L1) battle orders (S-234). Text source: docs/W5-L1-ORDERS.md in the director's repo. Every word uses
 * patterns taught through W5-L1 (ar and or are new) or a heart word taught through World 5. Five cards a battle. */
export const W5_L1_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w5a01', text: "Hold the gate. Do not let them past the arch.", key: 'arch', others: ['cliff', 'peak'] },
  { id: 'w5a02', text: "Flame will not harm the slug. Use frost.", key: 'frost', others: ['ice', 'mist'] },
  { id: 'w5a03', text: "Hit the slug with frost. It can not heal then.", key: 'heal', others: ['grow', 'hide'] },
  { id: 'w5a04', text: "An imp flew in. Flame will not stop it.", key: 'flew', others: ['ran', 'crept'] },
  { id: 'w5a05', text: "Hook the imp and drag it down.", key: 'hook', others: ['net', 'rope'] },
  { id: 'w5a06', text: "Do not set a trap on the bridge.", key: 'bridge', others: ['road', 'gate'] },
  { id: 'w5a07', text: "They cross on the bridge. Keep an eye on it.", key: 'cross', others: ['split', 'bend'] },
  { id: 'w5a08', text: "Start the charge! Now!", key: 'charge', others: ['march', 'dash'] },
  { id: 'w5a09', text: "A spark lit the torch.", key: 'spark', others: ['flash', 'coal'] },
  { id: 'w5a10', text: "Set the frost by the arch. Slow them down.", key: 'slow', others: ['stop', 'trap'] },
  { id: 'w5a11', text: "Stand on the rock and aim.", key: 'rock', others: ['ledge', 'hill'] },
  { id: 'w5a12', text: "The ash is thick. Look hard.", key: 'ash', others: ['smoke', 'dust'] },
  { id: 'w5a13', text: "Smoke is up from the pit. Get set.", key: 'pit', others: ['hole', 'cave'] },
  { id: 'w5a14', text: "Hold the north road.", key: 'north', others: ['south', 'east'] },
  { id: 'w5a15', text: "Hold the south road.", key: 'south', others: ['north', 'west'] },
  { id: 'w5a16', text: "The imp is fast. Shoot it down.", key: 'fast', others: ['slow', 'weak'] },
  { id: 'w5a17', text: "Do not let the slug get to the gate.", key: 'slug', others: ['brute', 'beast'] },
  { id: 'w5a18', text: "The slug grew back. Hit it with frost.", key: 'grew', others: ['flew', 'drew'] },
  { id: 'w5a19', text: "Set fog on the road. It will keep the slug weak.", key: 'weak', others: ['slow', 'sick'] },
  { id: 'w5a20', text: "A float beast is up. Zap will not harm it.", key: 'zap', others: ['flame', 'frost'] },
  { id: 'w5a21', text: "The dead crew is back. Get an eye on it.", key: 'dead', others: ['lost', 'sea'] },
  { id: 'w5a22', text: "You can not hit what you can not see. Look close.", key: 'see', others: ['find', 'spot'] },
  { id: 'w5a23', text: "The brute has a thick shell. Flame will melt it.", key: 'shell', others: ['skin', 'hide'] },
  { id: 'w5a24', text: "Now! Hit them hard!", key: 'hard', others: ['fast', 'quick'] },
  { id: 'w5a25', text: "The forge is hot. Keep it lit.", key: 'forge', others: ['torch', 'stove'] },
  { id: 'w5a26', text: "A dark storm is on the way.", key: 'storm', others: ['cloud', 'wind'] },
  { id: 'w5a27', text: "Mark the spot. They will be back.", key: 'mark', others: ['find', 'pick'] },
  { id: 'w5a28', text: "The lord of the forge sent them.", key: 'lord', others: ['king', 'boss'] },
  { id: 'w5a29', text: "Stand strong. Do not run.", key: 'strong', others: ['still', 'bold'] },
  { id: 'w5a30', text: "The quick beast is on the road. Slow it down.", key: 'quick', others: ['big', 'float'] },
  { id: 'w5a31', text: "Think it out. Frost for the slug.", key: 'think', others: ['plan', 'pick'] },
  { id: 'w5a32', text: "The bridge is hot. Do not stand on it.", key: 'hot', others: ['cold', 'wet'] },
  { id: 'w5a33', text: "Let the slug cross. Then hit it with frost.", key: 'cross', others: ['pass', 'stop'] },
  { id: 'w5a34', text: "Do not spend the frost on the imp.", key: 'spend', others: ['save', 'keep'] },
  { id: 'w5a35', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'coin'] },
  { id: 'w5a36', text: "A big slug is at the back of the pack.", key: 'back', others: ['end', 'top'] },
  { id: 'w5a37', text: "The sun is red with ash.", key: 'red', others: ['black', 'gray'] },
  { id: 'w5a38', text: "Hold this part of the road.", key: 'part', others: ['bend', 'end'] },
  { id: 'w5a39', text: "A horn! They will charge.", key: 'horn', others: ['drum', 'bell'] },
  { id: 'w5a40', text: "The torch will not stop the imp.", key: 'torch', others: ['lamp', 'flame'] },
  { id: 'w5a41', text: "Keep the frost on the slug.", key: 'keep', others: ['set', 'aim'] },
  { id: 'w5a42', text: "Look up! An imp is on the wind.", key: 'wind', others: ['smoke', 'rain'] },
  { id: 'w5a43', text: "A good shot. The slug fell.", key: 'fell', others: ['fled', 'sank'] },
  { id: 'w5a44', text: "Look to the far road. Is it safe?", key: 'far', others: ['next', 'west'] },
  { id: 'w5a45', text: "The yard by the gate is a good spot.", key: 'yard', others: ['camp', 'ledge'] },
  { id: 'w5a46', text: "Hit them hard and fast.", key: 'fast', others: ['slow', 'late'] },
  { id: 'w5a47', text: "A sharp rock fell on the road.", key: 'sharp', others: ['flat', 'big'] },
  { id: 'w5a48', text: "The gate is safe. Good job!", key: 'job', others: ['run', 'shot'] },
];

/** Lava Steps (W5-L2) battle orders (S-247). Text source: docs/W5-L2-ORDERS.md in the director's repo. Every word uses
 * patterns taught through W5-L2 (er, ir and ur are new) or a heart word taught through World 5. Five cards a battle,
 * taking turns with the scout reports (src/data/scoutReports.ts). */
export const W5_L2_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w5b01', text: "Hold the shrine. Do not let them pass.", key: 'shrine', others: ['gate', 'ledge'] },
  { id: 'w5b02', text: "A drake is up. Aim a burst at it.", key: 'burst', others: ['shot', 'dart'] },
  { id: 'w5b03', text: "The drake has thick skin. Hit it hard.", key: 'skin', others: ['shell', 'hide'] },
  { id: 'w5b04', text: "Flame will not hurt a mite.", key: 'hurt', others: ['stop', 'slow'] },
  { id: 'w5b05', text: "A mite is quick. Zap the mite herd on the road.", key: 'herd', others: ['flock', 'pack'] },
  { id: 'w5b06', text: "Do not set a trap on the bridge.", key: 'bridge', others: ['road', 'step'] },
  { id: 'w5b07', text: "The road will bend at the cliff. Hold the bend.", key: 'cliff', others: ['pool', 'gate'] },
  { id: 'w5b08', text: "The step is hot. Stay back from the edge.", key: 'edge', others: ['pool', 'path'] },
  { id: 'w5b09', text: "The first wave is here. Get set!", key: 'first', others: ['third', 'last'] },
  { id: 'w5b10', text: "The third step is steep. Look out.", key: 'third', others: ['first', 'last'] },
  { id: 'w5b11', text: "Burst the drake. Bring it down.", key: 'drake', others: ['slug', 'brute'] },
  { id: 'w5b12', text: "The mite herd will swirl down the step.", key: 'swirl', others: ['creep', 'dash'] },
  { id: 'w5b13', text: "The mite herd is on the way.", key: 'herd', others: ['flock', 'pack'] },
  { id: 'w5b14', text: "The drake will curve in from the west.", key: 'curve', others: ['dive', 'glide'] },
  { id: 'w5b15', text: "Stand firm. Do not run.", key: 'firm', others: ['still', 'fast'] },
  { id: 'w5b16', text: "The hot pool will burn. Do not set up by it.", key: 'burn', others: ['melt', 'glow'] },
  { id: 'w5b17', text: "Hit the drake first. Then the mite herd.", key: 'first', others: ['last', 'next'] },
  { id: 'w5b18', text: "The slug is back. Use frost.", key: 'frost', others: ['flame', 'zap'] },
  { id: 'w5b19', text: "Fog on the road will keep the slug weak.", key: 'fog', others: ['frost', 'flame'] },
  { id: 'w5b20', text: "A bird? No! It is a drake!", key: 'bird', others: ['bat', 'hawk'] },
  { id: 'w5b21', text: "Turn and face them.", key: 'turn', others: ['run', 'hide'] },
  { id: 'w5b22', text: "The dirt is black with ash.", key: 'dirt', others: ['rock', 'road'] },
  { id: 'w5b23', text: "The imp is fast. Shoot it down.", key: 'imp', others: ['mite', 'drake'] },
  { id: 'w5b24', text: "A float beast is up. Zap will not harm it.", key: 'harm', others: ['slow', 'stop'] },
  { id: 'w5b25', text: "Do not spend it all at the start.", key: 'start', others: ['end', 'top'] },
  { id: 'w5b26', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'card'] },
  { id: 'w5b27', text: "The step is slick with ash.", key: 'slick', others: ['hot', 'safe'] },
  { id: 'w5b28', text: "A big drake is at the back of the pack.", key: 'back', others: ['top', 'end'] },
  { id: 'w5b29', text: "Burst them at the turn.", key: 'turn', others: ['bridge', 'gate'] },
  { id: 'w5b30', text: "They lurk at the top step.", key: 'lurk', others: ['hide', 'wait'] },
  { id: 'w5b31', text: "The mite herd will churn up the dirt.", key: 'churn', others: ['stir', 'dig'] },
  { id: 'w5b32', text: "The brute has a thick shell. Flame will melt it.", key: 'shell', others: ['skin', 'hide'] },
  { id: 'w5b33', text: "Hold the bend by the pool.", key: 'pool', others: ['cliff', 'gate'] },
  { id: 'w5b34', text: "The surge is close! Get set!", key: 'surge', others: ['storm', 'herd'] },
  { id: 'w5b35', text: "Hurl a burst at the drake.", key: 'hurl', others: ['aim', 'lob'] },
  { id: 'w5b36', text: "The third wave will be big.", key: 'third', others: ['first', 'last'] },
  { id: 'w5b37', text: "A drake is up high. Look up!", key: 'high', others: ['low', 'close'] },
  { id: 'w5b38', text: "Keep the burst on the drake.", key: 'burst', others: ['frost', 'flame'] },
  { id: 'w5b39', text: "The ash is thick. A storm is close.", key: 'storm', others: ['surge', 'wind'] },
  { id: 'w5b40', text: "A good shot. The drake fell.", key: 'fell', others: ['fled', 'sank'] },
  { id: 'w5b41', text: "The mite herd will hurt the shrine. Stop it!", key: 'shrine', others: ['gate', 'bridge'] },
  { id: 'w5b42', text: "Think it out. A burst for the drake.", key: 'burst', others: ['frost', 'zap'] },
  { id: 'w5b43', text: "The quick beast is on the road. Slow it down.", key: 'slow', others: ['shoot', 'stop'] },
  { id: 'w5b44', text: "Stand on the step and aim.", key: 'step', others: ['bridge', 'cliff'] },
  { id: 'w5b45', text: "Turn the burst on the first drake.", key: 'first', others: ['last', 'big'] },
  { id: 'w5b46', text: "Each step down is a step close to the shrine.", key: 'close', others: ['far', 'next'] },
  { id: 'w5b47', text: "The hot rock will burn. Cross on the bridge.", key: 'cross', others: ['stand', 'wait'] },
  { id: 'w5b48', text: "The shrine is safe. Good job!", key: 'safe', others: ['lost', 'hit'] },
];

/** Obsidian Hall (W5-L3) battle orders (S-257). Text source: docs/W5-L3-ORDERS.md in the director's repo. Every word uses
 * patterns taught through W5-L3 (ore, oar and the w rule are new) or a heart word taught through World 5. Five cards a
 * battle, taking turns with the scout reports (src/data/scoutReports.ts). */
export const W5_L3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w5c01', text: "Hold the throne. Do not let them pass.", key: 'throne', others: ['gate', 'wall'] },
  { id: 'w5c02', text: "The knight has a thick shell. Aim the beam at it.", key: 'beam', others: ['burst', 'dart'] },
  { id: 'w5c03', text: "A shade is in the smoke. You can not see it.", key: 'smoke', others: ['ash', 'dust'] },
  { id: 'w5c04', text: "Keep an eye on the road. Then you will see the shade.", key: 'eye', others: ['hand', 'foot'] },
  { id: 'w5c05', text: "The west road and the east road join. Hold the join.", key: 'join', others: ['bend', 'end'] },
  { id: 'w5c06', text: "A dart will not harm the knight.", key: 'dart', others: ['zap', 'beam'] },
  { id: 'w5c07', text: "The beam can jump from beast to beast.", key: 'jump', others: ['slip', 'hop'] },
  { id: 'w5c08', text: "The first wave is here. Get set!", key: 'first', others: ['third', 'last'] },
  { id: 'w5c09', text: "Watch the west road.", key: 'west', others: ['east', 'north'] },
  { id: 'w5c10', text: "Watch the east road too.", key: 'east', others: ['west', 'north'] },
  { id: 'w5c11', text: "The shade will swarm the throne.", key: 'swarm', others: ['skip', 'pass'] },
  { id: 'w5c12', text: "Sound the horn. Warn the squad.", key: 'horn', others: ['bell', 'drum'] },
  { id: 'w5c13', text: "More will come. Hold firm.", key: 'more', others: ['less', 'few'] },
  { id: 'w5c14', text: "Score a hit on the knight.", key: 'score', others: ['miss', 'drop'] },
  { id: 'w5c15', text: "The knight is slow, but it is hard to stop.", key: 'slow', others: ['quick', 'big'] },
  { id: 'w5c16', text: "The shade is quick. Keep an eye out for it.", key: 'quick', others: ['slow', 'big'] },
  { id: 'w5c17', text: "Keep a store of cash for the next wave.", key: 'store', others: ['bit', 'scrap'] },
  { id: 'w5c18', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'card'] },
  { id: 'w5c19', text: "A worm in the wall? No! It is a shade!", key: 'worm', others: ['bug', 'snake'] },
  { id: 'w5c20', text: "Want more? Read more.", key: 'read', others: ['run', 'hide'] },
  { id: 'w5c21', text: "The imp flock will soar up high.", key: 'soar', others: ['sink', 'crawl'] },
  { id: 'w5c22', text: "The drake will roar and dive.", key: 'roar', others: ['hiss', 'growl'] },
  { id: 'w5c23', text: "Hit the drake with a burst.", key: 'burst', others: ['dart', 'zap'] },
  { id: 'w5c24', text: "The slug is back. Use frost.", key: 'frost', others: ['flame', 'zap'] },
  { id: 'w5c25', text: "Flame will not hurt a mite.", key: 'mite', others: ['knight', 'drake'] },
  { id: 'w5c26', text: "The floor is black glass.", key: 'glass', others: ['stone', 'sand'] },
  { id: 'w5c27', text: "Swap the beam to the knight.", key: 'swap', others: ['save', 'lock'] },
  { id: 'w5c28', text: "The worst wave is next.", key: 'worst', others: ['best', 'last'] },
  { id: 'w5c29', text: "The knight wore black.", key: 'wore', others: ['lost', 'had'] },
  { id: 'w5c30', text: "Stand by the wall and aim.", key: 'wall', others: ['pool', 'gate'] },
  { id: 'w5c31', text: "The pool is hot. Stay back from the edge.", key: 'pool', others: ['wall', 'road'] },
  { id: 'w5c32', text: "The mite herd is on the way.", key: 'herd', others: ['flock', 'pack'] },
  { id: 'w5c33', text: "The beam will hit three in a row.", key: 'three', others: ['two', 'five'] },
  { id: 'w5c34', text: "Keep the throne safe. It is worth it.", key: 'worth', others: ['lost', 'cheap'] },
  { id: 'w5c35', text: "The shade can slip past. Look hard.", key: 'slip', others: ['jump', 'stop'] },
  { id: 'w5c36', text: "Keep an eye on the join.", key: 'join', others: ['bend', 'end'] },
  { id: 'w5c37', text: "The knight is big and slow. Wear it down.", key: 'wear', others: ['lift', 'help'] },
  { id: 'w5c38', text: "The war horn will sound. Get set!", key: 'war', others: ['bell', 'drum'] },
  { id: 'w5c39', text: "A good shot. The knight fell.", key: 'fell', others: ['fled', 'won'] },
  { id: 'w5c40', text: "Think it out. A beam for the knight.", key: 'beam', others: ['burst', 'dart'] },
  { id: 'w5c41', text: "Make the first move.", key: 'move', others: ['wait', 'nap'] },
  { id: 'w5c42', text: "The smoke is thick. A shade is in it.", key: 'thick', others: ['thin', 'dim'] },
  { id: 'w5c43', text: "Watch for the shade at the back of the pack.", key: 'back', others: ['top', 'end'] },
  { id: 'w5c44', text: "Hit the knight first. Then the shade.", key: 'knight', others: ['mite', 'drake'] },
  { id: 'w5c45', text: "Hold the throne. Do not let them win.", key: 'win', others: ['quit', 'flee'] },
  { id: 'w5c46', text: "A wasp? No! It is an imp!", key: 'wasp', others: ['bat', 'hawk'] },
  { id: 'w5c47', text: "The world is at war. Do your work.", key: 'work', others: ['sleep', 'game'] },
  { id: 'w5c48', text: "The throne is safe. Good job!", key: 'safe', others: ['lost', 'hit'] },
];

/** Charger Ridge (W5-L4) battle orders (S-271). Text source: docs/W5-L4-ORDERS.md in the director's repo. Every word uses
 * patterns taught through W5-L4 (air, are, ear and eer are new) or a heart word taught through World 5. Five cards a
 * battle, taking turns with the scout reports (src/data/scoutReports.ts). Do not change an order, key or choice without Claude. */
export const W5_L4_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w5d01', text: "Hold the flare. Do not let them near.", key: 'flare', others: ['gate', 'wall'] },
  { id: 'w5d02', text: "The rock beast will charge if you hit it.", key: 'charge', others: ['crawl', 'sleep'] },
  { id: 'w5d03', text: "A shock from the trap will stop the charge.", key: 'shock', others: ['blast', 'burn'] },
  { id: 'w5d04', text: "Set the trap on the road. It will stun the beast.", key: 'stun', others: ['heal', 'feed'] },
  { id: 'w5d05', text: "There is a west road and an east road. Take care of each.", key: 'care', others: ['cheer', 'dare'] },
  { id: 'w5d06', text: "The hound pack is fast. Be on the watch.", key: 'fast', others: ['slow', 'late'] },
  { id: 'w5d07', text: "A burn will not harm the hound much.", key: 'burn', others: ['zap', 'shock'] },
  { id: 'w5d08', text: "The first wave is near. Get set!", key: 'near', others: ['far', 'lost'] },
  { id: 'w5d09', text: "Watch the west ridge.", key: 'west', others: ['east', 'north'] },
  { id: 'w5d10', text: "Watch the east ridge too.", key: 'east', others: ['west', 'north'] },
  { id: 'w5d11', text: "Do not hit the beast on the long run. It will charge.", key: 'long', others: ['short', 'steep'] },
  { id: 'w5d12', text: "Stop the beast at the bend. Then strike hard.", key: 'bend', others: ['end', 'top'] },
  { id: 'w5d13', text: "Set one trap on each road. Pick the spot with care.", key: 'care', others: ['luck', 'speed'] },
  { id: 'w5d14', text: "The beast has a hard hide. It can take a hit.", key: 'hide', others: ['horn', 'tail'] },
  { id: 'w5d15', text: "Do not stand and stare. Act fast!", key: 'stare', others: ['sleep', 'sit'] },
  { id: 'w5d16', text: "Keep a spare stash of cash for the next wave.", key: 'spare', others: ['last', 'big'] },
  { id: 'w5d17', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'card'] },
  { id: 'w5d18', text: "The air is thick with ash.", key: 'air', others: ['smoke', 'dust'] },
  { id: 'w5d19', text: "A bear? No! It is a rock beast!", key: 'bear', others: ['deer', 'hare'] },
  { id: 'w5d20', text: "The hound will dash at the flare.", key: 'dash', others: ['crawl', 'creep'] },
  { id: 'w5d21', text: "Cheer! The beast fell.", key: 'cheer', others: ['groan', 'sneer'] },
  { id: 'w5d22', text: "The drake will soar in the air.", key: 'soar', others: ['sink', 'crawl'] },
  { id: 'w5d23', text: "The mite herd is near.", key: 'herd', others: ['flock', 'pack'] },
  { id: 'w5d24', text: "Have no fear. Hold the ridge.", key: 'fear', others: ['hope', 'pain'] },
  { id: 'w5d25', text: "The gorge is deep. No beast can cross it.", key: 'deep', others: ['flat', 'wide'] },
  { id: 'w5d26', text: "Keep an eye on the road. A shade can hide in the smoke.", key: 'smoke', others: ['ash', 'dust'] },
  { id: 'w5d27', text: "The knight is back. A dart will not harm it.", key: 'dart', others: ['zap', 'beam'] },
  { id: 'w5d28', text: "The worst wave is next. Be clear on the plan.", key: 'clear', others: ['dim', 'lost'] },
  { id: 'w5d29', text: "Share the work. Do not use just one kind.", key: 'share', others: ['hoard', 'skip'] },
  { id: 'w5d30', text: "The beast will glare and paw the dirt.", key: 'glare', others: ['grin', 'nap'] },
  { id: 'w5d31', text: "Do not let the hound slip past.", key: 'slip', others: ['jump', 'stop'] },
  { id: 'w5d32', text: "The trap is a snare. It will stop the rush.", key: 'snare', others: ['net', 'pit'] },
  { id: 'w5d33', text: "The hound has a sharp bite.", key: 'sharp', others: ['dull', 'soft'] },
  { id: 'w5d34', text: "Clear the road. Then clear the next.", key: 'clear', others: ['fill', 'block'] },
  { id: 'w5d35', text: "The beast will veer at the bend.", key: 'veer', others: ['stop', 'spin'] },
  { id: 'w5d36', text: "Keep the flare safe. It is the last hope.", key: 'hope', others: ['wish', 'plan'] },
  { id: 'w5d37', text: "One hound is near. The pack is near too.", key: 'pack', others: ['herd', 'flock'] },
  { id: 'w5d38', text: "Hit the beast with a shock. It will freeze for a bit.", key: 'freeze', others: ['melt', 'run'] },
  { id: 'w5d39', text: "The ridge is steep. The beast will charge down it.", key: 'steep', others: ['flat', 'low'] },
  { id: 'w5d40', text: "Strike the beast at the bend, not on the run.", key: 'strike', others: ['miss', 'skip'] },
  { id: 'w5d41', text: "Think it out. A trap for the beast.", key: 'trap', others: ['beam', 'dart'] },
  { id: 'w5d42', text: "Make the first move.", key: 'move', others: ['wait', 'nap'] },
  { id: 'w5d43', text: "The hound is quick. It will not wait.", key: 'quick', others: ['slow', 'big'] },
  { id: 'w5d44', text: "Stop the beast first. Then the hound.", key: 'first', others: ['last', 'next'] },
  { id: 'w5d45', text: "Hold the flare. Do not let them win.", key: 'win', others: ['quit', 'flee'] },
  { id: 'w5d46', text: "A deer? No! It is a hound!", key: 'deer', others: ['bear', 'hare'] },
  { id: 'w5d47', text: "The trap can not stop the drake. The drake is in the air.", key: 'air', others: ['road', 'ground'] },
  { id: 'w5d48', text: "The flare is safe. Good job!", key: 'safe', others: ['lost', 'hit'] },
];

// S-277 (Claude, Dec 17): Titan Forge, the World 5 boss. Text source: docs/W5-L5-ORDERS-AND-SEAL.md.
export const W5_L5_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w5e01', text: "Hold the flare. The forge lord is near.", key: 'flare', others: ['gate', 'wall'] },
  { id: 'w5e02', text: "The forge lord is huge. The lord has a hide of hard stone.", key: 'stone', others: ['wood', 'ice'] },
  { id: 'w5e03', text: "Burn will not harm the blaze. Use frost on it.", key: 'frost', others: ['smoke', 'ash'] },
  { id: 'w5e04', text: "Frost will hurt the blaze a lot more.", key: 'hurt', others: ['heal', 'help'] },
  { id: 'w5e05', text: "A flame or a torch will not hurt the blaze.", key: 'torch', others: ['trap', 'net'] },
  { id: 'w5e06', text: "The sun torch can scorch a big part of the road.", key: 'scorch', others: ['skip', 'cool'] },
  { id: 'w5e07', text: "Set the sun torch at a turn in the road.", key: 'turn', others: ['top', 'stop'] },
  { id: 'w5e08', text: "The road is a big curl out of the forge. Watch each turn.", key: 'curl', others: ['wall', 'hole'] },
  { id: 'w5e09', text: "The rift is in the heart of the forge.", key: 'heart', others: ['back', 'top'] },
  { id: 'w5e10', text: "The forge lord will rise at the last wave.", key: 'rise', others: ['drop', 'sleep'] },
  { id: 'w5e11', text: "Hurt the forge lord, and it will slam the ground. The slam can freeze what is next to it.", key: 'freeze', others: ['melt', 'heal'] },
  { id: 'w5e12', text: "Keep frost by the road for the blaze.", key: 'road', others: ['gate', 'cliff'] },
  { id: 'w5e13', text: "The lord is slow, but it can take a lot of harm.", key: 'slow', others: ['fast', 'quick'] },
  { id: 'w5e14', text: "No one can hold the forge lord in place. It is too big.", key: 'big', others: ['thin', 'weak'] },
  { id: 'w5e15', text: "Strike the lord hard and fast.", key: 'strike', others: ['skip', 'miss'] },
  { id: 'w5e16', text: "The air is thick with ash and smoke.", key: 'smoke', others: ['rain', 'snow'] },
  { id: 'w5e17', text: "Keep a spare stash for the last wave.", key: 'spare', others: ['lost', 'wet'] },
  { id: 'w5e18', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'card'] },
  { id: 'w5e19', text: "The forge is hot. Stand firm.", key: 'firm', others: ['back', 'still'] },
  { id: 'w5e20', text: "Do not use just one kind. Share the work.", key: 'share', others: ['skip', 'hoard'] },
  { id: 'w5e21', text: "The blaze will slip past if you are slow.", key: 'past', others: ['back', 'home'] },
  { id: 'w5e22', text: "The drake will soar in the air. Look up!", key: 'soar', others: ['sink', 'swim'] },
  { id: 'w5e23', text: "A shade can hide in the smoke. Keep an eye out.", key: 'hide', others: ['sing', 'heal'] },
  { id: 'w5e24', text: "The knight has a hard shell. A dart will not harm it.", key: 'shell', others: ['wing', 'tail'] },
  { id: 'w5e25', text: "The rock beast will charge if you hit it.", key: 'charge', others: ['sleep', 'crawl'] },
  { id: 'w5e26', text: "The slug will heal. Stop the heal with frost.", key: 'heal', others: ['sing', 'swim'] },
  { id: 'w5e27', text: "The mite herd is near. A swarm is on the way.", key: 'swarm', others: ['storm', 'cart'] },
  { id: 'w5e28', text: "The hound pack is fast. Be on the watch.", key: 'watch', others: ['run', 'road'] },
  { id: 'w5e29', text: "The worst wave is next. Be clear on the plan.", key: 'plan', others: ['map', 'job'] },
  { id: 'w5e30', text: "The flare is the last hope. Keep it safe.", key: 'safe', others: ['lost', 'hot'] },
  { id: 'w5e31', text: "The forge lord has a roar like a storm.", key: 'roar', others: ['hiss', 'song'] },
  { id: 'w5e32', text: "Each turn of the road is a spot to strike.", key: 'spot', others: ['time', 'tool'] },
  { id: 'w5e33', text: "The first wave is here. Get set!", key: 'first', others: ['last', 'next'] },
  { id: 'w5e34', text: "A star fell from the dark. It is a spark from the forge.", key: 'spark', others: ['stone', 'bird'] },
  { id: 'w5e35', text: "Stern work will win the fight.", key: 'win', others: ['flee', 'quit'] },
  { id: 'w5e36', text: "The forge lord is hurt. Do not stop now!", key: 'hurt', others: ['lost', 'well'] },
  { id: 'w5e37', text: "Turn the heat on the lord.", key: 'heat', others: ['frost', 'light'] },
  { id: 'w5e38', text: "The blaze is near the flare. Stop it!", key: 'near', others: ['far', 'west'] },
  { id: 'w5e39', text: "Cheer! The forge went still.", key: 'still', others: ['loud', 'red'] },
  { id: 'w5e40', text: "The rift will shut if you hold out. Good work!", key: 'shut', others: ['grow', 'glow'] },
];

/** Levels whose bank starts with their own cards: the first order of a battle comes from these (the boss level). */
export const BOSS_OWN_ORDER_COUNT: Partial<Record<LevelId, number>> = { 'w4-l5': W4_L5_OWN_ORDERS.length };

/** Which orders a level draws from. Stormspire Keep has its own bank since S-149, Saltglass Shore since S-160,
 * The Mirror Shoals since S-167, Siren Reef since S-176, Barnacle Wreck since S-188, The Leviathan Deep since S-202,
 * Cinder Gate since S-234, Lava Steps since S-247. */
// S-292 (Claude, Dec 18): Skyport Docks battle orders, from docs/W6-L1-ORDERS.md (48, checked decodable for W6-L1 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w6l1_orders.py). The Sky Glider is "the wing", the Hover
// Bot "the bot", the Rift Anchor "the airport". Do not change an order, key or choice without Claude.
export const W6_L1_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w6a01', text: "Hold the airport. Do not let them in.", key: 'airport', others: ['market', 'garden'] },
  { id: 'w6a02', text: "The wing will glide in from the west dock.", key: 'west', others: ['east', 'north'] },
  { id: 'w6a03', text: "A bot is near. It has a hard shell.", key: 'shell', others: ['wing', 'tail'] },
  { id: 'w6a04', text: "The drone can reach the bot on the long bridge.", key: 'bridge', others: ['ledge', 'ridge'] },
  { id: 'w6a05', text: "There is a west dock and an east dock. Watch each one.", key: 'dock', others: ['shore', 'gate'] },
  { id: 'w6a06', text: "The west road and the east road meet at the hub. Then one road will lead to the airport.", key: 'hub', others: ['top', 'end'] },
  { id: 'w6a07', text: "No one can build out in the air.", key: 'build', others: ['stand', 'sit'] },
  { id: 'w6a08', text: "Attack the wing on the long bridge.", key: 'attack', others: ['follow', 'forget'] },
  { id: 'w6a09', text: "Send a drone to attack.", key: 'drone', others: ['bot', 'wing'] },
  { id: 'w6a10', text: "The target is the bot. Hit it hard.", key: 'target', others: ['signal', 'problem'] },
  { id: 'w6a11', text: "A zap will pass the shell on the bot.", key: 'zap', others: ['dart', 'burn'] },
  { id: 'w6a12', text: "A dart will not do much to the shell.", key: 'dart', others: ['zap', 'blast'] },
  { id: 'w6a13', text: "Wait for the signal. Then strike!", key: 'signal', others: ['target', 'button'] },
  { id: 'w6a14', text: "The first wave is near. Get set!", key: 'first', others: ['last', 'next'] },
  { id: 'w6a15', text: "The drone bay can reach a long way.", key: 'reach', others: ['miss', 'stop'] },
  { id: 'w6a16', text: "The wing is fast. Do not forget it.", key: 'forget', others: ['follow', 'collect'] },
  { id: 'w6a17', text: "The bot is slow, but it can take a big hit.", key: 'slow', others: ['fast', 'quick'] },
  { id: 'w6a18', text: "Short on cash? Read a rune.", key: 'rune', others: ['note', 'card'] },
  { id: 'w6a19', text: "Keep cash in the basket for the next wave.", key: 'basket', others: ['bottom', 'cannon'] },
  { id: 'w6a20', text: "Use the hub. It is the best spot.", key: 'best', others: ['worst', 'last'] },
  { id: 'w6a21', text: "A drone can strike at the bottom of the bridge.", key: 'bottom', others: ['border', 'basket'] },
  { id: 'w6a22', text: "Look out! A wing is in the sunlight.", key: 'sunlight', others: ['moonlight', 'midnight'] },
  { id: 'w6a23', text: "The bot is made of plastic and tin.", key: 'plastic', others: ['silver', 'garden'] },
  { id: 'w6a24', text: "Escape? No! Hold the dock!", key: 'escape', others: ['attack', 'rescue'] },
  { id: 'w6a25', text: "The hound pack is back. It is fast.", key: 'hound', others: ['bot', 'wing'] },
  { id: 'w6a26', text: "The rock beast will charge if you hit it.", key: 'charge', others: ['crawl', 'sleep'] },
  { id: 'w6a27', text: "A shade can hide in the smoke. Keep an eye out.", key: 'smoke', others: ['ash', 'dust'] },
  { id: 'w6a28', text: "The blaze beast is back. Frost will harm it a lot.", key: 'frost', others: ['flame', 'zap'] },
  { id: 'w6a29', text: "Follow the road with the drone.", key: 'follow', others: ['forget', 'attack'] },
  { id: 'w6a30', text: "The drone will follow the wing.", key: 'wing', others: ['bot', 'shade'] },
  { id: 'w6a31', text: "It is midnight. The moonlight is dim.", key: 'midnight', others: ['sunset', 'sunlight'] },
  { id: 'w6a32', text: "A storm will blow in from the east.", key: 'storm', others: ['wind', 'rain'] },
  { id: 'w6a33', text: "The airship is in contact. Help is near.", key: 'airship', others: ['airport', 'spaceship'] },
  { id: 'w6a34', text: "Collect the cash from the wave.", key: 'collect', others: ['forget', 'connect'] },
  { id: 'w6a35', text: "Set a cannon at the hub. It will hit the bot.", key: 'cannon', others: ['magnet', 'basket'] },
  { id: 'w6a36', text: "This is a common bot. Do not fret.", key: 'common', others: ['normal', 'perfect'] },
  { id: 'w6a37', text: "Do not use just one kind.", key: 'kind', others: ['wave', 'spot'] },
  { id: 'w6a38', text: "Watch the border of the dock.", key: 'border', others: ['bottom', 'pattern'] },
  { id: 'w6a39', text: "The lookout saw a wing at sunset.", key: 'sunset', others: ['sunrise', 'midnight'] },
  { id: 'w6a40', text: "The wing will dive at the airport.", key: 'dive', others: ['crawl', 'sleep'] },
  { id: 'w6a41', text: "Problem? Think it out. Then act.", key: 'problem', others: ['contest', 'pattern'] },
  { id: 'w6a42', text: "Do not let the bot crash in the airport.", key: 'crash', others: ['wait', 'nap'] },
  { id: 'w6a43', text: "A magnet will not stop the bot.", key: 'magnet', others: ['cannon', 'helmet'] },
  { id: 'w6a44', text: "Stop the wing first. Then the bot.", key: 'first', others: ['last', 'next'] },
  { id: 'w6a45', text: "Hold the dock. Do not let them win.", key: 'win', others: ['quit', 'flee'] },
  { id: 'w6a46', text: "The bridge is long. The drone can reach it.", key: 'long', others: ['short', 'thin'] },
  { id: 'w6a47', text: "The wing is in the air. A trap will not stop it.", key: 'trap', others: ['drone', 'dart'] },
  { id: 'w6a48', text: "The airport is safe. Good job!", key: 'safe', others: ['lost', 'hit'] },
];

// S-308 (Claude, Dec 19): Hangar Nine battle orders, from docs/W6-L2-ORDERS.md (48, checked decodable for W6-L2 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w6l2_orders.py). The Jet Trooper is "the jet", the
// Riot Mech "the tank", the hangar "the base", the Rift Anchor "the radar post". Do not change an order, key or
// choice without Claude.
export const W6_L2_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w6b01', text: "Defend the base. Do not let them in.", key: 'defend', others: ['attack', 'forget'] },
  { id: 'w6b02', text: "The jet will fly in from the west door.", key: 'fly', others: ['try', 'cry'] },
  { id: 'w6b03', text: "A tank is near. It is heavy and slow.", key: 'heavy', others: ['tiny', 'happy'] },
  { id: 'w6b04', text: "The sonic cannon can push the tank back.", key: 'sonic', others: ['solid', 'silent'] },
  { id: 'w6b05', text: "Protect the radar post at the end of the runway.", key: 'protect', others: ['forget', 'collect'] },
  { id: 'w6b06', text: "The west road and the east road meet at the runway.", key: 'runway', others: ['railway', 'railroad'] },
  { id: 'w6b07', text: "No one can build in the open sky.", key: 'open', others: ['broken', 'secret'] },
  { id: 'w6b08', text: "The pilot of the jet is a robot.", key: 'pilot', others: ['tiger', 'hero'] },
  { id: 'w6b09', text: "The jet is quick. Try to slow it.", key: 'try', others: ['cry', 'fly'] },
  { id: 'w6b10', text: "The tank has a metal coat and a hard shell.", key: 'metal', others: ['model', 'planet'] },
  { id: 'w6b11', text: "A zap can pass the shell of the tank.", key: 'zap', others: ['dart', 'burn'] },
  { id: 'w6b12', text: "Push the tank back. Then hit it hard.", key: 'push', others: ['pull', 'lift'] },
  { id: 'w6b13', text: "Begin! The first wave is here.", key: 'begin', others: ['finish', 'forget'] },
  { id: 'w6b14', text: "Save a bonus for the final wave.", key: 'final', others: ['first', 'next'] },
  { id: 'w6b15', text: "The radar has a jet on it.", key: 'radar', others: ['music', 'robot'] },
  { id: 'w6b16', text: "Stay silent. A jet is near.", key: 'silent', others: ['sunny', 'funny'] },
  { id: 'w6b17', text: "A hero will never quit.", key: 'never', others: ['seven', 'river'] },
  { id: 'w6b18', text: "Hide the report and you can win a bonus.", key: 'bonus', others: ['basket', 'button'] },
  { id: 'w6b19', text: "A pack of seven will fly in.", key: 'seven', others: ['twenty', 'fifty'] },
  { id: 'w6b20', text: "The tank is solid. A dart will not do much.", key: 'solid', others: ['silent', 'sunny'] },
  { id: 'w6b21', text: "Do not let a robot visit the radar post.", key: 'visit', others: ['finish', 'limit'] },
  { id: 'w6b22', text: "Focus on the tank. It can take a big hit.", key: 'focus', others: ['music', 'bonus'] },
  { id: 'w6b23', text: "The second wave is near. Get set!", key: 'second', others: ['seven', 'sixty'] },
  { id: 'w6b24', text: "Twenty in this wave! Hold the runway.", key: 'twenty', others: ['sixty', 'fifty'] },
  { id: 'w6b25', text: "The wing is back. It is thin and fast.", key: 'wing', others: ['bot', 'jet'] },
  { id: 'w6b26', text: "The bot is back. It still has a shell.", key: 'shell', others: ['wing', 'tail'] },
  { id: 'w6b27', text: "The hound pack is back. It can jump a trap.", key: 'jump', others: ['stop', 'miss'] },
  { id: 'w6b28', text: "The blaze beast is back. Frost will harm it a lot.", key: 'frost', others: ['flame', 'zap'] },
  { id: 'w6b29', text: "You can set two of the sonic cannon. That is the limit.", key: 'limit', others: ['level', 'model'] },
  { id: 'w6b30', text: "It is windy by the open sky.", key: 'windy', others: ['sunny', 'dirty'] },
  { id: 'w6b31', text: "It is a sunny day at the base.", key: 'sunny', others: ['windy', 'funny'] },
  { id: 'w6b32', text: "The sky is dry. No storm is near.", key: 'dry', others: ['wet', 'damp'] },
  { id: 'w6b33', text: "Why wait? Read a rune and get cash.", key: 'why', others: ['who', 'what'] },
  { id: 'w6b34', text: "A tiny jet can still do harm.", key: 'tiny', others: ['heavy', 'happy'] },
  { id: 'w6b35', text: "The sky navy will send help.", key: 'navy', others: ['army', 'party'] },
  { id: 'w6b36', text: "The army of the rift is on the way.", key: 'army', others: ['navy', 'party'] },
  { id: 'w6b37', text: "It is my duty to hold this base.", key: 'duty', others: ['party', 'plenty'] },
  { id: 'w6b38', text: "Plenty of cash? Get the sonic cannon.", key: 'plenty', others: ['twenty', 'sixty'] },
  { id: 'w6b39', text: "That jet pilot is crazy fast.", key: 'crazy', others: ['funny', 'dirty'] },
  { id: 'w6b40', text: "A broken robot is no problem.", key: 'broken', others: ['open', 'frozen'] },
  { id: 'w6b41', text: "Keep this secret: the tank is slow.", key: 'secret', others: ['signal', 'second'] },
  { id: 'w6b42', text: "No human can lift that tank.", key: 'human', others: ['hero', 'tiger'] },
  { id: 'w6b43', text: "The jet can travel fast in the air.", key: 'travel', others: ['level', 'model'] },
  { id: 'w6b44', text: "Wait for the best moment. Then strike!", key: 'moment', others: ['model', 'metal'] },
  { id: 'w6b45', text: "A comet lit up the sky.", key: 'comet', others: ['planet', 'cabin'] },
  { id: 'w6b46', text: "The pilot hid in the cabin of the jet.", key: 'cabin', others: ['comet', 'planet'] },
  { id: 'w6b47', text: "Finish the wave. Then read the next report.", key: 'finish', others: ['begin', 'visit'] },
  { id: 'w6b48', text: "The base is safe. You are a hero!", key: 'hero', others: ['zero', 'robot'] },
];

// S-318 (Claude, Dec 20): Cloud Deck battle orders, from docs/W6-L3-ORDERS.md (48, checked decodable for W6-L3 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w6l3_orders.py). The Cloud Ray is "the ray", the
// Storm Mech "the storm brute", the Radar Tower "the radar", the level "the base", the Rift Anchor "the beacon".
// Do not change an order, key or choice without Claude.
export const W6_L3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w6c01', text: "The battle for the base will begin.", key: 'battle', others: ['bottle', 'table'] },
  { id: 'w6c02', text: "A ray can hide in a cloud.", key: 'hide', others: ['seek', 'jump'] },
  { id: 'w6c03', text: "The radar can see a ray in the mist.", key: 'radar', others: ['robot', 'pilot'] },
  { id: 'w6c04', text: "Set a radar by the middle of the base.", key: 'middle', others: ['little', 'single'] },
  { id: 'w6c05', text: "No one can build in the open well.", key: 'open', others: ['broken', 'secret'] },
  { id: 'w6c06', text: "A ray is a little robot with a wide wing.", key: 'little', others: ['middle', 'simple'] },
  { id: 'w6c07', text: "The storm brute is here. A zap will not harm it.", key: 'zap', others: ['blast', 'dart'] },
  { id: 'w6c08', text: "It is simple. See the ray, then hit the ray.", key: 'simple', others: ['single', 'purple'] },
  { id: 'w6c09', text: "A single radar will not see the far side.", key: 'single', others: ['simple', 'little'] },
  { id: 'w6c10', text: "The west road will circle the open well.", key: 'circle', others: ['cable', 'candle'] },
  { id: 'w6c11', text: "Handle the ray first. It is quick.", key: 'handle', others: ['candle', 'huddle'] },
  { id: 'w6c12', text: "The sky is purple. A storm is near.", key: 'purple', others: ['marble', 'simple'] },
  { id: 'w6c13', text: "A rumble! A storm brute is on the way.", key: 'rumble', others: ['tumble', 'puzzle'] },
  { id: 'w6c14', text: "The tank will not tumble. Hit it hard.", key: 'tumble', others: ['rumble', 'huddle'] },
  { id: 'w6c15', text: "Do not let the jet startle you.", key: 'startle', others: ['sparkle', 'settle'] },
  { id: 'w6c16', text: "Surprise! A ray hid in that cloud.", key: 'surprise', others: ['sandwich', 'sentry'] },
  { id: 'w6c17', text: "Throttle up! The jet will lift off.", key: 'throttle', others: ['bottle', 'battle'] },
  { id: 'w6c18', text: "The shuttle will land on the base at sunset.", key: 'shuttle', others: ['settle', 'puzzle'] },
  { id: 'w6c19', text: "An eagle can fly up to the base.", key: 'eagle', others: ['beetle', 'needle'] },
  { id: 'w6c20', text: "This base is a puzzle. Find a spot for the radar.", key: 'puzzle', others: ['battle', 'bottle'] },
  { id: 'w6c21', text: "Is the tank able to pass the frost? No.", key: 'able', others: ['idle', 'table'] },
  { id: 'w6c22', text: "Do not sit idle. Read a rune.", key: 'idle', others: ['able', 'angle'] },
  { id: 'w6c23', text: "A noble hero will defend the base.", key: 'noble', others: ['stable', 'table'] },
  { id: 'w6c24', text: "Hold the line and keep it stable.", key: 'stable', others: ['table', 'cable'] },
  { id: 'w6c25', text: "Check the angle. Can the radar see the road?", key: 'angle', others: ['eagle', 'table'] },
  { id: 'w6c26', text: "Topple the storm brute with a big blast.", key: 'topple', others: ['settle', 'tumble'] },
  { id: 'w6c27', text: "The wave will scramble for the east road.", key: 'scramble', others: ['struggle', 'startle'] },
  { id: 'w6c28', text: "It will be a struggle, but you can win.", key: 'struggle', others: ['scramble', 'shuttle'] },
  { id: 'w6c29', text: "Let the dust settle. Then make a plan.", key: 'settle', others: ['shuttle', 'sparkle'] },
  { id: 'w6c30', text: "A hundred may come in the final wave.", key: 'hundred', others: ['seven', 'twenty'] },
  { id: 'w6c31', text: "That monster is a storm brute.", key: 'monster', others: ['partner', 'fortress'] },
  { id: 'w6c32', text: "Complete the wave. Then read the next report.", key: 'complete', others: ['complex', 'explain'] },
  { id: 'w6c33', text: "The base is a complex place to defend.", key: 'complex', others: ['complete', 'empty'] },
  { id: 'w6c34', text: "Send help to the east district.", key: 'district', others: ['fortress', 'address'] },
  { id: 'w6c35', text: "Read a rune and get extra cash.", key: 'extra', others: ['empty', 'entry'] },
  { id: 'w6c36', text: "Tell the plan to a partner.", key: 'partner', others: ['monster', 'sentry'] },
  { id: 'w6c37', text: "The conflict will end at the final wave.", key: 'conflict', others: ['contrast', 'construct'] },
  { id: 'w6c38', text: "The storm brute is extreme. Arm up!", key: 'extreme', others: ['extra', 'empty'] },
  { id: 'w6c39', text: "The open well is empty. Do not step in.", key: 'empty', others: ['angry', 'hungry'] },
  { id: 'w6c40', text: "In an instant the ray is here.", key: 'instant', others: ['inspect', 'instruct'] },
  { id: 'w6c41', text: "The storm brute is angry. Keep back.", key: 'angry', others: ['hungry', 'empty'] },
  { id: 'w6c42', text: "The rift is hungry for the base.", key: 'hungry', others: ['angry', 'sentry'] },
  { id: 'w6c43', text: "Explore the base. Find the best spot.", key: 'explore', others: ['explode', 'explain'] },
  { id: 'w6c44', text: "A big blast will explode by the tank.", key: 'explode', others: ['explore', 'extreme'] },
  { id: 'w6c45', text: "Inspect the map. Then set the radar.", key: 'inspect', others: ['instruct', 'instant'] },
  { id: 'w6c46', text: "The base is a fortress in the sky.", key: 'fortress', others: ['district', 'monster'] },
  { id: 'w6c47', text: "A sentry must not sleep at the post.", key: 'sentry', others: ['entry', 'empty'] },
  { id: 'w6c48', text: "The radar can transmit a signal to the beacon.", key: 'transmit', others: ['construct', 'instruct'] },
];

// S-332 (Claude, Dec 20): Storm Gantry battle orders, from docs/W6-L4-ORDERS.md (48, checked decodable for W6-L4 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w6l4_orders.py). The Airship is "the airship", the
// Hornet Drone "the hornet", the Missile Silo "the silo", the Rift Anchor "the storm rod" or "the rod", the level
// "the gantry" or "the base". Do not change an order, key or choice without Claude.
export const W6_L4_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w6d01', text: "The enemy is on the way. Defend the gantry.", key: 'enemy', others: ['animal', 'energy'] },
  { id: 'w6d02', text: "A giant airship will float in.", key: 'giant', others: ['quiet', 'lion'] },
  { id: 'w6d03', text: "The airship is slow, but it is gigantic.", key: 'gigantic', others: ['fantastic', 'magnetic'] },
  { id: 'w6d04', text: "Shoot the airship down, and each jet in it will drop out.", key: 'drop', others: ['drift', 'drag'] },
  { id: 'w6d05', text: "A hornet is a little robot that can sting.", key: 'hornet', others: ['helmet', 'magnet'] },
  { id: 'w6d06', text: "The hornet will jam a cannon that is near the road.", key: 'jam', others: ['jet', 'jump'] },
  { id: 'w6d07', text: "Wait until the jam is over. Then the cannon will shoot.", key: 'over', others: ['open', 'robot'] },
  { id: 'w6d08', text: "Set the silo far from the road. No hornet can reach it.", key: 'silo', others: ['zero', 'hero'] },
  { id: 'w6d09', text: "The silo can hit a target at the far end of the map.", key: 'target', others: ['basket', 'market'] },
  { id: 'w6d10', text: "The silo is slow, but the blast is fantastic.", key: 'fantastic', others: ['gigantic', 'magnetic'] },
  { id: 'w6d11', text: "It is difficult to stop an airship by the rod.", key: 'difficult', others: ['different', 'document'] },
  { id: 'w6d12', text: "It is important to hit the airship far from the base.", key: 'important', others: ['different', 'president'] },
  { id: 'w6d13', text: "Remember: a hornet can not jam a trap on the road.", key: 'remember', others: ['understand', 'overhead'] },
  { id: 'w6d14', text: "The storm rod can generate energy for the base.", key: 'generate', others: ['navigate', 'calculate'] },
  { id: 'w6d15', text: "Do not let a hornet interrupt the plan.", key: 'interrupt', others: ['intercept', 'internet'] },
  { id: 'w6d16', text: "Intercept the airship at the cross beam.", key: 'intercept', others: ['interrupt', 'internet'] },
  { id: 'w6d17', text: "A propeller will spin and lift the airship.", key: 'propeller', others: ['helicopter', 'satellite'] },
  { id: 'w6d18', text: "The gantry is a skyscraper of steel.", key: 'skyscraper', others: ['helicopter', 'hurricane'] },
  { id: 'w6d19', text: "A satellite can see the base from up high.", key: 'satellite', others: ['telescope', 'altitude'] },
  { id: 'w6d20', text: "The airship will lose altitude when you hit it.", key: 'altitude', others: ['telescope', 'afternoon'] },
  { id: 'w6d21', text: "A hurricane wind can hit the gantry.", key: 'hurricane', others: ['tornado', 'volcano'] },
  { id: 'w6d22', text: "Do you understand the plan? Then begin.", key: 'understand', others: ['underground', 'overload'] },
  { id: 'w6d23', text: "No one can hide underground up here.", key: 'underground', others: ['understand', 'afternoon'] },
  { id: 'w6d24', text: "Look overhead! An airship is near.", key: 'overhead', others: ['overload', 'afternoon'] },
  { id: 'w6d25', text: "The storm will hit this afternoon.", key: 'afternoon', others: ['overhead', 'altitude'] },
  { id: 'w6d26', text: "A hornet is no animal. It is a robot.", key: 'animal', others: ['enemy', 'family'] },
  { id: 'w6d27', text: "The crew up here is like a family.", key: 'family', others: ['enemy', 'energy'] },
  { id: 'w6d28', text: "Read a rune to get energy for the base.", key: 'energy', others: ['enemy', 'family'] },
  { id: 'w6d29', text: "Each road is different, but each will cross the same beam.", key: 'different', others: ['difficult', 'important'] },
  { id: 'w6d30', text: "A silo at the back is a big benefit.", key: 'benefit', others: ['document', 'basket'] },
  { id: 'w6d31', text: "Establish a line at the cross beam.", key: 'establish', others: ['example', 'explode'] },
  { id: 'w6d32', text: "Navigate by the map. Find a far spot.", key: 'navigate', others: ['calculate', 'generate'] },
  { id: 'w6d33', text: "Calculate how far a hornet can reach. Then step back.", key: 'calculate', others: ['navigate', 'altitude'] },
  { id: 'w6d34', text: "An engineer can fix a cannon in a jam.", key: 'engineer', others: ['volunteer', 'pioneer'] },
  { id: 'w6d35', text: "Be a volunteer. Help defend the gantry.", key: 'volunteer', others: ['engineer', 'pioneer'] },
  { id: 'w6d36', text: "It will be a disaster if the rod is lost.", key: 'disaster', others: ['document', 'different'] },
  { id: 'w6d37', text: "It is too quiet. Is a hornet near?", key: 'quiet', others: ['giant', 'cruel'] },
  { id: 'w6d38', text: "The airship will run low on fuel. That is why it is slow.", key: 'fuel', others: ['cruel', 'duel'] },
  { id: 'w6d39', text: "A neon lamp will glow on the storm rod.", key: 'neon', others: ['lion', 'poem'] },
  { id: 'w6d40', text: "Do not let the tank ruin the cross beam.", key: 'ruin', others: ['fluid', 'react'] },
  { id: 'w6d41', text: "React fast when a hornet is near.", key: 'react', others: ['radio', 'ruin'] },
  { id: 'w6d42', text: "Good idea! Set the silo at the back.", key: 'idea', others: ['video', 'audio'] },
  { id: 'w6d43', text: "The radio will tell you when a wave is near.", key: 'radio', others: ['studio', 'audio'] },
  { id: 'w6d44', text: "It is a duel: the silo and the airship.", key: 'duel', others: ['fuel', 'cruel'] },
  { id: 'w6d45', text: "Be brave like a lion.", key: 'lion', others: ['giant', 'neon'] },
  { id: 'w6d46', text: "A pioneer will find a new way to win.", key: 'pioneer', others: ['engineer', 'volunteer'] },
  { id: 'w6d47', text: "The hornet is cruel. It will sting and run.", key: 'cruel', others: ['fuel', 'quiet'] },
  { id: 'w6d48', text: "Watch the video of the last wave. Then fix the plan.", key: 'video', others: ['radio', 'idea'] },
];

// S-360 (Claude, Dec 22): Overlord Spire battle orders, from docs/W6-L5-ORDERS-AND-SEAL.md (48, checked decodable for
// W6-L5 with tools/word_plan/check_passages.py; keys from tools/battle-orders/w6l5_orders.py). The Skyport Overlord is
// "the overlord", the Escort Gunship "the escort", the Orbital Laser "the sky beam", the Rift Anchor "the beacon",
// the level "the fortress". Do not change an order, key or choice without Claude.
export const W6_L5_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w6e01', text: "Defend the beacon. The overlord is near.", key: 'beacon', others: ['basket', 'hornet'] },
  { id: 'w6e02', text: "The overlord is huge and slow, but it can take a lot of harm.", key: 'huge', others: ['hug', 'cage'] },
  { id: 'w6e03', text: "The overlord has a metal coat and a shell.", key: 'metal', others: ['magnet', 'level'] },
  { id: 'w6e04', text: "A beam can pass the shell. Use the sky beam on the overlord.", key: 'shell', others: ['shed', 'smell'] },
  { id: 'w6e05', text: "The sky beam will shine from up high. It can hit a target at the far end of the map.", key: 'target', others: ['magnet', 'basket'] },
  { id: 'w6e06', text: "Keep the beam on one target, and it will burn more and more.", key: 'burn', others: ['turn', 'born'] },
  { id: 'w6e07', text: "Hurt the overlord, and it will send an escort to fly next to it.", key: 'escort', others: ['airship', 'hornet'] },
  { id: 'w6e08', text: "The escort is a big ship that can fly. It will protect the overlord.", key: 'protect', others: ['program', 'pilot'] },
  { id: 'w6e09', text: "No one can hold the overlord in place. It is too big.", key: 'hold', others: ['cold', 'gold'] },
  { id: 'w6e10', text: "The overlord will come out of the fortress in the final wave.", key: 'fortress', others: ['monster', 'hundred'] },
  { id: 'w6e11', text: "The overlord will not come alone. A swarm of jet and wing will be right behind it.", key: 'swarm', others: ['storm', 'sharp'] },
  { id: 'w6e12', text: "Save a strong beam for the final wave.", key: 'strong', others: ['string', 'song'] },
  { id: 'w6e13', text: "The road will zigzag down the fortress. Watch each turn.", key: 'zigzag', others: ['zero', 'signal'] },
  { id: 'w6e14', text: "A cannon at a turn can hit the road twice.", key: 'twice', others: ['price', 'wait'] },
  { id: 'w6e15', text: "The hornet will jam a cannon that is near the road. Step back.", key: 'cannon', others: ['cabin', 'helmet'] },
  { id: 'w6e16', text: "Set the silo far from the road. No hornet can reach it.", key: 'silo', others: ['zero', 'hero'] },
  { id: 'w6e17', text: "The ray can hide in the storm. The radar will find it.", key: 'radar', others: ['radio', 'robot'] },
  { id: 'w6e18', text: "A zap will not harm the storm brute. Use the sky beam.", key: 'brute', others: ['flute', 'blue'] },
  { id: 'w6e19', text: "The tank has a shell. A big blast will crack it.", key: 'crack', others: ['black', 'crash'] },
  { id: 'w6e20', text: "Shoot the airship down, and each jet in it will drop out.", key: 'airship', others: ['spaceship', 'takeoff'] },
  { id: 'w6e21', text: "Hit the airship far from the beacon.", key: 'far', others: ['fur', 'farm'] },
  { id: 'w6e22', text: "The wing is fast. Do not let it slip past.", key: 'slip', others: ['slap', 'skip'] },
  { id: 'w6e23', text: "The bot will float just off the road.", key: 'float', others: ['flat', 'boat'] },
  { id: 'w6e24', text: "Every robot of the sky is in this battle.", key: 'robot', others: ['radar', 'zero'] },
  { id: 'w6e25', text: "It is the final battle. Remember what you know.", key: 'remember', others: ['understand', 'important'] },
  { id: 'w6e26', text: "It is important to share the work. Do not use just one kind.", key: 'share', others: ['shore', 'sharp'] },
  { id: 'w6e27', text: "Short on cash? Read a rune.", key: 'cash', others: ['cast', 'crash'] },
  { id: 'w6e28', text: "Keep a spare stash for the final wave.", key: 'spare', others: ['spark', 'space'] },
  { id: 'w6e29', text: "Read the scout report, then make a plan.", key: 'scout', others: ['shout', 'south'] },
  { id: 'w6e30', text: "A giant storm is on the way. Stand firm.", key: 'giant', others: ['lion', 'quiet'] },
  { id: 'w6e31', text: "The fortress is a skyscraper of steel and glass.", key: 'skyscraper', others: ['helicopter', 'satellite'] },
  { id: 'w6e32', text: "The overlord is the robot in charge of the fortress.", key: 'charge', others: ['chart', 'chance'] },
  { id: 'w6e33', text: "The enemy will not stop. Hold the line.", key: 'enemy', others: ['energy', 'animal'] },
  { id: 'w6e34', text: "A propeller will spin and lift the escort.", key: 'propeller', others: ['helicopter', 'gigantic'] },
  { id: 'w6e35', text: "The beacon is the last hope. Keep it safe.", key: 'hope', others: ['hop', 'home'] },
  { id: 'w6e36', text: "Stay sharp. The final wave is next.", key: 'sharp', others: ['shark', 'share'] },
  { id: 'w6e37', text: "The overlord is hurt. Do not stop now!", key: 'hurt', others: ['hunt', 'hot'] },
  { id: 'w6e38', text: "Be brave like a lion.", key: 'brave', others: ['grave', 'brain'] },
  { id: 'w6e39', text: "The sky is quiet. That will not last.", key: 'quiet', others: ['quick', 'giant'] },
  { id: 'w6e40', text: "Each escort has a metal coat. A blast or a beam will help.", key: 'coat', others: ['coast', 'cost'] },
  { id: 'w6e41', text: "A strong beam can melt the shell.", key: 'melt', others: ['belt', 'met'] },
  { id: 'w6e42', text: "Protect the beacon until the rift will shut.", key: 'rift', others: ['lift', 'raft'] },
  { id: 'w6e43', text: "The first wave is here. Get set!", key: 'wave', others: ['cave', 'save'] },
  { id: 'w6e44', text: "It is a duel: the sky beam and the overlord.", key: 'duel', others: ['fuel', 'cruel'] },
  { id: 'w6e45', text: "That was a fantastic shot!", key: 'fantastic', others: ['gigantic', 'magnetic'] },
  { id: 'w6e46', text: "The escort is near the beacon. Stop it!", key: 'near', others: ['next', 'clear'] },
  { id: 'w6e47', text: "Good work! You are close to the end.", key: 'end', others: ['and', 'send'] },
  { id: 'w6e48', text: "The rift will shut if you hold out. You can do it!", key: 'shut', others: ['shot', 'hut'] },
];

// S-369 (Claude, Dec 22): Vault Gate battle orders, from docs/W7-L1-ORDERS.md (48, checked decodable for W7-L1 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w7l1_orders.py). The Vault Guardian is "the stone
// giant", the Tomb Swarm "the swarm", the Chrono Tower "the clock", the Rift Anchor "the camp". Do not change an
// order, key or choice without Claude.
export const W7_L1_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w7a01', text: "The vault gate has opened. Hold the camp.", key: 'opened', others: ['locked', 'landed'] },
  { id: 'w7a02', text: "The stone giants marched out of the gate.", key: 'marched', others: ['jumped', 'melted'] },
  { id: 'w7a03', text: "A shot from a bow just bounces off a stone giant.", key: 'bounces', others: ['branches', 'matches'] },
  { id: 'w7a04', text: "Beams of light can crack the stone giants.", key: 'beams', others: ['boxes', 'stones'] },
  { id: 'w7a05', text: "The swarm is running fast.", key: 'running', others: ['standing', 'sleeping'] },
  { id: 'w7a06', text: "The swarm splits in two at the fork.", key: 'splits', others: ['steps', 'stops'] },
  { id: 'w7a07', text: "The road forks at the sunken floor.", key: 'forks', others: ['locks', 'flashes'] },
  { id: 'w7a08', text: "Part of the swarm takes the west road.", key: 'takes', others: ['makes', 'saves'] },
  { id: 'w7a09', text: "The clock slows time inside the ring.", key: 'slows', others: ['stops', 'saves'] },
  { id: 'w7a10', text: "The clock slowed the swarm. Now blast it.", key: 'slowed', others: ['saved', 'stopped'] },
  { id: 'w7a11', text: "Time has stopped inside the ring.", key: 'stopped', others: ['started', 'dropped'] },
  { id: 'w7a12', text: "Set the clock where the two roads join.", key: 'roads', others: ['rules', 'rings'] },
  { id: 'w7a13', text: "The clock is ticking. The swarm is near.", key: 'ticking', others: ['taking', 'thinking'] },
  { id: 'w7a14', text: "No cannon can stand on the sunken floor.", key: 'sunken', others: ['silver', 'sister'] },
  { id: 'w7a15', text: "Torches burn by the vault gate.", key: 'torches', others: ['matches', 'branches'] },
  { id: 'w7a16', text: "The stones of the gate shake and crack.", key: 'stones', others: ['steps', 'plans'] },
  { id: 'w7a17', text: "The swarm rushes past the pool.", key: 'rushes', others: ['wishes', 'flashes'] },
  { id: 'w7a18', text: "A stone giant will not stop marching.", key: 'marching', others: ['making', 'jumping'] },
  { id: 'w7a19', text: "A hornet jammed the cannon by the fork.", key: 'jammed', others: ['jumped', 'planned'] },
  { id: 'w7a20', text: "We planned for this. Hold the fork.", key: 'planned', others: ['finished', 'played'] },
  { id: 'w7a21', text: "You saved the camp. Good job.", key: 'saved', others: ['named', 'started'] },
  { id: 'w7a22', text: "The swarm is getting past the traps.", key: 'getting', others: ['standing', 'running'] },
  { id: 'w7a23', text: "Each rune you read helps the camp.", key: 'helps', others: ['hands', 'steps'] },
  { id: 'w7a24', text: "Three giants are standing at the fork.", key: 'standing', others: ['landing', 'planning'] },
  { id: 'w7a25', text: "A bad wind is driving the swarm at us.", key: 'driving', others: ['saving', 'hoping'] },
  { id: 'w7a26', text: "A jet dropped low over the east road.", key: 'dropped', others: ['stopped', 'jumped'] },
  { id: 'w7a27', text: "The giants turned east at the fork.", key: 'turned', others: ['played', 'named'] },
  { id: 'w7a28', text: "The swarm is jumping past the slow giants.", key: 'jumping', others: ['landing', 'planning'] },
  { id: 'w7a29', text: "The camp wanted a clock. Now it has one.", key: 'wanted', others: ['landed', 'melted'] },
  { id: 'w7a30', text: "The blast melted the swarm.", key: 'melted', others: ['planned', 'invented'] },
  { id: 'w7a31', text: "The vault was locked for a long, long time.", key: 'locked', others: ['hoped', 'helped'] },
  { id: 'w7a32', text: "The locks on the gate did not hold.", key: 'locks', others: ['boxes', 'plans'] },
  { id: 'w7a33', text: "Good plans win. Read, then set a trap.", key: 'plans', others: ['hands', 'points'] },
  { id: 'w7a34', text: "The rules of time bend inside the ring.", key: 'rules', others: ['plans', 'days'] },
  { id: 'w7a35', text: "It will take days to cross the vault.", key: 'days', others: ['boxes', 'steps'] },
  { id: 'w7a36', text: "Strange things wake up in the vault.", key: 'things', others: ['plans', 'rings'] },
  { id: 'w7a37', text: "Two roads need two sets of traps.", key: 'traps', others: ['steps', 'classes'] },
  { id: 'w7a38', text: "Watch the fork. The swarm uses each road.", key: 'uses', others: ['boxes', 'wishes'] },
  { id: 'w7a39', text: "The giants started slow, and they will stay slow.", key: 'started', others: ['wanted', 'opened'] },
  { id: 'w7a40', text: "Boxes of runes sit by the camp.", key: 'boxes', others: ['torches', 'classes'] },
  { id: 'w7a41', text: "The swarm attacked the camp from the east.", key: 'attacked', others: ['helped', 'collected'] },
  { id: 'w7a42', text: "Try blasting the swarm when it is slow.", key: 'blasting', others: ['landing', 'writing'] },
  { id: 'w7a43', text: "The giants are attacking the west road.", key: 'attacking', others: ['marching', 'sleeping'] },
  { id: 'w7a44', text: "Stop hoping and start planning.", key: 'planning', others: ['playing', 'standing'] },
  { id: 'w7a45', text: "The stone giant is sleeping no more.", key: 'sleeping', others: ['thinking', 'standing'] },
  { id: 'w7a46', text: "Who was writing on the vault wall?", key: 'writing', others: ['taking', 'using'] },
  { id: 'w7a47', text: "The crew finished the cannon. It can shoot.", key: 'finished', others: ['jumped', 'marched'] },
  { id: 'w7a48', text: "Flashes of light hit the stone giants.", key: 'flashes', others: ['branches', 'classes'] },
];

// S-382 (Claude, Dec 23): Rune Hall battle orders, from docs/W7-L2-ORDERS.md (48, checked decodable for W7-L2 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w7l2_orders.py). The Arc Lance is "the lance", the Rune
// Golem "the golem" and its shield "the rune shell", the Glyph Wisp "the wisp", the Rift Anchor "the camp". Do not change
// an order, key or choice without Claude.
export const W7_L2_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w7b01', text: "The rune golems are slower than the stone giants.", key: 'slower', others: ['faster', 'safer'] },
  { id: 'w7b02', text: "A wisp is the fastest beast in the vault.", key: 'fastest', others: ['biggest', 'easiest'] },
  { id: 'w7b03', text: "The lance reaches far, so set it back safely.", key: 'safely', others: ['sadly', 'slowly'] },
  { id: 'w7b04', text: "A zap makes the rune shell useless for a moment.", key: 'useless', others: ['useful', 'endless'] },
  { id: 'w7b05', text: "The rune shell grows back quickly.", key: 'quickly', others: ['sadly', 'lately'] },
  { id: 'w7b06', text: "With the shell up, most hits are harmless.", key: 'harmless', others: ['helpless', 'careless'] },
  { id: 'w7b07', text: "A golem with no shell is helpless. Hit it hard.", key: 'helpless', others: ['hopeful', 'harmless'] },
  { id: 'w7b08', text: "The wisps are hidden in the darkness.", key: 'darkness', others: ['sickness', 'kindness'] },
  { id: 'w7b09', text: "A ring of light makes a wisp clearly seen.", key: 'clearly', others: ['nearly', 'slowly'] },
  { id: 'w7b10', text: "Be careful. Wisps slip past in a flash.", key: 'careful', others: ['painful', 'thankful'] },
  { id: 'w7b11', text: "A careless plan will not stop a wisp.", key: 'careless', others: ['fearless', 'endless'] },
  { id: 'w7b12', text: "The roads cross in the middle of the vault.", key: 'middle', others: ['candle', 'little'] },
  { id: 'w7b13', text: "The crossing is a useful spot for a strong cannon.", key: 'useful', others: ['painful', 'hopeful'] },
  { id: 'w7b14', text: "No cannon can stand on a rune stone.", key: 'stone', others: ['store', 'stole'] },
  { id: 'w7b15', text: "Beasts march in from the west door.", key: 'west', others: ['nest', 'vest'] },
  { id: 'w7b16', text: "More beasts slip in from the north door.", key: 'north', others: ['forth', 'porch'] },
  { id: 'w7b17', text: "The darker the vault, the bolder the wisps.", key: 'darker', others: ['harder', 'deeper'] },
  { id: 'w7b18', text: "The golems are the strongest beasts here.", key: 'strongest', others: ['longest', 'fastest'] },
  { id: 'w7b19', text: "The lance shoots in a line and hits one beast at a time.", key: 'line', others: ['lane', 'lime'] },
  { id: 'w7b20', text: "One kind of lance hits much harder.", key: 'harder', others: ['darker', 'faster'] },
  { id: 'w7b21', text: "A zap will not hurt a storm brute.", key: 'zap', others: ['zip', 'tap'] },
  { id: 'w7b22', text: "The camp is thankful for each rune you read.", key: 'thankful', others: ['careful', 'helpful'] },
  { id: 'w7b23', text: "Reading runes is the safest plan.", key: 'safest', others: ['fastest', 'deepest'] },
  { id: 'w7b24', text: "Sadly, a bow does little to a rune shell.", key: 'sadly', others: ['badly', 'safely'] },
  { id: 'w7b25', text: "The treatment for a rune shell is a zap.", key: 'treatment', others: ['shipment', 'payment'] },
  { id: 'w7b26', text: "A shipment of traps just landed at the camp.", key: 'shipment', others: ['statement', 'payment'] },
  { id: 'w7b27', text: "The scouts sent a statement. More golems are near.", key: 'statement', others: ['settlement', 'agreement'] },
  { id: 'w7b28', text: "This vault was a settlement long ago.", key: 'settlement', others: ['punishment', 'statement'] },
  { id: 'w7b29', text: "The stone giants show no weakness to a bow.", key: 'weakness', others: ['sickness', 'sadness'] },
  { id: 'w7b30', text: "Kindness will not stop a golem. A zap will.", key: 'kindness', others: ['darkness', 'weakness'] },
  { id: 'w7b31', text: "Happiness is a full camp and an empty road.", key: 'happiness', others: ['emptiness', 'sickness'] },
  { id: 'w7b32', text: "The swarm is easily blasted when it is slow.", key: 'easily', others: ['happily', 'safely'] },
  { id: 'w7b33', text: "The crew happily set up the lance.", key: 'happily', others: ['easily', 'sadly'] },
  { id: 'w7b34', text: "The golems march slowly, but they never stop.", key: 'slowly', others: ['safely', 'deeply'] },
  { id: 'w7b35', text: "Suddenly, a pack of wisps is at the crossing.", key: 'suddenly', others: ['exactly', 'directly'] },
  { id: 'w7b36', text: "Aim the lance directly down the road.", key: 'directly', others: ['instantly', 'perfectly'] },
  { id: 'w7b37', text: "The zap instantly cracked the shell.", key: 'instantly', others: ['suddenly', 'exactly'] },
  { id: 'w7b38', text: "You timed that blast perfectly.", key: 'perfectly', others: ['completely', 'directly'] },
  { id: 'w7b39', text: "The shell is completely back. Zap it again.", key: 'completely', others: ['perfectly', 'suddenly'] },
  { id: 'w7b40', text: "A powerful blast is wasted on a rune shell.", key: 'powerful', others: ['respectful', 'successful'] },
  { id: 'w7b41', text: "The camp is not powerless. It has you.", key: 'powerless', others: ['regardless', 'fearless'] },
  { id: 'w7b42', text: "Be fearless. Hold the crossing.", key: 'fearless', others: ['careless', 'helpless'] },
  { id: 'w7b43', text: "Hold the camp regardless of the swarm.", key: 'regardless', others: ['powerless', 'endless'] },
  { id: 'w7b44', text: "A successful plan uses a zap, then a blast.", key: 'successful', others: ['respectful', 'powerful'] },
  { id: 'w7b45', text: "The defender who reads the most wins.", key: 'defender', others: ['invader', 'explorer'] },
  { id: 'w7b46', text: "An explorer carved runes on these stones.", key: 'explorer', others: ['defender', 'teacher'] },
  { id: 'w7b47', text: "Each invader must pass the crossing.", key: 'invader', others: ['leader', 'defender'] },
  { id: 'w7b48', text: "The line of golems seems endless.", key: 'endless', others: ['helpless', 'harmless'] },
];

// S-524 (Claude, Dec 29): Heart of the Rift battle orders, from docs/W8-L5-ORDERS.md (48, 12 for each lock, checked decodable for the
// last level with tools/word_plan/check_passages.py). The boss is "the heart", the Rift Champion "the champion", the Photon Fortress
// "the photon fortress" or "the fortress". Do not change an order, key or choice without Claude.
export const W8_L5_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w8f01', text: "The photon fortress can reach each part of the road.", key: 'fortress', others: ['starlight', 'sunrise'] },
  { id: 'w8f02', text: "A champion is a monster in a thick coat.", key: 'monster', others: ['giant', 'fortress'] },
  { id: 'w8f03', text: "Rescue the camp. Stop the leader of the swarm first.", key: 'rescue', others: ['remember', 'understand'] },
  { id: 'w8f04', text: "This is the last battle, so spend your cash.", key: 'battle', others: ['rescue', 'struggle'] },
  { id: 'w8f05', text: "Did the crew struggle with the last wave? Just a bit.", key: 'struggle', others: ['battle', 'rescue'] },
  { id: 'w8f06', text: "Remember that a moth can jam a tower by the road.", key: 'remember', others: ['understand', 'rescue'] },
  { id: 'w8f07', text: "\"I do not understand why the pit has a beat,\" the scout said.", key: 'understand', others: ['remember', 'rescue'] },
  { id: 'w8f08', text: "\"Each planet has a heart,\" the biologist said. \"Not like this one.\"", key: 'planet', others: ['monster', 'volcano'] },
  { id: 'w8f09', text: "The champions sound like a thunderstorm when they march.", key: 'thunderstorm', others: ['volcano', 'battle'] },
  { id: 'w8f10', text: "A giant beast is slow, so each shot counts.", key: 'giant', others: ['final', 'secret'] },
  { id: 'w8f11', text: "The final wave comes from the west, the east and the pit.", key: 'final', others: ['secret', 'giant'] },
  { id: 'w8f12', text: "The scouts can see the road by starlight.", key: 'starlight', others: ['sunrise', 'energy'] },
  { id: 'w8f13', text: "A nova is powerful, but it takes time to load.", key: 'powerful', others: ['invisible', 'unexpected'] },
  { id: 'w8f14', text: "Be fearless, but keep some cash for the final wave.", key: 'fearless', others: ['powerful', 'invisible'] },
  { id: 'w8f15', text: "The heart comes up out of the darkness of the pit.", key: 'darkness', others: ['explosion', 'adventure'] },
  { id: 'w8f16', text: "Suddenly the east rift began to glow.", key: 'suddenly', others: ['instantly', 'slowly'] },
  { id: 'w8f17', text: "Do not completely fill the west side with towers.", key: 'completely', others: ['suddenly', 'quickly'] },
  { id: 'w8f18', text: "Save the strongest tower for the last road.", key: 'strongest', others: ['fastest', 'biggest'] },
  { id: 'w8f19', text: "\"The drum stopped,\" the scout said. \"That was not a drum.\"", key: 'stopped', others: ['started', 'landed'] },
  { id: 'w8f20', text: "Get set for an unexpected turn when the heart is hurt.", key: 'unexpected', others: ['invisible', 'uneven'] },
  { id: 'w8f21', text: "Reconnect the radar, or a shade will slip past.", key: 'reconnect', others: ['replace', 'recharge'] },
  { id: 'w8f22', text: "A shade can disappear in the mist.", key: 'disappear', others: ['reappear', 'reconnect'] },
  { id: 'w8f23', text: "This is the last adventure, so make it a good one.", key: 'adventure', others: ['explosion', 'battle'] },
  { id: 'w8f24', text: "The radar can find an invisible beast.", key: 'invisible', others: ['unexpected', 'unhappy'] },
  { id: 'w8f25', text: "Two roads connect and make one last road.", key: 'connect', others: ['combine', 'communicate'] },
  { id: 'w8f26', text: "Construct a fortress where it can see the whole road.", key: 'construct', others: ['connect', 'inspect'] },
  { id: 'w8f27', text: "The captain gave one command: hold the last road.", key: 'command', others: ['report', 'signal'] },
  { id: 'w8f28', text: "Combine a slow ring with a nova.", key: 'combine', others: ['connect', 'compare'] },
  { id: 'w8f29', text: "The west side and the east side communicate by flag.", key: 'communicate', others: ['connect', 'transmit'] },
  { id: 'w8f30', text: "A plan is incomplete with no tower that can hit the sky.", key: 'incomplete', others: ['impossible', 'invisible'] },
  { id: 'w8f31', text: "\"This is impossible,\" the new scout said. \"So was the last world,\" the captain said.", key: 'impossible', others: ['incomplete', 'invisible'] },
  { id: 'w8f32', text: "Inspect the road by the pit. The heart will come that way.", key: 'inspect', others: ['construct', 'explore'] },
  { id: 'w8f33', text: "Do not interrupt the photon fortress. It needs time to load.", key: 'interrupt', others: ['inspect', 'construct'] },
  { id: 'w8f34', text: "Each champion must cross the intersection, so build close to it.", key: 'intersection', others: ['volcano', 'planet'] },
  { id: 'w8f35', text: "Transmit your report before the next wave.", key: 'transmit', others: ['expand', 'inspect'] },
  { id: 'w8f36', text: "The crack will expand each time you hit the heart.", key: 'expand', others: ['explode', 'disappear'] },
  { id: 'w8f37', text: "The telescope shows which rift is open.", key: 'telescope', others: ['microscope', 'telegraph'] },
  { id: 'w8f38', text: "A telegraph from the east side had one word: moths!", key: 'telegraph', others: ['telescope', 'photograph'] },
  { id: 'w8f39', text: "The heart can not teleport, so it must stay on the road.", key: 'teleport', others: ['communicate', 'disappear'] },
  { id: 'w8f40', text: "\"Is the fortress automatic?\" the scout asked. \"No,\" the cook said. \"It runs on beans.\"", key: 'automatic', others: ['invisible', 'incomplete'] },
  { id: 'w8f41', text: "Photon light can hurt the heart.", key: 'photon', others: ['neon', 'radar'] },
  { id: 'w8f42', text: "Take one photograph of the pit and then step back.", key: 'photograph', others: ['video', 'telegram'] },
  { id: 'w8f43', text: "You will not need a microscope to see the heart.", key: 'microscope', others: ['telescope', 'camera'] },
  { id: 'w8f44', text: "The microphone picked up a slow beat in the pit.", key: 'microphone', others: ['telegraph', 'radar'] },
  { id: 'w8f45', text: "The biologist will not pet a champion. We did not ask this time.", key: 'biologist', others: ['captain', 'scout'] },
  { id: 'w8f46', text: "\"This rock is new to geology,\" the scout said. \"It hums.\"", key: 'geology', others: ['biology', 'geography'] },
  { id: 'w8f47', text: "A null swarm is so fast that it would break a speedometer.", key: 'speedometer', others: ['thermometer', 'telescope'] },
  { id: 'w8f48', text: "The thermometer shows that the pit is subzero.", key: 'thermometer', others: ['speedometer', 'microscope'] },
];

// S-502 (Claude, Dec 27): Blackout Hollow battle orders, from docs/W8-L4-ORDERS.md (48, checked decodable for W8-L4 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w8l4_orders.py). 13 are dialogue. The Nova Bomb is "the nova",
// the Gloom Moth "the moth", the Prism Drake "the glass drake". Do not change an order, key or choice without Claude.
export const W8_L4_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w8d01', text: "Combine a nova with a trap to stop a moth swarm.", key: 'combine', others: ['compare', 'compose'] },
  { id: 'w8d02', text: "Compare the rim and the floor before you build.", key: 'compare', others: ['combine', 'confirm'] },
  { id: 'w8d03', text: "\"Can you confirm that a moth swarm is on the road?\" the captain asked.", key: 'confirm', others: ['consider', 'compose'] },
  { id: 'w8d04', text: "Construct a nova before a moth swarm comes.", key: 'construct', others: ['connect', 'confirm'] },
  { id: 'w8d05', text: "Consider the rim for a tower that a moth must not reach.", key: 'consider', others: ['compare', 'combine'] },
  { id: 'w8d06', text: "Scouts on the rim communicate with the camp by flag.", key: 'communicate', others: ['combine', 'compare'] },
  { id: 'w8d07', text: "Send the report by telegraph if a moth jams the telephone.", key: 'telegraph', others: ['autopilot', 'telethon'] },
  { id: 'w8d08', text: "A scout can not teleport out of the hollow. Use the road.", key: 'teleport', others: ['combine', 'compose'] },
  { id: 'w8d09', text: "\"Autocomplete wrote mouth in my report where moth should be,\" the scout said.", key: 'autocomplete', others: ['autofocus', 'autopilot'] },
  { id: 'w8d10', text: "\"My camera has autofocus, but the moth still looks like a blob,\" the scout said.", key: 'autofocus', others: ['autopilot', 'telepathy'] },
  { id: 'w8d11', text: "An automated tower still shuts off when a moth is close.", key: 'automated', others: ['impolite', 'extinct'] },
  { id: 'w8d12', text: "No scout has telepathy, so report out loud.", key: 'telepathy', others: ['autopilot', 'autofocus'] },
  { id: 'w8d13', text: "Include one tower on the rim in each plan.", key: 'include', others: ['invent', 'inhabit'] },
  { id: 'w8d14', text: "No one can invent a beam that hurts a glass drake.", key: 'invent', others: ['inhabit', 'imprint'] },
  { id: 'w8d15', text: "\"It is impolite to jam a tower,\" the scout told the moth.", key: 'impolite', others: ['incomplete', 'photogenic'] },
  { id: 'w8d16', text: "A plan with no tower that can hit the sky is incomplete.", key: 'incomplete', others: ['impolite', 'photogenic'] },
  { id: 'w8d17', text: "The glass drake is photogenic, but no beam can hurt it.", key: 'photogenic', others: ['biodegradable', 'automated'] },
  { id: 'w8d18', text: "\"This is no photoshoot,\" the captain said. \"Drop the camera and build.\"", key: 'photoshoot', others: ['telethon', 'intersection'] },
  { id: 'w8d19', text: "Make photocopies of the map, one for each scout.", key: 'photocopies', others: ['microbes', 'intervals'] },
  { id: 'w8d20', text: "\"No moth goes in the microwave,\" the cook said. \"Not even one!\"", key: 'microwave', others: ['microchip', 'telescope'] },
  { id: 'w8d21', text: "\"Even the rift has microplastic in it now,\" the scout groaned.", key: 'microplastic', others: ['telepathy', 'geography'] },
  { id: 'w8d22', text: "What can inhabit a hollow this dark? Moths can.", key: 'inhabit', others: ['invent', 'import'] },
  { id: 'w8d23', text: "The moth left an imprint in the dust by the tower.", key: 'imprint', others: ['interval', 'infographic'] },
  { id: 'w8d24', text: "Glass drakes immigrate to the hollow when the rift is open.", key: 'immigrate', others: ['import', 'invent'] },
  { id: 'w8d25', text: "Expand your plan to reach the sky when a glass drake comes.", key: 'expand', others: ['expect', 'explore'] },
  { id: 'w8d26', text: "You can not extend the floor. Pick each spot with care.", key: 'extend', others: ['expect', 'submit'] },
  { id: 'w8d27', text: "\"Moths are not extinct,\" the scout said. \"I just met a whole swarm.\"", key: 'extinct', others: ['subzero', 'geothermal'] },
  { id: 'w8d28', text: "\"It is subzero on the rim at night,\" the scout said. \"Send a coat.\"", key: 'subzero', others: ['geothermal', 'extinct'] },
  { id: 'w8d29', text: "Submit your scout report before the next wave.", key: 'submit', others: ['expect', 'explore'] },
  { id: 'w8d30', text: "The camp biologist will not pet a gloom moth. We asked.", key: 'biologist', others: ['biome', 'subtotal'] },
  { id: 'w8d31', text: "Scouts explore the slope, but no tower can stand there.", key: 'explore', others: ['extend', 'submit'] },
  { id: 'w8d32', text: "Expect a swarm when you see one moth.", key: 'expect', others: ['expand', 'extend'] },
  { id: 'w8d33', text: "The subtotal for one nova made the cook sit down.", key: 'subtotal', others: ['biome', 'geography'] },
  { id: 'w8d34', text: "\"Do not let a moth near the biofuel,\" the cook said.", key: 'biofuel', others: ['subtotal', 'geography'] },
  { id: 'w8d35', text: "Good news: a moth is biodegradable. Bad news: it takes a while.", key: 'biodegradable', others: ['geothermal', 'subzero'] },
  { id: 'w8d36', text: "Geoscience tells us how the hollow sank. It can not tell us how to stop a moth.", key: 'geoscience', others: ['biofuel', 'subtotal'] },
  { id: 'w8d37', text: "\"Do not interact with a moth,\" the captain said. \"It will jam you too.\"", key: 'interact', others: ['transfer', 'translate'] },
  { id: 'w8d38', text: "The camp internet is down. Blame the moths!", key: 'internet', others: ['interval', 'intersection'] },
  { id: 'w8d39', text: "Use the interval while a nova loads to check the sky.", key: 'interval', others: ['internet', 'interface'] },
  { id: 'w8d40', text: "The scout can translate the report into plain words: build back from the road.", key: 'translate', others: ['transfer', 'interact'] },
  { id: 'w8d41', text: "The speedometer on the scout truck is stuck on zero. A moth jammed that too.", key: 'speedometer', others: ['internet', 'interval'] },
  { id: 'w8d42', text: "\"Move the tower back,\" the captain said. \"I do not mean one centimeter.\"", key: 'centimeter', others: ['odometer', 'altimeter'] },
  { id: 'w8d43', text: "The hollow has one road and no intersection, so the swarm can not split up.", key: 'intersection', others: ['interface', 'infographic'] },
  { id: 'w8d44', text: "The tower interface goes dark when a moth is close.", key: 'interface', others: ['intersection', 'interval'] },
  { id: 'w8d45', text: "The plates of a glass drake are translucent, and a beam can not hurt them.", key: 'translucent', others: ['topographic', 'automated'] },
  { id: 'w8d46', text: "A topographic map shows how steep the slope is.", key: 'topographic', others: ['photogenic', 'biodegradable'] },
  { id: 'w8d47', text: "\"Check the altimeter!\" the scout yelled. \"The glass drake is far up.\"", key: 'altimeter', others: ['intersection', 'centimeter'] },
  { id: 'w8d48', text: "The scout graphed each wave, and the line keeps going up.", key: 'graphed', others: ['translated', 'transferred'] },
];

// S-480 (Claude, Dec 27): Hydra Pools battle orders, from docs/W8-L3-ORDERS.md (48, checked decodable for W8-L3 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w8l3_orders.py). 15 are dialogue. The Starfall Array is "the star
// tower", the Rift Hydra "the hydra", the Rift Anchor "the camp". Do not change an order, key or choice without Claude.
export const W8_L3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w8c01', text: "\"Do not complain about the cost,\" the captain said. \"The star tower is worth it.\"", key: 'complain', others: ['compose', 'subtract'] },
  { id: 'w8c02', text: "Wait for the command to start the wave.", key: 'command', others: ['impact', 'photon'] },
  { id: 'w8c03', text: "\"You can not convince a hydra to turn back,\" the scout said.", key: 'convince', others: ['inspect', 'compose'] },
  { id: 'w8c04', text: "Do not conclude that the job is over when a hydra drops.", key: 'conclude', others: ['complain', 'transmit'] },
  { id: 'w8c05', text: "Inspect the road round the pool before you build.", key: 'inspect', others: ['submerge', 'explode'] },
  { id: 'w8c06', text: "A shade lord is invisible until a radar finds it.", key: 'invisible', others: ['impossible', 'incomplete'] },
  { id: 'w8c07', text: "\"It is impossible to build a road in the pool,\" the scout said.", key: 'impossible', others: ['invisible', 'automatic'] },
  { id: 'w8c08', text: "The impact of a star bolt can reach a wide patch of road.", key: 'impact', others: ['imbalance', 'autograph'] },
  { id: 'w8c09', text: "\"Can you confirm that the hydra split?\" the captain asked.", key: 'confirm', others: ['command', 'compose'] },
  { id: 'w8c10', text: "\"I confess, I did not see the shade lord,\" the scout said.", key: 'confess', others: ['inspect', 'subtract'] },
  { id: 'w8c11', text: "The captain had one comment on the plan: \"Radar first.\"", key: 'comment', others: ['imbalance', 'photon'] },
  { id: 'w8c12', text: "Insist on a radar before the first shade lord comes.", key: 'insist', others: ['comment', 'confess'] },
  { id: 'w8c13', text: "\"Three more!\" the scouts exclaim each time a hydra drops.", key: 'exclaim', others: ['subtract', 'submerge'] },
  { id: 'w8c14', text: "Each bolt will explode when it hits the road.", key: 'explode', others: ['exclaim', 'interpret'] },
  { id: 'w8c15', text: "The pool would submerge a photon mast, so build on dry ground.", key: 'submerge', others: ['exclaim', 'subtract'] },
  { id: 'w8c16', text: "Subtract the cost of a radar before you save for the star tower.", key: 'subtract', others: ['submerge', 'intercept'] },
  { id: 'w8c17', text: "\"Do not interrupt a scout in the middle of a report,\" the captain said.", key: 'interrupt', others: ['submerge', 'explode'] },
  { id: 'w8c18', text: "Intercept the three tiny beasts before they reach the camp.", key: 'intercept', others: ['interpret', 'subtract'] },
  { id: 'w8c19', text: "\"Transmit the report now!\" the captain yelled. \"A shade lord is on the road!\"", key: 'transmit', others: ['explode', 'submerge'] },
  { id: 'w8c20', text: "A truck can transport one star tower at a time.", key: 'transport', others: ['transmit', 'interpret'] },
  { id: 'w8c21', text: "Can a scout explain why zap did not hurt the three tiny beasts?", key: 'explain', others: ['intercept', 'subtract'] },
  { id: 'w8c22', text: "The scouts wish that the hydra was extinct.", key: 'extinct', others: ['invisible', 'incomplete'] },
  { id: 'w8c23', text: "Wait for the splash to subside, then count the beasts.", key: 'subside', others: ['exclaim', 'transmit'] },
  { id: 'w8c24', text: "The interval between star bolts is long, so make each one count.", key: 'interval', others: ['translation', 'imbalance'] },
  { id: 'w8c25', text: "\"Hand me the telescope,\" the captain said. \"I think the hydra just split.\"", key: 'telescope', others: ['microscope', 'thermometer'] },
  { id: 'w8c26', text: "Telephone the camp when the first hydra drops.", key: 'telephone', others: ['photograph', 'autograph'] },
  { id: 'w8c27', text: "The star tower is automatic, but it can not hit what it can not see.", key: 'automatic', others: ['extinct', 'invisible'] },
  { id: 'w8c28', text: "\"Will the shade lord autograph my report?\" a scout joked.", key: 'autograph', others: ['photograph', 'submerge'] },
  { id: 'w8c29', text: "You can not photograph a shade lord without a radar.", key: 'photograph', others: ['telephone', 'autograph'] },
  { id: 'w8c30', text: "The shell of a shade lord can not stop a photon.", key: 'photon', others: ['microbe', 'telescope'] },
  { id: 'w8c31', text: "A microscope will not help you find a shade lord.", key: 'microscope', others: ['radar', 'sniper'] },
  { id: 'w8c32', text: "\"Speak into the microphone!\" the captain yelled. \"The star tower is too loud!\"", key: 'microphone', others: ['telescope', 'microscope'] },
  { id: 'w8c33', text: "The scout has a telescopic lens to watch the far side of the pool.", key: 'telescopic', others: ['microscopic', 'geographic'] },
  { id: 'w8c34', text: "The camp held a telethon to pay for one star tower.", key: 'telethon', others: ['telephone', 'telescope'] },
  { id: 'w8c35', text: "The radar is automated, so it scans the road with no help.", key: 'automated', others: ['impossible', 'incomplete'] },
  { id: 'w8c36', text: "The star tower has no autonomy. It needs a radar to see a shade lord.", key: 'autonomy', others: ['microphone', 'autograph'] },
  { id: 'w8c37', text: "Biology tells us that a beast can not split into three. The hydra did not read that book.", key: 'biology', others: ['geology', 'geography'] },
  { id: 'w8c38', text: "\"My biography will have a whole page on this hydra,\" the captain said.", key: 'biography', others: ['geometry', 'thermometer'] },
  { id: 'w8c39', text: "The geology of the pool is strange: no rock, just rift water.", key: 'geology', others: ['zoology', 'geometry'] },
  { id: 'w8c40', text: "Use geometry to aim the star tower at the far side of the pool.", key: 'geometry', others: ['biology', 'zoology'] },
  { id: 'w8c41', text: "The graph of each wave has a spike when a hydra splits.", key: 'graph', others: ['biography', 'thermometer'] },
  { id: 'w8c42', text: "The scout card has a graphic of the pool and the road round it.", key: 'graphic', others: ['kilometer', 'biography'] },
  { id: 'w8c43', text: "\"Check the thermometer,\" the scout said. \"The rift water is close to ice.\"", key: 'thermometer', others: ['odometer', 'telescope'] },
  { id: 'w8c44', text: "\"I ran a kilometer to bring you this report,\" the scout said.", key: 'kilometer', others: ['graph', 'geographer'] },
  { id: 'w8c45', text: "The hydra pool is a cold, wet biome.", key: 'biome', others: ['graph', 'kilometer'] },
  { id: 'w8c46', text: "Who drew the pool and the road? Ask the camp geographer.", key: 'geographer', others: ['thermometer', 'telescope'] },
  { id: 'w8c47', text: "A zoology book has no page on the rift hydra.", key: 'zoology', others: ['geometry', 'geology'] },
  { id: 'w8c48', text: "The odometer on the scout truck shows a lot of laps round the pool.", key: 'odometer', others: ['thermometer', 'autograph'] },
];

// S-466 (Claude, Dec 26): Null Field battle orders, from docs/W8-L2-ORDERS.md (48, checked decodable for W8-L2 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w8l2_orders.py). The Photon Spire is "the photon mast", the Mirror
// Knight "the glass knight", the Rift Anchor "the camp". Do not change an order, key or choice without Claude.
export const W8_L2_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w8b01', text: "Use the telescope to spot a null swarm early.", key: 'telescope', others: ['microscope', 'thermometer'] },
  { id: 'w8b02', text: "The scouts telephone the camp before each wave.", key: 'telephone', others: ['photograph', 'inspect'] },
  { id: 'w8b03', text: "A telegraph sent the first report from the null zone.", key: 'telegraph', others: ['scout', 'photon'] },
  { id: 'w8b04', text: "The telegram from the scouts was short and clear.", key: 'telegram', others: ['report', 'autograph'] },
  { id: 'w8b05', text: "A telephoto lens can zoom in on a far swarm.", key: 'telephoto', others: ['microscopic', 'photographic'] },
  { id: 'w8b06', text: "A photon can not teleport. It jumps from beast to beast.", key: 'teleport', others: ['explode', 'submerge'] },
  { id: 'w8b07', text: "The scouts telecast each wave back to the camp.", key: 'telecast', others: ['telegraph', 'transport'] },
  { id: 'w8b08', text: "A null swarm turns so fast that it seems telepathic.", key: 'telepathic', others: ['automatic', 'magnetic'] },
  { id: 'w8b09', text: "The scouts parked the auto behind the camp wall.", key: 'auto', others: ['telescope', 'graph'] },
  { id: 'w8b10', text: "The photon mast is automatic. It will pick a target for you.", key: 'automatic', others: ['telepathic', 'photogenic'] },
  { id: 'w8b11', text: "Each scout will autograph the last report.", key: 'autograph', others: ['photograph', 'telegraph'] },
  { id: 'w8b12', text: "Do not play on autopilot. Read each scout report.", key: 'autopilot', others: ['impulse', 'automatic'] },
  { id: 'w8b13', text: "A photo of a null swarm is just a blur.", key: 'photo', others: ['graph', 'photocopy'] },
  { id: 'w8b14', text: "A photon is a tiny bit of light.", key: 'photon', others: ['microbe', 'meter'] },
  { id: 'w8b15', text: "Photograph the glass knight before it gets close.", key: 'photograph', others: ['telegraph', 'intercept'] },
  { id: 'w8b16', text: "Keep a photocopy of each scout report.", key: 'photocopy', others: ['photograph', 'graph'] },
  { id: 'w8b17', text: "One scout has a photographic mind and can draw the road.", key: 'photographic', others: ['telepathic', 'perfect'] },
  { id: 'w8b18', text: "A glass knight is photogenic, but do not stop to stare.", key: 'photogenic', others: ['microscopic', 'bionic'] },
  { id: 'w8b19', text: "Photography is hard in the dark of the null zone.", key: 'photography', others: ['geography', 'geometry'] },
  { id: 'w8b20', text: "A microscope will not help you spot a hulk.", key: 'microscope', others: ['telescope', 'speedometer'] },
  { id: 'w8b21', text: "Speak into the microphone and read each word.", key: 'microphone', others: ['telephone', 'phonograph'] },
  { id: 'w8b22', text: "A microchip runs each photon mast.", key: 'microchip', others: ['microbe', 'meter'] },
  { id: 'w8b23', text: "Each beast in a null swarm is not much bigger than a microbe.", key: 'microbe', others: ['photon', 'microchip'] },
  { id: 'w8b24', text: "The beasts in a null swarm are close to microscopic.", key: 'microscopic', others: ['invisible', 'automatic'] },
  { id: 'w8b25', text: "Biology can not explain a null swarm.", key: 'biology', others: ['geology', 'technology'] },
  { id: 'w8b26', text: "A scout wrote a biography of the first rift runner.", key: 'biography', others: ['photograph', 'graph'] },
  { id: 'w8b27', text: "The camp biologist wants to study a null swarm.", key: 'biologist', others: ['geologist', 'scout'] },
  { id: 'w8b28', text: "The scouts joke that the glass knight is bionic.", key: 'bionic', others: ['telepathic', 'photogenic'] },
  { id: 'w8b29', text: "A biometric lock keeps the camp safe.", key: 'biometric', others: ['geometric', 'magnetic'] },
  { id: 'w8b30', text: "The rift has no biodiversity. Each beast wants the same thing.", key: 'biodiversity', others: ['geography', 'biology'] },
  { id: 'w8b31', text: "The geology of the null zone is not like the rest of the rift.", key: 'geology', others: ['geography', 'geometry'] },
  { id: 'w8b32', text: "Study the geography of the road before you build.", key: 'geography', others: ['geometry', 'geology'] },
  { id: 'w8b33', text: "Use geometry to find the best spot for a photon mast.", key: 'geometry', others: ['biology', 'graphics'] },
  { id: 'w8b34', text: "Ask the geologist which rocks will hold a mast.", key: 'geologist', others: ['biologist', 'crew'] },
  { id: 'w8b35', text: "Geothermal heat keeps the camp warm.", key: 'geothermal', others: ['automatic', 'electric'] },
  { id: 'w8b36', text: "The ecology of the rift is a puzzle.", key: 'ecology', others: ['geology', 'biology'] },
  { id: 'w8b37', text: "Graph the size of each wave.", key: 'graph', others: ['report', 'subtract'] },
  { id: 'w8b38', text: "The scout report has a graphic of the road.", key: 'graphic', others: ['photo', 'graph'] },
  { id: 'w8b39', text: "The graphics on the scout card are sharp.", key: 'graphics', others: ['photos', 'runes'] },
  { id: 'w8b40', text: "The scout wrote the report in graphite.", key: 'graphite', others: ['ink', 'code'] },
  { id: 'w8b41', text: "A phonograph plays an old song at the camp.", key: 'phonograph', others: ['telephone', 'scout'] },
  { id: 'w8b42', text: "The infographic sums up each wave at a glance.", key: 'infographic', others: ['telegram', 'graph'] },
  { id: 'w8b43', text: "No polygraph can tell what a null swarm will do.", key: 'polygraph', others: ['telescope', 'biologist'] },
  { id: 'w8b44', text: "A thermometer will tell you how cold the null zone is.", key: 'thermometer', others: ['speedometer', 'telescope'] },
  { id: 'w8b45', text: "The speedometer shows that a null swarm is fast.", key: 'speedometer', others: ['thermometer', 'graph'] },
  { id: 'w8b46', text: "A null swarm can cross a kilometer in no time.", key: 'kilometer', others: ['centimeter', 'meter'] },
  { id: 'w8b47', text: "A glass knight will not give up a centimeter.", key: 'centimeter', others: ['kilometer', 'millimeter'] },
  { id: 'w8b48', text: "The scouts check the perimeter of the camp each night.", key: 'perimeter', others: ['diameter', 'geography'] },
];

// S-448 (Claude, Dec 25): Rift Edge battle orders, from docs/W8-L1-ORDERS.md (48, checked decodable for W8-L1 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w8l1_orders.py). The Photon Cannon is "the light cannon", the
// Rift Wraith "the wraith", the Void Hulk "the hulk", the glowing gap "the crack", the Rift Anchor "the camp". Do not change an
// order, key or choice without Claude.
export const W8_L1_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w8a01', text: "Connect your plan to the scout report.", key: 'connect', others: ['compare', 'submit'] },
  { id: 'w8a02', text: "Do not conclude that the wave is over.", key: 'conclude', others: ['complain', 'exclaim'] },
  { id: 'w8a03', text: "Consult the scout card before each wave.", key: 'consult', others: ['inspect', 'translate'] },
  { id: 'w8a04', text: "The two roads can confuse a new scout.", key: 'confuse', others: ['convince', 'impress'] },
  { id: 'w8a05', text: "A smart plan will convince the scouts.", key: 'convince', others: ['impress', 'include'] },
  { id: 'w8a06', text: "Condense your plan to one line.", key: 'condense', others: ['transmit', 'connect'] },
  { id: 'w8a07', text: "A concrete wall will not stop a wraith.", key: 'concrete', others: ['broken', 'stone'] },
  { id: 'w8a08', text: "Contain the wave at the last bend.", key: 'contain', others: ['interrupt', 'extend'] },
  { id: 'w8a09', text: "Combine the ion beam with the light cannon.", key: 'combine', others: ['compare', 'replace'] },
  { id: 'w8a10', text: "Compare the two roads before you build.", key: 'compare', others: ['combine', 'connect'] },
  { id: 'w8a11', text: "Complete your plan before you start the wave.", key: 'complete', others: ['compare', 'submit'] },
  { id: 'w8a12', text: "Commit to one plan and stick with it.", key: 'commit', others: ['connect', 'submit'] },
  { id: 'w8a13', text: "Include a ring of light in your plan.", key: 'include', others: ['invent', 'inspect'] },
  { id: 'w8a14', text: "Invent a plan that no beast expects.", key: 'invent', others: ['submit', 'include'] },
  { id: 'w8a15', text: "Inspect the crack between the two roads.", key: 'inspect', others: ['expand', 'extend'] },
  { id: 'w8a16', text: "An inactive cannon will not protect the camp.", key: 'inactive', others: ['invisible', 'imperfect'] },
  { id: 'w8a17', text: "The outside road is the indirect way to the camp.", key: 'indirect', others: ['invisible', 'impossible'] },
  { id: 'w8a18', text: "A twin is invisible until it is in a ring of light.", key: 'invisible', others: ['inactive', 'safe'] },
  { id: 'w8a19', text: "The scouts import parts for each cannon.", key: 'import', others: ['export', 'invent'] },
  { id: 'w8a20', text: "The size of a void hulk will impress you.", key: 'impress', others: ['confuse', 'convince'] },
  { id: 'w8a21', text: "It is impossible to outrun a rift wraith.", key: 'impossible', others: ['sensible', 'possible'] },
  { id: 'w8a22', text: "An imperfect plan can still win.", key: 'imperfect', others: ['impossible', 'indirect'] },
  { id: 'w8a23', text: "The impact of the light cannon will reach two roads.", key: 'impact', others: ['sound', 'blast'] },
  { id: 'w8a24', text: "Do not act on impulse. Stop and plan.", key: 'impulse', others: ['command', 'impact'] },
  { id: 'w8a25', text: "Inhale. Exhale. Then start the wave.", key: 'exhale', others: ['explode', 'expand'] },
  { id: 'w8a26', text: "Expand your reach with a second cannon.", key: 'expand', others: ['inflate', 'share'] },
  { id: 'w8a27', text: "Extend the beam past the crack.", key: 'extend', others: ['transport', 'submerge'] },
  { id: 'w8a28', text: "The last blast made the hulk explode.", key: 'explode', others: ['exhale', 'expand'] },
  { id: 'w8a29', text: "Do not exclude light from your plan.", key: 'exclude', others: ['expect', 'transmit'] },
  { id: 'w8a30', text: "The scouts exclaim when the hulk drops.", key: 'exclaim', others: ['submit', 'complain'] },
  { id: 'w8a31', text: "The void hulk is the size of a submarine.", key: 'submarine', others: ['planet', 'subway'] },
  { id: 'w8a32', text: "Thick fog will submerge the road.", key: 'submerge', others: ['intersect', 'transform'] },
  { id: 'w8a33', text: "Subtract the price of the cannon from your total.", key: 'subtract', others: ['transfer', 'report'] },
  { id: 'w8a34', text: "The roads run side by side like subway lines.", key: 'subway', others: ['interstate', 'power'] },
  { id: 'w8a35', text: "Submit your plan, then start the wave.", key: 'submit', others: ['interrupt', 'translate'] },
  { id: 'w8a36', text: "Rift wraiths are a subset of all the wraiths.", key: 'subset', others: ['mixture', 'picture'] },
  { id: 'w8a37', text: "The two roads do not intersect until the camp.", key: 'intersect', others: ['compete', 'interact'] },
  { id: 'w8a38', text: "The stones of the camp wall interlock.", key: 'interlock', others: ['explode', 'intersect'] },
  { id: 'w8a39', text: "The internet does not reach the rift edge.", key: 'internet', others: ['subway', 'interstate'] },
  { id: 'w8a40', text: "Intercept the wraiths before the last bend.", key: 'intercept', others: ['inspect', 'transport'] },
  { id: 'w8a41', text: "The road is the size of an interstate.", key: 'interstate', others: ['ocean', 'island'] },
  { id: 'w8a42', text: "Do not let a hornet interrupt your plan.", key: 'interrupt', others: ['complete', 'condense'] },
  { id: 'w8a43', text: "The crew will transport a new cannon to the edge.", key: 'transport', others: ['connect', 'transplant'] },
  { id: 'w8a44', text: "The ion beam can transform a wraith into a solid beast.", key: 'transform', others: ['transport', 'crush'] },
  { id: 'w8a45', text: "Scouts transmit a report before each wave.", key: 'transmit', others: ['compute', 'translate'] },
  { id: 'w8a46', text: "Can you translate the runes on the wall?", key: 'translate', others: ['inspect', 'complete'] },
  { id: 'w8a47', text: "You can not transfer a cannon to the other road.", key: 'transfer', others: ['connect', 'compare'] },
  { id: 'w8a48', text: "The beasts are in transit. Set up fast.", key: 'transit', others: ['trouble', 'place'] },
];

// S-435 (Claude, Dec 24): Keeper Throne battle orders, from docs/W7-L5-ORDERS-AND-SEAL.md (48, checked decodable for the boss
// level with tools/word_plan/check_passages.py; keys from tools/battle-orders/w7l5_orders.py). The Vault Keeper is "the
// keeper", the Vault Drake "the drake", the Phase Sniper "the sniper", the Rift Anchor "the camp". Do not change an order,
// key or choice without Claude.
export const W7_L5_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w7e01', text: "The keeper has stopped at the foot of the throne.", key: 'stopped', others: ['landed', 'rested'] },
  { id: 'w7e02', text: "We planned for this fight in each level of the vault.", key: 'planned', others: ['hoped', 'waited'] },
  { id: 'w7e03', text: "The drakes attacked from the sky.", key: 'attacked', others: ['dropped', 'jumped'] },
  { id: 'w7e04', text: "The keeper is not finished yet. Keep reading.", key: 'finished', others: ['stopped', 'solid'] },
  { id: 'w7e05', text: "The camp is protected by a ring of light.", key: 'protected', others: ['saved', 'helped'] },
  { id: 'w7e06', text: "You collected a lot of cash. Spend it now.", key: 'collected', others: ['saved', 'wanted'] },
  { id: 'w7e07', text: "Each wave matches the scout report.", key: 'matches', others: ['follows', 'fits'] },
  { id: 'w7e08', text: "The scouts sent three signals from the throne room.", key: 'signals', others: ['reports', 'cards'] },
  { id: 'w7e09', text: "Know the limits of each cannon.", key: 'limits', others: ['reach', 'strength'] },
  { id: 'w7e10', text: "Planning beats luck in the throne room.", key: 'planning', others: ['reading', 'thinking'] },
  { id: 'w7e11', text: "The rift is expanding behind the throne.", key: 'expanding', others: ['glowing', 'opening'] },
  { id: 'w7e12', text: "Hoping is not a plan. Read and construct.", key: 'hoping', others: ['waiting', 'wishing'] },
  { id: 'w7e13', text: "The keeper is the strongest beast in the vault.", key: 'strongest', others: ['biggest', 'slowest'] },
  { id: 'w7e14', text: "Be a defender of the camp to the end.", key: 'defender', others: ['leader', 'helper'] },
  { id: 'w7e15', text: "An explorer left this map of the throne room.", key: 'explorer', others: ['invader', 'teacher'] },
  { id: 'w7e16', text: "The keeper suddenly turns to sand.", key: 'suddenly', others: ['slowly', 'quickly'] },
  { id: 'w7e17', text: "Hit the keeper exactly when it is solid.", key: 'exactly', others: ['quickly', 'directly'] },
  { id: 'w7e18', text: "The sniper sees a hidden twin instantly.", key: 'instantly', others: ['clearly', 'easily'] },
  { id: 'w7e19', text: "The rift must be completely shut.", key: 'completely', others: ['safely', 'quickly'] },
  { id: 'w7e20', text: "The sniper is powerful, but it is slow.", key: 'powerful', others: ['useful', 'helpful'] },
  { id: 'w7e21', text: "A successful plan has light near the camp.", key: 'successful', others: ['careful', 'useful'] },
  { id: 'w7e22', text: "Be fearless when the keeper stands up.", key: 'fearless', others: ['careful', 'thankful'] },
  { id: 'w7e23', text: "The drakes dive out of the darkness.", key: 'darkness', others: ['rift', 'sky'] },
  { id: 'w7e24', text: "The scouts will be happier when the rift is shut.", key: 'happier', others: ['safer', 'stronger'] },
  { id: 'w7e25', text: "Expect the unexpected in the last wave.", key: 'unexpected', others: ['unseen', 'unfair'] },
  { id: 'w7e26', text: "The fight is unfinished until the rift is shut.", key: 'unfinished', others: ['unfair', 'unsafe'] },
  { id: 'w7e27', text: "The keeper does not have unlimited strength.", key: 'unlimited', others: ['uncommon', 'unbroken'] },
  { id: 'w7e28', text: "The old steps to the throne are unstable.", key: 'unstable', others: ['uneven', 'unsafe'] },
  { id: 'w7e29', text: "Recharge your powers before the last wave.", key: 'recharge', others: ['restart', 'reuse'] },
  { id: 'w7e30', text: "The scouts will reconstruct the wall after the fight.", key: 'reconstruct', others: ['replace', 'restore'] },
  { id: 'w7e31', text: "Hidden twins reappear inside a ring of light.", key: 'reappear', others: ['rejoin', 'return'] },
  { id: 'w7e32', text: "You can not prevent the keeper from standing up.", key: 'prevent', others: ['stop', 'keep'] },
  { id: 'w7e33', text: "Prepare for the keeper before the last wave.", key: 'prepare', others: ['plan', 'wait'] },
  { id: 'w7e34', text: "The keeper is older than any prehistoric beast.", key: 'prehistoric', others: ['giant', 'sleeping'] },
  { id: 'w7e35', text: "Do not let a drake disappear past your cannons.", key: 'disappear', others: ['slip', 'escape'] },
  { id: 'w7e36', text: "Do not let the swarm mislead you. The keeper is the one to fear.", key: 'mislead', others: ['fool', 'trick'] },
  { id: 'w7e37', text: "Light is your best protection from the drakes.", key: 'protection', others: ['cannon', 'plan'] },
  { id: 'w7e38', text: "No explosion can hurt the keeper when it is sand.", key: 'explosion', others: ['cannon', 'blast'] },
  { id: 'w7e39', text: "The throne is the oldest structure in the vault.", key: 'structure', others: ['creature', 'picture'] },
  { id: 'w7e40', text: "This is the last adventure in the vault.", key: 'adventure', others: ['creature', 'battle'] },
  { id: 'w7e41', text: "A drake is a creature of sand with wings.", key: 'creature', others: ['picture', 'mixture'] },
  { id: 'w7e42', text: "Each hit leaves a fracture in the shell of the keeper.", key: 'fracture', others: ['crack', 'dent'] },
  { id: 'w7e43', text: "The keeper is predictable. It turns to sand twice.", key: 'predictable', others: ['remarkable', 'flexible'] },
  { id: 'w7e44', text: "The sniper has remarkable reach.", key: 'remarkable', others: ['incredible', 'reasonable'] },
  { id: 'w7e45', text: "No twin is invisible to the sniper.", key: 'invisible', others: ['visible', 'remarkable'] },
  { id: 'w7e46', text: "Stay flexible. Shift your plan when the keeper turns to sand.", key: 'flexible', others: ['sensible', 'dependable'] },
  { id: 'w7e47', text: "Inspect the long stretch. Is each cannon in reach?", key: 'inspect', others: ['respect', 'protect'] },
  { id: 'w7e48', text: "Do not let the drakes distract you from the keeper.", key: 'distract', others: ['interrupt', 'drag'] },
];

// S-416 (Claude, Dec 24): Shifting Sands battle orders, from docs/W7-L4-ORDERS.md (48, checked decodable for W7-L4 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w7l4_orders.py). The Ion Beam is "the ion beam", the Sand
// Wraith "the wraith", what the beam does to it "solid", the Shadow Twin "the twin", the Rift Anchor "the camp". Do not
// change an order, key or choice without Claude.
export const W7_L4_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w7d01', text: "Take action before the first wave.", key: 'action', others: ['aim', 'direction'] },
  { id: 'w7d02', text: "Hold your station by the fork.", key: 'station', others: ['ground', 'cannon'] },
  { id: 'w7d03', text: "Any motion in the sand can be a wraith.", key: 'motion', others: ['action', 'version'] },
  { id: 'w7d04', text: "The road splits, so each beast picks a direction.", key: 'direction', others: ['protection', 'prediction'] },
  { id: 'w7d05', text: "A ring of light is your protection from hidden twins.", key: 'protection', others: ['escape', 'defender'] },
  { id: 'w7d06', text: "Make an inspection of each road after each wave.", key: 'inspection', others: ['example', 'enemy'] },
  { id: 'w7d07', text: "The construction of a new cannon takes just a moment.", key: 'construction', others: ['inspection', 'eruption'] },
  { id: 'w7d08', text: "The prediction was right. Wraiths led the wave.", key: 'prediction', others: ['protection', 'direction'] },
  { id: 'w7d09', text: "An eruption of sand hid the west road.", key: 'eruption', others: ['explosion', 'expansion'] },
  { id: 'w7d10', text: "Each scout card has information on the next wave.", key: 'information', others: ['inspection', 'construction'] },
  { id: 'w7d11', text: "The invasion will end at the camp if you do not stop it.", key: 'invasion', others: ['explosion', 'departure'] },
  { id: 'w7d12', text: "An explosion goes right past a wraith until the ion beam makes it solid.", key: 'explosion', others: ['invasion', 'extension'] },
  { id: 'w7d13', text: "Picture the fork in your mind before you plan.", key: 'picture', others: ['capture', 'inspect'] },
  { id: 'w7d14', text: "The future of the vault rests on this fight.", key: 'future', others: ['nature', 'feature'] },
  { id: 'w7d15', text: "It is the nature of sand to shift.", key: 'nature', others: ['tension', 'culture'] },
  { id: 'w7d16', text: "Do not let the wraiths capture the camp.", key: 'capture', others: ['fracture', 'inspect'] },
  { id: 'w7d17', text: "A mixture of light and blasts is the best plan.", key: 'mixture', others: ['picture', 'moisture'] },
  { id: 'w7d18', text: "A wraith is a creature made of sand.", key: 'creature', others: ['feature', 'furniture'] },
  { id: 'w7d19', text: "An adventure in the vault is never safe.", key: 'adventure', others: ['explosion', 'invasion'] },
  { id: 'w7d20', text: "The camp is the last structure left standing.", key: 'structure', others: ['texture', 'fracture'] },
  { id: 'w7d21', text: "The sand has a soft texture, but the wraiths are not soft.", key: 'texture', others: ['structure', 'mixture'] },
  { id: 'w7d22', text: "A fracture in the wall let the sand spill in.", key: 'fracture', others: ['capture', 'structure'] },
  { id: 'w7d23', text: "The runes tell of a lost culture.", key: 'culture', others: ['nature', 'lecture'] },
  { id: 'w7d24', text: "The best feature of the ion beam is that it makes a wraith solid.", key: 'feature', others: ['creature', 'future'] },
  { id: 'w7d25', text: "Each rune on the wall is readable.", key: 'readable', others: ['washable', 'fixable'] },
  { id: 'w7d26', text: "A lost wave is fixable. Plan again.", key: 'fixable', others: ['readable', 'portable'] },
  { id: 'w7d27', text: "The ion beam is affordable after you read a few runes.", key: 'affordable', others: ['enjoyable', 'dependable'] },
  { id: 'w7d28', text: "Wraiths are predictable. They take turns at the fork.", key: 'predictable', others: ['portable', 'remarkable'] },
  { id: 'w7d29', text: "A dependable plan has light on each road.", key: 'dependable', others: ['reasonable', 'flexible'] },
  { id: 'w7d30', text: "It is reasonable to plan for two roads.", key: 'reasonable', others: ['remarkable', 'dependable'] },
  { id: 'w7d31', text: "A ring of light makes a hidden twin visible.", key: 'visible', others: ['solid', 'slow'] },
  { id: 'w7d32', text: "Is it possible to stop a wraith with no light? No.", key: 'possible', others: ['visible', 'sensible'] },
  { id: 'w7d33', text: "If a twin is invisible, set up a ring of light.", key: 'invisible', others: ['incredible', 'enjoyable'] },
  { id: 'w7d34', text: "A flexible plan can shift when the road splits.", key: 'flexible', others: ['sensible', 'visible'] },
  { id: 'w7d35', text: "It is sensible to set the ion beam near the fork.", key: 'sensible', others: ['flexible', 'possible'] },
  { id: 'w7d36', text: "The ion beam has incredible reach.", key: 'incredible', others: ['invisible', 'remarkable'] },
  { id: 'w7d37', text: "Read each scout report before the wave.", key: 'report', others: ['card', 'map'] },
  { id: 'w7d38', text: "It takes just a moment to construct a cannon.", key: 'construct', others: ['instruct', 'inspect'] },
  { id: 'w7d39', text: "The scout cards instruct you on what to expect.", key: 'instruct', others: ['construct', 'inform'] },
  { id: 'w7d40', text: "Do not reject the ion beam. Wraiths fear it.", key: 'reject', others: ['inject', 'respect'] },
  { id: 'w7d41', text: "Sand will erupt from the pit when the wraiths rise.", key: 'erupt', others: ['drift', 'escape'] },
  { id: 'w7d42', text: "A hornet can interrupt a cannon for a moment.", key: 'interrupt', others: ['erupt', 'instruct'] },
  { id: 'w7d43', text: "Inspect the fork. Which road is weak?", key: 'inspect', others: ['respect', 'inject'] },
  { id: 'w7d44', text: "Respect the wraiths. Blasts go right past them.", key: 'respect', others: ['inspect', 'reject'] },
  { id: 'w7d45', text: "Can you predict which road a beast will take?", key: 'predict', others: ['report', 'remember'] },
  { id: 'w7d46', text: "The scouts contradict each other on the east road.", key: 'contradict', others: ['respect', 'distrust'] },
  { id: 'w7d47', text: "Each beast that slips past will subtract from the camp.", key: 'subtract', others: ['distract', 'export'] },
  { id: 'w7d48', text: "Do not let the hornets distract you from the wraiths.", key: 'distract', others: ['subtract', 'interrupt'] },
];

// S-396 (Claude, Dec 23): Gilded Crypt battle orders, from docs/W7-L3-ORDERS.md (48, checked decodable for W7-L3 with
// tools/word_plan/check_passages.py; keys from tools/battle-orders/w7l3_orders.py). The Gamma Ray is "the ray" and what it
// leaves "the glow", the Gilded Beetle "the gold beetle", the Crystal Spider "the glass spider", the Rift Anchor "the
// camp". Do not change an order, key or choice without Claude.
export const W7_L3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w7c01', text: "Unlock the vault with each rune you read.", key: 'unlock', others: ['unpack', 'unfold'] },
  { id: 'w7c02', text: "The road from the east door is unsafe.", key: 'unsafe', others: ['unfair', 'unseen'] },
  { id: 'w7c03', text: "It is unclear which door will open next.", key: 'unclear', others: ['uneven', 'unhappy'] },
  { id: 'w7c04', text: "An unseen wisp can slip past the camp.", key: 'unseen', others: ['unsafe', 'unfair'] },
  { id: 'w7c05', text: "Unpack the new ray and set it by the road.", key: 'unpack', others: ['unlock', 'unfold'] },
  { id: 'w7c06', text: "Three doors in one vault is uncommon.", key: 'uncommon', others: ['unbroken', 'unstable'] },
  { id: 'w7c07', text: "The spiders made an unexpected rush from the east.", key: 'unexpected', others: ['unprotected', 'unlimited'] },
  { id: 'w7c08', text: "The job is unfinished until the last wave is stopped.", key: 'unfinished', others: ['unlimited', 'unexpected'] },
  { id: 'w7c09', text: "Do not leave the east road unprotected.", key: 'unprotected', others: ['unexpected', 'unfinished'] },
  { id: 'w7c10', text: "The glow is not unlimited. It fades in a moment.", key: 'unlimited', others: ['unfinished', 'unprotected'] },
  { id: 'w7c11', text: "The beetles march in an unbroken line.", key: 'unbroken', others: ['uncommon', 'uneven'] },
  { id: 'w7c12', text: "A plan with no blast is unstable when spiders split.", key: 'unstable', others: ['unclear', 'unbroken'] },
  { id: 'w7c13', text: "If the camp is lost, restart and plan again.", key: 'restart', others: ['refill', 'return'] },
  { id: 'w7c14', text: "Read more runes to refill the camp chest.", key: 'refill', others: ['repay', 'replay'] },
  { id: 'w7c15', text: "Rewrite your plan when a new door opens.", key: 'rewrite', others: ['reuse', 'return'] },
  { id: 'w7c16', text: "Replay the last wave in your mind. Which road was weak?", key: 'replay', others: ['repay', 'replace'] },
  { id: 'w7c17', text: "The swarm will return in the next wave.", key: 'return', others: ['restart', 'rejoin'] },
  { id: 'w7c18', text: "Rejoin the fight. The next wave is near.", key: 'rejoin', others: ['refill', 'reuse'] },
  { id: 'w7c19', text: "No trick can replace a good plan.", key: 'replace', others: ['recharge', 'restore'] },
  { id: 'w7c20', text: "The ray must recharge after each shot.", key: 'recharge', others: ['reconnect', 'replace'] },
  { id: 'w7c21', text: "Reconsider your plan if the spiders get past.", key: 'reconsider', others: ['reconstruct', 'reconnect'] },
  { id: 'w7c22', text: "The crew will reconstruct the broken wall.", key: 'reconstruct', others: ['reconsider', 'reinvent'] },
  { id: 'w7c23', text: "The wisps hide, then reappear near the camp.", key: 'reappear', others: ['reinvent', 'restore'] },
  { id: 'w7c24', text: "A win will restore the vault.", key: 'restore', others: ['restart', 'reappear'] },
  { id: 'w7c25', text: "Preset your cannons before the first wave.", key: 'preset', others: ['prepaid', 'presale'] },
  { id: 'w7c26', text: "A preteen scout drew this map of the vault.", key: 'preteen', others: ['prewar', 'prepaid'] },
  { id: 'w7c27', text: "These gold beetles predate the vault.", key: 'predate', others: ['precook', 'prepare'] },
  { id: 'w7c28', text: "The scouts left in the predawn mist.", key: 'predawn', others: ['presale', 'preseason'] },
  { id: 'w7c29', text: "The vault holds prewar gold.", key: 'prewar', others: ['preteen', 'preset'] },
  { id: 'w7c30', text: "Wave 1 is just the preseason.", key: 'preseason', others: ['prepayment', 'prehistoric'] },
  { id: 'w7c31', text: "A prefix is a word part that goes first.", key: 'prefix', others: ['prevent', 'precook'] },
  { id: 'w7c32', text: "The ray can prevent a beetle from reaching the camp.", key: 'prevent', others: ['prepare', 'prefix'] },
  { id: 'w7c33', text: "Prepare for spiders with a blast.", key: 'prepare', others: ['prevent', 'predate'] },
  { id: 'w7c34', text: "Do not prejudge a little spider. It splits in three.", key: 'prejudge', others: ['prepay', 'predawn'] },
  { id: 'w7c35', text: "The gold beetles look prehistoric.", key: 'prehistoric', others: ['preseason', 'prepayment'] },
  { id: 'w7c36', text: "You can not prepay for a cannon. Read first.", key: 'prepay', others: ['prejudge', 'preset'] },
  { id: 'w7c37', text: "I dislike the look of that east door.", key: 'dislike', others: ['distrust', 'disarm'] },
  { id: 'w7c38', text: "The scouts disagree on which door will open first.", key: 'disagree', others: ['disappear', 'disarm'] },
  { id: 'w7c39', text: "Distrust a quiet door.", key: 'distrust', others: ['dislike', 'disorder'] },
  { id: 'w7c40', text: "Three doors mean disorder if you have no plan.", key: 'disorder', others: ['disconnect', 'disagree'] },
  { id: 'w7c41', text: "The wisps disappear in the darkness.", key: 'disappear', others: ['disagree', 'disrespect'] },
  { id: 'w7c42', text: "Never disrespect a slow beetle. The coat is thick.", key: 'disrespect', others: ['disconnect', 'disorder'] },
  { id: 'w7c43', text: "It is a mistake to aim light at a glass spider.", key: 'mistake', others: ['misplace', 'mistreat'] },
  { id: 'w7c44', text: "Do not misplace the ray. Set it where the roads join.", key: 'misplace', others: ['mistake', 'misspell'] },
  { id: 'w7c45', text: "A quiet east door can mislead you.", key: 'mislead', others: ['misjudge', 'misspell'] },
  { id: 'w7c46', text: "Do not misjudge the glow. It keeps hurting the beast.", key: 'misjudge', others: ['mislead', 'mistreat'] },
  { id: 'w7c47', text: "A bad map will misinform the crew.", key: 'misinform', others: ['misunderstand', 'mislead'] },
  { id: 'w7c48', text: "Do not misunderstand the gold coat. The ray goes right past it.", key: 'misunderstand', others: ['misinform', 'mistake'] },
];

// S-413: the check choices in battleOrderCheckFixes.ts replace the ones written in the banks above.
export const BATTLE_ORDER_BANKS: Partial<Record<LevelId, BattleOrder[]>> = withCheckFixes<LevelId>({
  'w3-l5': W3_BATTLE_ORDERS,
  'w3-l6': W3_L6_BATTLE_ORDERS,
  'w4-l1': W4_L1_BATTLE_ORDERS,
  'w4-l2': W4_L2_BATTLE_ORDERS,
  'w4-l3': W4_L3_BATTLE_ORDERS,
  'w4-l4': W4_L4_BATTLE_ORDERS,
  'w4-l5': W4_L5_BATTLE_ORDERS,
  'w5-l1': W5_L1_BATTLE_ORDERS,
  'w5-l2': W5_L2_BATTLE_ORDERS,
  'w5-l3': W5_L3_BATTLE_ORDERS,
  'w5-l4': W5_L4_BATTLE_ORDERS,
  'w5-l5': W5_L5_BATTLE_ORDERS,
  'w6-l1': W6_L1_BATTLE_ORDERS,
  'w6-l2': W6_L2_BATTLE_ORDERS,
  'w6-l3': W6_L3_BATTLE_ORDERS,
  'w6-l4': W6_L4_BATTLE_ORDERS,
  'w6-l5': W6_L5_BATTLE_ORDERS,
  'w7-l1': W7_L1_BATTLE_ORDERS,
  'w7-l2': W7_L2_BATTLE_ORDERS,
  'w7-l3': W7_L3_BATTLE_ORDERS,
  'w7-l4': W7_L4_BATTLE_ORDERS,
  'w7-l5': W7_L5_BATTLE_ORDERS,
  'w8-l1': W8_L1_BATTLE_ORDERS,
  'w8-l2': W8_L2_BATTLE_ORDERS,
  'w8-l3': W8_L3_BATTLE_ORDERS,
  'w8-l4': W8_L4_BATTLE_ORDERS,
  'w8-l5': W8_L5_BATTLE_ORDERS,
});

/**
 * Does the gap before wave `nextWave` get a battle order? Same rule as the Lab: 3 cards a level in World 3, spread
 * over the planned waves with the early gaps left free (on a 7-wave level: before Waves 3, 5 and 7). Never before
 * Wave 1, never in a Bonus Surge, never in waves past the planned count, never on a level with no order bank.
 */
export function battleOrderDue(
  level: LevelConfig,
  difficulty: DifficultyId,
  nextWave: number,
  bonusActive = false
): boolean {
  if (bonusActive || !BATTLE_ORDER_BANKS[level.id]) return false;
  const rule = getReadingExtrasRule(level);
  if (!rule) return false;
  const waveCount = Math.max(getLevelWaves(level, difficulty).length, level.minWaves);
  return getGapExtra(rule, nextWave, waveCount) === 'order';
}

/** Reading pay scale by world: 1 in Worlds 1 to 3, then x1.15 a world (Power Plan economy). */
export function readingPayScale(level: LevelConfig): number {
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  return worldNum >= 4 ? Math.pow(1.15, worldNum - 3) : 1;
}

export type BattleOrderResult = 'first' | 'second' | 'miss';

/**
 * Crystals for one order, like 1.5 Forge words (World 3: 27 with the mic on, 18 in Tap only, 9 for a right second
 * try on Expert, 5 for a miss). speakMode = the Forge is using the mic (the same test that makes a Forge word pay 18).
 */
export function battleOrderPay(
  level: LevelConfig,
  speakMode: boolean,
  result: BattleOrderResult
): number {
  const scale = readingPayScale(level);
  const base =
    result === 'first'
      ? speakMode
        ? FORGE_CONFIG.speak
        : FORGE_CONFIG.real
      : result === 'second'
      ? FORGE_CONFIG.real * FORGE_CONFIG.expertSecondShare
      : FORGE_CONFIG.real * FORGE_CONFIG.helpShare;
  return Math.round(ORDER_WORD_EQ * base * scale);
}

/** A wrong first pick gets a second try only on Expert, as in the Forge. */
export function battleOrderAllowsSecondTry(difficulty: DifficultyId): boolean {
  return difficulty === 'expert';
}

/**
 * Picks the next order: one this battle has not shown yet, at random. When every order has been shown, starts over.
 * Pass the ids already shown this battle.
 */
export function pickBattleOrder(
  level: LevelConfig,
  shownIds: readonly string[],
  rand: () => number = Math.random
): BattleOrder | null {
  const bank = BATTLE_ORDER_BANKS[level.id];
  if (!bank || bank.length === 0) return null;
  // S-202: on the World 4 boss level the first order of a battle comes from the level's own cards.
  const own = BOSS_OWN_ORDER_COUNT[level.id];
  const source = own && shownIds.length === 0 ? bank.slice(0, own) : bank;
  const fresh = source.filter((o) => !shownIds.includes(o.id));
  const pool = fresh.length > 0 ? fresh : source;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export interface BattleOrderToken {
  /** What to show: a word or the punctuation and space after it. */
  text: string;
  /** Lower-case word for tap-to-hear (the clip key), or null for punctuation and spaces. */
  word: string | null;
  /** True for the one word hidden in the check. */
  hidden: boolean;
}

/** Splits an order into words (each can be tapped to hear) and the text between them. Marks the hidden word. */
export function battleOrderTokens(order: BattleOrder): BattleOrderToken[] {
  const out: BattleOrderToken[] = [];
  let hiddenDone = false;
  const re = /([A-Za-z]+)|([^A-Za-z]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(order.text))) {
    if (m[1]) {
      const word = m[1].toLowerCase();
      const hidden = !hiddenDone && word === order.key;
      if (hidden) hiddenDone = true;
      out.push({ text: m[1], word, hidden });
    } else {
      out.push({ text: m[2], word: null, hidden: false });
    }
  }
  return out;
}

/** The three choices in a random order (the key and the two others). */
export function battleOrderChoices(order: BattleOrder, rand: () => number = Math.random): string[] {
  const c = [order.key, ...order.others];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rand() * (i + 1)));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** What one battle remembers about its orders. Start a fresh one for every battle (and on Restart). */
export interface BattleOrderRun {
  /** Waves whose gap already had its order (shown, answered or not). */
  shownWaves: number[];
  /** Order ids already shown this battle (no repeats until the bank runs out). */
  shownIds: string[];
}

export function newBattleOrderRun(): BattleOrderRun {
  return { shownWaves: [], shownIds: [] };
}

/**
 * Call with every battle snapshot. Returns the order to show now, or null. An order shows only in a calm moment
 * (the build or between phase, never during a wave), one at a time. If a wave started so fast that its gap was
 * missed, that order shows at the next calm moment, so a battle always gets its 3 orders. The order is marked as
 * shown in `run` when it is returned, so the same gap never shows twice; keep the returned order on screen until
 * the student answers it.
 */
export function nextBattleOrder(
  level: LevelConfig,
  snap: { phase: string; wave: number; difficulty: DifficultyId; bonusActive: boolean },
  run: BattleOrderRun,
  rand: () => number = Math.random
): { order: BattleOrder; beforeWave: number } | null {
  if (snap.phase !== 'build' && snap.phase !== 'between') return null;
  if (snap.bonusActive) return null;
  for (let w = 2; w <= snap.wave + 1; w++) {
    if (run.shownWaves.includes(w) || !battleOrderDue(level, snap.difficulty, w)) continue;
    const order = pickBattleOrder(level, run.shownIds, rand);
    if (!order) return null;
    run.shownWaves.push(w);
    run.shownIds.push(order.id);
    return { order, beforeWave: w };
  }
  return null;
}
