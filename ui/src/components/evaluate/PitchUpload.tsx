import { useState } from 'react'
import { Upload, FileAudio, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PitchUploadProps {
  onFileSelect: (file: File) => void
  file: File | null
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function PitchUpload({ onFileSelect, file }: PitchUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped && isAudioFile(dropped)) onFileSelect(dropped)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (selected) onFileSelect(selected)
  }

  function isAudioFile(f: File) {
    return f.name.endsWith('.wav') || f.name.endsWith('.mp3') || f.type.startsWith('audio/')
  }

  function handleRemove(e: React.MouseEvent) {
    e.stopPropagation()
    onFileSelect(null as unknown as File)
  }

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true) }}
      onDragLeave={() => setIsDragOver(false)}
      onClick={() => document.getElementById('pitch-upload')?.click()}
      className={cn(
        'group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 transition-all',
        isDragOver
          ? 'border-primary bg-primary/5'
          : file
            ? 'border-primary/30 bg-primary/5'
            : 'border-border hover:border-primary/50',
      )}
    >
      {file ? (
        <div className="flex items-center gap-3">
          <FileAudio className="h-8 w-8 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          <Upload className="h-10 w-10 text-muted-foreground transition-colors group-hover:text-primary" />
          <div className="text-center">
            <p className="text-sm font-medium text-foreground/80">
              Drop audio file here
            </p>
            <p className="text-xs text-muted-foreground">
              Accepts .wav and .mp3
            </p>
          </div>
        </>
      )}
      <input
        id="pitch-upload"
        type="file"
        accept=".wav,.mp3,audio/*"
        className="hidden"
        onChange={handleChange}
      />
    </div>
  )
}
