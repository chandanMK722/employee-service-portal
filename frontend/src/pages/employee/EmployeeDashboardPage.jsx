import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  PlusCircle,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
  computeRequestStats,
  formatDate,
  getMyRequests,
} from '../../services/requestService'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'

function EmployeeDashboardPage() {
  const { user } = useAuth()

  const fetchDashboardRequests = useCallback(async () => {
    const data = await getMyRequests()
    return Array.isArray(data) ? data : []
  }, [])

  const {
    data: requests,
    isLoading,
    error,
    reload: loadRequests,
  } = useAsyncData(fetchDashboardRequests, {
    initialData: [],
    fallbackError: 'Failed to load dashboard data',
  })

  const stats = useMemo(() => computeRequestStats(requests), [requests])

  const recentRequests = useMemo(() => {
    return [...requests]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5)
  }, [requests])

  const statCards = [
    {
      label: 'Total Requests',
      value: stats.total,
      icon: FileText,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: RefreshCw,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Approved',
      value: stats.approved,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Rejected',
      value: stats.rejected,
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
            Manage and track your service requests.
          </p>
        </div>

        <Link
          to="/employee/requests/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          Create New Request
        </Link>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading your service requests..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadRequests} />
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

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Recent Service Requests
              </h3>
              <Link
                to="/employee/requests"
                className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {recentRequests.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No service requests yet"
                  description="You haven't submitted any requests yet. Create your first request to get started."
                  actionLabel="Create Request"
                  actionTo="/employee/requests/new"
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {recentRequests.map((req) => (
                  <li key={req.id}>
                    <Link
                      to={`/employee/requests/${req.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {req.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {req.category} • Submitted {formatDate(req.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <StatusBadge status={req.status} />
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default EmployeeDashboardPage
