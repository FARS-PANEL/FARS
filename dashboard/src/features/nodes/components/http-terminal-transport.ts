type TerminalTransportError = 'closed' | 'error' | 'proxyError' | 'hostError' | 'sessionError'

interface TerminalCallbacks {
  ready: () => void
  output: (bytes: Uint8Array) => void
  end: (reason: TerminalTransportError) => void
}

export function startHttpTerminal(token: string, callbacks: TerminalCallbacks) {
  const controller = new AbortController()
  const endpoint = '/api/system/terminal/http-session'
  const headers = { Authorization: `Bearer ${token}`, 'X-Fars-Terminal-Origin': window.location.origin }
  let sessionUrl: string | undefined
  let closed = false
  let writeQueue = Promise.resolve()

  const removeSession = () => {
    if (sessionUrl) {
      void fetch(sessionUrl, { method: 'DELETE', headers, keepalive: true, redirect: 'error' }).catch(() => undefined)
      sessionUrl = undefined
    }
  }
  const close = () => {
    closed = true
    controller.abort()
    removeSession()
  }
  const fail = (status?: number) => {
    if (closed) return
    close()
    callbacks.end(status === 401 || status === 403 ? 'sessionError' :
      status === 503 || status === 429 ? 'hostError' :
      status === 404 || status === 410 ? 'closed' : 'proxyError')
  }

  const connect = async () => {
    try {
      const response = await fetch(endpoint, { method: 'POST', headers, cache: 'no-store', redirect: 'error' })
      if (!response.ok) return fail(response.status)
      const { id } = await response.json() as { id: string }
      sessionUrl = `${endpoint}/${encodeURIComponent(id)}`
      if (closed) return removeSession()
      callbacks.ready()

      while (!closed && sessionUrl) {
        const output = await fetch(sessionUrl, { headers, cache: 'no-store', redirect: 'error', signal: controller.signal })
        if (!output.ok) return fail(output.status)
        if (output.status !== 204) callbacks.output(new Uint8Array(await output.arrayBuffer()))
      }
    } catch {
      fail()
    }
  }
  void connect()

  const send = (payload: Uint8Array, kind: number) => {
    if (closed || !sessionUrl) return
    const frame = new Uint8Array(payload.length + 1)
    frame[0] = kind
    frame.set(payload, 1)
    writeQueue = writeQueue.then(async () => {
      if (closed || !sessionUrl) return
      const response = await fetch(sessionUrl, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/octet-stream' },
        body: frame,
        redirect: 'error',
        signal: controller.signal,
      })
      if (!response.ok) fail(response.status)
    }).catch(() => fail())
  }
  return {
    close,
    input(bytes: Uint8Array) {
      for (let offset = 0; offset < bytes.length; offset += 65536) send(bytes.subarray(offset, offset + 65536), 0)
    },
    resize(cols: number, rows: number) {
      const dimensions = new DataView(new ArrayBuffer(4))
      dimensions.setUint16(0, cols)
      dimensions.setUint16(2, rows)
      send(new Uint8Array(dimensions.buffer), 1)
    },
  }
}
