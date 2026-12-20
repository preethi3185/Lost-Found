import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark">f</span>
          <span>findit<span className="brand-period">.</span></span>
        </Link>
        <p>A little care goes a long way. Help good things find their way home.</p>
        <span className="footer-note">Made for the moments that matter.</span>
      </div>
    </footer>
  )
}
