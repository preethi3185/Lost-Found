import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminRoute from './components/AdminRoute'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import AdminDashboardPage from './pages/AdminDashboardPage'
import BrowsePage from './pages/BrowsePage'
import ClaimDetailPage from './pages/ClaimDetailPage'
import DashboardPage from './pages/DashboardPage'
import EditItemPage from './pages/EditItemPage'
import ForbiddenPage from './pages/ForbiddenPage'
import HomePage from './pages/HomePage'
import ItemDetailPage from './pages/ItemDetailPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import NotFoundPage from './pages/NotFoundPage'
import ReportItemPage from './pages/ReportItemPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="items" element={<BrowsePage />} />
            <Route path="items/:id" element={<ItemDetailPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="forbidden" element={<ForbiddenPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="report" element={<ReportItemPage />} />
              <Route path="items/:id/edit" element={<EditItemPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="claims/:id" element={<ClaimDetailPage />} />
            </Route>
            <Route element={<AdminRoute />}>
              <Route path="admin" element={<AdminDashboardPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
