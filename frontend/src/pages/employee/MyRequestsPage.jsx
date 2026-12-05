import { useCallback, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, Eye, PlusCircle, X } from 'lucide-react'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
  formatDate,
  getMyRequests,
} from '../../services/requestService'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'

const FILTER_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

function MyRequestsPage() {
  const location = useLocation()
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [successMessage, setSuccessMessage] = useState(
    location.state?.successMessage || '',
  )

  const fetchFilteredRequests = useCallback(async () => {
    const data = await getMyRequests({ status: selectedStatus })
    return Array.isArray(data)
      ? [...data].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
        )
      : []
  }, [selectedStatus])

  const {
    data: requests,
    isLoading,
    error,
    reload: loadRequests,
  } = useAsyncData(fetchFilteredRequests, {
    initialData: [],
    fallbackError: 'Failed to fetch your requests',
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            My Service Requests
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            View, filter, and inspect the status of your submitted requests.
          </p>
        </div>

        <Link
          to="/employee/requests/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          Create Request
        </Link>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter requests by status"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = selectedStatus === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setSelectedStatus(option.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors border ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading your requests..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadRequests} />
      ) : requests.length === 0 ? (
        selectedStatus === 'ALL' ? (
          <EmptyState
            title="No requests found"
            description="You have not created any service requests yet."
            actionLabel="Create Request"
            actionTo="/employee/requests/new"
          />
        ) : (
          <EmptyState
            title={`No ${selectedStatus.replace('_', ' ').toLowerCase()} requests`}
            description="No requests match the selected status filter."
            actionLabel="Show All Requests"
            onAction={() => setSelectedStatus('ALL')}
          />
        )
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Title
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
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4 text-sm font-medium text-slate-900 max-w-xs truncate">
                      {req.title}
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
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <Link
                        to={`/employee/requests/${req.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        <Eye className="h-4 w-4" />
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {requests.map((req) => (
              <Link
                key={req.id}
                to={`/employee/requests/${req.id}`}
                className="block bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {req.title}
                  </h3>
                  <StatusBadge status={req.status} />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                  <span>{req.category}</span>
                  <span>{formatDate(req.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default MyRequestsPage
