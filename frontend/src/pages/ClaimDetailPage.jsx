import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmationModal from '../components/ConfirmationModal'
import ErrorMessage from '../components/ErrorMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/authContextCore'
import claimService from '../services/claimService'
import { errorMessage, itemId, personId, unwrapData } from '../utils/apiData'

const fetchClaim = async (id) => unwrapData(await claimService.get(id), 'claim')

export default function ClaimDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [claim, setClaim] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [decision, setDecision] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadClaim = useCallback(async () => {
    try {
      setClaim(await fetchClaim(id))
      setError('')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    let active = true
    fetchClaim(id)
      .then((result) => {
        if (active) {
          setClaim(result)
          setError('')
        }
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

  const completeAction = async () => {
    setBusy(true)
    setError('')
    try {
      if (decision === 'cancel') {
        await claimService.cancel(id)
        setSuccess('Your claim was cancelled.')
      } else {
        await claimService.review(id, decision)
        setSuccess(`Claim ${decision}.`)
      }
      setDecision('')
      await loadClaim()
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading claim details" />
  if (error && !claim) return <section className="narrow-page"><ErrorMessage>{error}</ErrorMessage><Link className="text-link" to="/dashboard">Back to dashboard</Link></section>
  if (!claim) return null

  const item = typeof claim.item === 'object' ? claim.item : null
  const claimantId = personId(claim.claimedBy)
  const ownerId = personId(item?.postedBy)
  const isClaimant = claimantId === personId(user)
  const canReview = user?.role === 'admin' || (ownerId && ownerId === personId(user))
  const canCancel = isClaimant && claim.status === 'pending'
  const finder = claim.finder || claim.finderContact
  const canSeeFinder = isClaimant && claim.status === 'approved' && finder

  return (
    <section className="claim-detail-page">
      <Link className="back-link" to="/dashboard">← Back to dashboard</Link>
      <ErrorMessage>{error}</ErrorMessage>
      {success && <div className="alert alert-success" role="status">{success}</div>}
      <div className="claim-detail-card">
        <div className="claim-detail-heading">
          <div>
            <span className="eyebrow">A little bit of hope</span>
            <h1>{item?.title || 'Claim details'}</h1>
            {item && <Link className="text-link" to={`/items/${itemId(item)}`}>View item report →</Link>}
          </div>
          <StatusBadge status={claim.status} />
        </div>
        <div className="claim-detail-meta">
          <div><span>Claim submitted by</span><strong>{claim.claimedBy?.name || 'Community member'}</strong></div>
          <div><span>Submitted</span><strong>{claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : 'Recently'}</strong></div>
        </div>
        <div className="claim-message">
          <span className="eyebrow">Their message</span>
          <p>{claim.message}</p>
        </div>
        <div className="claim-message private-details">
          <span className="eyebrow">Identifying details</span>
          <p>{claim.identifyingDetails || 'No identifying details provided.'}</p>
          {claim.supportingInfo && <><span className="eyebrow">Supporting information</span><p>{claim.supportingInfo}</p></>}
        </div>
        {canSeeFinder && (
          <div className="contact-reveal">
            <span className="eyebrow">The person who found it</span>
            <h2>{finder.name}</h2>
            {finder.email && <a className="text-link" href={`mailto:${finder.email}`}>{finder.email}</a>}
            <p>Contact details are shared only after a claim is approved.</p>
          </div>
        )}
        {canReview && claim.status === 'pending' && (
          <div className="review-actions">
            <p>You’re the report owner. Review the details before making a decision.</p>
            <button className="button button-dark" type="button" onClick={() => setDecision('approved')}>Approve claim</button>
            <button className="button button-secondary" type="button" onClick={() => setDecision('rejected')}>Reject</button>
          </div>
        )}
        {canCancel && <button className="button button-secondary" type="button" onClick={() => setDecision('cancel')}>Cancel my claim</button>}
      </div>
      <ConfirmationModal
        open={Boolean(decision)}
        title={decision === 'approved' ? 'Approve this claim?' : decision === 'rejected' ? 'Reject this claim?' : 'Cancel your claim?'}
        message={decision === 'approved' ? 'The item will be marked resolved and other pending claims will be closed.' : 'This action will update the claim status.'}
        confirmLabel={decision === 'cancel' ? 'Cancel claim' : decision === 'approved' ? 'Approve claim' : 'Reject claim'}
        busy={busy}
        onConfirm={completeAction}
        onCancel={() => setDecision('')}
      />
    </section>
  )
}
