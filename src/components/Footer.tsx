import { Difficulty } from '../game/types'

interface Props {
  difficulty:   Difficulty
  onDifficulty: (d: Difficulty) => void
  onNewGame:    () => void
  onUndo:       () => void
  onResetStats: () => void
}

export default function Footer({
  difficulty,
  onDifficulty, onNewGame, onUndo, onResetStats,
}: Props) {
  return (
    <footer>
      <div className="footer-group">
        <span>Difficulty:</span>
        {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
          <button
            key={d}
            className={difficulty === d ? 'active' : ''}
            onClick={() => onDifficulty(d)}
          >
            {d.charAt(0).toUpperCase() + d.slice(1)}
          </button>
        ))}
      </div>

      <span className="footer-sep">·</span>

      <div className="footer-group">
        <button onClick={onNewGame}>New game</button>
        <button onClick={onUndo}>Undo</button>
      </div>

      <div className="footer-group footer-right">
        <span className="footer-muted">Ballpoint · 10×10 · v1.0</span>
        <button className="footer-muted" onClick={onResetStats}>reset stats</button>
      </div>

    </footer>
  )
}
