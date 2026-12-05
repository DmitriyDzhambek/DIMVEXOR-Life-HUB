import { useEffect, useMemo, useState } from 'react'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import mastheadGameplayImage from '../assets/dimvexor-masthead-gameplay.png'
import CommunityPanel from '../components/CommunityPanel.jsx'
import DirectionsPanel from '../components/DirectionsPanel.jsx'
import EditableText from '../components/EditableText.jsx'
import Footer from '../components/Footer.jsx'
import Header from '../components/Header.jsx'
import HomeNavigation from '../components/HomeNavigation.jsx'
import ProjectCards, { HomeStats, LatestPanel } from '../components/ProjectCards.jsx'
import Roadmap from '../components/Roadmap.jsx'
import SolarMiner from '../components/SolarMiner.jsx'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { loadImplementations } from '../services/implementationRepository.js'
import { loadRoadmapData } from '../services/roadmapRepository.js'

/* Иконки строки статуса: один штрих, один вес */
const statIcons = {
  stage: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14.5 4.5 5 5-9 9H5.5v-5z" />
      <path d="M12.5 6.5 17.5 11.5" />
    </svg>
  ),
  progress: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  date: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
}

function formatUpdateDate(value) {
  if (!value) return 'Не указано'
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Не указано'
    : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date)
}

function ProjectProfile({ tasks, latestPost }) {
  const { content } = useBlogEditor()
  const project = content.projects[0]
  const directions = content.directions || []
  const progressValues = tasks.map((task) => task.progress).filter(Number.isFinite)
  const progress = progressValues.length
    ? Math.round(progressValues.reduce((total, value) => total + value, 0) / progressValues.length)
    : null
  const currentTask = tasks.find((task) => task.status === 'in_progress')
  const currentDevice = directions.flatMap((direction) => direction.devices || [])
    .find((device) => device.status === 'in_progress')
  const projectStatus = project?.status === 'completed'
    ? 'Проект завершён'
    : project?.status === 'planned'
      ? 'Проект планируется'
      : 'Проект активен'
  const isProjectActive = projectStatus === 'Проект активен'

  return (
    <section className="home-profile" aria-label="Статус проекта">
      <img className="home-profile__avatar" src={gameplayImage} alt="" />
      <div className="home-profile__identity">
        <strong>
          SOLAR FARMER
          <span className="home-profile__verified" aria-label="проект DIMVEXOR LIFE">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
        </strong>
        <p>{content.header.brand} {content.header.life} · {content.header.tagline}</p>
      </div>
      <div className="home-profile__stat">
        <span aria-hidden="true">{statIcons.stage}</span>
        <p><small>Этап разработки</small><strong>{currentTask?.title || currentDevice?.title || 'Не указан'}</strong></p>
      </div>
      <div className="home-profile__stat home-profile__stat--progress">
        <span aria-hidden="true">{statIcons.progress}</span>
        <p><small>Прогресс по задачам</small><strong>{progress === null ? 'Не указан' : `${progress}%`}</strong></p>
        {progress !== null && (
          <div className="home-profile__track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
        )}
      </div>
      <div className="home-profile__stat home-profile__stat--date">
        <span aria-hidden="true">{statIcons.date}</span>
        <p><small>Последнее обновление</small><strong>{formatUpdateDate(latestPost?.publishedAt || latestPost?.createdAt)}</strong></p>
      </div>
      <div className="home-profile__project">
        <span
          className={`home-status-indicator${isProjectActive ? '' : ' home-status-indicator--inactive'}`}
          aria-hidden="true"
        >
          {isProjectActive && <span className="home-status-indicator__ring" />}
          <span className="home-status-indicator__dot" />
        </span>
        <span>{projectStatus}</span>
      </div>
    </section>
  )
}

function Home() {
  const [dashboard, setDashboard] = useState({
    tasks: [],
    posts: [],
    implementations: [],
    loading: true,
    roadmapError: '',
    implementationsError: '',
  })

  useEffect(() => {
    let active = true
    Promise.allSettled([loadRoadmapData(), loadImplementations()])
      .then(([roadmapResult, implementationResult]) => {
        if (!active) return
        const roadmapError = roadmapResult.status === 'rejected'
          ? roadmapResult.reason?.message || String(roadmapResult.reason || 'Не удалось загрузить дорожную карту.')
          : ''
        const implementationsError = implementationResult.status === 'rejected'
          ? implementationResult.reason?.message || String(implementationResult.reason || 'Не удалось загрузить реализации.')
          : ''
        setDashboard({
          tasks: roadmapResult.status === 'fulfilled' ? roadmapResult.value.tasks : [],
          posts: roadmapResult.status === 'fulfilled' ? roadmapResult.value.posts : [],
          implementations: implementationResult.status === 'fulfilled' ? implementationResult.value : [],
          loading: false,
          roadmapError,
          implementationsError,
        })
      })

    return () => { active = false }
  }, [])

  const latestPost = useMemo(() => dashboard.posts
    .filter((post) => post.status === 'published')
    .sort((first, second) => (second.publishedAt || second.createdAt || '').localeCompare(first.publishedAt || first.createdAt || ''))[0] || null, [dashboard.posts])

  const { content, updateContent } = useBlogEditor()
  const directions = content.directions || []

  return (
    <div className="modern-home" id="top">
      <a className="skip-link" href="#main-content">Перейти к содержимому</a>

      <div className="site-bar">
        <Header />
        <HomeNavigation />
      </div>

      <div
        className="home-masthead"
        style={{ '--home-masthead-image': `url("${mastheadGameplayImage}")` }}
      >
        <div className="home-masthead__caption">
          <EditableText
            as="h2"
            value={content.header.diaryTitle}
            onSave={(value) => updateContent('header.diaryTitle', value)}
            label="Заголовок дневника"
          />
          <EditableText
            as="p"
            value={content.header.diarySubtitle}
            onSave={(value) => updateContent('header.diarySubtitle', value)}
            label="Подзаголовок дневника"
          />
        </div>
      </div>

      <ProjectProfile tasks={dashboard.tasks} latestPost={latestPost} />

      <main className="home-dashboard" id="main-content">
        <SolarMiner />
        <Roadmap tasks={dashboard.tasks} directions={directions} loading={dashboard.loading} error={dashboard.roadmapError} />
        <ProjectCards tasks={dashboard.tasks} directions={directions} />
        <CommunityPanel />
        <LatestPanel posts={dashboard.posts} loading={dashboard.loading} error={dashboard.roadmapError} />
        <Footer />
        <HomeStats
          implementations={dashboard.implementations}
          implementationsError={dashboard.implementationsError}
        />
        <DirectionsPanel />
      </main>
    </div>
  )
}

export default Home
