import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="not-found-page">
      <span className="not-found-mark">404</span>
      <span className="eyebrow">This page wandered off</span>
      <h1>Nothing to find here.</h1>
      <p>The page may have moved, or maybe it was never here. Let’s get you back on track.</p>
      <Link className="button button-dark" to="/">Back to FindIt</Link>
    </section>
  )
}
