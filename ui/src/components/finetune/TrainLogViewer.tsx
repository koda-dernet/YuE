import { useEffect, useRef } from 'react'
import { Terminal, Square } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TrainLogViewerProps {
  logs: string[]
  isRunning: boolean
  onStop?: () => void
}

export function TrainLogViewer({ logs, isRunning, onStop }: TrainLogViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Terminal className="h-4 w-4" />
          Training Logs
          {isRunning && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
              Live
            </span>
          )}
        </div>
        {isRunning && onStop && (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
          >
            <Square className="h-3 w-3" />
            Stop
          </button>
        )}
      </div>
      <div
        ref={containerRef}
        className="h-72 overflow-auto rounded-lg border border-border bg-[oklch(0.1_0_0)] p-4 font-mono text-xs leading-relaxed"
      >
        {logs.length === 0 ? (
          <p className="text-muted-foreground">No logs yet. Start training to see output.</p>
        ) : (
          logs.map((line, i) => (
            <div key={i} className="flex gap-3">
              <span className="w-8 shrink-0 select-none text-right text-muted-foreground/50">
                {i + 1}
              </span>
              <span
                className={cn(
                  'whitespace-pre-wrap break-all',
                  line.toLowerCase().includes('error')
                    ? 'text-red-400'
                    : line.toLowerCase().includes('warning')
                      ? 'text-yellow-400'
                      : 'text-green-400',
                )}
              >
                {line}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
