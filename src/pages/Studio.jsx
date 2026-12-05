import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import BlogEditorToolbar from '../components/BlogEditorToolbar.jsx'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import PageHeader from '../components/PageHeader.jsx'
import StudioMediaPanel from '../components/studio/StudioMediaPanel.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'

/**
 * Кабинет владельца — единственное место, где живёт управление сайтом.
 *
 * Ссылки на страницу нет в публичном меню, маршрут закрыт в robots.txt
 * и в meta robots. Данные по-прежнему защищают RLS Supabase и вход владельца.
 */
function Studio() {
  const { access, isEditing } = useBlogEditor()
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
        <PageHeader
          kicker="DIMVEXOR LIFE • СЛУЖЕБНЫЙ РАЗДЕЛ"
          title="Кабинет владельца"
          intro="Здесь управляют текстами, обложкой, фотографиями, планами и публикациями. Читателям этот раздел не виден: ссылки в меню нет, страница закрыта от поисковых систем."
        />

        <section className="studio-toolbar-panel surface">
          {lockedInProduction ? (
            <p className="ui-notice ui-notice--error" role="alert">
              Управление сайтом отключено: облачное хранилище не подключено.
              Задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в настройках окружения
              и войдите учётной записью из public.roadmap_admins.
            </p>
          ) : (
            <BlogEditorToolbar />
          )}
        </section>

        {access.isAdmin && !lockedInProduction && (
          <>
            <section className="studio-guide surface" aria-label="Как вносить изменения">
              <h2>Как вносить изменения</h2>
              <ol>
                <li>
                  Включите редактирование кнопкой выше — на страницах появятся подсказки
                  и рамки у того, что можно править.
                </li>
                <li>
                  Перейдите в нужный раздел и нажмите на текст или фотографию, чтобы изменить.
                  Изменения сохраняются автоматически.
                </li>
                <li>
                  Выключите редактирование, чтобы увидеть сайт глазами читателя.
                </li>
              </ol>
              <p>
                Обложка и галерея главной меняются здесь, в блоке ниже. Кнопка «Изменить обложку»
                на самой главной появляется только во включённом режиме редактирования.
              </p>
            </section>

            <nav className="studio-links surface" aria-label="Управление разделами">
              <Link to="/">Главная и обложка</Link>
              <Link to="/development">Проекты и направления</Link>
              <Link to="/roadmap">План и обновления</Link>
              <Link to="/implementation">Журнал реализаций</Link>
              <Link to="/ideas">Модерация идей</Link>
              <Link to="/contact">Входящие обращения</Link>
            </nav>

            <StudioMediaPanel />

            <p className="studio-note">
              {isEditing
                ? 'Редактирование включено. Откройте любой раздел — правки доступны прямо на странице.'
                : 'Редактирование выключено. Читатели видят сайт без служебных элементов.'}
            </p>
          </>
        )}
      </main>
    </DevelopmentShell>
  )
}

export default Studio
