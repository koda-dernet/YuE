import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronDown, ChevronUp, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TagsData } from "@/lib/types"

interface GenreBuilderProps {
  value: string
  onChange: (value: string) => void
}

type TagCategory = "genre" | "instrument" | "mood" | "gender" | "timbre"

const SECTION_KEYS: TagCategory[] = ["genre", "instrument", "mood", "gender", "timbre"]

const SECTION_META: Record<TagCategory, { label: string; color: string }> = {
  genre:      { label: "Genre",      color: "bg-amber-500/15 text-amber-400 border-amber-500/20 hover:bg-amber-500/25" },
  instrument: { label: "Instrument", color: "bg-sky-500/15 text-sky-400 border-sky-500/20 hover:bg-sky-500/25" },
  mood:       { label: "Mood",       color: "bg-violet-500/15 text-violet-400 border-violet-500/20 hover:bg-violet-500/25" },
  gender:     { label: "Gender",     color: "bg-rose-500/15 text-rose-400 border-rose-500/20 hover:bg-rose-500/25" },
  timbre:     { label: "Timbre",     color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/25" },
}

export default function GenreBuilder({ value, onChange }: GenreBuilderProps) {
  const [tags, setTags] = useState<TagsData | null>(null)
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(["genre"]))
  const [searches, setSearches] = useState<Record<string, string>>({})

  const selected = useMemo(() => new Set(value.split(/\s+/).filter(Boolean)), [value])

  useEffect(() => {
    fetch("/api/system/tags").then((r) => r.json()).then((data: TagsData) => setTags(data)).catch(() => {})
  }, [])

  const toggle = useCallback((tag: string) => {
    const next = new Set(selected)
    if (next.has(tag)) next.delete(tag); else next.add(tag)
    onChange(Array.from(next).join(" "))
  }, [selected, onChange])

  const toggleSection = (key: string) => {
    setOpenSections((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next })
  }

  const setSearch = (key: string, val: string) => setSearches((prev) => ({ ...prev, [key]: val }))

  const selectedCount = selected.size

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.15em]">
          Genre Tags
        </h3>
        {selectedCount > 0 && (
          <span className="text-[10px] font-mono text-primary/70 tabular-nums">
            {selectedCount} selected
          </span>
        )}
      </div>

      {!tags ? (
        <div className="rounded-xl bg-card/50 border border-border/50 p-8 text-center">
          <div className="h-4 w-4 mx-auto mb-2 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <p className="text-xs text-muted-foreground">Loading tags…</p>
        </div>
      ) : (
        SECTION_KEYS.map((key) => {
          const open = openSections.has(key)
          const search = (searches[key] ?? "").toLowerCase()
          const items = tags[key] ?? []
          const filtered = search ? items.filter((t) => t.toLowerCase().includes(search)) : items
          const meta = SECTION_META[key]
          const sectionSelected = items.filter((t) => selected.has(t)).length

          return (
            <div key={key} className="rounded-xl bg-card/40 border border-border/40 overflow-hidden transition-colors hover:border-border/60">
              <button
                type="button"
                onClick={() => toggleSection(key)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-card-foreground hover:bg-secondary/30 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span>{meta.label}</span>
                  {sectionSelected > 0 && (
                    <span className="rounded-full bg-primary/15 text-primary text-[10px] font-mono px-1.5 py-0.5 tabular-nums">
                      {sectionSelected}
                    </span>
                  )}
                </div>
                {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
              </button>

              {open && (
                <div className="px-4 pb-4 pt-1 space-y-3">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder={`Search ${meta.label.toLowerCase()}…`}
                      value={searches[key] ?? ""}
                      onChange={(e) => setSearch(key, e.target.value)}
                      className="w-full rounded-lg bg-background/60 border border-border/50 pl-8 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/30 transition-all"
                    />
                    {searches[key] && (
                      <button onClick={() => setSearch(key, "")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                    {filtered.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggle(tag)}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all duration-150 border",
                          selected.has(tag)
                            ? cn(meta.color, "shadow-sm")
                            : "bg-secondary/40 text-muted-foreground border-transparent hover:bg-secondary/70 hover:text-foreground"
                        )}
                      >
                        {tag}
                      </button>
                    ))}
                    {filtered.length === 0 && (
                      <p className="text-xs text-muted-foreground/60 py-2 italic">No matching tags</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })
      )}

      {selectedCount > 0 && (
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Assembled Prompt
          </label>
          <div className="rounded-lg bg-background/60 border border-border/40 px-3 py-2 text-xs text-foreground/80 font-mono leading-relaxed break-words">
            {value}
          </div>
        </div>
      )}
    </div>
  )
}
