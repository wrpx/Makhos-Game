import { GameState, winnerOrDraw } from '../util/game'

export default function WinnerOverlay({ state }: { state: GameState | null }) {
  if (!state) return null
  const res = winnerOrDraw(state)
  if (!res) return null
  if (res.result === 'draw') {
    return (
      <div className="win-overlay" role="status" aria-live="polite">
        <div className="win-card">
          <div className="win-text">เสมอ</div>
        </div>
      </div>
    )
  }
  const win = res.winner
  const label = win === 'light' ? 'ฝ่ายแดงชนะ!' : 'ฝ่ายน้ำเงินชนะ!'
  const pieceClass = win === 'light' ? 'light' : 'dark'
  return (
    <div className="win-overlay" role="status" aria-live="polite">
      <div className="win-card">
        <div className={`trophy-piece ${pieceClass}`}></div>
        <svg className={`flag ${pieceClass}`} viewBox="0 0 120 80" aria-hidden="true">
          <defs>
            <linearGradient id="poleShade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#cfd8dc"/>
              <stop offset="100%" stopColor="#90a4ae"/>
            </linearGradient>
          </defs>
          <rect x="12" y="8" width="6" height="64" fill="url(#poleShade)" rx="2"/>
          <g className="cloth">
            <path d="M18 12 C 42 8, 60 16, 92 10 L 92 44 C 62 50, 42 40, 18 46 Z"/>
          </g>
        </svg>
        <div className="win-text">{label}</div>
      </div>
    </div>
  )
}

