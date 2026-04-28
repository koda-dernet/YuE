import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

interface PitchChartProps {
  data: { frame: number; frequency: number }[]
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

function freqToNote(hz: number): string {
  if (hz <= 0) return '—'
  const semitone = 12 * Math.log2(hz / 440) + 69
  const noteIndex = Math.round(semitone) % 12
  const octave = Math.floor(Math.round(semitone) / 12) - 1
  return `${NOTE_NAMES[(noteIndex + 12) % 12]}${octave}`
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: number
}) {
  if (!active || !payload?.length) return null
  const freq = payload[0].value
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="text-muted-foreground">Frame {label}</p>
      <p className="font-medium text-foreground">
        {freq.toFixed(1)} Hz
      </p>
      <p className="text-primary">{freqToNote(freq)}</p>
    </div>
  )
}

export function PitchChart({ data }: PitchChartProps) {
  return (
    <div className="h-80 w-full rounded-lg border border-border bg-[oklch(0.12_0_0)] p-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pitchGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="oklch(0.65 0.25 270)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="oklch(0.65 0.25 270)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="oklch(0.25 0 0)"
            vertical={false}
          />
          <XAxis
            dataKey="frame"
            stroke="oklch(0.45 0 0)"
            tick={{ fill: 'oklch(0.55 0 0)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            label={{
              value: 'Frame',
              position: 'insideBottomRight',
              offset: -4,
              fill: 'oklch(0.55 0 0)',
              fontSize: 11,
            }}
          />
          <YAxis
            stroke="oklch(0.45 0 0)"
            tick={{ fill: 'oklch(0.55 0 0)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            label={{
              value: 'Hz',
              position: 'insideTopLeft',
              offset: -4,
              fill: 'oklch(0.55 0 0)',
              fontSize: 11,
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="frequency"
            stroke="oklch(0.65 0.25 270)"
            strokeWidth={1.5}
            fill="url(#pitchGradient)"
            dot={false}
            activeDot={{ r: 3, fill: 'oklch(0.65 0.25 270)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
