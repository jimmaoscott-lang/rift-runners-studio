// S-461 (Claude, Dec 26, 2026; Mr. Scott's ask): the Loadout window shows its defenders in groups by what they do.
// Data and one helper only; the look of the window is in App.tsx. Every defender is in exactly one group.
// A defender made of light is in 'light' only when the game's rules treat its hit as light (it can hurt a creature
// made of sand): the Gamma Ray leaves a glow that works like acid, so it sits with the Acid Sprayer.
// Do not move a defender or rename a group without Claude.
import type { DefenderType } from './level1';

export interface LoadoutGroup {
  id: 'light' | 'blast' | 'zap' | 'shots' | 'slow' | 'acid' | 'road' | 'see';
  name: string;
  nameEs: string;
  hint: string;
  hintEs: string;
  members: DefenderType[];
}

export const LOADOUT_GROUPS: LoadoutGroup[] = [
  { id: 'light', name: 'Light', nameEs: 'Luz', hint: 'Beams and blasts of light.', hintEs: 'Rayos y destellos de luz.',
    members: ['laser', 'prism', 'orbital', 'ion', 'photon', 'photonspire', 'starfall', 'fortress'] },
  { id: 'blast', name: 'Blast', nameEs: 'Explosión', hint: 'Shells, rockets and fire that hit a pack.', hintEs: 'Proyectiles, cohetes y fuego que golpean a un grupo.',
    members: ['ember', 'flak', 'flame', 'mortar', 'rocket', 'plasma', 'missile', 'nova'] },
  { id: 'zap', name: 'Zap', nameEs: 'Descarga', hint: 'Electric hits.', hintEs: 'Golpes eléctricos.',
    members: ['tesla', 'drone', 'arclance'] },
  { id: 'shots', name: 'Shots', nameEs: 'Disparos', hint: 'One target at a time.', hintEs: 'Un objetivo a la vez.',
    members: ['archer', 'rail', 'harpoon', 'phasesniper'] },
  { id: 'slow', name: 'Slow', nameEs: 'Frenar', hint: 'They slow creatures down.', hintEs: 'Hacen más lentas a las criaturas.',
    members: ['frost', 'foam', 'net', 'cryo', 'chrono'] },
  { id: 'acid', name: 'Acid', nameEs: 'Ácido', hint: 'They melt armor or keep on hurting.', hintEs: 'Derriten la armadura o siguen haciendo daño.',
    members: ['acid', 'gammaray'] },
  { id: 'road', name: 'On the road', nameEs: 'En el camino', hint: 'Set these on the road itself.', hintEs: 'Se colocan sobre el camino.',
    members: ['spike', 'golem', 'gravity', 'fog', 'shocktrap', 'sonic'] },
  { id: 'see', name: 'See hidden', nameEs: 'Ver lo oculto', hint: 'Their ring shows hidden creatures.', hintEs: 'Su anillo muestra a las criaturas ocultas.',
    members: ['lens', 'radar'] },
];

/** The groups that hold at least one of these defenders, in group order; inside a group, in the order given. */
export function groupLoadout(ids: DefenderType[]): Array<{ group: LoadoutGroup; ids: DefenderType[] }> {
  const out: Array<{ group: LoadoutGroup; ids: DefenderType[] }> = [];
  const placed = new Set<DefenderType>();
  for (const group of LOADOUT_GROUPS) {
    const mine = ids.filter((id) => group.members.includes(id));
    mine.forEach((id) => placed.add(id));
    if (mine.length) out.push({ group, ids: mine });
  }
  // A defender added later with no group yet still shows, at the end, so it can never vanish from the Loadout.
  const rest = ids.filter((id) => !placed.has(id));
  if (rest.length) out.push({ group: { id: 'shots', name: 'More', nameEs: 'Más', hint: '', hintEs: '', members: rest }, ids: rest });
  return out;
}
