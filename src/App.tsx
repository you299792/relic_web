import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'

/** Shows a page only to someone who is signed in, or only to someone who isn't. */
function Only({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!!user !== signedIn) return <Navigate to={signedIn ? '/login' : '/'} replace />
  return children
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Only signedIn><Home /></Only>} />
      <Route path="/login" element={<Only signedIn={false}><Login /></Only>} />
      <Route path="/register" element={<Only signedIn={false}><Register /></Only>} />
      <Route path="/forgot-password" element={<Only signedIn={false}><ForgotPassword /></Only>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
