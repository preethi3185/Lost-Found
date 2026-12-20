import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import FilterPanel from '../components/FilterPanel'
import ItemCard from '../components/ItemCard'
import LoadingSpinner from '../components/LoadingSpinner'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import itemService from '../services/itemService'
import { errorMessage, unwrapList } from '../utils/apiData'
import ITEM_CATEGORIES from '../utils/categories'

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryString = searchParams.toString()
  const filters = useMemo(() => {
    const params = new URLSearchParams(queryString)
    return {
      search: params.get('search') || '',
      type: params.get('type') || '',
      category: params.get('category') || '',
      location: params.get('location') || '',
    }
  }, [queryString])
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const [categories, setCategories] = useState(ITEM_CATEGORIES)
  const [categoryError, setCategoryError] = useState('')
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loadedQuery, setLoadedQuery] = useState(null)
  const [error, setError] = useState('')
  const loading = loadedQuery !== queryString

  useEffect(() => {
    let active = true
    itemService
      .categories()
      .then((result) => {
        const data = result?.data?.categories ?? result?.data ?? result
        if (!Array.isArray(data)) {
          throw new Error('The server returned an unexpected category response.')
        }
        if (active) setCategories(data)
      })
      .catch((requestError) => {
        if (active) {
          const message = requestError.response?.status === 404
            ? 'The categories endpoint is not implemented yet.'
            : errorMessage(requestError)
          setCategoryError(`${message} Using the configured category list for now.`)
        }
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(queryString)
    const request = itemService.list({
      search: params.get('search') || '',
      type: params.get('type') || '',
      category: params.get('category') || '',
      location: params.get('location') || '',
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: 10,
    })

    request
      .then((result) => {
        if (!active) return
        const list = unwrapList(result)
        const metadata = result.data && !Array.isArray(result.data) ? result.data : result
        const nextTotal = Number(metadata.total) || list.length
        setItems(list)
        setTotal(nextTotal)
        setTotalPages(Math.max(1, Number(metadata.totalPages) || Math.ceil(nextTotal / 10)))
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoadedQuery(queryString)
      })
    return () => {
      active = false
    }
  }, [queryString])

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  const resetFilters = () => setSearchParams({})

  return (
    <section className="browse-page">
      <div className="page-heading browse-heading">
        <div>
          <span className="eyebrow">The neighborhood board</span>
          <h1>Browse reports</h1>
          <p>Maybe someone has already spotted what you’re looking for.</p>
        </div>
        <div className="browse-count"><strong>{total}</strong><span>reports shared</span></div>
      </div>
      <SearchBar initialValue={filters.search} compact />
      <FilterPanel
        filters={filters}
        categories={categories}
        onChange={updateFilter}
        onReset={resetFilters}
      />
      {categoryError && <p className="field-hint category-note">{categoryError}</p>}
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <LoadingSpinner label="Looking through reports" />
      ) : items.length ? (
        <>
          <div className="item-grid">{items.map((item) => <ItemCard key={item._id || item.id} item={item} />)}</div>
          <Pagination page={page} totalPages={totalPages} onChange={(nextPage) => updateFilter('page', String(nextPage))} />
        </>
      ) : !error ? (
        <div className="empty-state browse-empty">
          <span className="empty-mark">⌕</span>
          <h2>No matches just yet</h2>
          <p>Try a different search or clear a filter. The right item may still be on its way.</p>
          <button className="button button-secondary" type="button" onClick={resetFilters}>Clear filters</button>
        </div>
      ) : null}
    </section>
  )
}
