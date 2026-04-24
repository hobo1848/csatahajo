import { useLayoutEffect, useRef, memo } from 'react'
import rough from 'roughjs'
import { CELL_PX, COORD_PAD, COLORS, TIMINGS, prefersReducedMotion } from '../tokens'
import { PlacedShip } from '../game/types'

interface Props {
  ship: PlacedShip
}

/** Red ballpoint loop around a sunk ship — the moment of drama. */
const RedLoop = memo(function RedLoop({ ship }: Props) {
  const ref = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    const svgEl = g.ownerSVGElement
    if (!svgEl) return

    g.innerHTML = ''
    const rc = rough.svg(svgEl)

    const [r0, c0] = ship.cells[0]
    const w = ship.horizontal ? ship.size : 1
    const h = ship.horizontal ? 1 : ship.size
    const cx = COORD_PAD + c0 * CELL_PX + (w * CELL_PX) / 2
    const cy = COORD_PAD + r0 * CELL_PX + (h * CELL_PX) / 2
    const ew = w * CELL_PX + 10
    const eh = h * CELL_PX + 10

    const seed = ship.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + 999

    // Two overlapping wobbly ellipses for hand-drawn feel
    for (let k = 0; k < 2; k++) {
      const el = rc.ellipse(cx, cy, ew, eh, {
        stroke: COLORS.red,
        strokeWidth: 1.7,
        fill: 'none',
        roughness: 1.3,
        seed: seed + k,
      })

      if (!prefersReducedMotion()) {
        el.querySelectorAll<SVGPathElement>('path').forEach(p => {
          const len = p.getTotalLength()
          p.style.strokeDasharray = String(len)
          p.style.strokeDashoffset = String(len)
          const delay = k * TIMINGS.markStagger
          p.style.transition =
            `stroke-dashoffset ${TIMINGS.markDraw * 2}ms cubic-bezier(.4,.1,.3,1) ${delay}ms`
          requestAnimationFrame(() => requestAnimationFrame(() => {
            p.style.strokeDashoffset = '0'
          }))
        })
      }

      g.appendChild(el)
    }
  }, [ship.id]) // stable — only renders when first sunk

  return <g ref={ref} />
})

export default RedLoop
