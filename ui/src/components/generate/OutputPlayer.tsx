import { Download, Disc3, Play } from "lucide-react"
import { cn } from "@/lib/utils"

interface OutputPlayerProps {
  outputs: {
    vocal?: string
    instrumental?: string
    mix?: string
  } | null
}

const TRACK_META: Record<string, { label: string; accent: string }> = {
  mix:          { label: "Final Mix",       accent: "text-primary border-primary/20 bg-primary/5" },
  vocal:        { label: "Vocal Track",     accent: "text-violet-400 border-violet-500/20 bg-violet-500/5" },
  instrumental: { label: "Instrumental",    accent: "text-sky-400 border-sky-500/20 bg-sky-500/5" },
}

export default function OutputPlayer({ outputs }: OutputPlayerProps) {
  if (!outputs) {
    return (
      <div className="rounded-xl bg-card/30 border border-border/30 border-dashed p-12 flex flex-col items-center justify-center gap-3 text-muted-foreground/30">
        <Disc3 className="h-10 w-10" />
        <p className="text-xs font-medium">Outputs will appear here</p>
      </div>
    )
  }

  const tracks = (["mix", "vocal", "instrumental"] as const).filter((k) => outputs[k])

  if (tracks.length === 0) {
    return (
      <div className="rounded-xl bg-card/30 border border-border/30 border-dashed p-12 flex flex-col items-center justify-center gap-3 text-muted-foreground/30">
        <Disc3 className="h-10 w-10" />
        <p className="text-xs font-medium">Outputs will appear here</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
        Outputs
      </h3>

      {tracks.map((key, i) => {
        const meta = TRACK_META[key]
        return (
          <div
            key={key}
            className={cn(
              "rounded-xl border p-4 space-y-3 animate-fade-in-up backdrop-blur-sm",
              meta.accent,
            )}
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Play className="h-3.5 w-3.5" />
                <span className="text-sm font-semibold">{meta.label}</span>
              </div>
              <a
                href={outputs[key]}
                download
                className="flex items-center gap-1.5 rounded-lg bg-secondary/60 border border-border/40 px-3 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
              >
                <Download className="h-3 w-3" />
                Download
              </a>
            </div>
            <audio
              controls
              className="w-full h-9"
              src={outputs[key]}
              preload="metadata"
            >
              <track kind="captions" />
            </audio>
          </div>
        )
      })}
    </div>
  )
}
