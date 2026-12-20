import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/authContextCore'
import ErrorMessage from './ErrorMessage'
import Footer from './Footer'
import Navbar from './Navbar'

export default function Layout() {
  const { initializationError } = useAuth()
  return (
    <>
      <Navbar />
      {initializationError && (
        <div className="layout-alert">
          <ErrorMessage>{initializationError}</ErrorMessage>
        </div>
      )}
      <main className="page-main">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
