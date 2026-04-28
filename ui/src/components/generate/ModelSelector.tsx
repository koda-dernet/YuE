import { useState } from "react"
import { Boxes } from "lucide-react"

interface ModelSelectorProps {
  stage1Model: string
  stage2Model: string
  onStage1Change: (value: string) => void
  onStage2Change: (value: string) => void
}

const STAGE1_OPTIONS = [
  { value: "m-a-p/YuE-s1-7B-anneal-en-cot", label: "English CoT" },
  { value: "m-a-p/YuE-s1-7B-anneal-en-icl", label: "English ICL" },
  { value: "m-a-p/YuE-s1-7B-anneal-zh-cot", label: "Chinese CoT" },
  { value: "m-a-p/YuE-s1-7B-anneal-zh-icl", label: "Chinese ICL" },
  { value: "m-a-p/YuE-s1-7B-anneal-jp-kr-cot", label: "JP/KR CoT" },
  { value: "m-a-p/YuE-s1-7B-anneal-jp-kr-icl", label: "JP/KR ICL" },
]

const STAGE2_OPTIONS = [
  { value: "m-a-p/YuE-s2-1B-general", label: "General (1B)" },
]

const CUSTOM_VALUE = "__custom__"

const selectCn = "w-full rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20 appearance-none transition-all"
const inputCn = "w-full rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20 mt-2 transition-all font-mono text-xs"

export default function ModelSelector({ stage1Model, stage2Model, onStage1Change, onStage2Change }: ModelSelectorProps) {
  const [s1Custom, setS1Custom] = useState(false)
  const [s2Custom, setS2Custom] = useState(false)
  const isS1Preset = STAGE1_OPTIONS.some((o) => o.value === stage1Model)
  const isS2Preset = STAGE2_OPTIONS.some((o) => o.value === stage2Model)

  const handleS1Select = (v: string) => { if (v === CUSTOM_VALUE) { setS1Custom(true); onStage1Change("") } else { setS1Custom(false); onStage1Change(v) } }
  const handleS2Select = (v: string) => { if (v === CUSTOM_VALUE) { setS2Custom(true); onStage2Change("") } else { setS2Custom(false); onStage2Change(v) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Boxes className="h-3.5 w-3.5 text-muted-foreground" />
        <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">Models</h3>
      </div>

      <div className="rounded-xl bg-card/30 border border-border/30 p-4 space-y-4">
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">Stage 1 — Semantic</label>
          <select
            value={s1Custom ? CUSTOM_VALUE : isS1Preset ? stage1Model : CUSTOM_VALUE}
            onChange={(e) => handleS1Select(e.target.value)}
            className={selectCn}
          >
            {STAGE1_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            <option value={CUSTOM_VALUE}>Custom…</option>
          </select>
          {s1Custom && (
            <input type="text" placeholder="org/model-name" value={stage1Model}
              onChange={(e) => onStage1Change(e.target.value)} className={inputCn} />
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">Stage 2 — Acoustic</label>
          <select
            value={s2Custom ? CUSTOM_VALUE : isS2Preset ? stage2Model : CUSTOM_VALUE}
            onChange={(e) => handleS2Select(e.target.value)}
            className={selectCn}
          >
            {STAGE2_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            <option value={CUSTOM_VALUE}>Custom…</option>
          </select>
          {s2Custom && (
            <input type="text" placeholder="org/model-name" value={stage2Model}
              onChange={(e) => onStage2Change(e.target.value)} className={inputCn} />
          )}
        </div>
      </div>
    </div>
  )
}
