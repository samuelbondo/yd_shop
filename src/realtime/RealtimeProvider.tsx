import { createContext, useContext } from 'react'

type RealtimeContextValue = {
  enabled: boolean
}

const RealtimeContext = createContext<RealtimeContextValue>({
  enabled: true
})

export function RealtimeProvider({
  enabled = true,
  children
}: {
  enabled?: boolean
  children: React.ReactNode
}) {
  return (
    <RealtimeContext.Provider value={{ enabled }}>
      {children}
    </RealtimeContext.Provider>
  )
}

export function useRealtimeEnabled() {
  return useContext(RealtimeContext).enabled
}