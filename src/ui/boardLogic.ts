import { GameState, Move, Player, Pos, Square } from '../util/game'

export type Selection = { pos: Pos, moves: Move[], step: number } | null

export function keyOfPos(p: Pos): string { return `${p.r}-${p.c}` }

export function isOwnPiece(sq: Square, who: Player): boolean {
  if (!sq) return false
  return (who === 'light' && (sq === 'l' || sq === 'L')) || (who === 'dark' && (sq === 'd' || sq === 'D'))
}

export function computeForcedSources(state: GameState | null, legal: Move[]): Set<string> {
  const s = new Set<string>()
  if (!state || !state.forced) return s
  for (const m of legal) {
    if (m.captures.length > 0 && m.path[0]) s.add(keyOfPos(m.path[0]!))
  }
  return s
}

export function nextTargetsFromSelection(sel: Selection): Set<string> {
  const set = new Set<string>()
  if (!sel) return set
  for (const m of sel.moves) {
    const p = m.path[sel.step + 1]
    if (p) set.add(keyOfPos(p))
  }
  return set
}

