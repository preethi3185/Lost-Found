import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function SearchBar({ initialValue = '', compact = false }) {
  const [search, setSearch] = useState(initialValue)
  const navigate = useNavigate()

  const submit = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    navigate(`/items${params.size ? `?${params}` : ''}`)
  }

  return (
    <form className={`search-bar${compact ? ' search-compact' : ''}`} onSubmit={submit}>
      <span aria-hidden="true">⌕</span>
      <input
        aria-label="Search lost and found reports"
        placeholder="Search for a wallet, keys, or anything..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <button className="button button-dark" type="submit">
        Search
      </button>
    </form>
  )
}
