import { QueryClient } from '@tanstack/react-query'

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The backend is on this computer, so it can be reached with the network off.
        networkMode: 'always',
        // It either answers or it doesn't. Trying again would only delay the message that says so.
        retry: false,
      },
    },
  })
}
