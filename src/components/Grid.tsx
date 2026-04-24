import { useLayoutEffect, useRef, memo } from 'react'
import rough from 'roughjs'
import { N, CELL_PX, COORD_PAD, BOARD_PX, COLORS } from '../tokens'

/** Wobbly grid lines — rebuilt once via useLayoutEffect; seeded so lines are deterministic. */
const Grid = memo(function Grid() {
  const ref = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    const svgEl = g.ownerSVGElement
    if (!svgEl) return

    g.innerHTML = ''
    const rc = rough.svg(svgEl)

    const borderOpts = (seed: number) => ({
      stroke: COLORS.gridLine,
      strokeWidth: 0.35,
      roughness: 0.5,
      seed,
    })
    const innerOpts = (seed: number) => ({
      stroke: COLORS.gridLine,
      strokeWidth: 0.18,
      roughness: 0.6,
      seed,
      strokeLineDash: [0.7, 1.3],
    })

    for (let i = 0; i <= N; i++) {
      const x = COORD_PAD + i * CELL_PX
      const y = COORD_PAD + i * CELL_PX
      const opts = i === 0 || i === N ? borderOpts : innerOpts
      g.appendChild(rc.line(x, COORD_PAD, x, COORD_PAD + BOARD_PX, opts(i * 2)))
      g.appendChild(rc.line(COORD_PAD, y, COORD_PAD + BOARD_PX, y, opts(i * 2 + 1)))
    }
  }, []) // runs once after mount; grid never changes

  return <g ref={ref} />
})

export default Grid
