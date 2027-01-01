import { Moon, Sun } from 'lucide-react'
import { useState, type ReactElement } from 'react'

// The script in index.html reads this too, before the app loads.
const SAVED_AS = 'accountable-mode'

/** Switches between light and dark mode, and names the one it switches to. */
export function ModeToggle(): ReactElement {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const Icon = isDark ? Sun : Moon

  function switchMode(): void {
    const willBeDark = !isDark
    document.documentElement.classList.toggle('dark', willBeDark)
    setIsDark(willBeDark)
    save(willBeDark ? 'dark' : 'light')
  }

  return (
    <button
      type="button"
      onClick={switchMode}
      className="flex w-full flex-col items-center gap-1.5 rounded-2xl py-3 text-xs font-medium text-muted-foreground hover:bg-background"
    >
      <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.8} />
      {isDark ? 'Light mode' : 'Dark mode'}
    </button>
  )
}

function save(mode: 'light' | 'dark'): void {
  try {
    localStorage.setItem(SAVED_AS, mode)
  } catch (error) {
    // Chrome can be set to block storage. The mode then lasts until the page is refreshed.
    console.warn("The choice of light or dark mode couldn't be saved:", error)
  }
}
