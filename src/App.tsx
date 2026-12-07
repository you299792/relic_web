import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Page from './components/Page'
import { useAuth } from './context/AuthContext'
import Account from './pages/Account'
import Collection from './pages/Collection'
import Collections from './pages/Collections'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import Item from './pages/Item'
import NewItem from './pages/NewItem'
import Login from './pages/Login'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'
import Tags from './pages/Tags'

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
      <Route element={<Only signedIn><Layout /></Only>}>
        <Route path="/" element={<Home />} />
        <Route path="/items/new" element={<NewItem />} />
        <Route path="/items/:id" element={<Item />} />
        <Route path="/search" element={<Page title="Search" subtitle="Find anything in your archive." />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/collections/:id" element={<Collection />} />
        <Route path="/relations" element={<Page title="Relations" subtitle="How your items connect." />} />
        <Route path="/tags" element={<Tags />} />
        <Route path="/trash" element={<Page title="Recently Deleted" subtitle="Items are kept for 30 days." />} />
        <Route path="/account" element={<Account />} />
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
