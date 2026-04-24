# Csatahajó

Hungarian for "battleship" — a fully playable Battleship game in the *kockás füzet* (Hungarian squared notebook) aesthetic. A companion piece to [Amöba](https://github.com/hobo1848/amoeba): same hand, same paper, different game.

---

## Design

Every mark on the page is drawn with a deep-blue ballpoint pen. Ships are hatched rectangles. Hits are bold Xs with ink-pooling at the stroke ends. Misses are small open circles. Sunk ships get a flowing red ellipse — the only moment red ink appears, mirroring the red victory loop in Amöba.

The paper is an off-white `#faf7ef` with a faint dotted 5 mm grid, a vertical red margin rule, and two punch holes on the left — all pure CSS. A yellow sticky note is the single voice of game state.

---

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle → dist/
npm run preview  # serve the dist/ build locally
```

Node 18+ required.

---

## How to play

### Placement
- **Click** a cell on the left board (Az én flottám) to place the current ship.
- **Right-click** or press **R / Space** to rotate the ship before placing.
- A ghost preview shows valid placements (blue) and illegal ones (red).
- Place all five ships in order: Repülőgép-hordozó (5), Zászlóshajó (4), Cirkáló (3), Tengeralattjáró (3), Romboló (2).

### Combat
- **Click** a cell on the right board (Ellenséges vizek) to fire.
- **Klasszikus mode** (Classic): one shot per turn; a hit earns another shot.
- **Sortűz mode** (Salvo): each turn you fire as many shots as you have surviving ships. As your fleet shrinks, so does your salvo.
- The yellow sticky shows the result: *Talált!* (hit), *Mellé!* (miss), *Süllyedt!* (sunk).

### Endgame
When all ships on one side are sunk the game ends. The loser's fleet is circled in red ballpoint, one ship at a time. *Nyertél!* = you won. *A CPU győzött!* = CPU won.

### Undo
Undo removes your last shot and all CPU shots that followed it. Works during placement (removes the last-placed ship) and during combat.

---

## AI

The CPU opponent runs a two-mode probability-based strategy:

| Mode | Behaviour |
|------|-----------|
| **Hunt** | Computes a probability map — counts legal placements of remaining ships across every cell; fires at the most likely cell. |
| **Target** | Triggered on an unsunk hit. If two hits are aligned, extends along that axis; otherwise probes orthogonal neighbours. Reverts to Hunt when the ship is sunk. |

**Difficulty** scales how strictly the AI uses the probability map:

| Level | Strategy |
|-------|----------|
| Easy | Picks a random unshot cell — ignores the probability map entirely. |
| Medium | Picks randomly from the top 25% of candidate cells by probability. |
| Hard | Always picks the cell with the highest probability (argmax). |

---

## Architecture

Built with the same stack as Amöba to stay a true sibling:

| Concern | Approach |
|---------|----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Hand-drawn rendering | [Rough.js](https://roughjs.com/) — all SVG shapes go through Rough.js so they have natural wobble and stroke variation |
| State | `useReducer` with pure, immutable transitions |
| Grid | `useLayoutEffect` + seeded Rough.js — runs once on mount, deterministic |
| Mark animation | `stroke-dashoffset` CSS transition via double-RAF (same pattern as Amöba) |
| Selective re-renders | `React.memo` on every SVG component; marks and ships mount once and never rebuild |
| SVG interaction | `createSVGPoint` + `getScreenCTM().inverse()` for resolution-independent hit-testing |
| Reduced motion | CSS `prefers-reduced-motion` + JS guard in animation code |

### File map

```
src/
├── main.tsx                  React root, ErrorBoundary
├── App.tsx                   Orchestrator: state dispatch, CPU turn effect, keyboard
├── styles.css                Full design system (paper, ink, grid, typography)
├── tokens.ts                 Design constants: colours, sizes, timings, SHIPS list
│
├── game/
│   ├── types.ts              All TypeScript interfaces (GameState, PlacedShip, …)
│   ├── placement.ts          canPlace, placeShip, randomPlaceAll
│   ├── probability.ts        computeProbability — counts legal ship placements per cell
│   ├── ai.ts                 chooseCpuShot (hunt + target), countClusters
│   └── useGame.ts            useReducer: all game actions and state transitions
│
└── components/
    ├── Board.tsx             SVG board: layers, hit-testing, hover routing
    ├── Grid.tsx              Rough.js wobbly grid lines (useLayoutEffect, seeded)
    ├── Ship.tsx              Hachure-filled rounded rectangle (Rough.js)
    ├── Mark.tsx              Hit (×) and miss (○) with stroke-dashoffset animation
    ├── RedLoop.tsx           Sunk-ship red ellipse with draw animation
    ├── PlacementGhost.tsx    Dashed preview rect during placement phase
    ├── Heatmap.tsx           Probability density wash (Rough.js hachure, opt-in)
    ├── StickyNote.tsx        Yellow sticky note status display
    ├── SidePanel.tsx         Turn, Score, Fleet list, Intel panel
    ├── Footer.tsx            Difficulty, New game, Undo, reset stats
    └── ErrorBoundary.tsx     Catches render errors, shows fallback
```

### Key performance decisions

- **No full SVG rebuilds.** The prototype (`Csatahajó.html` in the design handoff) tore down and rebuilt the entire SVG on every hover and every shot. The React version only re-renders what changed — Grid runs once, Ship components run once per placement, Marks run once when fired.
- **Seeded Rough.js.** Each ship and grid line has a deterministic seed so they don't redraw differently on re-renders.
- **`useMemo` for probability map.** The heatmap and Intel panel only recompute when the enemy board state changes.
- **`stateRef` in CPU effect.** Avoids stale-closure bugs in the `setTimeout` without depending on the full state object.

---

## Design reference

The visual system is documented in the design handoff bundle (`design/` directory, not committed). The original AI design session transcript is at `design/chats/chat1.md`.

Key design rules:
- **Red ballpoint is sacred** — only used for sunk ships and endgame. Never for UI chrome.
- **The yellow sticky** is the single voice of game state. Nothing else narrates.
- Ships are one connected shape, not N disconnected squares.
- Generous whitespace — this is a notebook, not a dashboard.
