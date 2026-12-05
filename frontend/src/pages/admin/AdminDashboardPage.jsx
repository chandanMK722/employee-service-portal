import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  RefreshCw,
  UserPlus,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
  formatDate,
  getAdminRequestStats,
  getAllRequests,
} from '../../services/requestService'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'

function AdminDashboardPage() {
  const { user } = useAuth()

  const fetchAdminDashboardData = useCallback(async () => {
    const [stats, requests] = await Promise.all([
      getAdminRequestStats(),
      getAllRequests(),
    ])
    return {
      stats: stats || { total: 0, byStatus: {}, byCategory: {} },
      requests: Array.isArray(requests) ? requests : [],
    }
  }, [])

  const {
    data,
    isLoading,
    error,
    reload: loadDashboard,
  } = useAsyncData(fetchAdminDashboardData, {
    initialData: { stats: { total: 0, byStatus: {}, byCategory: {} }, requests: [] },
    fallbackError: 'Failed to load admin dashboard data',
  })

  const { stats, requests } = data

  const recentRequests = useMemo(() => {
    return [...requests]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5)
  }, [requests])

  const byStatus = stats?.byStatus || {}
  const categoryEntries = Object.entries(stats?.byCategory || {})

  const statCards = [
    {
      label: 'Total Requests',
      value: stats?.total ?? 0,
      icon: FileText,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Pending Requests',
      value: byStatus.PENDING ?? 0,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'In Progress Requests',
      value: byStatus.IN_PROGRESS ?? 0,
      icon: RefreshCw,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Approved Requests',
      value: byStatus.APPROVED ?? 0,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Rejected Requests',
      value: byStatus.REJECTED ?? 0,
      icon: XCircle,
      accent: 'bg-red-50 text-red-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Welcome back{user?.email ? `, ${user.email}` : ''}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Monitor organization-wide service requests and review activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Register Employee
          </Link>
          <Link
            to="/admin/requests"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <ClipboardList className="h-4 w-4" />
            Manage Requests
          </Link>
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading admin dashboard..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadDashboard} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">
                      {card.label}
                    </span>
                    <div
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {card.value}
                  </p>
                </div>
              )
            })}
          </div>

          {categoryEntries.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Requests by Category
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {categoryEntries.map(([category, count]) => (
                  <span
                    key={category}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <span>{category}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 border border-slate-200">
                      {count}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Recent Service Requests
              </h3>
              <Link
                to="/admin/requests"
                className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                View all requests
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {recentRequests.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No service requests yet"
                  description="No employees have submitted service requests yet."
                />
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Title
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Requested By
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Category
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Submitted
                        </th>
                        <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {recentRequests.map((req) => (
                        <tr
                          key={req.id}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-5 py-4 text-sm font-medium text-slate-900 max-w-xs truncate">
                            {req.title}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {req.requestedBy}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {req.category}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500 whitespace-nowrap">
                            {formatDate(req.createdAt)}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <StatusBadge status={req.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <ul className="md:hidden divide-y divide-slate-200">
                  {recentRequests.map((req) => (
                    <li key={req.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">
                          {req.title}
                        </p>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="text-xs text-slate-600">
                        Requested by{' '}
                        <span className="font-medium">{req.requestedBy}</span>
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{req.category}</span>
                        <span>{formatDate(req.createdAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default AdminDashboardPage
