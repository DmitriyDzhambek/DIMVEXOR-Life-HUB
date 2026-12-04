import { useEffect, useState } from 'react'

/**
 * Отслеживает прокрутку страницы.
 * scrolled — пора ли включать компактный режим шапки,
 * progress — доля прочитанного от 0 до 1 для полосы прогресса.
 */
function useScrollProgress(threshold = 24) {
  const [state, setState] = useState({ scrolled: false, progress: 0 })

  useEffect(() => {
    let frame = 0

    function measure() {
      frame = 0
      const top = window.scrollY || document.documentElement.scrollTop
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      setState({
        scrolled: top > threshold,
        progress: scrollable > 8 ? Math.min(1, Math.max(0, top / scrollable)) : 0,
      })
    }

    function onScroll() {
      if (frame) return
      frame = window.requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [threshold])

  return state
}

export default useScrollProgress
