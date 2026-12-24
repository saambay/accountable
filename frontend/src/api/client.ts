type Fields = Record<string, string>
type Answer = { success: true; data: unknown } | { success: false; error: { message: string; fields: Fields } }

const NO_ANSWER = "Accountable isn't answering. Check that it's still running, then try again."

/** Something that went wrong, in words for the person using the app. */
export class ApiError extends Error {
  readonly fields: Fields
  /** The backend's HTTP status, or null if it didn't answer. */
  readonly status: number | null

  constructor(message: string, fields: Fields = {}, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.fields = fields
    this.status = status
  }
}

export async function request<Data>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: object,
): Promise<Data> {
  const { answer, status } = await send(`/api${path}`, {
    method,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (!answer.success) throw new ApiError(answer.error.message, answer.error.fields, status)
  return answer.data as Data
}

async function send(address: string, options: RequestInit): Promise<{ answer: Answer; status: number }> {
  try {
    const response = await fetch(address, options)
    return { answer: (await response.json()) as Answer, status: response.status }
  } catch (error) {
    // Either nothing answered, or it wasn't the backend: its own errors are always JSON.
    console.warn(`${options.method} ${address} failed:`, error)
    throw new ApiError(NO_ANSWER)
  }
}
