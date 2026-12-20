import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import ItemCard from '../components/ItemCard'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/authContextCore'
import claimService from '../services/claimService'
import itemService from '../services/itemService'
import { errorMessage, itemId, unwrapList } from '../utils/apiData'

const tabs = [
  { id: 'lost', label: 'My lost reports' },
  { id: 'found', label: 'My found reports' },
  { id: 'submitted', label: 'Claims I submitted' },
  { id: 'received', label: 'Claims received' },
]

const fetchDashboardData = () =>
  Promise.all([itemService.mine(), claimService.mine(), claimService.received()])

export default function DashboardPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('lost')
  const [items, setItems] = useState([])
  const [submitted, setSubmitted] = useState([])
  const [received, setReceived] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyClaim, setBusyClaim] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadDashboard = async () => {
    setLoading(true)
    setError('')
    try {
      const [itemResult, submittedResult, receivedResult] = await fetchDashboardData()
      setItems(unwrapList(itemResult))
      setSubmitted(unwrapList(submittedResult))
      setReceived(unwrapList(receivedResult))
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchDashboardData()
      .then(([itemResult, submittedResult, receivedResult]) => {
        if (!active) return
        setItems(unwrapList(itemResult))
        setSubmitted(unwrapList(submittedResult))
        setReceived(unwrapList(receivedResult))
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredItems = useMemo(
    () => items.filter((item) => item.type === activeTab),
    [items, activeTab],
  )

  const cancelClaim = async (claim) => {
    const id = itemId(claim)
    setBusyClaim(id)
    setError('')
    setSuccess('')
    try {
      await claimService.cancel(id)
      setSuccess('Your claim was cancelled.')
      await loadDashboard()
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusyClaim('')
    }
  }

  return (
    <section className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">Your FindIt space</span>
          <h1>Hi, {user?.name?.split(' ')[0] || 'neighbor'}.</h1>
          <p>Here’s what’s happening with your reports and claims.</p>
        </div>
        <Link className="button button-dark" to="/report">＋ Share a report</Link>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {success && <div className="alert alert-success" role="status">{success}</div>}
      <div className="dashboard-tabs" role="tablist" aria-label="Dashboard sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`dashboard-tab${activeTab === tab.id ? ' active' : ''}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {loading ? (
        <LoadingSpinner label="Loading your dashboard" />
      ) : (
        <>
          {(activeTab === 'lost' || activeTab === 'found') && (
            filteredItems.length ? (
              <div className="item-grid">{filteredItems.map((item) => <ItemCard key={itemId(item)} item={item} />)}</div>
            ) : <div className="empty-state"><span className="empty-mark">✳</span><h2>No {activeTab} reports yet</h2><p>When you share one, it will show up here.</p><Link className="button button-secondary" to="/report">Create a report</Link></div>
          )}
          {activeTab === 'submitted' && (
            submitted.length ? (
              <div className="dashboard-list">
                {submitted.map((claim) => (
                  <article className="dashboard-row" key={itemId(claim)}>
                    <div className="dashboard-row-copy">
                      <span className="eyebrow">{claim.item?.type || 'Claim'} · {claim.item?.location || 'FindIt report'}</span>
                      <h3><Link to={`/claims/${itemId(claim)}`}>{claim.item?.title || 'View claim details'}</Link></h3>
                      <p>Submitted {claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : ''}</p>
                    </div>
                    <div className="dashboard-row-actions">
                      <StatusBadge status={claim.status} />
                      {claim.status === 'pending' && (
                        <button className="button button-secondary" type="button" disabled={busyClaim === itemId(claim)} onClick={() => cancelClaim(claim)}>
                          {busyClaim === itemId(claim) ? 'Cancelling…' : 'Cancel claim'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : <div className="empty-state"><span className="empty-mark">⌕</span><h2>No claims submitted</h2><p>Make a claim on an active found item and you can track it here.</p><Link className="text-link" to="/items">Browse found items →</Link></div>
          )}
          {activeTab === 'received' && (
            received.length ? (
              <div className="dashboard-list">
                {received.map((claim) => (
                  <article className="dashboard-row" key={itemId(claim)}>
                    <div className="dashboard-row-copy">
                      <span className="eyebrow">Claim on {claim.item?.title || 'your report'}</span>
                      <h3><Link to={`/claims/${itemId(claim)}`}>{claim.claimedBy?.name || 'A community member'} wants to reconnect</Link></h3>
                      <p>{claim.message}</p>
                    </div>
                    <div className="dashboard-row-actions">
                      <StatusBadge status={claim.status} />
                      <Link className="button button-secondary" to={`/claims/${itemId(claim)}`}>Review claim</Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : <div className="empty-state"><span className="empty-mark">✳</span><h2>No claims received</h2><p>When someone recognizes an item you found, their claim will appear here.</p></div>
          )}
        </>
      )}
    </section>
  )
}
