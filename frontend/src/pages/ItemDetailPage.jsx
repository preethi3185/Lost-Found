import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmationModal from '../components/ConfirmationModal'
import ErrorMessage from '../components/ErrorMessage'
import FormInput from '../components/FormInput'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/authContextCore'
import { imageUrl } from '../services/api'
import claimService from '../services/claimService'
import itemService from '../services/itemService'
import { errorMessage, itemId, personId, unwrapData } from '../utils/apiData'

export default function ItemDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [claimError, setClaimError] = useState('')
  const [success, setSuccess] = useState('')
  const [claimValues, setClaimValues] = useState({ message: '', identifyingDetails: '', supportingInfo: '' })
  const [busy, setBusy] = useState(false)
  const [pendingAction, setPendingAction] = useState('')

  useEffect(() => {
    let active = true
    itemService
      .get(id)
      .then((result) => {
        if (active) setItem(unwrapData(result, 'item'))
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
  }, [id])

  const submitClaim = async (event) => {
    event.preventDefault()
    setClaimError('')
    setSuccess('')
    setBusy(true)
    try {
      const result = await claimService.create({ itemId: id, ...claimValues })
      const claim = unwrapData(result, 'claim')
      const claimKey = itemId(claim)
      if (claimKey) {
        navigate(`/claims/${claimKey}`)
      } else {
        setSuccess('Your claim was submitted for review.')
      }
    } catch (requestError) {
      setClaimError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const removeItem = async () => {
    setBusy(true)
    setError('')
    try {
      await itemService.remove(id)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError))
      setPendingAction('')
    } finally {
      setBusy(false)
    }
  }

  const flagItem = async () => {
    setBusy(true)
    setError('')
    try {
      await itemService.flag(id)
      setSuccess('Thanks for flagging this report for review.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading report" />
  if (error && !item) return <section className="narrow-page"><ErrorMessage>{error}</ErrorMessage><Link className="text-link" to="/items">Back to reports</Link></section>
  if (!item) return null

  const ownerId = personId(item.postedBy)
  const isOwner = ownerId && ownerId === personId(user)
  const isAdmin = user?.role === 'admin'
  const canClaim = item.type === 'found' && item.status === 'active' && user && !isOwner
  const reportedBy = typeof item.postedBy === 'object' ? item.postedBy.name : 'Community member'

  return (
    <section className="detail-page">
      <Link className="back-link" to="/items">← Back to reports</Link>
      <ErrorMessage>{error}</ErrorMessage>
      {success && <div className="alert alert-success" role="status">{success}</div>}
      <div className="detail-layout">
        <div className="detail-image">
          {item.imageUrl ? (
            <img src={imageUrl(item.imageUrl)} alt={item.title} />
          ) : (
            <div className="detail-image-placeholder"><span>{item.type === 'found' ? '✳' : '⌕'}</span><small>No photo added</small></div>
          )}
        </div>
        <article className="detail-content">
          <div className="detail-badges">
            <span className={`type-pill type-${item.type}`}>{item.type} item</span>
            <StatusBadge status={item.status} />
          </div>
          <span className="eyebrow">{item.category}</span>
          <h1>{item.title}</h1>
          <p className="detail-description">{item.description}</p>
          <div className="detail-facts">
            <div><span>Last seen</span><strong>{item.location}</strong></div>
            <div><span>{item.type === 'found' ? 'Date found' : 'Date lost'}</span><strong>{new Date(item.eventDate).toLocaleDateString()}</strong></div>
            <div><span>Shared by</span><strong>{reportedBy || 'Community member'}</strong></div>
          </div>
          {canClaim && (
            <div className="claim-panel">
              <span className="eyebrow">Think this could be yours?</span>
              <h2>Tell us what makes it yours</h2>
              <p>Share details that are not already visible in this report. They’ll only be seen by the person who found it.</p>
              <ErrorMessage>{claimError}</ErrorMessage>
              <form className="stack-form" onSubmit={submitClaim}>
                <FormInput label="Your message" name="message" multiline rows={3} minLength={10} required value={claimValues.message} onChange={(event) => setClaimValues({ ...claimValues, message: event.target.value })} />
                <FormInput label="Identifying details" name="identifyingDetails" multiline rows={3} minLength={3} required hint="A mark, contents, or detail that only the owner would know." value={claimValues.identifyingDetails} onChange={(event) => setClaimValues({ ...claimValues, identifyingDetails: event.target.value })} />
                <FormInput label="Supporting information (optional)" name="supportingInfo" multiline rows={2} value={claimValues.supportingInfo} onChange={(event) => setClaimValues({ ...claimValues, supportingInfo: event.target.value })} />
                <button className="button button-dark" disabled={busy}>{busy ? 'Sending claim…' : 'Submit a claim'}</button>
              </form>
            </div>
          )}
          {!user && item.type === 'found' && item.status === 'active' && (
            <div className="notice-panel"><p>Sign in to make a claim on this item.</p><Link className="button button-dark" to="/login">Log in</Link></div>
          )}
          {(isOwner || isAdmin) && (
            <div className="detail-owner-actions">
              <Link className="button button-secondary" to={`/items/${id}/edit`}>Edit report</Link>
              <button className="button button-danger" type="button" onClick={() => setPendingAction('remove')}>Remove report</button>
            </div>
          )}
          {user && !isOwner && (
            <button className="text-button flag-button" type="button" disabled={busy} onClick={flagItem}>⚑ Flag this report</button>
          )}
          <small className="privacy-note">FindIt never displays a poster’s email on public reports.</small>
        </article>
      </div>
      <ConfirmationModal
        open={pendingAction === 'remove'}
        title="Remove this report?"
        message="This report will no longer appear in public search."
        confirmLabel="Remove report"
        busy={busy}
        onConfirm={removeItem}
        onCancel={() => setPendingAction('')}
      />
    </section>
  )
}
