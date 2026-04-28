import { create } from 'zustand'
import type { GenerateMode } from '@/lib/types'

interface AppStore {
  mode: GenerateMode
  genreTags: string
  lyrics: string
  stage1Model: string
  stage2Model: string
  maxNewTokens: number
  repetitionPenalty: number
  runNSegments: number
  stage2BatchSize: number
  seed: number
  cudaIdx: number
  keepIntermediate: boolean
  rescale: boolean

  audioPromptFile: File | null
  vocalTrackFile: File | null
  instrumentalTrackFile: File | null
  promptStartTime: number
  promptEndTime: number

  setMode: (mode: GenerateMode) => void
  setGenreTags: (tags: string) => void
  setLyrics: (lyrics: string) => void
  setStage1Model: (model: string) => void
  setStage2Model: (model: string) => void
  setMaxNewTokens: (n: number) => void
  setRepetitionPenalty: (p: number) => void
  setRunNSegments: (n: number) => void
  setStage2BatchSize: (n: number) => void
  setSeed: (seed: number) => void
  setCudaIdx: (idx: number) => void
  setKeepIntermediate: (keep: boolean) => void
  setRescale: (rescale: boolean) => void
  setAudioPromptFile: (file: File | null) => void
  setVocalTrackFile: (file: File | null) => void
  setInstrumentalTrackFile: (file: File | null) => void
  setPromptStartTime: (t: number) => void
  setPromptEndTime: (t: number) => void
  reset: () => void
}

const defaults = {
  mode: 'cot' as GenerateMode,
  genreTags: '',
  lyrics: '',
  stage1Model: '',
  stage2Model: '',
  maxNewTokens: 3000,
  repetitionPenalty: 1.2,
  runNSegments: 2,
  stage2BatchSize: 4,
  seed: -1,
  cudaIdx: 0,
  keepIntermediate: false,
  rescale: true,
  audioPromptFile: null,
  vocalTrackFile: null,
  instrumentalTrackFile: null,
  promptStartTime: 0,
  promptEndTime: 30,
}

export const useAppStore = create<AppStore>()((set) => ({
  ...defaults,

  setMode: (mode) => set({ mode }),
  setGenreTags: (genreTags) => set({ genreTags }),
  setLyrics: (lyrics) => set({ lyrics }),
  setStage1Model: (stage1Model) => set({ stage1Model }),
  setStage2Model: (stage2Model) => set({ stage2Model }),
  setMaxNewTokens: (maxNewTokens) => set({ maxNewTokens }),
  setRepetitionPenalty: (repetitionPenalty) => set({ repetitionPenalty }),
  setRunNSegments: (runNSegments) => set({ runNSegments }),
  setStage2BatchSize: (stage2BatchSize) => set({ stage2BatchSize }),
  setSeed: (seed) => set({ seed }),
  setCudaIdx: (cudaIdx) => set({ cudaIdx }),
  setKeepIntermediate: (keepIntermediate) => set({ keepIntermediate }),
  setRescale: (rescale) => set({ rescale }),
  setAudioPromptFile: (audioPromptFile) => set({ audioPromptFile }),
  setVocalTrackFile: (vocalTrackFile) => set({ vocalTrackFile }),
  setInstrumentalTrackFile: (instrumentalTrackFile) =>
    set({ instrumentalTrackFile }),
  setPromptStartTime: (promptStartTime) => set({ promptStartTime }),
  setPromptEndTime: (promptEndTime) => set({ promptEndTime }),
  reset: () => set(defaults),
}))
