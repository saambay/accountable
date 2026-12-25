import type { ReactElement } from 'react'

// How wide each character of the figures' font is, for its size, with the spacing below.
const CHARACTER_WIDTH = 0.55
const SPACING = '-0.06em'

/** A big number, which gets smaller if it's too long for the space there is. */
export function FittedFigure({ text, size }: { text: string; size: number }): ReactElement {
  const widest = `${100 / (text.length * CHARACTER_WIDTH)}cqw`
  return (
    <div className="@container">
      <p
        className="figure font-bold whitespace-nowrap"
        style={{ fontSize: `min(${size}px, ${widest})`, lineHeight: `${size * 1.15}px`, letterSpacing: SPACING }}
      >
        {text}
      </p>
    </div>
  )
}
