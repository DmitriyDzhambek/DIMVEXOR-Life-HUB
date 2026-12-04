import { useEffect, useRef } from 'react'

function useScrollReveal() {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined

    if (!('IntersectionObserver' in window)) {
      element.classList.add('is-visible')
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.classList.add('is-visible')
      observer.unobserve(element)
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return ref
}

export default useScrollReveal
