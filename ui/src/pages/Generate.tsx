import { useCallback, useEffect, useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GenerateMode, GpuInfo } from "@/lib/types"
import GenreBuilder from "@/components/generate/GenreBuilder"
import LyricsEditor from "@/components/generate/LyricsEditor"
import AudioPrompt from "@/components/generate/AudioPrompt"
import ModelSelector from "@/components/generate/ModelSelector"
import ParamPanel from "@/components/generate/ParamPanel"
import OutputPlayer from "@/components/generate/OutputPlayer"
import ProgressStream from "@/components/generate/ProgressStream"

const MODE_OPTIONS: { value: GenerateMode; label: string; desc: string }[] = [
  { value: "cot", label: "Chain-of-Thought", desc: "Text-only prompts" },
  { value: "single_icl", label: "Single-Track ICL", desc: "One reference audio" },
  { value: "dual_icl", label: "Dual-Track ICL", desc: "Vocal + instrumental ref" },
]

const MODE_TO_API: Record<GenerateMode, string> = {
  cot: "CoT",
  single_icl: "SingleICL",
  dual_icl: "DualICL",
}

export default function Generate() {
  const [mode, setMode] = useState<GenerateMode>("cot")
  const [genreTags, setGenreTags] = useState("")
  const [lyrics, setLyrics] = useState("")
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [vocalFile, setVocalFile] = useState<File | null>(null)
  const [instrumentalFile, setInstrumentalFile] = useState<File | null>(null)
  const [promptStart, setPromptStart] = useState(0)
  const [promptEnd, setPromptEnd] = useState(30)
  const [stage1Model, setStage1Model] = useState("m-a-p/YuE-s1-7B-anneal-en-cot")
  const [stage2Model, setStage2Model] = useState("m-a-p/YuE-s2-1B-general")
  const [maxNewTokens, setMaxNewTokens] = useState(3000)
  const [repetitionPenalty, setRepetitionPenalty] = useState(1.1)
  const [runNSegments, setRunNSegments] = useState(2)
  const [stage2BatchSize, setStage2BatchSize] = useState(4)
  const [seed, setSeed] = useState(0)
  const [cudaIdx, setCudaIdx] = useState(0)
  const [keepIntermediate, setKeepIntermediate] = useState(false)
  const [rescale, setRescale] = useState(true)
  const [gpuOptions, setGpuOptions] = useState<GpuInfo[]>([])
  const [running, setRunning] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [progressMessages, setProgressMessages] = useState<
    { type?: string; message: string; timestamp?: string }[]
  >([])
  const [outputs, setOutputs] = useState<{
    vocal?: string
    instrumental?: string
    mix?: string
  } | null>(null)

  useEffect(() => {
    fetch("/api/system/info")
      .then((r) => r.json())
      .then((info) => { if (info.gpus) setGpuOptions(info.gpus) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!jobId) return
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:"
    const ws = new WebSocket(`${proto}//${window.location.host}/api/ws/jobs/${jobId}`)
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.status === "completed") { setRunning(false); if (msg.outputs) setOutputs(msg.outputs) }
        if (msg.status === "failed") setRunning(false)
        setProgressMessages((prev) => [...prev, {
          type: msg.stage ?? msg.status ?? "info",
          message: msg.log ?? msg.error ?? `${msg.stage}: ${msg.progress?.toFixed(1) ?? 0}%`,
          timestamp: new Date().toISOString(),
        }])
      } catch {
        setProgressMessages((prev) => [...prev, { message: event.data, timestamp: new Date().toISOString() }])
      }
    }
    ws.onerror = () => setProgressMessages((prev) => [...prev, { type: "error", message: "WebSocket connection error", timestamp: new Date().toISOString() }])
    ws.onclose = () => setRunning(false)
    return () => ws.close()
  }, [jobId])

  const handleGenerate = useCallback(async () => {
    setRunning(true); setOutputs(null); setProgressMessages([])
    const body: Record<string, unknown> = {
      mode: MODE_TO_API[mode], genre_tags: genreTags, lyrics, stage1_model: stage1Model, stage2_model: stage2Model,
      max_new_tokens: maxNewTokens, repetition_penalty: repetitionPenalty, run_n_segments: runNSegments,
      stage2_batch_size: stage2BatchSize, seed, cuda_idx: cudaIdx, keep_intermediate: keepIntermediate,
      rescale, prompt_start_time: promptStart, prompt_end_time: promptEnd,
    }
    const formData = new FormData()
    formData.append("config", JSON.stringify(body))
    if (audioFile) formData.append("audio_prompt", audioFile)
    if (vocalFile) formData.append("vocal_track", vocalFile)
    if (instrumentalFile) formData.append("instrumental_track", instrumentalFile)
    try {
      const res = await fetch("/api/generate", { method: "POST", body: formData })
      if (!res.ok) {
        setProgressMessages([{ type: "error", message: `Server error: ${await res.text()}`, timestamp: new Date().toISOString() }])
        setRunning(false); return
      }
      const data = await res.json()
      setJobId(data.job_id)
      setProgressMessages([{ type: "status", message: `Job ${data.job_id} started`, timestamp: new Date().toISOString() }])
    } catch (err) {
      setProgressMessages([{ type: "error", message: `Request failed: ${err}`, timestamp: new Date().toISOString() }])
      setRunning(false)
    }
  }, [mode, genreTags, lyrics, stage1Model, stage2Model, maxNewTokens, repetitionPenalty, runNSegments, stage2BatchSize, seed, cudaIdx, keepIntermediate, rescale, promptStart, promptEnd, audioFile, vocalFile, instrumentalFile])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px_1fr] gap-6 animate-fade-in-up">
      {/* ─── LEFT: Prompt Composer ─── */}
      <div className="lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto space-y-5 pr-1">
        <div className="space-y-3">
          <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
            Generation Mode
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMode(opt.value)}
                className={cn(
                  "relative rounded-xl px-3 py-3 text-left transition-all duration-200 border",
                  mode === opt.value
                    ? "bg-primary/10 border-primary/30 shadow-[0_0_20px_oklch(0.78_0.16_70/0.08)]"
                    : "bg-card/50 border-border/50 hover:bg-card hover:border-border"
                )}
              >
                <span className={cn(
                  "block text-xs font-semibold mb-0.5",
                  mode === opt.value ? "text-primary" : "text-foreground/80"
                )}>
                  {opt.label}
                </span>
                <span className="block text-[10px] text-muted-foreground">{opt.desc}</span>
                {mode === opt.value && (
                  <div className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_6px_oklch(0.78_0.16_70/0.5)]" />
                )}
              </button>
            ))}
          </div>
        </div>

        <GenreBuilder value={genreTags} onChange={setGenreTags} />
        <LyricsEditor value={lyrics} onChange={setLyrics} />
        <AudioPrompt
          mode={mode}
          onAudioChange={setAudioFile}
          onVocalChange={setVocalFile}
          onInstrumentalChange={setInstrumentalFile}
          onTimeRangeChange={(s, e) => { setPromptStart(s); setPromptEnd(e) }}
        />
      </div>

      {/* ─── CENTER: Parameters ─── */}
      <div className="lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto space-y-5 pr-1">
        <ModelSelector
          stage1Model={stage1Model} stage2Model={stage2Model}
          onStage1Change={setStage1Model} onStage2Change={setStage2Model}
        />
        <ParamPanel
          maxNewTokens={maxNewTokens} onMaxNewTokensChange={setMaxNewTokens}
          repetitionPenalty={repetitionPenalty} onRepetitionPenaltyChange={setRepetitionPenalty}
          runNSegments={runNSegments} onRunNSegmentsChange={setRunNSegments}
          stage2BatchSize={stage2BatchSize} onStage2BatchSizeChange={setStage2BatchSize}
          seed={seed} onSeedChange={setSeed}
          cudaIdx={cudaIdx} onCudaIdxChange={setCudaIdx}
          gpuOptions={gpuOptions.map((g) => ({ index: g.index, name: g.name }))}
          keepIntermediate={keepIntermediate} onKeepIntermediateChange={setKeepIntermediate}
          rescale={rescale} onRescaleChange={setRescale}
        />
        <button
          type="button"
          disabled={running}
          onClick={handleGenerate}
          className={cn(
            "group w-full rounded-xl py-3.5 text-sm font-semibold transition-all duration-300",
            "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600",
            "text-amber-950 shadow-lg shadow-primary/20",
            "hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.01]",
            "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100",
            "flex items-center justify-center gap-2.5",
            running && "animate-pulse-glow"
          )}
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 transition-transform group-hover:rotate-12" />
              Generate Music
            </>
          )}
        </button>
      </div>

      {/* ─── RIGHT: Output ─── */}
      <div className="lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto space-y-5 pr-1">
        <ProgressStream jobId={jobId} messages={progressMessages} />
        <OutputPlayer outputs={outputs} />
      </div>
    </div>
  )
}
