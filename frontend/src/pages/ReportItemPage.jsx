import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import ItemForm from '../components/ItemForm'
import itemService from '../services/itemService'
import { itemId, unwrapData } from '../utils/apiData'

export default function ReportItemPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (formData) => {
    setError('')
    setBusy(true)
    try {
      const result = await itemService.create(formData)
      const item = unwrapData(result, 'item')
      const id = itemId(item)
      if (!id) throw new Error('The report was saved, but the server did not return its ID.')
      navigate(`/items/${id}`, { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="form-page">
      <div className="page-heading">
        <span className="eyebrow">Help it find its way</span>
        <h1>Share a report</h1>
        <p>Every useful detail brings the right person a little closer.</p>
      </div>
      <div className="form-card">
        <ErrorMessage>{error}</ErrorMessage>
        <ItemForm submitLabel="Post report" busy={busy} onSubmit={submit} />
      </div>
    </section>
  )
}
