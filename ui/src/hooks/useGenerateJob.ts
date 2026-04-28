import { useCallback, useState } from 'react'
import type { GenerateRequest, JobStatus, WsMessage } from '@/lib/types'
import { startGeneration } from '@/lib/api'
import { useWebSocket } from './useWebSocket'

export function useGenerateJob() {
  const [jobId, setJobId] = useState<string | null>(null)
  const [status, setStatus] = useState<JobStatus['status'] | null>(null)
  const [progress, setProgress] = useState(0)
  const [outputs, setOutputs] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleWsMessage = useCallback((msg: WsMessage) => {
    switch (msg.type) {
      case 'progress':
        setProgress((msg.data.progress as number) ?? 0)
        break
      case 'status':
        setStatus((msg.data.status as JobStatus['status']) ?? null)
        break
      case 'output':
        if (typeof msg.data.path === 'string') {
          setOutputs((prev) => [...prev, msg.data.path as string])
        }
        break
      case 'error':
        setError((msg.data.message as string) ?? 'Unknown error')
        setStatus('failed')
        break
    }
  }, [])

  useWebSocket(jobId, { onMessage: handleWsMessage })

  const isRunning = status === 'queued' || status === 'running'

  const startJob = useCallback(async (request: GenerateRequest) => {
    setError(null)
    setOutputs([])
    setProgress(0)
    setStatus('queued')
    try {
      const response = await startGeneration(request)
      setJobId(response.job_id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start job')
      setStatus('failed')
    }
  }, [])

  return { jobId, status, progress, outputs, isRunning, error, startJob }
}
