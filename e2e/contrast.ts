import type { Page } from '@playwright/test'

/** What the accessibility guideline (WCAG AA) asks of normal text. */
const LEAST_CONTRAST = 4.5

/**
 * Any text on the page that's too faint, with its contrast.
 * It only looks at flat colors behind the text, since that's all the panels have here.
 */
export function faintText(page: Page): Promise<string[]> {
  return page.evaluate((least) => {
    const brush = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!

    /** Paints a color over what's there, and says how bright the result is. */
    function paint(color: string, opacity: number): number {
      brush.globalAlpha = opacity
      brush.fillStyle = color
      brush.fillRect(0, 0, 1, 1)
      const [red = 0, green = 0, blue = 0] = [...brush.getImageData(0, 0, 1, 1).data].map((part) => {
        const share = part / 255
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }

    function contrast(element: Element, color: string): number {
      const around: Element[] = []
      for (let next: Element | null = element; next; next = next.parentElement) around.unshift(next)
      let opacity = 1
      let behind = paint('white', 1)
      for (const style of around.map((each) => getComputedStyle(each))) {
        opacity *= Number(style.opacity)
        behind = paint(style.backgroundColor, opacity)
      }
      const text = paint(color, opacity)
      return (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05)
    }

    return [...document.body.querySelectorAll('*')].flatMap((element) => {
      const isBox = element.matches('input:not([type=checkbox]), select, textarea')
      const text = [...element.childNodes].map((node) => (node instanceof Text ? node.data.trim() : '')).join('')
      // The guideline leaves out what can't be used.
      if ((!isBox && !text) || !element.checkVisibility() || element.closest(':disabled, [aria-disabled=true]'))
        return []
      const isEmpty = element.matches(':placeholder-shown')
      const style = getComputedStyle(element, isEmpty ? '::placeholder' : null)
      const found = contrast(element, element instanceof SVGElement ? style.fill : style.color)
      return found < least ? [`${text || element.getAttribute('aria-label') || element.id}: ${found.toFixed(2)}`] : []
    })
  }, LEAST_CONTRAST)
}
