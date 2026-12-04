import { useEffect, useState } from 'react'

function useTypewriter(words, typingSpeed = 85, deletingSpeed = 45, pauseDuration = 2000) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [displayedText, setDisplayedText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!words.length) {
      setDisplayedText('')
      return undefined
    }

    const currentWord = words[currentIndex] ?? ''
    let timeout

    if (!isDeleting && displayedText === currentWord) {
      timeout = setTimeout(() => setIsDeleting(true), pauseDuration)
    } else if (isDeleting && displayedText.length === 0) {
      timeout = setTimeout(() => {
        setIsDeleting(false)
        setCurrentIndex((index) => (index + 1) % words.length)
      }, deletingSpeed)
    } else {
      timeout = setTimeout(() => {
        setDisplayedText((text) => (
          isDeleting ? text.slice(0, -1) : currentWord.slice(0, text.length + 1)
        ))
      }, isDeleting ? deletingSpeed : typingSpeed)
    }

    return () => clearTimeout(timeout)
  }, [words, currentIndex, displayedText, isDeleting, typingSpeed, deletingSpeed, pauseDuration])

  return displayedText
}

export default useTypewriter
