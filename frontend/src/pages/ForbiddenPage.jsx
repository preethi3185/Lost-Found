import { Link } from 'react-router-dom'

export default function ForbiddenPage() {
  return (
    <section className="not-found-page">
      <span className="not-found-mark">403</span>
      <span className="eyebrow">This corner is for admins</span>
      <h1>You don’t have access to this page.</h1>
      <p>Your account is still welcome everywhere else in the FindIt community.</p>
      <Link className="button button-dark" to="/dashboard">Back to your dashboard</Link>
    </section>
  )
}
