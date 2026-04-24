import { N, SHIPS, ShipDef } from '../tokens'
import { Board, PlacedShip } from './types'

export function emptyBoard(): Board {
  return Array.from({ length: N }, () =>
    Array.from({ length: N }, () => ({ ship: null, shot: false, hit: false }))
  )
}

export function canPlace(board: Board, r: number, c: number, size: number, horizontal: boolean): boolean {
  for (let i = 0; i < size; i++) {
    const rr = r + (horizontal ? 0 : i)
    const cc = c + (horizontal ? i : 0)
    if (rr < 0 || cc < 0 || rr >= N || cc >= N) return false
    if (board[rr][cc].ship) return false
  }
  return true
}

export function placeShip(
  board: Board,
  ships: PlacedShip[],
  def: ShipDef,
  r: number,
  c: number,
  horizontal: boolean,
): void {
  const cells: [number, number][] = []
  for (let i = 0; i < def.size; i++) {
    const rr = r + (horizontal ? 0 : i)
    const cc = c + (horizontal ? i : 0)
    board[rr][cc].ship = def.id
    cells.push([rr, cc])
  }
  ships.push({ id: def.id, name: def.name, size: def.size, cells, hits: new Set(), sunk: false, horizontal })
}

/**
 * Randomly place all SHIPS on board, retrying the whole layout up to 10 times
 * if any ship fails to find a legal cell after 500 individual attempts.
 * Retrying the whole board (rather than just the failing ship) avoids
 * getting stuck in configurations where earlier ships box in later ones.
 */
export function randomPlaceAll(board: Board, ships: PlacedShip[]): void {
  for (let attempt = 0; attempt < 10; attempt++) {
    ships.length = 0
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) board[r][c].ship = null

    let allPlaced = true
    for (const def of SHIPS) {
      let placed = false
      for (let tries = 0; tries < 500; tries++) {
        const h = Math.random() < 0.5
        const r = Math.floor(Math.random() * (h ? N : N - def.size + 1))
        const c = Math.floor(Math.random() * (h ? N - def.size + 1 : N))
        if (canPlace(board, r, c, def.size, h)) {
          placeShip(board, ships, def, r, c, h)
          placed = true
          break
        }
      }
      if (!placed) { allPlaced = false; break }
    }

    if (allPlaced) return
  }
  // Theoretically unreachable: 5 standard ships fit on 10×10 with room to spare.
  throw new Error('randomPlaceAll: failed to place fleet after 10 full attempts')
}
