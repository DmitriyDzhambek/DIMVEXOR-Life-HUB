import EditableNumber from './EditableNumber.jsx'

function ProgressBar({ value = 0, onChange }) {
  const progress = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0

  return (
    <div className="progress">
      <div className="progress__header">
        <span>Прогресс проекта</span>
        <strong>
          {onChange ? (
            <EditableNumber value={progress} onSave={onChange} label="Прогресс проекта в процентах" />
          ) : progress}
          %
        </strong>
      </div>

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
    </div>
  )
}

export default ProgressBar
