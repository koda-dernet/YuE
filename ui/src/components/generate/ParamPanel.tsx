import { Shuffle, Cpu } from "lucide-react"
import { cn } from "@/lib/utils"

interface ParamPanelProps {
  maxNewTokens: number
  onMaxNewTokensChange: (v: number) => void
  repetitionPenalty: number
  onRepetitionPenaltyChange: (v: number) => void
  runNSegments: number
  onRunNSegmentsChange: (v: number) => void
  stage2BatchSize: number
  onStage2BatchSizeChange: (v: number) => void
  seed: number
  onSeedChange: (v: number) => void
  cudaIdx: number
  onCudaIdxChange: (v: number) => void
  gpuOptions: { index: number; name: string }[]
  keepIntermediate: boolean
  onKeepIntermediateChange: (v: boolean) => void
  rescale: boolean
  onRescaleChange: (v: boolean) => void
}

function SliderField({ label, value, min, max, step, onChange }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-medium text-muted-foreground">{label}</label>
        <span className="text-[11px] font-mono text-foreground/80 tabular-nums bg-secondary/60 rounded px-1.5 py-0.5">{value}</span>
      </div>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 h-full flex items-center pointer-events-none" style={{ width: `${pct}%` }}>
          <div className="h-[6px] w-full rounded-l-full bg-gradient-to-r from-primary/50 to-primary/80" />
        </div>
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="relative z-10 w-full"
        />
      </div>
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group">
      <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground/80 transition-colors">{label}</span>
      <button
        type="button" role="switch" aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-all duration-200",
          checked ? "bg-primary/80 border-primary/30" : "bg-secondary border-border/40"
        )}
      >
        <span className={cn(
          "pointer-events-none block h-3.5 w-3.5 rounded-full shadow-sm transition-all duration-200 mt-[2px]",
          checked ? "translate-x-[17px] bg-primary-foreground" : "translate-x-[2px] bg-muted-foreground/60"
        )} />
      </button>
    </label>
  )
}

const inputCn = "w-full rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20 transition-all"

export default function ParamPanel({
  maxNewTokens, onMaxNewTokensChange,
  repetitionPenalty, onRepetitionPenaltyChange,
  runNSegments, onRunNSegmentsChange,
  stage2BatchSize, onStage2BatchSizeChange,
  seed, onSeedChange,
  cudaIdx, onCudaIdxChange,
  gpuOptions,
  keepIntermediate, onKeepIntermediateChange,
  rescale, onRescaleChange,
}: ParamPanelProps) {
  const randomSeed = () => onSeedChange(Math.floor(Math.random() * 2147483647))

  return (
    <div className="space-y-4">
      <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
        Parameters
      </h3>

      <div className="rounded-xl bg-card/30 border border-border/30 p-4 space-y-5">
        <SliderField label="Max New Tokens" value={maxNewTokens} min={500} max={6000} step={100} onChange={onMaxNewTokensChange} />
        <SliderField label="Repetition Penalty" value={repetitionPenalty} min={1.0} max={2.0} step={0.05} onChange={onRepetitionPenaltyChange} />

        <div className="h-px bg-gradient-to-r from-transparent via-border/50 to-transparent" />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-muted-foreground">Segments</label>
            <input type="number" min={1} max={20} value={runNSegments}
              onChange={(e) => onRunNSegmentsChange(Number(e.target.value))} className={inputCn} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-muted-foreground">S2 Batch</label>
            <select value={stage2BatchSize} onChange={(e) => onStage2BatchSizeChange(Number(e.target.value))}
              className={cn(inputCn, "appearance-none")}>
              {[1, 2, 4, 8, 16].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">Seed</label>
          <div className="flex gap-2">
            <input type="number" value={seed} onChange={(e) => onSeedChange(Number(e.target.value))} className={cn(inputCn, "flex-1")} />
            <button type="button" onClick={randomSeed}
              className="rounded-lg bg-secondary/60 border border-border/40 px-3 hover:bg-primary/10 hover:text-primary hover:border-primary/20 transition-all"
              title="Random seed">
              <Shuffle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Cpu className="h-3 w-3" /> GPU
          </label>
          <select value={cudaIdx} onChange={(e) => onCudaIdxChange(Number(e.target.value))}
            className={cn(inputCn, "appearance-none")}>
            {gpuOptions.length === 0 && <option value={0}>GPU 0 (default)</option>}
            {gpuOptions.map((gpu) => <option key={gpu.index} value={gpu.index}>GPU {gpu.index}: {gpu.name}</option>)}
          </select>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-border/50 to-transparent" />

        <div className="space-y-3">
          <Toggle label="Keep Intermediate Files" checked={keepIntermediate} onChange={onKeepIntermediateChange} />
          <Toggle label="Rescale Output" checked={rescale} onChange={onRescaleChange} />
        </div>
      </div>
    </div>
  )
}
