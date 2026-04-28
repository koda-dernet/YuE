import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { Terminal, Radio } from "lucide-react"

interface ProgressMessage {
  type?: string
  message: string
  timestamp?: string
}

interface ProgressStreamProps {
  jobId: string | null
  messages: ProgressMessage[]
}

function colorForType(type?: string) {
  switch (type) {
    case "error": return "text-red-400"
    case "output": return "text-emerald-400"
    case "progress": case "stage1": case "stage2": return "text-primary"
    case "status": return "text-sky-400"
    case "post_processing": return "text-violet-400"
    default: return "text-muted-foreground"
  }
}

export default function ProgressStream({ jobId, messages }: ProgressStreamProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
          Console
        </h3>
        {jobId && messages.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Radio className="h-3 w-3 text-emerald-500 animate-pulse" />
            <span className="text-[10px] text-emerald-500/80 font-mono">LIVE</span>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        className={cn(
          "rounded-xl bg-background/80 border border-border/40 p-4 h-64 overflow-y-auto",
          "font-mono text-[11px] leading-[1.7] backdrop-blur-sm",
          "shadow-[inset_0_2px_4px_oklch(0_0_0/0.15)]"
        )}
      >
        {!jobId && messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground/40">
            <Terminal className="h-6 w-6" />
            <p className="text-xs">Waiting for generation job…</p>
          </div>
        )}

        {messages.map((msg, i) => {
          const ts = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : null
          return (
            <div key={i} className={cn("whitespace-pre-wrap", colorForType(msg.type))}>
              {ts && <span className="text-muted-foreground/40 mr-2 select-none">{ts}</span>}
              {msg.message}
            </div>
          )
        })}
      </div>
    </div>
  )
}
