import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/authContextCore'
import LoadingSpinner from './LoadingSpinner'

export default function AdminRoute() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSpinner label="Checking access" />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/forbidden" replace />
  return <Outlet />
}
