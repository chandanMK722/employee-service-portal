import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md p-8 rounded-xl shadow-sm border border-slate-200 text-center">
        <p className="text-5xl font-extrabold text-blue-600">404</p>
        <h1 className="mt-3 text-2xl font-bold text-slate-800">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/login"
          className="inline-block mt-6 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Login
        </Link>
      </div>
    </div>
  )
}

export default NotFoundPage
