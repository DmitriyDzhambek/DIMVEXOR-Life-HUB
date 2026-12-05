import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DevelopmentShell from '../components/DevelopmentShell.jsx'
import ContactAccessPanel from '../components/contact/ContactAccessPanel.jsx'
import ContactForm from '../components/contact/ContactForm.jsx'
import ContactInbox from '../components/contact/ContactInbox.jsx'
import PageHeader from '../components/PageHeader.jsx'
import useImplementationAccess from '../hooks/useImplementationAccess.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import {
  loadContactSubmissions,
  submitContactSubmission,
  updateContactSubmissionStatus,
} from '../services/siteContentRepository.js'
import '../styles/contact.css'

function normalizeSubmission(submission) {
  return {
    id: submission.id,
    name: submission.name,
    email: submission.email,
    message: submission.message,
    status: submission.status,
    createdAt: submission.created_at,
  }
}

function Contact() {
  const access = useImplementationAccess()
  const canModerate = access.isAdmin
  const contactEnabled = isSupabaseConfigured && !access.configurationError
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!access.authReady || !canModerate) {
      setSubmissions([])
      return undefined
    }

    let active = true
    setLoading(true)
    setLoadError('')
    loadContactSubmissions()
      .then((records) => {
        if (active) setSubmissions(records.map(normalizeSubmission))
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Не удалось загрузить обращения.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [access.authReady, canModerate])

  async function handleFormSubmit(payload) {
    setBusy(true)
    setActionError('')
    setSuccessMessage('')
    try {
      await submitContactSubmission(payload)
      setSuccessMessage('Спасибо! Ваше обращение отправлено. Мы ответим на указанную почту.')
    } catch (error) {
      setActionError(`Не удалось отправить обращение: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleStatusChange(id, status) {
    setBusy(true)
    setActionError('')
    try {
      await updateContactSubmissionStatus(id, status)
      setSubmissions((current) => current.map((item) => (item.id === id ? { ...item, status } : item)))
    } catch (error) {
      setActionError(`Не удалось изменить статус: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DevelopmentShell>
      <main className="contact-page">
        <PageHeader
          kicker="DIMVEXOR LIFE • DEV HUB • 07"
          title="Связаться с нами"
          intro="Напишите сообщение о проекте, идее или сотрудничестве. Обращения приходят владельцу блога и видны только ему."
        />


        <ContactAccessPanel access={access} />

        {successMessage && <p className="roadmap-notice" role="status">{successMessage}</p>}
        {actionError && <p className="roadmap-notice roadmap-notice--error" role="alert">{actionError}</p>}
        {loadError && <p className="roadmap-notice roadmap-notice--error" role="alert">{loadError}</p>}

        <div className={`contact-grid${canModerate ? '' : ' contact-grid--single'}`}>
          {contactEnabled
            ? <ContactForm busy={busy} error={actionError} onSubmit={handleFormSubmit} />
            : (
              <section className="contact-form-panel wood-panel" aria-label="Форма обращения недоступна">
                <div className="contact-panel-heading">
                  <span>НАПИСАТЬ НАМ</span>
                  <h2>Обратная связь</h2>
                </div>
                <p className="contact-form__note">
                  Отправка обращений станет доступна после подключения Supabase. Локальный режим
                  намеренно не хранит сообщения посетителей.
                </p>
              </section>
            )}

          {canModerate && (
            <ContactInbox
              submissions={submissions}
              busy={busy}
              loading={loading}
              onStatusChange={handleStatusChange}
            />
          )}
        </div>

        <div className="contact-page__links">
          <Link className="project-back-link" to="/">← На главную</Link>
          <Link className="project-back-link" to="/ideas">Идеи сообщества →</Link>
        </div>
      </main>
    </DevelopmentShell>
  )
}

export default Contact
