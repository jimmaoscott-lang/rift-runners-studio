// S-189 (Claude): where a tower may stand. One rule for the game and the Balance Lab.
// A tower's base is the shadow ellipse drawn under it (29 x 13 px, 4 px below its centre). Nine points on that base
// must all be (1) at least ROAD_MIN_CLEAR px from every road's centre line and (2) on a cell of open ground in the
// level's map (src/data/buildGround.ts: painted roads, rocks, water, lava, cliffs, trees and buildings are not open
// ground). A level with no entry in BUILD_GROUND only gets check (1).
import { BUILD_GROUND, BUILD_PADS } from '../data/buildGround';

export const GROUND_CELL = 10; // px on the 1600 x 900 map
export const GROUND_COLS = 160;
export const GROUND_ROWS = 90;
export const ROAD_MIN_CLEAR = 26;
export const TOWER_BASE_POINTS: ReadonlyArray<readonly [number, number]> = [
  [0, 4],
  [29, 4],
  [-29, 4],
  [0, 17],
  [0, -9],
  [20.5, 13.2],
  [-20.5, 13.2],
  [20.5, -5.2],
  [-20.5, -5.2],
];

// A painted build pad (W2-L5's rune pads) is always a build spot, as the painting shows: a tower whose centre is
// within PAD_HALF_W x PAD_HALF_H px of a pad's centre skips both checks below (rifts, the Anchor and lava still apply).
export const PAD_HALF_W = 30;
export const PAD_HALF_H = 18;

export function onPaintedPad(levelId: string, x: number, y: number): boolean {
  const pads = BUILD_PADS[levelId];
  if (!pads) return false;
  return pads.some(([px, py]) => Math.abs(x - px) <= PAD_HALF_W && Math.abs(y - py) <= PAD_HALF_H);
}

const grids = new Map<string, Uint8Array | null>();

function groundGrid(levelId: string): Uint8Array | null {
  const cached = grids.get(levelId);
  if (cached !== undefined) return cached;
  const rows = BUILD_GROUND[levelId];
  let grid: Uint8Array | null = null;
  if (rows) {
    grid = new Uint8Array(GROUND_COLS * GROUND_ROWS);
    rows.forEach((spans, j) => {
      for (let k = 0; k + 1 < spans.length; k += 2) {
        for (let i = spans[k]; i < spans[k + 1]; i++) grid![j * GROUND_COLS + i] = 1;
      }
    });
  }
  grids.set(levelId, grid);
  return grid;
}

export function hasBuildGround(levelId: string): boolean {
  return !!BUILD_GROUND[levelId];
}

export function isOpenGroundCell(levelId: string, x: number, y: number): boolean {
  const grid = groundGrid(levelId);
  if (!grid) return true;
  const i = Math.floor(x / GROUND_CELL);
  const j = Math.floor(y / GROUND_CELL);
  if (i < 0 || j < 0 || i >= GROUND_COLS || j >= GROUND_ROWS) return false;
  return grid[j * GROUND_COLS + i] === 1;
}

// Check 1, in place of the old "centre at least 36 px from the road" test. Returns null when every point of the
// tower's base is at least ROAD_MIN_CLEAR px from the nearest road's centre line.
// roadDist(x, y) is the distance from (x, y) to the nearest road's centre line, in px.
export function towerRoadReason(
  levelId: string,
  x: number,
  y: number,
  roadDist: (x: number, y: number) => number
): string | null {
  if (onPaintedPad(levelId, x, y)) return null;
  for (const [fx, fy] of TOWER_BASE_POINTS) {
    if (roadDist(x + fx, y + fy) < ROAD_MIN_CLEAR) return 'Too close to trail';
  }
  return null;
}

// Check 2, in place of the old painting colour test. Returns null when every point of the tower's base is on open
// ground, or when the level has no ground map. centreRoadDist is the tower centre's distance to the nearest road.
export function towerGroundReason(levelId: string, x: number, y: number, centreRoadDist: number): string | null {
  if (onPaintedPad(levelId, x, y)) return null;
  for (const [fx, fy] of TOWER_BASE_POINTS) {
    if (!isOpenGroundCell(levelId, x + fx, y + fy)) {
      return centreRoadDist < 75 ? 'Too close to trail' : 'Build on open ground';
    }
  }
  return null;
}
