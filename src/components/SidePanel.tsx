import { useState, useMemo } from 'react'
import { SHIPS, COLS } from '../tokens'
import { GameState } from '../game/types'
import { computeProbability } from '../game/probability'
import { eliminatedCount } from '../game/probability'
import { countClusters } from '../game/ai'

interface Props {
  state: GameState
  onToggleHeatmap: () => void
}

export default function SidePanel({ state, onToggleHeatmap }: Props) {
  const [intelOpen, setIntelOpen] = useState(true)

  const remainingEnemy = useMemo(
    () => state.enemyShips.filter(s => !s.sunk),
    [state.enemyShips],
  )

  const probs = useMemo(
    () => state.phase === 'combat'
      ? computeProbability(state.enemy, remainingEnemy)
      : null,
    [state.phase, state.enemy, remainingEnemy],
  )

  const topCell = useMemo(() => {
    if (!probs) return null
    let best = -1, cell: [number, number] | null = null
    for (let r = 0; r < 10; r++)
      for (let c = 0; c < 10; c++)
        if (!state.enemy[r][c].shot && probs[r][c] > best) {
          best = probs[r][c]; cell = [r, c]
        }
    return cell ? { label: `${COLS[cell[1]]}${cell[0] + 1}`, score: best } : null
  }, [probs, state.enemy])

  const elim = useMemo(
    () => probs ? eliminatedCount(state.enemy, probs) : 0,
    [probs, state.enemy],
  )

  const clusters = useMemo(
    () => countClusters(state.own),
    [state.own],
  )

  const avgSunk = state.stats.games
    ? (state.stats.sunkTotal / state.stats.games).toFixed(1)
    : '0.0'

  // Turn icon — X when it's your turn, circle when CPU
  const TurnIcon = () => (
    <svg viewBox="0 0 36 36" className="turn-icon" aria-hidden="true">
      {state.turn === 'you' || state.phase !== 'combat'
        ? <>
            <line x1="8" y1="8" x2="28" y2="28" stroke="#1e3a8a" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="28" y1="8" x2="8" y2="28" stroke="#1e3a8a" strokeWidth="2.6" strokeLinecap="round" />
          </>
        : <circle cx="18" cy="18" r="9" stroke="#1e3a8a" strokeWidth="2.4" fill="none" />
      }
    </svg>
  )

  const fleetShips = state.ownShips.length
    ? state.ownShips
    : SHIPS.map(s => ({ ...s, cells: [] as [number,number][], hits: new Set<string>(), sunk: false, horizontal: true }))

  return (
    <aside className="side">
      <div className="panel-label">Turn</div>
      <div className="turn-row">
        <TurnIcon />
        <div>
          <div className="turn-text">
            {state.phase === 'placement' ? 'Place your fleet'
              : state.phase === 'endgame' ? 'Game over'
              : state.turn === 'you' ? 'Your shot'
              : 'CPU is thinking…'}
          </div>
          <span className="turn-hint">
            {state.phase === 'placement'
              ? (SHIPS[state.placingIdx]
                  ? `${SHIPS[state.placingIdx].name.toLowerCase()} · ${SHIPS[state.placingIdx].size} cells`
                  : 'almost there')
              : state.phase === 'combat' && state.mode === 'salvo' && state.turn === 'you'
              ? `salvo · ${state.salvoQueue} shot${state.salvoQueue === 1 ? '' : 's'} left`
              : state.phase === 'combat'
              ? (state.turn === 'you' ? 'fire at enemy waters' : 'incoming')
              : 'new game?'}
          </span>
        </div>
      </div>

      <div className="panel-label">Score</div>
      <div className="scores">
        <div className="score-cell">
          <div className="score-n">{state.scores.you}</div>
          <div className="score-who">× · you</div>
        </div>
        <div className="score-cell">
          <div className="score-n">{state.scores.cpu}</div>
          <div className="score-who">○ · cpu</div>
        </div>
      </div>

      <div className="panel-label">Fleet</div>
      <div className="fleet">
        {fleetShips.map(ship => (
          <div key={ship.id} className={`fleet-ship${ship.sunk ? ' sunk' : ''}`}>
            <span className="fleet-name">{ship.name}</span>
            <span className="fleet-size">({ship.size})</span>
            <div className="fleet-cells">
              {Array.from({ length: ship.size }, (_, i) => (
                <span key={i} className={i < ship.hits.size ? 'hit' : ''} />
              ))}
            </div>
            {ship.sunk && (
              <div className="fleet-strike">
                <svg viewBox="0 0 200 20" preserveAspectRatio="none" width="100%" height="100%">
                  <path
                    d="M2 12 Q 50 3, 100 10 T 198 8"
                    stroke="#c83434" strokeWidth="2"
                    fill="none" strokeLinecap="round"
                    filter="url(#ink-heavy)"
                  />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        className={`intel-toggle${intelOpen ? '' : ' collapsed'}`}
        onClick={() => setIntelOpen(o => !o)}
        aria-expanded={intelOpen}
      >
        Intel
      </button>

      {intelOpen && (
        <div className="intel">
          <div className="intel-row">
            <span className="intel-k">Probability map</span>
            <span className="intel-v">
              {topCell ? `${topCell.label} · ${topCell.score}` : '—'}
            </span>
          </div>
          <div className="intel-row">
            <span className="intel-k">Mode</span>
            <span className="intel-v">
              {state.ai.mode === 'target' ? 'Target' : 'Hunt'}
            </span>
          </div>
          <div className="intel-row">
            <span className="intel-k">Hit clusters</span>
            <span className="intel-v">{clusters}</span>
          </div>
          <div className="intel-row">
            <span className="intel-k">Cells eliminated</span>
            <span className="intel-v">{elim}</span>
          </div>
          <div className="intel-note">
            This game {state.gameSunk} sunk · avg {avgSunk}
          </div>
          <button className="heatmap-toggle" onClick={onToggleHeatmap}>
            Show heatmap on board: <u>{state.showHeatmap ? 'on' : 'off'}</u>
          </button>
        </div>
      )}
    </aside>
  )
}
