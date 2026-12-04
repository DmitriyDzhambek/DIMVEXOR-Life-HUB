import useTypewriter from '../hooks/useTypewriter.js'
import './HeroSection.css'

const HERO_LINES = [
  'Создаём мир, который становится реальностью.',
  'Технологии встречаются с природой.',
  'Добро пожаловать в DIMVEXOR LIFE.',
]

function HeroSection() {
  const text = useTypewriter(HERO_LINES)

  return (
    <section className="hero-section" aria-labelledby="hero-section-title">
      <h1 id="hero-section-title" className="hero-section__title" aria-label={HERO_LINES[0]}>
        <span aria-hidden="true">
          {text}
          <span className="hero-section__cursor">|</span>
        </span>
      </h1>
    </section>
  )
}

export default HeroSection
