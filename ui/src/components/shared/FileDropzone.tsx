import { useCallback, useState, type DragEvent } from 'react'
import { Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FileDropzoneProps {
  accept?: string
  label?: string
  onFile: (file: File) => void
  className?: string
}

export default function FileDropzone({
  accept,
  label = 'Drop a file here or click to browse',
  onFile,
  className,
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }, [onFile])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFile(file)
  }, [onFile])

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 transition-all',
        isDragging ? 'border-primary/50 bg-primary/5' : 'border-border/30 hover:border-border/60 hover:bg-card/20',
        className,
      )}
    >
      <Upload className="h-5 w-5 text-muted-foreground/40" />
      <span className="text-[11px] text-muted-foreground/60">{label}</span>
      <input type="file" accept={accept} onChange={handleChange} className="hidden" />
    </label>
  )
}
