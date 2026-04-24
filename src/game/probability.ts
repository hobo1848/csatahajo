import { N } from '../tokens'
import { Board, PlacedShip } from './types'

export type ProbMap = number[][]

/** Count legal placements for each cell given remaining ships and shot history. */
export function computeProbability(board: Board, ships: PlacedShip[]): ProbMap {
  const p: ProbMap = Array.from({ length: N }, () => Array(N).fill(0))
  for (const s of ships) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (c + s.size <= N && fits(board, r, c, s.size, true))
          for (let i = 0; i < s.size; i++) p[r][c + i]++
        if (r + s.size <= N && fits(board, r, c, s.size, false))
          for (let i = 0; i < s.size; i++) p[r + i][c]++
      }
    }
  }
  return p
}

function fits(board: Board, r: number, c: number, size: number, horizontal: boolean): boolean {
  for (let i = 0; i < size; i++) {
    const rr = r + (horizontal ? 0 : i)
    const cc = c + (horizontal ? i : 0)
    if (rr >= N || cc >= N) return false
    const cell = board[rr][cc]
    if (cell.shot && !cell.hit) return false  // confirmed miss = can't fit here
  }
  return true
}

export function eliminatedCount(board: Board, probs: ProbMap): number {
  let n = 0
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (!board[r][c].shot && probs[r][c] === 0) n++
  return n
}
