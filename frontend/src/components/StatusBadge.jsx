const statusLabels = {
  active: 'Active',
  open: 'Active',
  resolved: 'Resolved',
  returned: 'Resolved',
  claimed: 'Claimed',
  removed: 'Removed',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

export default function StatusBadge({ status = 'active' }) {
  const value = String(status).toLowerCase()
  return (
    <span className={`status-badge status-${value}`}>
      {statusLabels[value] || value}
    </span>
  )
}
