import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function PagePlaceholder({ title, description, roleTag }) {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-lg p-8 rounded-xl shadow-sm border border-slate-200 text-center">
        {roleTag && (
          <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 rounded-full mb-3">
            {roleTag}
          </span>
        )}
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>

        {isAuthenticated && user && (
          <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
            <p className="text-xs text-slate-500">
              Signed in as <span className="font-medium text-slate-700">{user.email}</span>{' '}
              ({user.role})
            </p>
            <div className="flex items-center justify-center gap-3">
              {user.role === 'ADMIN' && (
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  Register Employee
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-900 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PagePlaceholder
