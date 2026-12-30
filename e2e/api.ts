/** The data in one of the backend's answers. */
export async function dataIn<Data>(response: { json: () => Promise<unknown> }): Promise<Data> {
  const answer = (await response.json()) as { data: Data }
  return answer.data
}
