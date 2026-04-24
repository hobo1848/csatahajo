export const COLORS = {
  paper:     '#faf7ef',
  paper2:    '#f4efe0',
  ink:       '#1e3a8a',
  inkSoft:   '#5b6fa8',
  inkGhost:  '#b8c1db',
  red:       '#c83434',
  redSoft:   '#d94a3f',
  yellow:    '#fff0a0',
  muted:     '#8892a8',
  gridLine:  '#cfd6e6',
} as const

export const N = 10
export const COLS = 'ABCDEFGHIJ'
export const CELL_PX = 44
export const COORD_PAD = 24
export const BOARD_PX = N * CELL_PX            // 440
export const SVG_SIZE = COORD_PAD + BOARD_PX + 4  // 468

export const TIMINGS = {
  markDraw:    200,
  markStagger: 90,
  cpuDelay:    { easy: 700, medium: 480, hard: 340 } as const,
  redLoopDelay: 380,
}

export type ShipDef = { id: string; name: string; size: number }

export const SHIPS: ShipDef[] = [
  { id: 'carrier',    name: 'Repülőgép-hordozó', size: 5 },
  { id: 'battleship', name: 'Zászlóshajó',        size: 4 },
  { id: 'cruiser',    name: 'Cirkáló',             size: 3 },
  { id: 'sub',        name: 'Tengeralattjáró',     size: 3 },
  { id: 'destroyer',  name: 'Romboló',             size: 2 },
]

/** Deterministic jitter for coordinate label rotation (seeded per index). */
export function labelJitter(i: number, amp = 2.4): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return ((s - Math.floor(s)) * 2 - 1) * amp
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
