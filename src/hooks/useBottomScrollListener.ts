import { useEffect, useRef, useCallback } from 'react'

interface ScrollListenerOptions {
  /** Offset in pixels from bottom to trigger */
  offset?: number
  /** Debounce delay in ms */
  debounce?: number
  disabled?: boolean
}

/**
 * Hook to detect when user scrolls to the bottom of a container
 * Replacement for react-bottom-scroll-listener package
 */
export function useBottomScrollListener<T extends HTMLElement>(
  onBottom: () => void,
  options: ScrollListenerOptions = {}
) {
  const { offset = 0, debounce = 200, disabled = false } = options

  const containerRef = useRef<T>(null)
  const onBottomRef = useRef(onBottom)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep callback ref up to date
  useEffect(() => {
    onBottomRef.current = onBottom
  }, [onBottom])

  const handleScroll = useCallback(() => {
    if (disabled || !containerRef.current) {
      return
    }

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Debounce the scroll event
    timeoutRef.current = setTimeout(() => {
      const container = containerRef.current
      if (!container) return

      const { scrollTop, scrollHeight, clientHeight } = container
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight

      // Check if we've reached the bottom (with offset)
      if (distanceFromBottom <= offset) {
        onBottomRef.current?.()
      }
    }, debounce)
  }, [disabled, offset, debounce])

  useEffect(() => {
    const container = containerRef.current
    if (!container || disabled) {
      return
    }

    container.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      container.removeEventListener('scroll', handleScroll)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [handleScroll, disabled])

  return containerRef
}
