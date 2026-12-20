import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import ItemForm from '../components/ItemForm'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../context/authContextCore'
import itemService from '../services/itemService'
import { itemId, personId, unwrapData } from '../utils/apiData'

export default function EditItemPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    itemService
      .get(id)
      .then((result) => {
        const found = unwrapData(result, 'item')
        if (active) setItem(found)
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

  const submit = async (formData) => {
    setError('')
    setBusy(true)
    try {
      const result = await itemService.update(id, formData)
      const updated = unwrapData(result, 'item')
      navigate(`/items/${itemId(updated) || id}`, { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading your report" />
  if (error && !item) {
    return <section className="narrow-page"><ErrorMessage>{error}</ErrorMessage><Link className="text-link" to="/items">Back to reports</Link></section>
  }
  if (!item) return null
  const isOwner = personId(item.postedBy) === personId(user)
  if (!isOwner && user?.role !== 'admin') {
    return <section className="narrow-page"><ErrorMessage>You can only edit your own report.</ErrorMessage><Link className="text-link" to={`/items/${id}`}>Back to report</Link></section>
  }

  return (
    <section className="form-page">
      <div className="page-heading">
        <span className="eyebrow">Make an update</span>
        <h1>Edit report</h1>
        <p>Keep the community in the loop if anything has changed.</p>
      </div>
      <div className="form-card">
        <ErrorMessage>{error}</ErrorMessage>
        <ItemForm item={item} allowType={false} submitLabel="Save changes" busy={busy} onSubmit={submit} />
      </div>
    </section>
  )
}
