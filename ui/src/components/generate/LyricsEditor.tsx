import { useCallback, useMemo, useRef } from "react"
import { AlertTriangle, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

interface LyricsEditorProps {
  value: string
  onChange: (value: string) => void
}

const SECTION_LABELS = ["verse", "chorus", "bridge", "outro", "intro"]
const MAX_SECTION_WORDS = 60

export default function LyricsEditor({ value, onChange }: LyricsEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const insertLabel = useCallback((label: string) => {
    const ta = textareaRef.current
    const tag = `[${label}]`
    if (!ta) { onChange(value + (value ? "\n\n" : "") + tag + "\n"); return }
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const before = value.slice(0, start)
    const after = value.slice(end)
    const insert = tag + "\n"
    onChange(before + insert + after)
    requestAnimationFrame(() => { ta.focus(); const pos = start + insert.length; ta.setSelectionRange(pos, pos) })
  }, [value, onChange])

  const analysis = useMemo(() => {
    const parts = value.split(/\[(\w+)\]/g)
    const sections: { name: string; wordCount: number; index: number }[] = []
    let idx = 0
    for (let i = 1; i < parts.length; i += 2) {
      idx++
      const body = parts[i + 1] ?? ""
      const words = body.trim().split(/\s+/).filter(Boolean).length
      sections.push({ name: parts[i], wordCount: words, index: idx })
    }
    return sections
  }, [value])

  const sectionCount = analysis.length
  const warnings = analysis.filter((s) => s.wordCount > MAX_SECTION_WORDS)

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
        Lyrics
      </h3>

      <div className="flex flex-wrap gap-1.5">
        {SECTION_LABELS.map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => insertLabel(label)}
            className="group flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium bg-card/60 border border-border/40 text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all duration-150"
          >
            <Plus className="h-3 w-3 opacity-40 group-hover:opacity-100 transition-opacity" />
            {label}
          </button>
        ))}
      </div>

      <div className="relative group">
        <textarea
          ref={textareaRef}
          rows={14}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={"[verse]\nYour lyrics here…\n\n[chorus]\nChorus lyrics…"}
          className={cn(
            "w-full rounded-xl bg-card/40 border border-border/40 px-4 py-3 text-sm text-foreground",
            "placeholder:text-muted-foreground/40 resize-y",
            "focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20",
            "font-mono leading-relaxed transition-all",
            "group-hover:border-border/60"
          )}
        />
        <div className="absolute bottom-3 right-3 flex items-center gap-2 text-[10px] text-muted-foreground/50 font-mono tabular-nums pointer-events-none">
          {sectionCount > 0 && <span>{sectionCount} section{sectionCount !== 1 ? "s" : ""}</span>}
        </div>
      </div>

      {warnings.map((w) => (
        <div
          key={w.index}
          className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-xs bg-amber-500/8 text-amber-400/90 border border-amber-500/15"
        >
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>
            Section {w.index} <span className="font-mono">[{w.name}]</span> has {w.wordCount} words — may be too long for a single segment
          </span>
        </div>
      ))}
    </div>
  )
}
