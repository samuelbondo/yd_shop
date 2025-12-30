import { useRef, useEffect } from 'react'

export function useBufferedUpdates<T>(
  apply: (items: T[]) => void,
  delay = 300
) {
  const buffer = useRef<T[]>([])
  const timeout = useRef<NodeJS.Timeout | null>(null)

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeout.current) {
        clearTimeout(timeout.current)
      }
    }
  }, [])

  return (item: T) => {
    buffer.current.push(item)

    if (!timeout.current) {
      timeout.current = setTimeout(() => {
        apply(buffer.current)
        buffer.current = []
        timeout.current = null
      }, delay)
    }
  }
}