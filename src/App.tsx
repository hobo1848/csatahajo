import { useEffect, useRef } from 'react'
import { SHIPS, TIMINGS } from './tokens'
import { useGame } from './game/useGame'
import { chooseCpuShot } from './game/ai'
import Board from './components/Board'
import StickyNote from './components/StickyNote'
import SidePanel from './components/SidePanel'
import Footer from './components/Footer'

export default function App() {
  const [state, dispatch] = useGame()
  const stateRef = useRef(state)
  stateRef.current = state

  // CPU turn effect — fires one shot per run, re-fires while turn === 'cpu'
  useEffect(() => {
    if (state.phase !== 'combat' || state.turn !== 'cpu') return

    const base = TIMINGS.cpuDelay[state.difficulty]
    const delay = base + Math.random() * Math.floor(base * 0.4)

    const t = setTimeout(() => {
      const s = stateRef.current
      if (s.phase !== 'combat' || s.turn !== 'cpu') return
      const { r, c } = chooseCpuShot(s)
      dispatch({ type: 'CPU_SHOT', r, c })
    }, delay)

    return () => clearTimeout(t)
    // Re-runs whenever turn switches to cpu OR after each cpu shot (shots.cpu.length changes)
  }, [state.turn, state.phase, state.shots.cpu.length, state.difficulty, dispatch])

  // Keyboard: R / Space = rotate during placement
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (state.phase !== 'placement') return
      if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
        e.preventDefault()
        dispatch({ type: 'ROTATE' })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [state.phase, dispatch])

  const currentShipDef = SHIPS[state.placingIdx]
  const remainingEnemy = state.enemyShips.filter(s => !s.sunk)

  return (
    <>
    {/* Global SVG filter defs — one set, referenced by all inline SVGs on the page */}
    <svg width="0" height="0" style={{ position: 'absolute', overflow: 'hidden' }}>
      <defs>
        <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="0.8" />
        </filter>
        <filter id="ink-heavy" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>
    </svg>
    <div className="wrap">

      {/* Header */}
      <header className="top">
        <div className="brand">
          <div className="title">Csatahajó</div>
          <div className="subtitle">Tengeri csata · Battleship</div>
        </div>
        <div className="mode-pill" role="tablist" aria-label="Játékmód">
          {(['classic', 'salvo'] as const).map(m => (
            <button
              key={m}
              role="tab"
              aria-selected={state.mode === m}
              className={state.mode === m ? 'active' : ''}
              onClick={() => dispatch({ type: 'SET_MODE', mode: m })}
            >
              {m === 'classic' ? 'Klasszikus' : 'Sortűz'}
            </button>
          ))}
        </div>
      </header>

      <StickyNote text={state.stickyText} sub={state.stickySub} />

      {/* Boards + side panel */}
      <div className="layout">

        <div className="board-col">
          <h2 className="board-heading">
            <span className="board-heading-hu">Az én flottám</span>
            {' · My fleet'}
          </h2>
          <Board
            side="own"
            board={state.own}
            ships={state.ownShips}
            phase={state.phase}
            isTurn={state.turn === 'you'}
            showHeatmap={false}
            remainingShips={[]}
            hoverCell={state.hoverCell}
            placingSize={currentShipDef?.size ?? 0}
            placingHorizontal={state.placingHorizontal}
            onCellClick={(r, c) => dispatch({ type: 'PLACE_SHIP', r, c })}
            onHover={(r, c) => dispatch({ type: 'HOVER', r, c })}
            onHoverLeave={() => dispatch({ type: 'HOVER_LEAVE' })}
            onContextMenu={() => dispatch({ type: 'ROTATE' })}
            inactive={state.phase === 'combat' || state.phase === 'endgame'}
          />
        </div>

        <div className="board-col">
          <h2 className="board-heading">
            <span className="board-heading-hu">Ellenséges vizek</span>
            {' · Enemy waters'}
          </h2>
          <Board
            side="enemy"
            board={state.enemy}
            ships={state.enemyShips}
            phase={state.phase}
            isTurn={state.turn === 'you'}
            showHeatmap={state.showHeatmap}
            remainingShips={remainingEnemy}
            hoverCell={null}
            placingSize={0}
            placingHorizontal={true}
            onCellClick={(r, c) => dispatch({ type: 'PLAYER_SHOOT', r, c })}
            onHover={() => {}}
            onHoverLeave={() => {}}
            onContextMenu={() => {}}
            inactive={state.phase === 'placement'}
          />
        </div>

        <SidePanel
          state={state}
          onToggleHeatmap={() => dispatch({ type: 'TOGGLE_HEATMAP' })}
        />
      </div>

      <Footer
        difficulty={state.difficulty}
        onDifficulty={d => dispatch({ type: 'SET_DIFFICULTY', difficulty: d })}
        onNewGame={() => dispatch({ type: 'NEW_GAME' })}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onResetStats={() => dispatch({ type: 'RESET_STATS' })}
      />
    </div>
    </>
  )
}
