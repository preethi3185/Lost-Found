import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import adminService from '../services/adminService'
import { errorMessage, itemId, unwrapData, unwrapList } from '../utils/apiData'

const allowedStatuses = ['active', 'resolved', 'removed']

const fetchAdminData = async (flagged) => {
  const [summaryResult, usersResult, itemsResult, claimsResult] = await Promise.all([
    adminService.summary(),
    adminService.users(),
    adminService.items(flagged ? { flagged: true } : {}),
    adminService.claims(),
  ])
  const summary = unwrapData(summaryResult, 'summary')
  const users = unwrapList(usersResult)
  const items = unwrapList(itemsResult)
  const claims = unwrapList(claimsResult)
  return { summary, users, items, claims }
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [items, setItems] = useState([])
  const [claims, setClaims] = useState([])
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  const [statuses, setStatuses] = useState({})
  const [loadedFilter, setLoadedFilter] = useState(null)
  const [busyItem, setBusyItem] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const loading = loadedFilter !== String(flaggedOnly)

  useEffect(() => {
    let active = true
    fetchAdminData(flaggedOnly)
      .then((result) => {
        if (!active) return
        setSummary(result.summary)
        setUsers(result.users)
        setItems(result.items)
        setClaims(result.claims)
        setStatuses(Object.fromEntries(result.items.map((item) => [itemId(item), item.status])))
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoadedFilter(String(flaggedOnly))
      })
    return () => {
      active = false
    }
  }, [flaggedOnly])

  const changeFilter = (event) => {
    setFlaggedOnly(event.target.checked)
  }

  const updateStatus = async (item) => {
    const id = itemId(item)
    setBusyItem(id)
    setError('')
    setSuccess('')
    try {
      await adminService.updateItem(id, {
        status: statuses[id] || item.status,
        isFlagged: false,
      })
      setSuccess('Report moderation changes saved.')
      const refreshed = await fetchAdminData(flaggedOnly)
      setSummary(refreshed.summary)
      setUsers(refreshed.users)
      setItems(refreshed.items)
      setClaims(refreshed.claims)
      setStatuses(Object.fromEntries(refreshed.items.map((entry) => [itemId(entry), entry.status])))
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusyItem('')
    }
  }

  return (
    <section className="admin-page">
      <div className="dashboard-welcome">
        <div><span className="eyebrow">A little behind-the-scenes care</span><h1>Admin overview</h1><p>Keep the community board useful, safe, and kind.</p></div>
        <span className="admin-chip">Administrator</span>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {success && <div className="alert alert-success" role="status">{success}</div>}
      {loading ? <LoadingSpinner label="Loading admin overview" /> : (
        <>
          <div className="stat-grid">
            {[
              ['Community members', summary?.users],
              ['Active reports', summary?.activeItems],
              ['Claims to review', summary?.pendingClaims],
              ['Flagged reports', summary?.flaggedItems],
            ].map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value ?? 0}</strong></article>)}
          </div>
          <section className="admin-section">
            <div className="section-heading">
              <div><span className="eyebrow">Reconnection requests</span><h2>Claims</h2></div>
            </div>
            {claims.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Report</th><th>Claimant</th><th>Status</th><th>Review</th></tr></thead>
                  <tbody>{claims.map((claim) => (
                    <tr key={itemId(claim)}>
                      <td>{claim.item?.title || 'Report unavailable'}</td>
                      <td>{claim.claimedBy?.name || 'Community member'}</td>
                      <td><StatusBadge status={claim.status} /></td>
                      <td><Link className="button button-small button-secondary" to={`/claims/${itemId(claim)}`}>View claim</Link></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="empty-inline">No claims have been submitted.</p>}
          </section>
          <section className="admin-section">
            <div className="section-heading">
              <div><span className="eyebrow">Community board</span><h2>Reports</h2></div>
              <label className="check-filter"><input type="checkbox" checked={flaggedOnly} onChange={changeFilter} /> Flagged only</label>
            </div>
            {items.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Report</th><th>Posted by</th><th>Status</th><th>Moderation</th></tr></thead>
                  <tbody>{items.map((item) => (
                    <tr key={itemId(item)}>
                      <td><strong>{item.title}</strong><small>{item.type} · {item.category}</small></td>
                      <td>{item.postedBy?.name || 'Community member'}</td>
                      <td><StatusBadge status={item.status} />{item.isFlagged && <span className="flag-mark">Flagged</span>}</td>
                      <td className="moderation-cell">
                        <select aria-label={`Set status for ${item.title}`} value={statuses[itemId(item)] || item.status} onChange={(event) => setStatuses({ ...statuses, [itemId(item)]: event.target.value })}>
                          {allowedStatuses.map((status) => <option value={status} key={status}>{status}</option>)}
                        </select>
                        <button className="button button-small button-secondary" type="button" disabled={busyItem === itemId(item)} onClick={() => updateStatus(item)}>{busyItem === itemId(item) ? 'Saving…' : 'Save'}</button>
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="empty-inline">No reports match this view.</p>}
          </section>
          <section className="admin-section">
            <div className="section-heading"><div><span className="eyebrow">People who make this work</span><h2>Community members</h2></div></div>
            {users.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                  <tbody>{users.map((person) => <tr key={itemId(person)}><td>{person.name}</td><td>{person.email}</td><td><span className="role-pill">{person.role}</span></td><td>{person.createdAt ? new Date(person.createdAt).toLocaleDateString() : '—'}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <p className="empty-inline">No members found.</p>}
          </section>
        </>
      )}
    </section>
  )
}
