import { useLayoutEffect, useRef, memo } from 'react'
import rough from 'roughjs'
import { CELL_PX, COORD_PAD, COLORS } from '../tokens'
import { PlacedShip } from '../game/types'

interface Props {
  ship: PlacedShip
}

/** One ship — hatched rounded rectangle via Rough.js. Stable after placement. */
const Ship = memo(function Ship({ ship }: Props) {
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
    const x = COORD_PAD + c0 * CELL_PX + 2
    const y = COORD_PAD + r0 * CELL_PX + 2
    const W = w * CELL_PX - 4
    const H = h * CELL_PX - 4

    // Seed per ship id so each ship always draws identically
    const seed = ship.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)

    // Hachure fill first (background)
    const fill = rc.rectangle(x, y, W, H, {
      stroke: 'none',
      fill: COLORS.ink,
      fillStyle: 'hachure',
      fillWeight: 0.42,
      hachureAngle: 45,
      hachureGap: 2.8,
      roughness: 0.4,
      seed: seed + 100,
    })
    g.appendChild(fill)

    // Outline on top
    const outline = rc.rectangle(x, y, W, H, {
      stroke: COLORS.ink,
      strokeWidth: 1.1,
      fill: 'none',
      roughness: 0.55,
      seed,
    })
    g.appendChild(outline)
  }, [ship.id, ship.horizontal]) // stable: shape never changes after placement

  return <g ref={ref} />
})

export default Ship
