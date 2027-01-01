export const overlayStyle = 'fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0'

/** A panel in the middle of the screen, which scrolls inside if the screen is short. */
export const windowStyle =
  'fixed top-1/2 left-1/2 z-50 max-h-[calc(100vh-2rem)] w-full -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-panel bg-card p-7 text-card-foreground outline-none [overflow-wrap:anywhere] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-98'
