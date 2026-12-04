import { useState } from 'react'

export const CONTACT_STATUSES = [
  { value: 'new', label: 'Новое' },
  { value: 'in_review', label: 'В работе' },
  { value: 'answered', label: 'Отвечено' },
  { value: 'closed', label: 'Закрыто' },
]

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Дата не указана'
    : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function statusBadge(status) {
  const cls = `contact-status is-${status}`
  const item = CONTACT_STATUSES.find((s) => s.value === status)
  return <span className={cls}>{item?.label || status}</span>
}

function ContactInbox({ submissions, busy, loading, onStatusChange }) {
  const [filterStatus, setFilterStatus] = useState('all')

  const filtered = submissions.filter((s) => filterStatus === 'all' || s.status === filterStatus)

  return (
    <section className="contact-inbox wood-panel" aria-label="Панель входящих обращений">
      <div className="contact-inbox__heading">
        <div>
          <span>ВХОДЯЩИЕ</span>
          <h2>Обращения</h2>
        </div>
        <p>{filtered.length} {filtered.length === 1 ? 'обращение' : 'обращений'}</p>
      </div>

      <div className="contact-inbox__filters">
        <label>
          Фильтр по статусу
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Все</option>
            {CONTACT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {loading && (
        <p className="roadmap-notice" role="status">Загружаем обращения…</p>
      )}

      {!loading && filtered.length === 0 && (
        <div className="contact-inbox__empty">
          <span aria-hidden="true">📬</span>
          <p>{submissions.length ? 'Нет обращений с выбранным статусом' : 'Пока нет обращений. Они появятся здесь после отправки посетителями.'}</p>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <ul className="contact-inbox__list">
          {filtered.map((item) => (
            <li key={item.id} className={`contact-submission ${item.status === 'new' ? 'is-new' : ''}`}>
              <div className="contact-submission__topline">
                <div className="contact-submission__author">
                  <strong>{item.name}</strong>
                  <a href={`mailto:${item.email}`}>{item.email}</a>
                </div>
                <div className="contact-submission__meta">
                  {statusBadge(item.status)}
                  <span>{formatDate(item.createdAt)}</span>
                </div>
              </div>

              <p className="contact-submission__message">{item.message}</p>

              <div className="contact-submission__admin">
                <label>
                  Изменить статус
                  <select
                    value={item.status}
                    disabled={busy}
                    onChange={(e) => onStatusChange(item.id, e.target.value)}
                  >
                    {CONTACT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default ContactInbox
