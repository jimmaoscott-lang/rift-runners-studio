// S-134: Camo rule. ONE helper decides whether a creature may be TARGETED.
// A camo creature can be picked as a target only while it is inside the detection ring
// (the current attack range) of at least one Sentinel Lens on the map.
// Area effects that do not pick a target (splash, auras, pools, trail defenders) ignore this rule.

export interface LensRing {
  x: number;
  y: number;
  r: number;
}

export function isTargetable(
  isCamo: boolean | undefined,
  x: number,
  y: number,
  rings: readonly LensRing[]
): boolean {
  if (!isCamo) return true;
  for (const ring of rings) {
    if (Math.hypot(x - ring.x, y - ring.y) <= ring.r) return true;
  }
  return false;
}
