import { GameState, Move, Pos, Square, getAllLegalMoves, isDarkCell, isKing, Player } from '../util/game'
import type { Board as BoardModel } from '../util/game'
import { useMemo, useState } from 'react'
import WinnerOverlay from './WinnerOverlay'
import { Selection, computeForcedSources, isOwnPiece, nextTargetsFromSelection, keyOfPos } from './boardLogic'

type Props = {
  state: GameState | null
  disabled?: boolean
  onHumanMove: (m: Move) => void
  board?: BoardModel // optional visual override for animations
}

export function Board({ state, disabled, onHumanMove, board }: Props) {
  const [picked, setPicked] = useState<Selection>(null)

  const legal = useMemo(() => state ? getAllLegalMoves(state) : [], [state])
  const viewBoard = board ?? state?.board ?? null
  const forcedSources = useMemo(() => computeForcedSources(state, legal), [state, legal])

  const onClickCell = (r: number, c: number) => {
    if (!state) return
    if (disabled) return
    const cell = { r, c }
    const row = state.board[r]!
    const sq = row[c] ?? null

    // Select own piece
    const own: Player = state.turn
    if (isOwnPiece(sq, own)) {
      const movesFromHere = legal.filter(m => m.path[0] && m.path[0]!.r === r && m.path[0]!.c === c)
      setPicked({ pos: cell, moves: movesFromHere, step: 0 })
      return
    }

    // If a piece was picked and clicking a destination
    if (picked) {
      // Step-by-step multi-capture selection: advance if clicked a valid next hop
      const nextOpts = nextTargetsFromSelection(picked)
      const key = keyOfPos(cell)
      if (nextOpts.has(key)) {
        // narrow moves to those matching this hop
        const narrowed = picked.moves.filter(m => {
          const p = m.path[picked.step + 1]!
          return p.r === r && p.c === c
        })
        const newStep = picked.step + 1
        // Determine if further hops exist
        const further = new Set(narrowed
          .map(m => m.path[newStep + 1])
          .filter((p): p is Pos => !!p)
          .map(p => keyOfPos(p)) )
        if (further.size === 0) {
          // finalize move (all remaining moves should be identical at this point)
          const chosen = narrowed[0]!
          setPicked(null)
          onHumanMove(chosen)
          return
        }
        setPicked({ ...picked, moves: narrowed, step: newStep })
        return
      }
    }

    // Otherwise clear selection
    setPicked(null)
  }

  const renderCell = (r: number, c: number) => {
    const dark = isDarkCell(r, c)
    const key = keyOfPos({ r, c })
    const sq = viewBoard?.[r]?.[c] ?? null
    // Next-hop targets from current selection (if any)
    const nextTargets = nextTargetsFromSelection(picked)
    const isNext = nextTargets.has(key)
    const showMoveDot = isNext && !sq
    const ownPick = !!(picked && picked.pos.r === r && picked.pos.c === c)
    const must = state?.forced && forcedSources.has(key)
    return (
      <div
        key={key}
        className={`cell ${dark ? 'dark' : 'light'} ${ownPick ? 'highlight' : ''} ${isNext ? 'avail' : ''}`}
        onClick={() => onClickCell(r, c)}
      >
        {sq && <Piece sq={sq} must={!!must} />}
        {showMoveDot && <div className="move-dot" />}
      </div>
    )
  }

  return (
    <div className="board">
      {Array.from({ length: 8 }).map((_, r) => (
        Array.from({ length: 8 }).map((_, c) => renderCell(r, c))
      ))}
      <WinnerOverlay state={state} />
    </div>
  )
}

function Piece({ sq, must }: { sq: Square, must?: boolean }) {
  const isLight = sq === 'l' || sq === 'L'
  const k = isKing(sq)
  return <div className={`piece ${isLight ? 'light' : 'dark'} ${k ? 'king' : ''} ${must ? 'must' : ''}`} />
}
