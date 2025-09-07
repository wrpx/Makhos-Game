import { Difficulty, GameState, Move, ownerOf, isKing, getAllLegalMoves, applyMove, winnerOrDraw } from './game'

export function pickMoveForAI(state: GameState, level: Difficulty): Move {
  const legal = getAllLegalMoves(state)
  if (legal.length === 0) throw new Error('No legal moves')
  if (level === 'easy') return legal[Math.floor(Math.random() * legal.length)]!
  const depth = level === 'medium' ? 2 : 5
  const { move } = search(state, depth)
  return (move ?? legal[0]!)
}

type ScoreMove = { score: number, move: Move | null }

function search(state: GameState, depth: number): ScoreMove {
  const alpha = { v: -Infinity }
  const beta = { v: Infinity }
  const maximizing = state.turn === 'light'
  return alphabeta(state, depth, alpha, beta, maximizing)
}

function alphabeta(state: GameState, depth: number, alpha: {v:number}, beta: {v:number}, maximizing: boolean): ScoreMove {
  const end = scoreTerminal(state)
  if (end !== null) return { score: end, move: null }
  if (depth === 0) return { score: evaluate(state), move: null }
  const legal = getAllLegalMoves(state)
  if (legal.length === 0) {
    // no moves = loss for side to move
    const losing = maximizing ? -9999 : 9999
    return { score: losing, move: null }
  }

  let bestMove: Move | null = null

  if (maximizing) {
    let best = -Infinity
    for (const m of orderMoves(state, legal)) {
      const child = applyMove(state, m)
      const { score } = alphabeta(child, depth - 1, alpha, beta, false)
      if (score > best) { best = score; bestMove = m }
      if (best > alpha.v) alpha.v = best
      if (beta.v <= alpha.v) break
    }
    return { score: best, move: bestMove }
  } else {
    let best = Infinity
    for (const m of orderMoves(state, legal)) {
      const child = applyMove(state, m)
      const { score } = alphabeta(child, depth - 1, alpha, beta, true)
      if (score < best) { best = score; bestMove = m }
      if (best < beta.v) beta.v = best
      if (beta.v <= alpha.v) break
    }
    return { score: best, move: bestMove }
  }
}

function scoreTerminal(state: GameState): number | null {
  // Win/loss immediate scoring
  const res = winnerOrDraw(state)
  if (!res) return null
  if (res.result === 'draw') return 0
  return res.winner === 'light' ? 9999 : -9999
}

function evaluate(state: GameState): number {
  // Simple material + mobility heuristic from light's POV
  // light pieces positive, dark negative
  const b = state.board
  let score = 0
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const row = b[r]!
    const sq = row[c] ?? null
    if (!sq) continue
    const me = ownerOf(sq)!
    const val = isKing(sq) ? 3.5 : 1
    score += me === 'light' ? val : -val
    // advancement bonus for men
    if (sq === 'l') score += r * 0.05
    if (sq === 'd') score -= (7 - r) * 0.05
  }
  // Mobility
  const myMoves = getAllLegalMoves(state).length
  // Switch turn to estimate opponent mobility
  const oppTurn: import('./game').Player = state.turn === 'light' ? 'dark' : 'light'
  const otherState: GameState = { ...state, turn: oppTurn }
  const theirMoves = getAllLegalMoves(otherState).length
  score += (myMoves - theirMoves) * 0.02
  return score
}

function orderMoves(state: GameState, moves: Move[]): Move[] {
  // Captures first, longer capture chains earlier
  return moves.slice().sort((a, b) => (b.captures.length - a.captures.length))
}
