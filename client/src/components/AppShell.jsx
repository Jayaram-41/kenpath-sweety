import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Button } from './Button.jsx'

export function AppShell({ children }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function onSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <span className="app-brand">Sweety</span>
          <div className="app-header-actions">
            <span className="app-user">{user.name}</span>
            <Button variant="ghost" onClick={onSignOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <nav className="app-nav" aria-label="Main">
        <div className="app-nav-inner">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'app-tab is-active' : 'app-tab')}>
            Today
          </NavLink>
          <NavLink to="/reports" className={({ isActive }) => (isActive ? 'app-tab is-active' : 'app-tab')}>
            Reports
          </NavLink>
        </div>
      </nav>

      <main className="container app-main">{children}</main>
    </div>
  )
}
