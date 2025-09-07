import { useEffect, useMemo, useState } from 'react'
import { Board } from './Board'
import { 
  GameState, Player, Difficulty, initialState, applyMove, getAllLegalMoves,
  winnerOrDraw, Move, buildFramesForMove,
} from '../util/game'
import type { Board as BoardModel } from '../util/game'

export default function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [human, setHuman] = useState<Player>('dark')
  const [history, setHistory] = useState<GameState[]>([])
  const [idx, setIdx] = useState<number>(-1)
  const [busy, setBusy] = useState(false)
  const [visualBoard, setVisualBoard] = useState<BoardModel | null>(null)

  // Start new game
  const onStart = () => {
    const s = initialState(human)
    setHistory([s])
    setIdx(0)
    setBusy(false)
  }

  const current: GameState | null = ((idx >= 0 && idx < history.length) ? history[idx] : undefined) ?? null
  const atTip = idx === history.length - 1
  const isHumanTurn = useMemo(() => {
    if (!current) return false
    return current.turn === human
  }, [current, human])

  // AI turn
  useEffect(() => {
    if (!current) return
    if (!atTip) return
    if (busy) return
    if (winnerOrDraw(current)) return
    if (current.turn !== human) {
      setBusy(true)
      // small delay for UX
      setTimeout(async () => {
        const { pickMoveForAI } = await import('../util/ai')
        const aiMove = pickMoveForAI(current, difficulty)
        // Animate move frames without changing turn until the end
        const frames = buildFramesForMove(current.board, aiMove)
        if (frames.length === 0) {
          const next = applyMove(current, aiMove)
          setHistory(prev => [...prev.slice(0, idx + 1), next])
          setIdx(prev => prev + 1)
          setBusy(false)
          return
        }
        const delay = 220
        frames.forEach((f, i) => {
          setTimeout(() => setVisualBoard(f), i * delay)
        })
        setTimeout(() => {
          setVisualBoard(null)
          const next = applyMove(current, aiMove)
          setHistory(prev => [...prev.slice(0, idx + 1), next])
          setIdx(prev => prev + 1)
          setBusy(false)
        }, frames.length * delay + 10)
      }, 250)
    }
  }, [current, human, busy, difficulty, atTip, idx])

  const onHumanMove = (m: Move) => {
    if (!current || !isHumanTurn || busy) return
    // Validate against current legal moves
    const legal = getAllLegalMoves(current)
    const key = (x: Move) => {
      const a = x.path[0]!
      const b = x.path[x.path.length-1]!
      return `${a.r},${a.c}->${b.r},${b.c}|${x.captures.map(p=>p.r+','+p.c).join(';')}`
    }
    const isLegal = legal.some(x => key(x) === key(m))
    if (!isLegal) return
    const next = applyMove(current, m)
    setHistory(prev => {
      const base = prev.slice(0, idx + 1)
      return [...base, next]
    })
    setIdx(prev => prev + 1)
  }

  const status: string = useMemo(() => {
    if (!current) return 'กด Start เพื่อเริ่มเกม'
    const res = winnerOrDraw(current)
    if (res && res.result === 'win') return `จบเกม: ฝ่าย ${res.winner === 'light' ? 'แดง' : 'น้ำเงิน'} ชนะ`
    if (res && res.result === 'draw') return 'จบเกม: เสมอ (1-1) หรือเดินไม่ได้ทั้งคู่'
    return `ตาเดิน: ${current.turn === 'light' ? 'แดง' : 'น้ำเงิน'}${current.forced ? ' (บังคับกิน)' : ''}`
  }, [current])

  return (
    <div className="app">
      <Board state={current} board={visualBoard ?? undefined} onHumanMove={onHumanMove} disabled={!isHumanTurn || busy} />
      <div className="panel">
        <h1>หมากฮอส</h1>
        <div className="row">
          <label>
            ระดับบอท
            <select value={difficulty} onChange={e => setDifficulty(e.target.value as Difficulty)}>
              <option value="easy">ง่าย</option>
              <option value="medium">กลาง</option>
              <option value="hard">ยาก</option>
            </select>
          </label>
          <label>
            ฝั่งผู้เล่น
            <select value={human} onChange={e => setHuman(e.target.value as Player)}>
              <option value="dark">น้ำเงิน</option>
              <option value="light">แดง</option>
            </select>
          </label>
        </div>
        <button onClick={onStart}>Start</button>
        <div className="row" style={{marginTop:8}}>
          <button onClick={() => setIdx(i => Math.max(0, i - 1))} disabled={idx <= 0}>ย้อน 1 ตา</button>
          <button onClick={() => setIdx(history.length - 1)} disabled={idx === history.length - 1 || history.length === 0}>ไปตาปัจจุบัน</button>
        </div>
        <div className="status">{status}</div>
        <div style={{fontSize:12, color:'#666', marginTop:8}}>
          กติกา: บังคับกิน, ฮอสบินเดินไกล, เวลากินต้องลงหลังตัวที่กิน 1 ช่อง, กินได้หลายต่อ. เบี้ยเดินและกินเฉียงหน้าเท่านั้น.
        </div>
      </div>
    </div>
  )
}
