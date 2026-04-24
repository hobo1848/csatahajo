import { N } from '../tokens'
import { Board, GameState, PlacedShip } from './types'
import { computeProbability } from './probability'

/**
 * Choose the CPU's next shot.
 *
 * Two modes:
 *   Hunt   — no known unsunk hits; use a probability map over legal placements
 *            of remaining ships. Difficulty scales: easy = random, medium =
 *            weighted top-25%, hard = argmax.
 *   Target — there are unsunk hits on the board; extend along the known axis
 *            (if ≥2 aligned hits) or probe orthogonal neighbours (1 hit).
 *            Switches back to Hunt automatically when the last unsunk hit is
 *            cleared (ship sunk and hits removed from ai.hits).
 */
export function chooseCpuShot(state: GameState): { r: number; c: number } {
  const { own, ownShips, ai, difficulty } = state

  if (ai.hits.length > 0) {
    const cands = targetCandidates(own, ai.hits)
    if (cands.length) {
      const pick = cands[Math.floor(Math.random() * cands.length)]
      return { r: pick[0], c: pick[1] }
    }
  }

  const remaining = ownShips.filter(s => !s.sunk)
  const probs = computeProbability(own, remaining)

  if (difficulty === 'easy') {
    const all: [number, number][] = []
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++)
        if (!own[r][c].shot) all.push([r, c])
    const pick = all[Math.floor(Math.random() * all.length)]
    return { r: pick[0], c: pick[1] }
  }

  const flat: { r: number; c: number; p: number }[] = []
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (!own[r][c].shot) flat.push({ r, c, p: probs[r][c] })

  flat.sort((a, b) => b.p - a.p)

  if (difficulty === 'medium') {
    const pool = flat.slice(0, Math.max(3, Math.floor(flat.length * 0.25)))
    const pick = pool[Math.floor(Math.random() * pool.length)]
    return { r: pick.r, c: pick.c }
  }

  // hard: pick best (break ties randomly)
  const best = flat[0].p
  const top = flat.filter(x => x.p === best)
  const pick = top[Math.floor(Math.random() * top.length)]
  return { r: pick.r, c: pick.c }
}

function targetCandidates(board: Board, hits: [number, number][]): [number, number][] {
  if (hits.length >= 2) {
    const sameRow = hits.every(([r]) => r === hits[0][0])
    const sameCol = hits.every(([, c]) => c === hits[0][1])

    if (sameRow) {
      const r = hits[0][0]
      const cols = hits.map(h => h[1]).sort((a, b) => a - b)
      const cands: [number, number][] = []
      if (cols[0] - 1 >= 0 && !board[r][cols[0] - 1].shot) cands.push([r, cols[0] - 1])
      if (cols[cols.length - 1] + 1 < N && !board[r][cols[cols.length - 1] + 1].shot)
        cands.push([r, cols[cols.length - 1] + 1])
      if (cands.length) return cands
    }

    if (sameCol) {
      const c = hits[0][1]
      const rows = hits.map(h => h[0]).sort((a, b) => a - b)
      const cands: [number, number][] = []
      if (rows[0] - 1 >= 0 && !board[rows[0] - 1][c].shot) cands.push([rows[0] - 1, c])
      if (rows[rows.length - 1] + 1 < N && !board[rows[rows.length - 1] + 1][c].shot)
        cands.push([rows[rows.length - 1] + 1, c])
      if (cands.length) return cands
    }
  }

  const out: [number, number][] = []
  for (const [r, c] of hits) {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const rr = r + dr, cc = c + dc
      if (rr >= 0 && cc >= 0 && rr < N && cc < N && !board[rr][cc].shot)
        out.push([rr, cc])
    }
  }
  return out
}

export function livingShips(ships: PlacedShip[]): number {
  return ships.filter(s => !s.sunk).length
}

export function countClusters(board: Board): number {
  const seen = Array.from({ length: N }, () => Array(N).fill(false))
  let n = 0
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (seen[r][c] || !(board[r][c].shot && board[r][c].hit)) { seen[r][c] = true; continue }
      n++
      const stack: [number, number][] = [[r, c]]
      while (stack.length) {
        const [rr, cc] = stack.pop()!
        if (rr < 0 || cc < 0 || rr >= N || cc >= N || seen[rr][cc]) continue
        seen[rr][cc] = true
        if (board[rr][cc].shot && board[rr][cc].hit)
          stack.push([rr - 1, cc], [rr + 1, cc], [rr, cc - 1], [rr, cc + 1])
      }
    }
  }
  return n
}
