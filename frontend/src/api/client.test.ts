import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, request } from './client'

afterEach(() => {
  vi.unstubAllGlobals()
})

function backendAnswers(body: BodyInit, status = 200): ReturnType<typeof vi.fn> {
  const fetch = vi.fn(() => Promise.resolve(new Response(body, { status })))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

async function errorFrom(answer: Promise<unknown>): Promise<ApiError> {
  const error = await answer.then(
    () => null,
    (reason: unknown) => reason,
  )
  if (!(error instanceof ApiError)) throw new Error(`Expected an ApiError, not ${String(error)}`)
  return error
}

test('an answer is unwrapped', async () => {
  const fetch = backendAnswers(JSON.stringify({ success: true, data: [{ id: 1 }], error: null }))

  expect(await request('GET', '/contacts')).toEqual([{ id: 1 }])
  expect(fetch).toHaveBeenCalledWith('/api/contacts', { method: 'GET' })
})

test('what is sent goes as JSON', async () => {
  const fetch = backendAnswers(JSON.stringify({ success: true, data: { id: 1 }, error: null }), 201)

  await request('POST', '/contacts', { name: 'Sam' })

  expect(fetch).toHaveBeenCalledWith('/api/contacts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"name":"Sam"}',
  })
})

test("the backend's own message and fields are passed on", async () => {
  const fields = { name: 'Name is required.' }
  backendAnswers(JSON.stringify({ success: false, data: null, error: { message: 'Name is required.', fields } }), 422)

  const error = await errorFrom(request('POST', '/contacts', {}))

  expect(error.message).toBe('Name is required.')
  expect(error.fields).toEqual(fields)
})

test("when the backend can't be reached, the message says what to check", async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  expect((await errorFrom(request('GET', '/deals'))).message).toMatch(/^Accountable isn't answering/)

  // What Vite answers when the backend has stopped
  backendAnswers('Error: connect ECONNREFUSED 127.0.0.1:8000', 500)
  const error = await errorFrom(request('GET', '/deals'))
  expect(error.message).toMatch(/^Accountable isn't answering/)
  expect(error.message).not.toContain('ECONNREFUSED')
})
