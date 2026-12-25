import { vi } from 'vitest'

const COLUMN_WIDTH = 200
const CARD_HEIGHT = 100

/** jsdom draws nothing, so this gives the pipeline's columns and cards a place on the screen. */
export function layOutBoard(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const column = this.closest('section')
    if (!column) return drawnAt(this)
    const left = placeAmongSiblings(column) * COLUMN_WIDTH
    if (this.tagName !== 'LI') return new DOMRect(left, 0, COLUMN_WIDTH, CARD_HEIGHT * 10)
    return new DOMRect(left, placeAmongSiblings(this) * CARD_HEIGHT, COLUMN_WIDTH, CARD_HEIGHT)
  })
}

function placeAmongSiblings(element: Element): number {
  return [...(element.parentElement?.children ?? [])].indexOf(element)
}

/** The card being dragged is drawn outside the columns, where the style around it says. */
function drawnAt(element: Element): DOMRect {
  const floating = element.closest<HTMLElement>('[style*="position: fixed"]')
  if (!floating) return new DOMRect()
  const { left, top, width, height } = floating.style
  const [x = 0, y = 0, wide = 0, high = 0] = [left, top, width, height].map((size) => Number.parseFloat(size) || 0)
  return new DOMRect(x, y, wide, high)
}
