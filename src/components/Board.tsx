import { useCallback, useState, useMemo } from 'react'
import { N, CELL_PX, COORD_PAD, BOARD_PX, SVG_SIZE, COLS, COLORS, labelJitter } from '../tokens'
import { Board as BoardData, PlacedShip, Phase } from '../game/types'
import { ProbMap, computeProbability } from '../game/probability'
import Grid from './Grid'
import Ship from './Ship'
import Mark from './Mark'
import RedLoop from './RedLoop'
import PlacementGhost from './PlacementGhost'
import Heatmap from './Heatmap'

interface Props {
  side: 'own' | 'enemy'
  board: BoardData
  ships: PlacedShip[]
  phase: Phase
  isTurn: boolean
  showHeatmap: boolean
  remainingShips: PlacedShip[]
  hoverCell: { r: number; c: number } | null
  placingSize: number
  placingHorizontal: boolean
  onCellClick: (r: number, c: number) => void
  onHover: (r: number, c: number) => void
  onHoverLeave: () => void
  onContextMenu: () => void
  inactive: boolean
}

export default function Board({
  side, board, ships, phase, isTurn,
  showHeatmap, remainingShips,
  hoverCell, placingSize, placingHorizontal,
  onCellClick, onHover, onHoverLeave, onContextMenu,
  inactive,
}: Props) {
  const [svgEl, setSvgEl] = useState<SVGSVGElement | null>(null)
  const svgRef = useCallback((el: SVGSVGElement | null) => setSvgEl(el), [])

  const isOwn     = side === 'own'
  const isEnemy   = side === 'enemy'
  const canClick  =
    (isOwn   && phase === 'placement') ||
    (isEnemy && phase === 'combat' && isTurn)

  const probs: ProbMap | null = useMemo(
    () => (isEnemy && phase === 'combat' && showHeatmap)
      ? computeProbability(board, remainingShips)
      : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isEnemy, phase, showHeatmap, board, remainingShips],
  )

  function svgToCell(e: React.MouseEvent): [number, number] | null {
    if (!svgEl) return null
    const ctm = svgEl.getScreenCTM()
    if (!ctm) return null          // SVG not yet laid out or detached from DOM
    const pt = svgEl.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const local = pt.matrixTransform(ctm.inverse())
    const c = Math.floor((local.x - COORD_PAD) / CELL_PX)
    const r = Math.floor((local.y - COORD_PAD) / CELL_PX)
    if (r < 0 || c < 0 || r >= N || c >= N) return null
    return [r, c]
  }

  return (
    <div className={`board-wrap${inactive ? ' board-inactive' : ''}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
        width="100%"
        style={{ display: 'block', overflow: 'visible', cursor: canClick ? 'crosshair' : 'default' }}
        onMouseMove={e => {
          if (!canClick) return
          const cell = svgToCell(e)
          if (cell) onHover(cell[0], cell[1])
        }}
        onMouseLeave={() => { if (canClick) onHoverLeave() }}
        onClick={e => {
          if (!canClick) return
          const cell = svgToCell(e)
          if (cell) onCellClick(cell[0], cell[1])
        }}
        onContextMenu={e => {
          if (!canClick) return
          e.preventDefault()
          onContextMenu()
        }}
      >
        {/* Coordinate labels */}
        {Array.from({ length: N }, (_, i) => (
          <text
            key={`col-${i}`}
            x={COORD_PAD + i * CELL_PX + CELL_PX / 2}
            y={COORD_PAD - 6}
            textAnchor="middle"
            fill={COLORS.ink}
            fontFamily="Kalam, cursive"
            fontSize={11}
            opacity={0.72}
            transform={`rotate(${labelJitter(i)} ${COORD_PAD + i * CELL_PX + CELL_PX / 2} ${COORD_PAD - 6})`}
          >
            {COLS[i]}
          </text>
        ))}
        {Array.from({ length: N }, (_, i) => (
          <text
            key={`row-${i}`}
            x={COORD_PAD - 7}
            y={COORD_PAD + i * CELL_PX + CELL_PX / 2 + 4}
            textAnchor="middle"
            fill={COLORS.ink}
            fontFamily="Kalam, cursive"
            fontSize={11}
            opacity={0.72}
            transform={`rotate(${labelJitter(i + N)} ${COORD_PAD - 7} ${COORD_PAD + i * CELL_PX + CELL_PX / 2 + 4})`}
          >
            {i + 1}
          </text>
        ))}

        {/* Board background tint */}
        <rect
          x={COORD_PAD} y={COORD_PAD}
          width={BOARD_PX} height={BOARD_PX}
          fill="rgba(255,255,255,.3)"
        />

        <Grid />

        {/* Heatmap (enemy board, opt-in) */}
        {probs && <Heatmap probs={probs} board={board} />}

        {/* Ships (own board only — enemy ships are hidden) */}
        {isOwn && ships.map(ship => (
          <Ship key={ship.id} ship={ship} />
        ))}

        {/* Placement ghost preview */}
        {isOwn && phase === 'placement' && hoverCell && (
          <PlacementGhost
            board={board}
            r={hoverCell.r} c={hoverCell.c}
            size={placingSize}
            horizontal={placingHorizontal}
          />
        )}

        {/* Shot marks */}
        {board.flatMap((row, r) =>
          row.map((cell, c) =>
            cell.shot
              ? <Mark key={`${r},${c}`} r={r} c={c} hit={cell.hit} />
              : null
          )
        )}

        {/* Red loops for sunk ships */}
        {ships.filter(s => s.sunk).map(ship => (
          <RedLoop key={`loop-${ship.id}`} ship={ship} />
        ))}
      </svg>
    </div>
  )
}
