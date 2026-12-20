import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/authContextCore'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)
  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="FindIt home">
          <span className="brand-mark">f</span>
          <span>findit<span className="brand-period">.</span></span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? '×' : '☰'}
        </button>
        <nav className={`main-nav${menuOpen ? ' nav-open' : ''}`} aria-label="Main navigation">
          <NavLink className={linkClass} to="/items" onClick={closeMenu}>
            Browse items
          </NavLink>
          {user ? (
            <>
              <NavLink className={linkClass} to="/dashboard" onClick={closeMenu}>
                My dashboard
              </NavLink>
              {user.role === 'admin' && (
                <NavLink className={linkClass} to="/admin" onClick={closeMenu}>
                  Admin
                </NavLink>
              )}
              <Link className="button button-small button-dark nav-report" to="/report" onClick={closeMenu}>
                Report an item <span aria-hidden="true">↗</span>
              </Link>
              <button
                className="nav-link nav-logout"
                type="button"
                onClick={() => {
                  logout()
                  closeMenu()
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink className={linkClass} to="/login" onClick={closeMenu}>
                Log in
              </NavLink>
              <Link className="button button-small button-dark" to="/register" onClick={closeMenu}>
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
