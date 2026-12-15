import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ROUTES, STORAGE_KEYS } from '../constants'
import { useAuth } from '../contexts/AuthContext'
import Layout from '../components/Layout/Layout'
import LoginPage from '../pages/LoginPage'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import DashboardPage from '../pages/DashboardPage'
import LookupPage from '../pages/LookupPage'
import AdminPage from '../pages/AdminPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = !!localStorage.getItem(STORAGE_KEYS.TOKEN)
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />
  return <>{children}</>
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth()
  // Logging out clears the user before the router leaves this page
  if (!user) return <Navigate to={ROUTES.LOGIN} replace />
  if (!isAdmin) return <Navigate to={ROUTES.DASHBOARD} replace />
  return <>{children}</>
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route
          path={ROUTES.CHANGE_PASSWORD}
          element={
            <ProtectedRoute>
              <ChangePasswordPage />
            </ProtectedRoute>
          }
        />
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
          <Route path={ROUTES.LOOKUP} element={<LookupPage />} />
          <Route path={ROUTES.ADMIN} element={<AdminRoute><AdminPage /></AdminRoute>} />
        </Route>
        <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
