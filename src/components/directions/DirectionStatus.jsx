import { directionStatuses } from '../../data/solarFarmerDirections.js'

function DirectionStatus({ status }) {
  return (
    <span className={`direction-status is-${status}`}>
      {directionStatuses[status] || directionStatuses.unspecified}
    </span>
  )
}

export default DirectionStatus
