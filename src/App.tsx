import { useState, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/AuthContext'
import About from './pages/About'
import Account from './pages/Account'
import Collection from './pages/Collection'
import Collections from './pages/Collections'
import ForgotPassword from './pages/ForgotPassword'
import Help from './pages/Help'
import Hidden from './pages/Hidden'
import Home from './pages/Home'
import Item from './pages/Item'
import Landing from './pages/Landing'
import { hasAuthResult } from './lib/auth-link'
import NewItem from './pages/NewItem'
import Privacy from './pages/Privacy'
import Login from './pages/Login'
import Register from './pages/Register'
import Relations from './pages/Relations'
import ResetPassword from './pages/ResetPassword'
import Search from './pages/Search'
import Tags from './pages/Tags'
import Trash from './pages/Trash'

/** Shows a page only to someone who is signed in, or only to someone who isn't. */
function Only({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!!user !== signedIn) return <Navigate to={signedIn ? '/login' : '/'} replace />
  return children
}

/**
 * The app for someone signed in. A visitor sees the front page at "/", and signs in for the rest.
 * Someone who has just signed out goes to the sign-in page. Anyone may read the privacy policy.
 */
function AppOrLanding() {
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()
  const [wasSignedIn, setWasSignedIn] = useState(false)
  if (user && !wasSignedIn) setWasSignedIn(true)
  if (loading) return null
  if (user) return <Layout />
  if (!wasSignedIn && pathname === '/privacy') return <Privacy />
  if (wasSignedIn || pathname !== '/') return <Navigate to="/login" replace />
  // A sign-in link that came back here instead of to the sign-in page
  if (hasAuthResult(search)) return <Navigate to={`/login${search}`} replace />
  return <Landing />
}

function App() {
  return (
    <Routes>
      <Route element={<AppOrLanding />}>
        <Route path="/" element={<Home />} />
        <Route path="/items/new" element={<NewItem />} />
        <Route path="/items/:id" element={<Item />} />
        <Route path="/search" element={<Search />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/collections/:id" element={<Collection />} />
        <Route path="/relations" element={<Relations />} />
        <Route path="/tags" element={<Tags />} />
        <Route path="/hidden" element={<Hidden />} />
        <Route path="/trash" element={<Trash />} />
        <Route path="/account" element={<Account />} />
        <Route path="/help" element={<Help />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
      </Route>
      <Route path="/login" element={<Only signedIn={false}><Login /></Only>} />
      <Route path="/register" element={<Only signedIn={false}><Register /></Only>} />
      <Route path="/forgot-password" element={<Only signedIn={false}><ForgotPassword /></Only>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
