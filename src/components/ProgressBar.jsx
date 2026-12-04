import EditableNumber from './EditableNumber.jsx'

function ProgressBar({ value, onChange }) {
  const hasProgress = Number.isFinite(value)
  const progress = hasProgress ? Math.min(100, Math.max(0, value)) : null

  return (
    <div className="progress">
      <div className="progress__header">
        <span>Прогресс проекта</span>
        <strong>
          {hasProgress
            ? <>{onChange ? <EditableNumber value={progress} onSave={onChange} label="Прогресс проекта в процентах" /> : progress}%</>
            : onChange
              ? <EditableNumber value={null} onSave={onChange} label="Прогресс проекта в процентах" />
              : 'Не указан'}
        </strong>
      </div>

      {hasProgress && (
        <div
          className="progress__track"
          role="progressbar"
          aria-label="Прогресс проекта"
          aria-valuenow={progress}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div className="progress__fill" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  )
}

export default ProgressBar
