export type Player = 'light' | 'dark' // light (แดง) starts at top and moves down; dark (น้ำเงิน) at bottom moves up
export type Square = 'l' | 'L' | 'd' | 'D' | null // l/d = man, L/D = king
export type Board = Square[][] // 8x8

export type Pos = { r: number, c: number }

export type Move = {
  path: Pos[] // first is from, last is to
  captures: Pos[] // captured positions in order
}

export type GameState = {
  board: Board
  turn: Player
  forced: boolean // whether at least one capture exists (forced capture turn)
  halfmove: number // for potential draw rules later
}

export type EndResult =
  | { result: 'win', winner: Player }
  | { result: 'draw' }
  | null

export type Difficulty = 'easy' | 'medium' | 'hard'

export function initialBoard(): Board {
  const b: Board = Array.from({ length: 8 }, () => Array<Square>(8).fill(null))
  const darkCell = (r: number, c: number) => isDarkCell(r, c)
  // Top 3 rows = light (แดง)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      if (darkCell(r, c)) b[r]![c] = 'l'
    }
  }
  // Bottom 3 rows = dark (น้ำเงิน)
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (darkCell(r, c)) b[r]![c] = 'd'
    }
  }
  return b
}

export function initialState(start: Player = 'light'): GameState {
  const board = initialBoard()
  const forced = hasAnyCapture(board, start)
  return { board, turn: start, forced, halfmove: 0 }
}

export function isDarkCell(r: number, c: number) {
  return (r + c) % 2 === 1
}

export function pieceAt(board: Board, p: Pos): Square {
  return (board[p.r]?.[p.c] ?? null) as Square
}

export function isKing(sq: Square) {
  return sq === 'L' || sq === 'D'
}

export function ownerOf(sq: Square): Player | null {
  if (!sq) return null
  return sq === 'l' || sq === 'L' ? 'light' : 'dark'
}

const DIRS_LIGHT = [ {dr: 1, dc: -1}, {dr: 1, dc: 1} ] // forward down
const DIRS_DARK  = [ {dr: -1, dc: -1}, {dr: -1, dc: 1} ] // forward up

// Generate all legal moves for current player, including multi-capture sequences.
export function getAllLegalMoves(state: GameState): Move[] {
  const { board, turn } = state
  const allCaps: Move[] = []
  const allSteps: Move[] = []

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r]?.[c] ?? null
      if (!sq) continue
      const who = ownerOf(sq)
      if (who !== turn) continue
      const from: Pos = { r, c }
      // Captures
      const caps = captureSequences(board, from)
      allCaps.push(...caps)
      if (caps.length === 0) {
        // Non-capturing moves only if no captures anywhere
        const steps = stepMoves(board, from)
        for (const to of steps) {
          allSteps.push({ path: [from, to], captures: [] })
        }
      }
    }
  }
  return allCaps.length ? allCaps : allSteps
}

export function applyMove(state: GameState, move: Move): GameState {
  const board = cloneBoard(state.board)
  const from = move.path[0]!
  const to = move.path[move.path.length - 1]!
  const sq = pieceAt(board, from)
  if (!sq) return state
  const fromRow = board[from.r]!
  fromRow[from.c] = null
  for (const cap of move.captures) { const row = board[cap.r]!; row[cap.c] = null }
  // Place piece, handle promotion
  let placed: Square = sq
  const reachesLast = (placed === 'l' && to.r === 7) || (placed === 'd' && to.r === 0)
  if (reachesLast) placed = (placed === 'l') ? 'L' : (placed === 'd') ? 'D' : placed
  const toRow = board[to.r]!
  toRow[to.c] = placed

  // Turn switch
  const nextTurn: Player = state.turn === 'light' ? 'dark' : 'light'
  const forced = hasAnyCapture(board, nextTurn)
  const halfmove = move.captures.length > 0 ? 0 : state.halfmove + 1
  return { board, turn: nextTurn, forced, halfmove }
}

export function winnerOrDraw(state: GameState): EndResult {
  const { board, turn } = state
  const counts = countPieces(board)
  if (counts.light === 0) return { result: 'win', winner: 'dark' }
  if (counts.dark === 0) return { result: 'win', winner: 'light' }

  // If both have exactly 1 piece -> draw (ตามที่ผู้ใช้ขอ)
  if (counts.light === 1 && counts.dark === 1) return { result: 'draw' }

  // If current player has no legal moves -> other wins
  const legal = getAllLegalMoves(state)
  if (legal.length === 0) return { result: 'win', winner: turn === 'light' ? 'dark' : 'light' }

  return null
}

function cloneBoard(b: Board): Board {
  return b.map(row => row.slice())
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8
}

function countPieces(b: Board) {
  let light = 0, dark = 0
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const sq = b[r]?.[c] ?? null
    if (!sq) continue
    if (sq === 'l' || sq === 'L') light++
    else dark++
  }
  return { light, dark }
}

function hasAnyCapture(b: Board, who: Player) {
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const sq = b[r]?.[c] ?? null
    if (!sq) continue
    if (ownerOf(sq) !== who) continue
    if (hasCaptureFrom(b, { r, c })) return true
  }
  return false
}

function hasCaptureFrom(b: Board, from: Pos) {
  return captureSequences(b, from).length > 0
}

// Non-capturing moves for a piece at from
function stepMoves(b: Board, from: Pos): Pos[] {
  const sq = pieceAt(b, from)
  if (!sq) return []
  const res: Pos[] = []
  if (sq === 'l' || sq === 'd') {
    const dirs = sq === 'l' ? DIRS_LIGHT : DIRS_DARK
    for (const d of dirs) {
      const r = from.r + d.dr, c = from.c + d.dc
      if (inBounds(r, c) && !(b[r]?.[c])) res.push({ r, c })
    }
  } else {
    // King flies any distance in 4 diagonals (no capture)
    const dirs = [ {dr:1,dc:1},{dr:1,dc:-1},{dr:-1,dc:1},{dr:-1,dc:-1} ]
    for (const d of dirs) {
      let r = from.r + d.dr, c = from.c + d.dc
      while (inBounds(r, c) && !(b[r]?.[c])) { res.push({ r, c }); r += d.dr; c += d.dc }
    }
  }
  return res
}

// Capture sequences from a position, respecting rules:
// - Men (l/d): move forward only; capture forward only (no backward capture)
// - Kings (L/D): fly; to capture, must land exactly 1 square after the captured piece
// - Multi-capture allowed; if a man promotes during a capture, the move ends immediately
export function captureSequences(b: Board, from: Pos): Move[] {
  const sq = pieceAt(b, from)
  if (!sq) return []
  const who = ownerOf(sq)!
  const enemy: Player = who === 'light' ? 'dark' : 'light'

  const moves: Move[] = []

  if (sq === 'l' || sq === 'd') {
    // Men capture forward only (same as movement direction)
    const dirs = sq === 'l' ? DIRS_LIGHT : DIRS_DARK
    for (const d of dirs) {
      const mid = { r: from.r + d.dr, c: from.c + d.dc }
      const land = { r: from.r + 2*d.dr, c: from.c + 2*d.dc }
      if (!inBounds(land.r, land.c) || !inBounds(mid.r, mid.c)) continue
      const msq = pieceAt(b, mid)
      if (!msq || ownerOf(msq) !== enemy) continue
      if (pieceAt(b, land)) continue
      // simulate capture
      const bb = cloneBoard(b)
      bb[from.r]![from.c] = null
      bb[mid.r]![mid.c] = null
      let placed: Square = sq
      // If promotion occurs on landing, end sequence
      const reachesLast = (sq === 'l' && land.r === 7) || (sq === 'd' && land.r === 0)
      if (reachesLast) {
        placed = sq === 'l' ? 'L' : 'D'
        bb[land.r]![land.c] = placed
        moves.push({ path: [from, land], captures: [mid] })
      } else {
        bb[land.r]![land.c] = placed
        const cont = captureSequences(bb, land)
        if (cont.length === 0) {
          moves.push({ path: [from, land], captures: [mid] })
        } else {
          for (const m of cont) {
            moves.push({ path: [from, ...m.path], captures: [mid, ...m.captures] })
          }
        }
      }
    }
  } else {
    // King capture: must jump over exactly one enemy and land on the immediate square after it.
    const dirs = [ {dr:1,dc:1},{dr:1,dc:-1},{dr:-1,dc:1},{dr:-1,dc:-1} ]
    for (const d of dirs) {
      let r = from.r + d.dr, c = from.c + d.dc
      // Move along until first piece encountered
      while (inBounds(r, c) && !(b[r]?.[c])) { r += d.dr; c += d.dc }
      if (!inBounds(r, c)) continue
      const msq = b[r]?.[c] ?? null
      if (!msq || ownerOf(msq) !== enemy) continue
      const land = { r: r + d.dr, c: c + d.dc }
      if (!inBounds(land.r, land.c)) continue
      if (b[land.r]?.[land.c]) continue
      // simulate capture
      const bb = cloneBoard(b)
      bb[from.r]![from.c] = null
      bb[r]![c] = null
      bb[land.r]![land.c] = sq
      const cont = captureSequences(bb, land)
      if (cont.length === 0) {
        moves.push({ path: [from, land], captures: [ { r, c } ] })
      } else {
        for (const m of cont) {
          moves.push({ path: [from, ...m.path], captures: [ { r, c }, ...m.captures ] })
        }
      }
    }
  }

  return moves
}

// Build intermediate board frames for a given move, used for UI animation.
export function buildFramesForMove(board: Board, move: Move): Board[] {
  const frames: Board[] = []
  if (move.path.length < 2) return frames
  const b = cloneBoard(board)
  const from = move.path[0]!
  let piece = pieceAt(b, from)
  if (!piece) return frames

  for (let i = 0; i < move.path.length - 1; i++) {
    const a = move.path[i]!
    const z = move.path[i+1]!
    // remove from
    b[a.r]![a.c] = null
    // remove captured if exists
    const cap = move.captures[i]
    if (cap) b[cap.r]![cap.c] = null
    // promotion if land at last row as a man
    if (piece === 'l' && z.r === 7) piece = 'L'
    else if (piece === 'd' && z.r === 0) piece = 'D'
    // place piece
    b[z.r]![z.c] = piece
    // push frame snapshot
    frames.push(cloneBoard(b))
  }
  return frames
}
