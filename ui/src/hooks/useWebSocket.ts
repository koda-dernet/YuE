import { useCallback, useEffect, useRef, useState } from 'react'
import type { WsMessage } from '@/lib/types'

interface UseWebSocketOptions {
  onMessage?: (msg: WsMessage) => void
  reconnectInterval?: number
  maxRetries?: number
}

export function useWebSocket(
  jobId: string | null,
  options: UseWebSocketOptions = {},
) {
  const { onMessage, reconnectInterval = 3000, maxRetries = 5 } = options
  const [messages, setMessages] = useState<WsMessage[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const retriesRef = useRef(0)
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  const connect = useCallback(() => {
    if (!jobId) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/api/ws/jobs/${jobId}`
    const ws = new WebSocket(url)

    ws.onopen = () => {
      setIsConnected(true)
      retriesRef.current = 0
    }

    ws.onmessage = (event) => {
      try {
        const parsed: WsMessage = JSON.parse(event.data)
        setMessages((prev) => [...prev, parsed])
        setLastMessage(parsed)
        onMessageRef.current?.(parsed)
      } catch {
        /* ignore unparseable messages */
      }
    }

    ws.onclose = () => {
      setIsConnected(false)
      if (retriesRef.current < maxRetries) {
        retriesRef.current++
        setTimeout(connect, reconnectInterval)
      }
    }

    ws.onerror = () => {
      ws.close()
    }

    wsRef.current = ws
  }, [jobId, reconnectInterval, maxRetries])

  useEffect(() => {
    setMessages([])
    setLastMessage(null)
    connect()
    return () => {
      wsRef.current?.close()
      wsRef.current = null
    }
  }, [connect])

  return { messages, isConnected, lastMessage }
}
