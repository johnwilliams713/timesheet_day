import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ScheduleTable } from '@/components/schedule-table'
import { TooltipProvider } from '@/components/ui/tooltip'
import { startOfDay } from '@/lib/time'
import { cn } from '@/lib/utils'

function AppointmentLegend({ className }: { className?: string }) {
  const items: { label: string; cssVar: string }[] = [
    { label: 'Service call', cssVar: '--appt-service' },
    { label: 'Estimate', cssVar: '--appt-estimate' },
    { label: 'Out of office', cssVar: '--appt-ooo' },
    { label: 'Other', cssVar: '--appt-other' },
  ]
  return (
    <div
      className={cn(
        'flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-[var(--color-muted)]',
        className,
      )}
    >
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full shadow-sm ring-1 ring-black/10"
            style={{ background: `var(${i.cssVar})` }}
            aria-hidden
          />
          <span className="font-medium text-[var(--color-ink)]/90">{i.label}</span>
        </span>
      ))}
    </div>
  )
}

export default function App() {
  const [selected, setSelected] = useState(() => startOfDay(new Date()))
  const [optimizeView, setOptimizeView] = useState(true)

  const title = useMemo(() => {
    return selected.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }, [selected])

  return (
    <TooltipProvider>
      <div className="relative min-h-svh w-full overflow-x-clip bg-[var(--color-surface)] font-sans text-[var(--color-ink)]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          aria-hidden
          style={{
            background:
              'radial-gradient(1200px 600px at 20% -10%, rgba(63,122,92,0.14), transparent 60%), radial-gradient(900px 500px at 90% 0%, rgba(14,165,233,0.10), transparent 55%)',
          }}
        />
        <div className="relative mx-auto w-full max-w-[1920px] px-5 py-10 sm:px-8">
          <header className="mb-10">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)]/80 bg-[color-mix(in_srgb,var(--color-surface-elevated)_90%,transparent)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)] shadow-sm backdrop-blur-sm">
                Crew time
              </div>
              <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                {title}
              </h1>
            <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-[var(--color-muted)] sm:text-[15px]">
              Top: appointments (service / estimate / OOO / other). Gaps show
              drive time. Clock in/out per visit — geo pins match schedule;
              manual can drift. Map tooltips use Mapbox when{' '}
              <code className="font-mono text-[12px]">VITE_MAPBOX_ACCESS_TOKEN</code>{' '}
              is set. Full day (midnight → midnight); scroll horizontally to scrub.
            </p>
            <AppointmentLegend className="mt-5" />
          </motion.div>
          </header>

          <main className="mt-6">
            <ScheduleTable
              day={selected}
              optimizeView={optimizeView}
              onSelectDay={setSelected}
              onToggleOptimizeView={() => setOptimizeView((v) => !v)}
            />
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
