import { useState } from 'react'

function ContactForm({ busy, error, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' })

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function submit(event) {
    event.preventDefault()
    onSubmit({
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
      website: form.website || '',
    })
  }

  return (
    <section className="contact-form-panel wood-panel" aria-label="Форма обращения">
      <div className="contact-panel-heading">
        <span>НАПИСАТЬ НАМ</span>
        <h2>Обратная связь</h2>
      </div>
      <p>Есть идея, предложение или вопрос? Напишите — мы прочитаем каждое сообщение.</p>

      {error && <p className="roadmap-notice roadmap-notice--error" role="alert">{error}</p>}

      <form className="contact-form" onSubmit={submit}>
        <div className="contact-form__grid">
          <label>
            Ваше имя *
            <input required minLength="2" maxLength="80" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Как к вам обращаться?" />
          </label>
          <label>
            Электронная почта *
            <input required type="email" maxLength="254" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="email@example.com" />
          </label>
        </div>

        <label>
          Сообщение *
          <textarea required minLength="10" maxLength="4000" rows="7" value={form.message} onChange={(e) => update('message', e.target.value)} placeholder="Расскажите, что хотите предложить или спросить…" />
          <small>{form.message.length}/4000 символов (минимум 10)</small>
        </label>

        <div className="contact-form__honeypot" aria-hidden="true">
          <label>
            Не заполняйте это поле
            <input
              tabIndex="-1"
              autoComplete="off"
              value={form.website}
              onChange={(e) => update('website', e.target.value)}
            />
          </label>
        </div>

        <p className="contact-form__note">Сообщение попадёт в панель обращений. Мы ответим по электронной почте.</p>

        <div className="contact-form__actions">
          <button className="roadmap-action roadmap-action--primary" type="submit" disabled={busy}>
            {busy ? 'Отправляем…' : 'Отправить обращение'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default ContactForm
