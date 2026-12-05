import '../styles/section.css'

/**
 * Единая шапка раздела.
 *
 * Все вкладки получают один и тот же ритм: тихая метка-надзаголовок,
 * один крупный заголовок, один вводный абзац ограниченной ширины.
 * Ничего не кричит — читателю сразу видно, куда он попал и что здесь есть.
 */
function PageHeader({ kicker, title, intro, actions, children }) {
  return (
    <header className="section-hero">
      <div className="section-hero__body">
        {kicker && <span className="section-hero__kicker">{kicker}</span>}
        {title && <h1 className="section-hero__title">{title}</h1>}
        {intro && <p className="section-hero__intro">{intro}</p>}
        {children}
      </div>
      {actions && <div className="section-hero__actions">{actions}</div>}
    </header>
  )
}

export default PageHeader
