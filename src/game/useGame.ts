import { useReducer } from 'react'
import { SHIPS } from '../tokens'
import { GameMode, GameState, Difficulty, Player, PlacedShip, ShotRecord } from './types'
import { emptyBoard, canPlace, placeShip, randomPlaceAll } from './placement'
import { livingShips } from './ai'

export type Action =
  | { type: 'PLACE_SHIP';      r: number; c: number }
  | { type: 'HOVER';           r: number; c: number }
  | { type: 'HOVER_LEAVE' }
  | { type: 'ROTATE' }
  | { type: 'PLAYER_SHOOT';    r: number; c: number }
  | { type: 'CPU_SHOT';        r: number; c: number }
  | { type: 'NEW_GAME' }
  | { type: 'UNDO' }
  | { type: 'SET_MODE';        mode: GameMode }
  | { type: 'SET_DIFFICULTY';  difficulty: Difficulty }
  | { type: 'TOGGLE_HEATMAP' }
  | { type: 'RESET_STATS' }

function loadStats() {
  try { return JSON.parse(localStorage.getItem('csatahajo-stats') || '{}') }
  catch { return {} }
}

function initState(): GameState {
  return {
    phase: 'placement',
    mode: 'classic',
    difficulty: 'medium',
    turn: 'you',
    own: emptyBoard(),
    enemy: emptyBoard(),
    ownShips: [],
    enemyShips: [],
    placingIdx: 0,
    placingHorizontal: true,
    hoverCell: null,
    shots: { you: [], cpu: [] },
    scores: { you: 0, cpu: 0 },
    // salvoQueue: shots the current player has left this turn.
    // Classic = always 1 (more if the shot was a hit). Salvo = living-ships count.
    salvoQueue: 1,
    // cpuShotsFiredThisTurn / cpuShotsAllowedThisTurn track the CPU's multi-shot
    // turns without needing a separate "CPU turn started" action. The App effect
    // re-fires whenever shots.cpu.length changes; the reducer decides when turn ends
    // by comparing fired vs allowed. Infinity = classic (ends on miss, not count).
    cpuShotsFiredThisTurn: 0,
    cpuShotsAllowedThisTurn: Infinity,
    ai: { mode: 'hunt', hits: [] },
    gameSunk: 0,
    showHeatmap: false,
    stickyText: 'Helyezd el a hajóidat!',
    stickySub: nextShipHint(0),
    stats: { games: 0, sunkTotal: 0, ...loadStats() },
  }
}

function nextShipHint(idx: number): string {
  const s = SHIPS[idx]
  return s ? `${s.name.toLowerCase()} (${s.size}) · right-click to rotate` : ''
}

function applyShot(
  board: GameState['own'] | GameState['enemy'],
  ships: PlacedShip[],
  r: number,
  c: number,
): { newBoard: GameState['own']; newShips: PlacedShip[]; hit: boolean; sunkShipId: string | null } {
  const newBoard = board.map(row => row.map(cell => ({ ...cell })))
  const cell = newBoard[r][c]
  const hit = !!cell.ship
  cell.shot = true
  cell.hit = hit

  let sunkShipId: string | null = null
  const newShips = ships.map(s => {
    if (s.id !== cell.ship) return s
    const newHits = new Set(s.hits)
    newHits.add(`${r},${c}`)
    const sunk = newHits.size >= s.size
    if (sunk) sunkShipId = s.id
    return { ...s, hits: newHits, sunk }
  })

  return { newBoard, newShips, hit, sunkShipId }
}

function undoShot(
  board: GameState['own'],
  ships: PlacedShip[],
  shot: ShotRecord,
): { newBoard: GameState['own']; newShips: PlacedShip[] } {
  const newBoard = board.map(row => row.map(cell => ({ ...cell })))
  newBoard[shot.r][shot.c].shot = false
  newBoard[shot.r][shot.c].hit = false
  const newShips = ships.map(s => {
    if (!s.cells.some(([r, c]) => r === shot.r && c === shot.c)) return s
    const newHits = new Set(s.hits)
    newHits.delete(`${shot.r},${shot.c}`)
    return { ...s, hits: newHits, sunk: newHits.size >= s.size ? s.sunk : false }
  })
  return { newBoard, newShips }
}

function checkEnd(ownShips: PlacedShip[], enemyShips: PlacedShip[]): 'you' | 'cpu' | null {
  if (enemyShips.length && enemyShips.every(s => s.sunk)) return 'you'
  if (ownShips.length && ownShips.every(s => s.sunk)) return 'cpu'
  return null
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {

    case 'NEW_GAME': {
      const next = initState()
      next.mode = state.mode
      next.difficulty = state.difficulty
      next.stats = state.stats
      next.showHeatmap = state.showHeatmap
      return next
    }

    case 'HOVER':
      return { ...state, hoverCell: { r: action.r, c: action.c } }

    case 'HOVER_LEAVE':
      return { ...state, hoverCell: null }

    case 'ROTATE':
      return { ...state, placingHorizontal: !state.placingHorizontal }

    case 'SET_MODE': {
      const next = { ...state, mode: action.mode }
      if (state.phase === 'combat' && action.mode === 'salvo' && state.turn === 'you')
        next.salvoQueue = livingShips(state.ownShips)
      return next
    }

    case 'SET_DIFFICULTY':
      return { ...state, difficulty: action.difficulty }

    case 'TOGGLE_HEATMAP':
      return { ...state, showHeatmap: !state.showHeatmap }

    case 'RESET_STATS': {
      const stats = { games: 0, sunkTotal: 0 }
      localStorage.removeItem('csatahajo-stats')
      return { ...state, stats }
    }

    case 'PLACE_SHIP': {
      if (state.phase !== 'placement') return state
      const def = SHIPS[state.placingIdx]
      if (!def) return state
      if (!canPlace(state.own, action.r, action.c, def.size, state.placingHorizontal)) return state

      const newOwn = state.own.map(row => row.map(cell => ({ ...cell })))
      const newOwnShips: PlacedShip[] = [...state.ownShips]
      placeShip(newOwn, newOwnShips, def, action.r, action.c, state.placingHorizontal)

      const nextIdx = state.placingIdx + 1
      if (nextIdx >= SHIPS.length) {
        // All placed — CPU random-places, switch to combat
        const newEnemy = emptyBoard()
        const newEnemyShips: PlacedShip[] = []
        randomPlaceAll(newEnemy, newEnemyShips)
        return {
          ...state,
          own: newOwn,
          ownShips: newOwnShips,
          enemy: newEnemy,
          enemyShips: newEnemyShips,
          phase: 'combat',
          turn: 'you',
          placingIdx: nextIdx,
          salvoQueue: state.mode === 'salvo' ? newOwnShips.filter(s => !s.sunk).length : 1,
          stickyText: 'A te lövésed',
          stickySub: 'fire at enemy waters',
        }
      }

      return {
        ...state,
        own: newOwn,
        ownShips: newOwnShips,
        placingIdx: nextIdx,
        stickySub: nextShipHint(nextIdx),
      }
    }

    case 'PLAYER_SHOOT': {
      if (state.phase !== 'combat' || state.turn !== 'you') return state
      const cell = state.enemy[action.r][action.c]
      if (cell.shot) return state

      const { newBoard, newShips, hit, sunkShipId } = applyShot(
        state.enemy, state.enemyShips, action.r, action.c,
      )

      const newScores = { ...state.scores }
      if (hit) newScores.you++

      const newShots = {
        you: [...state.shots.you, { r: action.r, c: action.c, hit, sunkShipId }],
        cpu: state.shots.cpu,
      }

      const sunkShip = sunkShipId ? newShips.find(s => s.id === sunkShipId) : null
      const stickyText = sunkShip ? 'Süllyedt!' : hit ? 'Talált!' : 'Mellé!'
      const stickySub  = sunkShip ? sunkShip.name.toLowerCase() : ''

      const winner = checkEnd(state.ownShips, newShips)
      if (winner) {
        const newStats = {
          games: state.stats.games + 1,
          sunkTotal: state.stats.sunkTotal + state.gameSunk + (sunkShipId ? 1 : 0),
        }
        localStorage.setItem('csatahajo-stats', JSON.stringify(newStats))
        return {
          ...state, enemy: newBoard, enemyShips: newShips,
          shots: newShots, scores: newScores,
          phase: 'endgame',
          gameSunk: state.gameSunk + (sunkShipId ? 1 : 0),
          stickyText: 'Nyertél!', stickySub: 'minden hajó süllyed',
          stats: newStats,
        }
      }

      // Determine turn flow
      let newTurn: Player = state.turn
      let newSalvoQueue = state.salvoQueue
      let newCpuAllowed = state.cpuShotsAllowedThisTurn

      if (state.mode === 'classic') {
        if (!hit) {
          newTurn = 'cpu'
          newCpuAllowed = Infinity
        }
      } else {
        newSalvoQueue -= 1
        if (newSalvoQueue <= 0) {
          newTurn = 'cpu'
          newSalvoQueue = 0
          newCpuAllowed = livingShips(newShips)  // enemy ships = CPU's own ships
        }
      }

      return {
        ...state,
        enemy: newBoard, enemyShips: newShips,
        shots: newShots, scores: newScores,
        turn: newTurn,
        salvoQueue: newSalvoQueue,
        cpuShotsFiredThisTurn: newTurn === 'cpu' ? 0 : state.cpuShotsFiredThisTurn,
        cpuShotsAllowedThisTurn: newCpuAllowed,
        gameSunk: state.gameSunk + (sunkShipId ? 1 : 0),
        ai: { ...state.ai, mode: state.ai.hits.length > 0 ? 'target' : 'hunt' },
        stickyText, stickySub,
      }
    }

    case 'CPU_SHOT': {
      if (state.phase !== 'combat' || state.turn !== 'cpu') return state

      const { newBoard, newShips, hit, sunkShipId } = applyShot(
        state.own, state.ownShips, action.r, action.c,
      )

      const newScores = { ...state.scores }
      if (hit) newScores.cpu++

      const newShots = {
        you: state.shots.you,
        cpu: [...state.shots.cpu, { r: action.r, c: action.c, hit, sunkShipId }],
      }

      // Update AI hit-tracking
      let newAiHits = state.ai.hits
      if (hit) {
        newAiHits = [...newAiHits, [action.r, action.c] as [number, number]]
        if (sunkShipId) {
          const sunkShip = newShips.find(s => s.id === sunkShipId)
          if (sunkShip) {
            const sunkCells = new Set(sunkShip.cells.map(([r, c]) => `${r},${c}`))
            newAiHits = newAiHits.filter(([r, c]) => !sunkCells.has(`${r},${c}`))
          }
        }
      }

      const stickyText = hit
        ? (sunkShipId ? 'A CPU süllyesztett!' : 'CPU talált!')
        : state.stickyText
      const sunkShipName = sunkShipId
        ? (newShips.find(s => s.id === sunkShipId)?.name ?? '')
        : ''
      const stickySub = hit ? sunkShipName.toLowerCase() : state.stickySub

      const winner = checkEnd(newShips, state.enemyShips)
      if (winner) {
        const newStats = {
          games: state.stats.games + 1,
          sunkTotal: state.stats.sunkTotal + state.gameSunk,
        }
        localStorage.setItem('csatahajo-stats', JSON.stringify(newStats))
        return {
          ...state, own: newBoard, ownShips: newShips,
          shots: newShots, scores: newScores,
          phase: 'endgame',
          ai: { mode: hit ? 'target' : 'hunt', hits: newAiHits },
          stickyText: 'A CPU győzött!', stickySub: 'your fleet is gone',
          stats: newStats,
        }
      }

      const fired = state.cpuShotsFiredThisTurn + 1
      const allDone =
        state.mode === 'classic' ? !hit :
        fired >= state.cpuShotsAllowedThisTurn

      const newTurn = allDone ? 'you' : 'cpu'
      const newSalvoQueue = allDone
        ? (state.mode === 'salvo' ? livingShips(newShips) : 1)
        : state.salvoQueue

      return {
        ...state,
        own: newBoard, ownShips: newShips,
        shots: newShots, scores: newScores,
        turn: newTurn,
        salvoQueue: newSalvoQueue,
        cpuShotsFiredThisTurn: allDone ? 0 : fired,
        ai: { mode: newAiHits.length > 0 ? 'target' : 'hunt', hits: newAiHits },
        stickyText: allDone ? 'A te lövésed' : stickyText,
        stickySub: allDone ? 'fire at enemy waters' : stickySub,
      }
    }

    case 'UNDO': {
      if (state.phase === 'placement') {
        if (state.ownShips.length === 0) return state
        const last = state.ownShips[state.ownShips.length - 1]
        const newOwn = state.own.map(row => row.map(cell => ({ ...cell })))
        for (const [r, c] of last.cells) newOwn[r][c].ship = null
        const newIdx = state.placingIdx - 1
        return {
          ...state,
          own: newOwn,
          ownShips: state.ownShips.slice(0, -1),
          placingIdx: newIdx,
          stickySub: nextShipHint(newIdx),
        }
      }

      if (state.phase === 'combat') {
        const ps = state.shots.you[state.shots.you.length - 1]
        if (!ps) return state

        const { newBoard: newEnemy, newShips: newEnemyShips } =
          undoShot(state.enemy, state.enemyShips, ps)

        let newOwn = state.own.map(row => row.map(cell => ({ ...cell })))
        let newOwnShips = state.ownShips
        let newCpuShots = state.shots.cpu
        let newScoreCpu = state.scores.cpu
        let newAiHits = state.ai.hits

        // Undo all CPU shots that followed this player shot
        while (newCpuShots.length > state.shots.you.length - 1) {
          const cs = newCpuShots[newCpuShots.length - 1]
          const { newBoard, newShips } = undoShot(newOwn, newOwnShips, cs)
          newOwn = newBoard; newOwnShips = newShips
          if (cs.hit) {
            newScoreCpu -= 1
            newAiHits = newAiHits.filter(([r, c]) => !(r === cs.r && c === cs.c))
          }
          newCpuShots = newCpuShots.slice(0, -1)
        }

        const newScoreYou = state.scores.you - (ps.hit ? 1 : 0)

        return {
          ...state,
          enemy: newEnemy, enemyShips: newEnemyShips,
          own: newOwn, ownShips: newOwnShips,
          shots: { you: state.shots.you.slice(0, -1), cpu: newCpuShots },
          scores: { you: newScoreYou, cpu: newScoreCpu },
          turn: 'you',
          salvoQueue: state.mode === 'salvo' ? livingShips(newOwnShips) : 1,
          ai: { ...state.ai, hits: newAiHits },
          stickyText: 'A te lövésed',
          stickySub: 'fire at enemy waters',
        }
      }

      return state
    }

    default:
      return state
  }
}

export function useGame() {
  return useReducer(reducer, undefined, initState)
}
