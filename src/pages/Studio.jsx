import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import BlogEditorToolbar from '../components/BlogEditorToolbar.jsx'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

/**
 * Скрытый кабинет владельца.
 * Ссылки на страницу нигде в публичном интерфейсе нет, маршрут закрыт
 * в robots.txt и в meta robots. Это скрывает вход от посетителей,
 * а данные по-прежнему защищают RLS Supabase и вход владельца.
 */
function Studio() {
  const { access } = useBlogEditor()
  // В боевой сборке без Supabase редактирование было бы доступно любому
  // посетителю, поэтому локальный режим остаётся только для разработки.
  const lockedInProduction = import.meta.env.PROD && access.localMode

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', 'noindex, nofollow, noarchive')

    return () => {
      meta.setAttribute('content', 'index, follow')
    }
  }, [])

  return (
    <DevelopmentShell>
      <main className="studio-page">
        <header className="studio-header wood-panel">
          <span className="development-kicker">DIMVEXOR LIFE • СЛУЖЕБНЫЙ РАЗДЕЛ</span>
          <h1>Кабинет владельца</h1>
          <p>
            Отдельный вход для управления сайтом. Ссылки сюда нет в публичном меню,
            а страница закрыта от поисковых систем.
          </p>
        </header>

        <section className="studio-toolbar-panel wood-panel">
          {lockedInProduction ? (
            <p className="roadmap-notice roadmap-notice--error" role="alert">
              Управление сайтом отключено: облачное хранилище не подключено.
              Задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в настройках окружения
              и войдите учётной записью из public.roadmap_admins.
            </p>
          ) : (
            <BlogEditorToolbar />
          )}
        </section>

        {access.isAdmin && !lockedInProduction && (
          <nav className="studio-links wood-panel" aria-label="Управление разделами">
            <Link to="/development">Проекты и направления</Link>
            <Link to="/roadmap">План и обновления</Link>
            <Link to="/implementation">Журнал реализаций</Link>
            <Link to="/ideas">Модерация идей</Link>
            <Link to="/contact">Входящие обращения</Link>
          </nav>
        )}
      </main>
    </DevelopmentShell>
  )
}

export default Studio
