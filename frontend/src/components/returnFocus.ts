import { useState } from 'react'

/** For `onCloseAutoFocus`: puts the focus back where it was when a dialog opened. */
export function useReturnFocus(): (event: Event) => void {
  const [opener] = useState(() => document.activeElement)
  return (event) => {
    event.preventDefault()
    const isThere = opener instanceof HTMLElement && opener !== document.body && opener.isConnected
    const target = isThere ? opener : document.querySelector('h1')
    target?.focus()
  }
}
