import { Navigate } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'

export default function ProtectedRoute({ role, children }) {
  const admin = useAdmin()
  return admin.token && admin.role === role ? children : <Navigate to="/login" replace />
}
