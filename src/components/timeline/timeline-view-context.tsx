import { createContext, useContext, type ReactNode } from 'react'
import { FULL_DAY_WINDOW, type TimelineWindow } from '@/lib/time'

export type TimelineViewContextValue = {
  window: TimelineWindow
  optimized: boolean
}

const TimelineViewContext = createContext<TimelineViewContextValue>({
  window: FULL_DAY_WINDOW,
  optimized: false,
})

export function TimelineViewProvider({
  window,
  optimized,
  children,
}: {
  window: TimelineWindow
  optimized: boolean
  children: ReactNode
}) {
  return (
    <TimelineViewContext.Provider value={{ window, optimized }}>
      {children}
    </TimelineViewContext.Provider>
  )
}

export function useTimelineView(): TimelineViewContextValue {
  return useContext(TimelineViewContext)
}
