function IdeaVoting({ idea, disabled, busy, onVote }) {
  return (
    <div className="idea-voting">
      <button
        className={`idea-voting__button${idea.hasVoted ? ' is-selected' : ''}`}
        type="button"
        disabled={disabled || busy}
        aria-pressed={idea.hasVoted}
        aria-label={idea.hasVoted ? `Отменить голос за идею, голосов ${idea.voteCount}` : `Проголосовать за идею, голосов ${idea.voteCount}`}
        onClick={() => onVote(idea)}
      >
        <span aria-hidden="true">{idea.hasVoted ? '✓' : '▲'}</span>
        <strong>{idea.voteCount}</strong>
        <small>{idea.hasVoted ? 'Ваш голос учтён' : 'Голосовать'}</small>
      </button>
    </div>
  )
}

export default IdeaVoting
