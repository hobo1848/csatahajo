export type Player     = 'you' | 'cpu'
export type Phase      = 'placement' | 'combat' | 'endgame'
export type GameMode   = 'classic' | 'salvo'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type AIMode     = 'hunt' | 'target'

export interface Cell {
  ship: string | null
  shot: boolean
  hit:  boolean
}

export type Board = Cell[][]

export interface PlacedShip {
  id:         string
  name:       string
  size:       number
  cells:      [number, number][]
  hits:       Set<string>        // "r,c" strings
  sunk:       boolean
  horizontal: boolean
}

export interface ShotRecord {
  r:           number
  c:           number
  hit:         boolean
  sunkShipId:  string | null
}

export interface AIState {
  mode: AIMode
  hits: [number, number][]       // unsunk hit cells on own board
}

export interface Stats {
  games:     number
  sunkTotal: number
}

export interface GameState {
  phase:      Phase
  mode:       GameMode
  difficulty: Difficulty
  turn:       Player

  own:        Board
  enemy:      Board
  ownShips:   PlacedShip[]
  enemyShips: PlacedShip[]

  // Placement
  placingIdx:        number
  placingHorizontal: boolean
  hoverCell:         { r: number; c: number } | null

  // Combat
  shots:     { you: ShotRecord[]; cpu: ShotRecord[] }
  scores:    { you: number; cpu: number }
  salvoQueue: number             // player's remaining shots this turn

  // CPU multi-shot tracking
  cpuShotsFiredThisTurn:   number
  cpuShotsAllowedThisTurn: number  // Infinity for classic

  ai:          AIState
  gameSunk:    number
  showHeatmap: boolean

  stickyText: string
  stickySub:  string

  stats: Stats
}
