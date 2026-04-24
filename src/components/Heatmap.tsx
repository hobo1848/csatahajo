import { useLayoutEffect, useRef, memo, useMemo } from 'react'
import rough from 'roughjs'
import { N, CELL_PX, COORD_PAD } from '../tokens'
import { Board } from '../game/types'
import { ProbMap } from '../game/probability'

interface Props {
  probs: ProbMap
  board: Board
}

/**
 * Sketchy hachure density wash on enemy board — more hatching = higher probability.
 * Rebuilt imperatively when probs change; uses Rough.js for ballpoint sketch energy.
 */
const Heatmap = memo(function Heatmap({ probs, board }: Props) {
  const ref = useRef<SVGGElement>(null)

  const max = useMemo(
    () => Math.max(1, ...probs.flat()),
    [probs],
  )

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    const svgEl = g.ownerSVGElement
    if (!svgEl) return

    g.innerHTML = ''
    const rc = rough.svg(svgEl)

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c].shot || probs[r][c] === 0) continue
        const intensity = probs[r][c] / max
        const x = COORD_PAD + c * CELL_PX
        const y = COORD_PAD + r * CELL_PX

        const el = rc.rectangle(x + 1, y + 1, CELL_PX - 2, CELL_PX - 2, {
          stroke: 'none',
          fill: '#1e3a8a',
          fillStyle: 'hachure',
          fillWeight: 0.28 + intensity * 0.45,
          hachureAngle: -45,
          hachureGap: 5 - intensity * 2.5,
          roughness: 0.35,
          seed: r * N + c + 500,
        })
        el.setAttribute('opacity', String(0.07 + intensity * 0.17))
        g.appendChild(el)
      }
    }
  }, [probs, board, max])

  return <g ref={ref} />
})

export default Heatmap
