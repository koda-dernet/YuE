import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TagChipProps {
  label: string
  onDismiss?: () => void
  className?: string
}

export default function TagChip({ label, onDismiss, className }: TagChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground',
        className,
      )}
    >
      {label}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-muted-foreground/20"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  )
}
