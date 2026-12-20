import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import ItemCard from '../components/ItemCard'
import LoadingSpinner from '../components/LoadingSpinner'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../context/authContextCore'
import itemService from '../services/itemService'
import { errorMessage, unwrapList } from '../utils/apiData'

export default function HomePage() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    itemService
      .list({ page: 1, limit: 6 })
      .then((result) => {
        if (active) setItems(unwrapList(result))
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

  return (
    <>
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> Little things deserve a way home</span>
          <h1>Lost something?<br /><em>Let’s find it.</em></h1>
          <p>FindIt brings neighbors together to return the things that matter. Search nearby or share what you’ve found.</p>
          <SearchBar />
          <div className="hero-actions">
            <Link className="text-link" to="/items">Browse all reports <span aria-hidden="true">→</span></Link>
            {!user && <span className="hero-note">Kindness is closer than you think.</span>}
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of community lost-and-found objects">
          <div className="hero-sun" />
          <div className="hero-note-card note-card-one"><span className="object-icon object-key">⌁</span><strong>Keys found</strong><small>Maple Park · Today</small></div>
          <div className="hero-note-card note-card-two"><span className="object-icon object-bag">▱</span><strong>Blue tote bag</strong><small>Community center</small></div>
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-sticker">good<br />things<br />come back</div>
          <span className="hero-star star-one">✳</span>
          <span className="hero-star star-two">✦</span>
        </div>
      </section>

      <section className="section-block home-latest">
        <div className="section-heading">
          <div>
            <span className="eyebrow">From around the neighborhood</span>
            <h2>Recently reported</h2>
          </div>
          <Link className="text-link" to="/items">See all reports <span aria-hidden="true">→</span></Link>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? (
          <LoadingSpinner label="Finding the latest reports" />
        ) : items.length ? (
          <div className="item-grid">{items.slice(0, 6).map((item) => <ItemCard key={item._id || item.id} item={item} />)}</div>
        ) : !error ? (
          <div className="empty-state"><span className="empty-mark">✳</span><h3>A fresh start</h3><p>No reports yet. Be the first to help something find its way home.</p></div>
        ) : null}
      </section>

      <section className="community-callout">
        <div>
          <span className="eyebrow">Small act, big feeling</span>
          <h2>Found something that isn’t yours?</h2>
          <p>A few details can help the right person find it. Keep private identifying details for the claimant.</p>
        </div>
        <Link className="button button-light" to={user ? '/report' : '/register'}>
          {user ? 'Share what you found' : 'Join FindIt'} <span aria-hidden="true">↗</span>
        </Link>
      </section>
    </>
  )
}
