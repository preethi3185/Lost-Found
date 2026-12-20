import { useEffect, useState } from 'react'
import { imageUrl } from '../services/api'

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 2 * 1024 * 1024

export default function ImageUploader({ file, onChange, existingImage = '' }) {
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (preview.startsWith('blob:')) return () => URL.revokeObjectURL(preview)
    return undefined
  }, [preview])

  const activePreview = file ? preview : imageUrl(existingImage)

  const chooseFile = (event) => {
    const selected = event.target.files?.[0]
    setError('')
    if (!selected) return
    if (!allowedTypes.includes(selected.type)) {
      setError('Choose a JPEG, PNG, or WebP image.')
      event.target.value = ''
      setPreview('')
      onChange(null)
      return
    }
    if (selected.size > maxBytes) {
      setError('Image must be 2 MB or smaller.')
      event.target.value = ''
      setPreview('')
      onChange(null)
      return
    }
    setPreview(URL.createObjectURL(selected))
    onChange(selected)
  }

  return (
    <div className="form-field">
      <label htmlFor="item-image">Photo (optional)</label>
      <label className="upload-box" htmlFor="item-image">
        <input
          id="item-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={chooseFile}
        />
        {activePreview ? (
          <img className="upload-preview" src={activePreview} alt="Selected item preview" />
        ) : (
          <span className="upload-prompt">
            <strong>Choose a photo</strong>
            <small>JPEG, PNG or WebP · up to 2 MB</small>
          </span>
        )}
      </label>
      {file && (
        <button
          type="button"
          className="text-button"
          onClick={() => {
            onChange(null)
            setPreview('')
          }}
        >
          Remove selected photo
        </button>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
