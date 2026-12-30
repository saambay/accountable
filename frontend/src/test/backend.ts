import { vi } from 'vitest'

export interface SentRequest {
  method: string
  path: string
  body: unknown
}

/** An answer that's an error, as the backend words it. */
export class Refusal {
  constructor(
    readonly status: number,
    readonly message: string,
    readonly fields: Record<string, string> = {},
  ) {}
}

function isFunction(reply: unknown): reply is (received: unknown) => unknown {
  return typeof reply === 'function'
}

/**
 * Stands in for the backend in one test.
 * @param replies what to answer, by method and path, such as `GET /contacts`. A function gets what was sent.
 * @returns everything that was sent to change the data, in order
 */
export function fakeBackend(replies: Record<string, unknown>): SentRequest[] {
  const sent: SentRequest[] = []
  vi.stubGlobal('fetch', async (address: string, { method, body }: { method: string; body?: string }) => {
    const path = address.replace(/^\/api/, '')
    const reply = replies[`${method} ${path}`]
    if (reply === undefined) throw new Error(`This test has no answer for ${method} ${path}`)
    const received: unknown = body === undefined ? undefined : JSON.parse(body)
    if (method !== 'GET') sent.push({ method, path, body: received })

    const data: unknown = await (isFunction(reply) ? reply(received) : reply)
    if (data instanceof Refusal) {
      const error = { message: data.message, fields: data.fields }
      return Response.json({ success: false, data: null, error }, { status: data.status })
    }
    return Response.json({ success: true, data, error: null })
  })
  return sent
}
