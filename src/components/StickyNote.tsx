interface Props {
  text: string
  sub: string
}

export default function StickyNote({ text, sub }: Props) {
  return (
    <div className="sticky-row">
      <div className="sticky">
        <span className="sticky-text">{text}</span>
        {sub && <small>{sub}</small>}
      </div>
    </div>
  )
}
