const webApp = () =>
  typeof window !== 'undefined'
    ? window.Telegram?.WebApp
    : undefined

/** Проверка, что код запущен внутри Telegram Mini App. */
export function isTelegramMiniApp() {
  const wa = webApp()
  return Boolean(wa?.initData || wa?.platform)
}

/** Инициализация: ready, expand, safe-area, тема, делегат ссылок. */
export function initTelegramWebApp() {
  const wa = webApp()
  if (!wa) return

  wa.ready()
  wa.expand()

  // Safe-area insets → CSS custom properties
  const insets = wa.safeAreaInset
  const content = wa.contentSafeAreaInset
  if (insets) {
    document.documentElement.style.setProperty('--tg-safe-top', `${insets.top}px`)
    document.documentElement.style.setProperty('--tg-safe-bottom', `${insets.bottom}px`)
    document.documentElement.style.setProperty('--tg-safe-left', `${insets.left}px`)
    document.documentElement.style.setProperty('--tg-safe-right', `${insets.right}px`)
  }
  if (content) {
    document.documentElement.style.setProperty('--tg-content-top', `${content.top}px`)
    document.documentElement.style.setProperty('--tg-content-bottom', `${content.bottom}px`)
    document.documentElement.style.setProperty('--tg-content-left', `${content.left}px`)
    document.documentElement.style.setProperty('--tg-content-right', `${content.right}px`)
  }

  // Внешние ссылки → Telegram API (target="_blank" не работает в WebView)
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a')
    if (!anchor || !anchor.href) return
    const target = anchor.getAttribute('target')
    if (target !== '_blank' && target !== 'blank') return

    const href = new URL(anchor.href)
    event.preventDefault()

    if (href.host.endsWith('t.me')) {
      wa.openTelegramLink(href.href)
    } else {
      wa.openLink(href.href)
    }
  }, { capture: true })
}

/**
 * Подтверждение через Telegram.showConfirmation.
 * В обычном браузере fallback на window.confirm.
 */
export function confirmTelegramAction(message) {
  const wa = webApp()
  if (wa?.showConfirmation) {
    return new Promise((resolve) => {
      wa.showConfirmation(message, (confirmed) => resolve(confirmed))
    })
  }
  return new Promise((resolve) => resolve(window.confirm(message)))
}

/**
 * Открытие ссылки через Telegram API (fallback на window.open).
 */
export function openTelegramLink(url) {
  const wa = webApp()
  if (!wa) {
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  const href = new URL(url)
  if (href.host.endsWith('t.me')) {
    wa.openTelegramLink(href.href)
  } else {
    wa.openLink(href.href)
  }
}
