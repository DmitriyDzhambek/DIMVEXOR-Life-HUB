import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import gameplayImage from '../assets/dimvexor-gameplay.png'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import DirectionStatus from '../components/directions/DirectionStatus.jsx'
import EditablePhotoGallery from '../components/EditablePhotoGallery.jsx'
import EditableSelect from '../components/EditableSelect.jsx'
import EditableText from '../components/EditableText.jsx'
import ImplementationStatus from '../components/ImplementationStatus.jsx'
import { directionStatuses } from '../data/solarFarmerDirections.js'
import { useBlogEditor } from '../context/BlogEditorContext.jsx'
import { loadImplementations } from '../services/implementationRepository.js'
import { loadRoadmapData } from '../services/roadmapRepository.js'

const statusOptions = Object.entries(directionStatuses).map(([value, label]) => ({ value, label }))

function normalizeText(value) {
  return String(value || '').trim().toLocaleLowerCase('ru')
}

function errorText(reason) {
  return reason instanceof Error ? reason.message : String(reason || 'Неизвестная ошибка')
}

function DirectionDetails() {
  const { directionSlug } = useParams()
  const { content, updateContent, updateContentAndWait, media, isEditing } = useBlogEditor()
  const directions = content.directions || []
  const directionIndex = directions.findIndex((item) => item.slug === directionSlug)
  const direction = directions[directionIndex]
  const [related, setRelated] = useState({ tasks: [], implementations: [] })
  const [relatedLoading, setRelatedLoading] = useState(true)
  const [relatedError, setRelatedError] = useState('')

  useEffect(() => {
    let active = true
    setRelatedLoading(true)
    setRelatedError('')

    Promise.allSettled([loadRoadmapData(), loadImplementations()])
      .then(([roadmapResult, implementationResult]) => {
        if (!active) return
        const errors = []
        if (roadmapResult.status === 'fulfilled') {
          setRelated((current) => ({ ...current, tasks: roadmapResult.value.tasks }))
        } else {
          errors.push(`Задачи: ${errorText(roadmapResult.reason)}`)
        }
        if (implementationResult.status === 'fulfilled') {
          setRelated((current) => ({ ...current, implementations: implementationResult.value }))
        } else {
          errors.push(`Реализации: ${errorText(implementationResult.reason)}`)
        }
        if (errors.length) setRelatedError(errors.join(' '))
      })
      .finally(() => {
        if (active) setRelatedLoading(false)
      })

    return () => { active = false }
  }, [directionSlug])

  const relatedTerms = useMemo(() => {
    if (!direction) return []
    return [direction.title, ...(direction.devices || []).map((device) => device.title)]
      .map(normalizeText)
      .filter(Boolean)
  }, [direction])

  const relatedTasks = related.tasks.filter((task) => {
    const text = normalizeText(`${task.category} ${task.title} ${task.description}`)
    return relatedTerms.some((term) => text.includes(term))
  })
  const relatedImplementations = related.implementations.filter((record) => {
    if (record.visibility !== 'published') return false
    if (direction?.projectIds?.includes(record.projectId)) return true
    const text = normalizeText([
      record.title,
      record.projectName,
      record.summary,
      record.details,
      ...(record.features || []),
    ].join(' '))
    return relatedTerms.some((term) => text.includes(term))
  })
  const linkedProject = content.projects.find((project) => direction?.projectIds?.includes(project.id))
  const cover = linkedProject?.cover ? media[linkedProject.cover]?.url : ''
  const showOriginalGameplay = direction?.slug === 'mini-robot-series'
  const directionIndexPath = (field) => ['directions', directionIndex, field]

  function addDevice() {
    updateContent(directionIndexPath('devices'), [
      ...direction.devices,
      {
        id: `device-${Date.now()}`,
        title: 'Новое устройство',
        status: 'planned',
        summary: '',
        features: [],
        specifications: [],
        history: [],
        plans: [],
      },
    ])
  }

  function updateDeviceList(deviceIndex, field, values) {
    return updateContent(['directions', directionIndex, 'devices', deviceIndex, field], values)
  }

  if (!direction) {
    return (
      <DevelopmentShell>
        <main className="development-page">
          <section className="direction-empty wood-panel">
            <h1>Направление не найдено</h1>
            <p>Проверьте ссылку или вернитесь к каталогу SOLAR FARMER.</p>
            <Link className="roadmap-action roadmap-action--primary" to="/development">К направлениям</Link>
          </section>
        </main>
      </DevelopmentShell>
    )
  }

  return (
    <DevelopmentShell>
      <main className="development-page direction-details">
        <Link className="direction-back" to="/development">← Все направления</Link>

        <header className={`direction-details__hero wood-panel${cover || showOriginalGameplay ? ' has-cover' : ''}`}>
          {(cover || showOriginalGameplay) && (
            <img
              className="direction-details__cover"
              src={cover || gameplayImage}
              alt={`${direction.title} — скриншот проекта`}
            />
          )}
          <div className="direction-details__intro">
            <span className="development-kicker">НАПРАВЛЕНИЕ {direction.number} • SOLAR FARMER</span>
            <div className="direction-details__title-row">
              <span className="direction-details__icon" aria-hidden="true">{direction.icon || '✦'}</span>
              <h1>
                <EditableText
                  value={direction.title}
                  onSave={(value) => updateContent(directionIndexPath('title'), value)}
                  label="Название направления"
                />
              </h1>
            </div>
            {isEditing ? (
              <EditableSelect
                value={direction.status}
                options={statusOptions}
                onSave={(value) => updateContent(directionIndexPath('status'), value)}
                className={`direction-status is-${direction.status}`}
              />
            ) : <DirectionStatus status={direction.status} />}
            <EditableText
              as="p"
              value={direction.summary || ''}
              onSave={(value) => updateContent(directionIndexPath('summary'), value)}
              label="Описание направления"
              multiline
              placeholder="Подробное описание пока не добавлено."
            />
          </div>
        </header>

        {linkedProject && (
          <section className="direction-related-project wood-panel">
            <div>
              <span>СВЯЗАННЫЙ ПРОЕКТ</span>
              <strong>{linkedProject.title}</strong>
            </div>
            <Link className="roadmap-action roadmap-action--primary" to={`/development/${linkedProject.id}`}>
              Проект и галерея <span aria-hidden="true">→</span>
            </Link>
          </section>
        )}

        {direction.devices.length ? (
          <section className="direction-device-list" aria-label="Устройства направления">
            {direction.devices.map((device, deviceIndex) => (
              <article className="direction-device wood-panel" id={`device-${device.id}`} key={device.id}>
                <header className="direction-device__header">
                  <div>
                    <span className="direction-device__index">{direction.number}.{String(deviceIndex + 1).padStart(2, '0')}</span>
                    <h2>
                      <EditableText
                        value={device.title}
                        onSave={(value) => updateContent(['directions', directionIndex, 'devices', deviceIndex, 'title'], value)}
                        label="Название устройства"
                      />
                    </h2>
                  </div>
                  <EditableSelect
                    value={device.status}
                    options={statusOptions}
                    onSave={(value) => updateContent(['directions', directionIndex, 'devices', deviceIndex, 'status'], value)}
                    className={`direction-status is-${device.status}`}
                  />
                </header>
                <EditableText
                  as="p"
                  className="direction-device__summary"
                  value={device.summary || ''}
                  onSave={(value) => updateContent(['directions', directionIndex, 'devices', deviceIndex, 'summary'], value)}
                  label="Описание устройства"
                  multiline
                  placeholder="Описание устройства пока не добавлено."
                />

                <div className="direction-device__columns">
                  <section>
                    <h3>Функции</h3>
                    {device.features.length ? (
                      <ul className="direction-fact-list">
                        {device.features.map((feature, itemIndex) => (
                          <li key={`${feature}-${itemIndex}`}>
                            <EditableText
                              value={feature}
                              onSave={(value) => updateDeviceList(deviceIndex, 'features', device.features.map((item, index) => index === itemIndex ? value : item))}
                              label="Функция устройства"
                            />
                            {isEditing && (
                              <button type="button" className="direction-remove" aria-label="Удалить функцию" onClick={() => updateDeviceList(deviceIndex, 'features', device.features.filter((_, index) => index !== itemIndex))}>×</button>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : <p className="direction-section-empty">Список функций пока не добавлен.</p>}
                    {isEditing && (
                      <button className="direction-add" type="button" onClick={() => updateDeviceList(deviceIndex, 'features', [...device.features, 'Новая функция'])}>+ Функция</button>
                    )}
                  </section>

                  <section>
                    <h3>Технические характеристики</h3>
                    {device.specifications.length ? (
                      <ul className="direction-fact-list">
                        {device.specifications.map((specification, itemIndex) => (
                          <li key={`${specification}-${itemIndex}`}>
                            <EditableText
                              value={specification}
                              onSave={(value) => updateDeviceList(deviceIndex, 'specifications', device.specifications.map((item, index) => index === itemIndex ? value : item))}
                              label="Техническая характеристика"
                            />
                            {isEditing && (
                              <button type="button" className="direction-remove" aria-label="Удалить характеристику" onClick={() => updateDeviceList(deviceIndex, 'specifications', device.specifications.filter((_, index) => index !== itemIndex))}>×</button>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : <p className="direction-section-empty">Характеристики пока не добавлены.</p>}
                    {isEditing && (
                      <button className="direction-add" type="button" onClick={() => updateDeviceList(deviceIndex, 'specifications', [...device.specifications, 'Новая характеристика'])}>+ Характеристика</button>
                    )}
                  </section>
                </div>

                <div className="direction-device__columns direction-device__columns--notes">
                  {[
                    ['history', 'История реализации', 'Сведения о реализации пока не добавлены.'],
                    ['plans', 'Дальнейшие планы', 'Планы развития пока не добавлены.'],
                  ].map(([field, title, emptyLabel]) => (
                    <section key={field}>
                      <h3>{title}</h3>
                      {device[field].length ? (
                        <ul className="direction-fact-list">
                          {device[field].map((note, itemIndex) => (
                            <li key={`${note}-${itemIndex}`}>
                              <EditableText
                                value={note}
                                onSave={(value) => updateDeviceList(deviceIndex, field, device[field].map((item, index) => index === itemIndex ? value : item))}
                                label={title}
                              />
                              {isEditing && (
                                <button type="button" className="direction-remove" aria-label={`Удалить запись: ${title}`} onClick={() => updateDeviceList(deviceIndex, field, device[field].filter((_, index) => index !== itemIndex))}>×</button>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : <p className="direction-section-empty">{emptyLabel}</p>}
                      {isEditing && (
                        <button className="direction-add" type="button" onClick={() => updateDeviceList(deviceIndex, field, [...device[field], 'Добавьте сведения'])}>+ Запись</button>
                      )}
                    </section>
                  ))}
                </div>

                {isEditing && (
                  <button
                    className="direction-add direction-add--danger"
                    type="button"
                    onClick={() => updateContent(directionIndexPath('devices'), direction.devices.filter((_, index) => index !== deviceIndex))}
                  >
                    Удалить устройство
                  </button>
                )}
              </article>
            ))}
          </section>
        ) : (
          <section className="direction-empty wood-panel">
            <span aria-hidden="true">{direction.icon || '✦'}</span>
            <h2>Подробности направления ещё не добавлены</h2>
            <p>В исходном описании указано название этого направления. Технические сведения можно добавить здесь после уточнения.</p>
          </section>
        )}

        {isEditing && (
          <button className="direction-add" type="button" onClick={addDevice}>+ Добавить устройство</button>
        )}

        <section className="direction-gallery wood-panel">
          <div className="direction-section-heading">
            <span>ФОТО ИЗ ПРОЕКТА</span>
            <h2>Галерея направления</h2>
          </div>
          <EditablePhotoGallery
            ids={direction.gallery || []}
            onChange={(value) => updateContent(directionIndexPath('gallery'), value)}
            onChangeAndWait={(value) => updateContentAndWait(directionIndexPath('gallery'), value)}
            label={`Фотографии направления ${direction.title}`}
            emptyText="Фотографии этого направления ещё не добавлены. Здесь показываются только реальные изображения проекта."
          />
        </section>

        <section className="direction-related-grid">
          <article className="direction-related-panel wood-panel">
            <div className="direction-section-heading">
              <span>ПЛАН ПРОЕКТА</span>
              <h2>Связанные задачи</h2>
            </div>
            {relatedTasks.length ? (
              <ul>
                {relatedTasks.map((task) => (
                  <li key={task.id}>
                    <Link to={`/roadmap#task-${encodeURIComponent(task.id)}`}>{task.title}</Link>
                    <DirectionStatus status={task.status} />
                  </li>
                ))}
              </ul>
            ) : <p className="direction-section-empty">{relatedLoading ? 'Загружаем связанные задачи…' : 'Связанные задачи пока не добавлены.'}</p>}
            <Link className="direction-related-link" to="/roadmap">Открыть план проекта →</Link>
          </article>

          <article className="direction-related-panel wood-panel">
            <div className="direction-section-heading">
              <span>ПРОВЕРЕННЫЕ РЕЗУЛЬТАТЫ</span>
              <h2>Связанные реализации</h2>
            </div>
            {relatedImplementations.length ? (
              <ul>
                {relatedImplementations.map((record) => (
                  <li key={record.id}>
                    <Link to={`/implementation/${encodeURIComponent(record.id)}`}>{record.title}</Link>
                    <ImplementationStatus status={record.status} />
                  </li>
                ))}
              </ul>
            ) : <p className="direction-section-empty">{relatedLoading ? 'Загружаем записи…' : 'Опубликованные реализации пока не связаны с этим направлением.'}</p>}
            <Link className="direction-related-link" to="/implementation">Открыть журнал реализации →</Link>
          </article>
        </section>

        {relatedError && <p className="roadmap-notice roadmap-notice--error" role="alert">{relatedError}</p>}
        <div className="direction-details__actions">
          <Link className="roadmap-action" to="/ideas">Предложить идею</Link>
          <Link className="roadmap-action" to="/development">К каталогу направлений</Link>
        </div>
      </main>
    </DevelopmentShell>
  )
}

export default DirectionDetails
