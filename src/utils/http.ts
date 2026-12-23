/** fetch() that rejects on HTTP errors and gives up after `timeoutMs`. */
export async function fetchOk(
  url: string,
  { timeoutMs = 10000, signal, ...init }: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    // Read the body inside the timeout too, then hand back a replayable response
    return new Response(await res.arrayBuffer(), { status: 200, headers: res.headers })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
