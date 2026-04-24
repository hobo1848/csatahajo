import { useLayoutEffect, useRef, memo } from 'react'
import rough from 'roughjs'
import { CELL_PX, COORD_PAD, COLORS, TIMINGS, prefersReducedMotion } from '../tokens'

interface Props {
  r: number
  c: number
  hit: boolean
}

/**
 * Hit (×) or miss (○) mark.  Animates via stroke-dashoffset on first mount,
 * matching Amöba's double-RAF pattern for flicker-free draw animation.
 */
const Mark = memo(function Mark({ r, c, hit }: Props) {
  const ref = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    const svgEl = g.ownerSVGElement
    if (!svgEl) return

    g.innerHTML = ''
    const rc = rough.svg(svgEl)

    const cx = COORD_PAD + c * CELL_PX + CELL_PX / 2
    const cy = COORD_PAD + r * CELL_PX + CELL_PX / 2
    const seed = r * 10 + c
    const reduced = prefersReducedMotion()

    if (hit) {
      const d = CELL_PX * 0.27
      const lines = [
        rc.line(cx - d, cy - d, cx + d, cy + d, {
          stroke: COLORS.ink, strokeWidth: 1.9, roughness: 0.55, seed,
        }),
        rc.line(cx + d, cy - d, cx - d, cy + d, {
          stroke: COLORS.ink, strokeWidth: 1.9, roughness: 0.55, seed: seed + 50,
        }),
      ]

      lines.forEach((el, i) => {
        if (!reduced) {
          el.querySelectorAll<SVGPathElement>('path').forEach(p => {
            const len = p.getTotalLength()
            p.style.strokeDasharray = String(len)
            p.style.strokeDashoffset = String(len)
            p.style.transition =
              `stroke-dashoffset ${TIMINGS.markDraw}ms cubic-bezier(.55,.2,.3,1) ${i * TIMINGS.markStagger}ms`
            // Double-RAF: first frame lets the browser "see" dashoffset=len,
            // second frame applies the transition target so CSS can animate it.
            // A single RAF is not reliable — the browser may batch and skip the
            // initial painted state, jumping straight to dashoffset=0.
            requestAnimationFrame(() => requestAnimationFrame(() => {
              p.style.strokeDashoffset = '0'
            }))
          })
        }
        g.appendChild(el)
      })
    } else {
      const circle = rc.circle(cx, cy, CELL_PX * 0.38, {
        stroke: COLORS.ink, strokeWidth: 0.95, fill: 'none', roughness: 0.7,
        seed: seed + 200,
      })
      if (!reduced) {
        circle.querySelectorAll<SVGPathElement>('path').forEach(p => {
          const len = p.getTotalLength()
          p.style.strokeDasharray = String(len)
          p.style.strokeDashoffset = String(len)
          p.style.transition = `stroke-dashoffset ${TIMINGS.markDraw}ms cubic-bezier(.55,.2,.3,1)`
          requestAnimationFrame(() => requestAnimationFrame(() => {
            p.style.strokeDashoffset = '0'
          }))
        })
      }
      g.appendChild(circle)
    }
  }, [r, c, hit]) // stable — a mark never changes identity

  return <g ref={ref} />
})

export default Mark
