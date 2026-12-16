import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LanguageProvider } from './i18n/LanguageContext'
import { AdminProvider } from './context/AdminContext'
import { ShopProvider } from './context/ShopContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ShopPage from './pages/ShopPage'
import BookingPage from './pages/BookingPage'
import ConfirmationPage from './pages/ConfirmationPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import AdminDashboard from './pages/AdminDashboard'
import PlatformPage from './pages/PlatformPage'
import './App.css'

export default function App() {
  return (
    <LanguageProvider>
      <AdminProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="admin" element={<ProtectedRoute role="owner"><AdminDashboard /></ProtectedRoute>} />
              <Route path="platform" element={<ProtectedRoute role="platform"><PlatformPage /></ProtectedRoute>} />
            </Route>
            <Route path=":slug" element={<ShopProvider><Layout /></ShopProvider>}>
              <Route index element={<ShopPage />} />
              <Route path="book" element={<BookingPage />} />
              <Route path="confirmation" element={<ConfirmationPage />} />
              <Route path="my-appointments" element={<MyAppointmentsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AdminProvider>
    </LanguageProvider>
  )
}
