import { useState } from 'react'
import FormInput from './FormInput'
import ImageUploader from './ImageUploader'
import ITEM_CATEGORIES from '../utils/categories'

const getLocalDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const dateToday = getLocalDate(new Date())

export default function ItemForm({
  item,
  busy,
  submitLabel,
  onSubmit,
  allowType = true,
}) {
  const [values, setValues] = useState({
    title: item?.title || '',
    description: item?.description || '',
    category: item?.category || '',
    type: item?.type || 'lost',
    location: item?.location || '',
    eventDate: item?.eventDate ? new Date(item.eventDate).toISOString().slice(0, 10) : '',
  })
  const [file, setFile] = useState(null)
  const [validationError, setValidationError] = useState('')

  const update = (event) =>
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = (event) => {
    event.preventDefault()
    setValidationError('')
    if (values.eventDate > dateToday) {
      setValidationError('The event date cannot be in the future.')
      return
    }

    const formData = new FormData()
    Object.entries(values).forEach(([key, value]) => {
      if (key !== 'type' || allowType) formData.append(key, value)
    })
    if (file) formData.append('image', file)
    onSubmit(formData)
  }

  return (
    <form className="item-form" onSubmit={submit}>
      {validationError && <p className="field-error form-validation-error">{validationError}</p>}
      {allowType && (
        <fieldset className="type-toggle">
          <legend>What happened?</legend>
          <div className="type-options">
            {['lost', 'found'].map((type) => (
              <button
                className={`type-option${values.type === type ? ' selected' : ''}`}
                type="button"
                key={type}
                aria-pressed={values.type === type}
                onClick={() => setValues((current) => ({ ...current, type }))}
              >
                <span className="type-option-icon">{type === 'lost' ? '⌕' : '✳'}</span>
                <span><strong>{type === 'lost' ? 'I lost something' : 'I found something'}</strong><small>{type === 'lost' ? 'Help me find it' : 'Help it find its person'}</small></span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="form-grid">
        <FormInput
          label="What is it?"
          name="title"
          minLength={3}
          maxLength={100}
          required
          placeholder="e.g. Green canvas backpack"
          value={values.title}
          onChange={update}
        />
        <div className="form-field">
          <label htmlFor="item-category">Category</label>
          <select
            id="item-category"
            className="form-control"
            name="category"
            required
            value={values.category}
            onChange={update}
          >
            <option value="">Choose a category</option>
            {ITEM_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
        <FormInput
          label="Where?"
          name="location"
          maxLength={200}
          required
          placeholder="A place or nearby landmark"
          value={values.location}
          onChange={update}
        />
        <FormInput
          label={values.type === 'found' ? 'Date found' : 'Date lost'}
          name="eventDate"
          type="date"
          max={dateToday}
          required
          value={values.eventDate}
          onChange={update}
        />
      </div>
      <FormInput
        label="Tell us a little more"
        name="description"
        multiline
        minLength={10}
        maxLength={1000}
        rows={5}
        required
        placeholder="Color, brand, or other details that could help someone recognize it. Keep unique identifying details private."
        value={values.description}
        onChange={update}
      />
      <ImageUploader file={file} onChange={setFile} existingImage={item?.imageUrl || ''} />
      <div className="form-actions">
        <button className="button button-dark" disabled={busy}>
          {busy ? 'Saving report…' : submitLabel}
        </button>
        <span className="field-hint">Your report will be visible to the community.</span>
      </div>
    </form>
  )
}
