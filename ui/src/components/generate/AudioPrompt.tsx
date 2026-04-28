import { useCallback, useRef, useState } from "react"
import { Upload, X, FileAudio } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GenerateMode } from "@/lib/types"

interface AudioPromptProps {
  mode: GenerateMode
  onAudioChange?: (file: File | null) => void
  onVocalChange?: (file: File | null) => void
  onInstrumentalChange?: (file: File | null) => void
  onTimeRangeChange?: (start: number, end: number) => void
}

interface DropzoneProps {
  label: string
  file: File | null
  onFileChange: (file: File | null) => void
}

function Dropzone({ label, file, onFileChange }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) onFileChange(f)
  }, [onFileChange])

  return (
    <div className="space-y-2">
      <label className="text-[11px] font-medium text-muted-foreground">{label}</label>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 cursor-pointer transition-all",
          dragging
            ? "border-primary/60 bg-primary/5"
            : "border-border/30 hover:border-border/60 hover:bg-card/30"
        )}
      >
        <Upload className="h-4 w-4 text-muted-foreground/50" />
        <span className="text-[11px] text-muted-foreground/60">Drop audio or click to browse</span>
        <input ref={inputRef} type="file" accept="audio/*" className="hidden"
          onChange={(e) => { onFileChange(e.target.files?.[0] ?? null); e.target.value = "" }} />
      </div>

      {file && (
        <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/15 px-3 py-2 text-xs">
          <FileAudio className="h-3.5 w-3.5 text-primary/60 shrink-0" />
          <span className="truncate flex-1 text-foreground/80 font-mono text-[11px]">{file.name}</span>
          <button type="button" onClick={(e) => { e.stopPropagation(); onFileChange(null) }}
            className="text-muted-foreground hover:text-destructive transition-colors">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

const inputCn = "w-full rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20 transition-all"

export default function AudioPrompt({ mode, onAudioChange, onVocalChange, onInstrumentalChange, onTimeRangeChange }: AudioPromptProps) {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [vocalFile, setVocalFile] = useState<File | null>(null)
  const [instrumentalFile, setInstrumentalFile] = useState<File | null>(null)
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(30)

  if (mode === "cot") return null

  const handleAudio = (f: File | null) => { setAudioFile(f); onAudioChange?.(f) }
  const handleVocal = (f: File | null) => { setVocalFile(f); onVocalChange?.(f) }
  const handleInstrumental = (f: File | null) => { setInstrumentalFile(f); onInstrumentalChange?.(f) }
  const handleStart = (v: number) => { setStartTime(v); onTimeRangeChange?.(v, endTime) }
  const handleEnd = (v: number) => { setEndTime(v); onTimeRangeChange?.(startTime, v) }

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">Audio Prompt</h3>

      {mode === "single_icl" && <Dropzone label="Audio Prompt" file={audioFile} onFileChange={handleAudio} />}

      {mode === "dual_icl" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Dropzone label="Vocal Track" file={vocalFile} onFileChange={handleVocal} />
          <Dropzone label="Instrumental Track" file={instrumentalFile} onFileChange={handleInstrumental} />
        </div>
      )}

      <div className="flex items-end gap-3">
        <div className="flex-1 space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">Start (s)</label>
          <input type="number" min={0} value={startTime} onChange={(e) => handleStart(Number(e.target.value))} className={inputCn} />
        </div>
        <div className="flex-1 space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">End (s)</label>
          <input type="number" min={0} value={endTime} onChange={(e) => handleEnd(Number(e.target.value))} className={inputCn} />
        </div>
      </div>
    </div>
  )
}
