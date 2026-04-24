import { memo } from 'react'
import { CELL_PX, COORD_PAD, COLORS } from '../tokens'
import { canPlace } from '../game/placement'
import { Board } from '../game/types'
import { N } from '../tokens'

interface Props {
  board: Board
  r: number
  c: number
  size: number
  horizontal: boolean
}

/** Dashed preview rectangle shown while hovering during placement. */
const PlacementGhost = memo(function PlacementGhost({ board, r, c, size, horizontal }: Props) {
  const cells: [number, number][] = []
  for (let i = 0; i < size; i++) {
    const rr = r + (horizontal ? 0 : i)
    const cc = c + (horizontal ? i : 0)
    if (rr >= N || cc >= N) break
    cells.push([rr, cc])
  }
  if (cells.length === 0) return null

  const ok = canPlace(board, r, c, size, horizontal)
  const w = horizontal ? cells.length : 1
  const h = horizontal ? 1 : cells.length
  const x = COORD_PAD + cells[0][1] * CELL_PX + 2
  const y = COORD_PAD + cells[0][0] * CELL_PX + 2
  const W = w * CELL_PX - 4
  const H = h * CELL_PX - 4

  return (
    <rect
      x={x} y={y} width={W} height={H}
      rx={1.5}
      fill={ok ? 'rgba(30,58,138,.06)' : 'rgba(200,52,52,.09)'}
      stroke={ok ? COLORS.ink : COLORS.red}
      strokeWidth={0.7}
      strokeDasharray="1.4 1.4"
      opacity={0.75}
    />
  )
})

export default PlacementGhost
