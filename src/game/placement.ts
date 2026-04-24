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

export function randomPlaceAll(board: Board, ships: PlacedShip[]): void {
  ships.length = 0
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) board[r][c].ship = null

  for (const def of SHIPS) {
    for (let tries = 0; tries < 500; tries++) {
      const h = Math.random() < 0.5
      const r = Math.floor(Math.random() * (h ? N : N - def.size + 1))
      const c = Math.floor(Math.random() * (h ? N - def.size + 1 : N))
      if (canPlace(board, r, c, def.size, h)) {
        placeShip(board, ships, def, r, c, h)
        break
      }
    }
  }
}
