import { useCallback, useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Eye,
  MessageSquare,
  RefreshCw,
  Search,
  Tag,
  User,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react'
import { useAsyncData } from '../../hooks/useAsyncData'
import { extractApiError } from '../../services/api'
import {
  formatDate,
  getAllRequests,
  getRequestById,
  REQUEST_CATEGORIES,
  updateRequestStatus,
} from '../../services/requestService'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'
import ConfirmDialog from '../../components/ConfirmDialog'

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

const STATUS_ACTION_LABELS = {
  IN_PROGRESS: 'Mark In Progress',
  APPROVED: 'Approve',
  REJECTED: 'Reject',
}

function AdminRequestsPage() {
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [activeRequest, setActiveRequest] = useState(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [adminRemarks, setAdminRemarks] = useState('')

  const [pendingAction, setPendingAction] = useState(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [updateError, setUpdateError] = useState('')

  const fetchRequests = useCallback(async () => {
    const data = await getAllRequests({
      status: selectedStatus,
      category: selectedCategory === 'ALL' ? '' : selectedCategory,
    })
    return Array.isArray(data)
      ? [...data].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
        )
      : []
  }, [selectedStatus, selectedCategory])

  const {
    data: requests,
    isLoading,
    error,
    reload: loadRequests,
  } = useAsyncData(fetchRequests, {
    initialData: [],
    fallbackError: 'Failed to load service requests',
  })

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) {
      return requests
    }
    return requests.filter((req) => {
      const title = (req.title || '').toLowerCase()
      const requester = (req.requestedBy || '').toLowerCase()
      return title.includes(query) || requester.includes(query)
    })
  }, [requests, searchQuery])

  const openRequestDetails = async (request) => {
    setActiveRequest(request)
    setAdminRemarks(request.adminRemarks || '')
    setDetailsError('')
    setUpdateError('')
    setIsLoadingDetails(true)

    try {
      const fresh = await getRequestById(request.id)
      setActiveRequest(fresh)
      setAdminRemarks(fresh.adminRemarks || '')
    } catch (err) {
      setDetailsError(
        extractApiError(err, 'Failed to refresh request details').message,
      )
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const closeReviewModal = () => {
    if (isUpdating) return
    setActiveRequest(null)
    setPendingAction(null)
    setDetailsError('')
    setUpdateError('')
  }

  const handleConfirmStatusUpdate = async () => {
    if (!activeRequest || !pendingAction) return

    setUpdateError('')
    setIsUpdating(true)

    try {
      const updated = await updateRequestStatus(activeRequest.id, {
        status: pendingAction,
        adminRemarks,
      })

      setSuccessMessage(
        `Request "${updated.title}" updated to ${updated.status.replace('_', ' ')}.`,
      )
      setPendingAction(null)
      setActiveRequest(null)
      loadRequests()
    } catch (err) {
      setUpdateError(
        extractApiError(err, 'Failed to update request status').message,
      )
      setPendingAction(null)
    } finally {
      setIsUpdating(false)
    }
  }

  const resetFilters = () => {
    setSelectedStatus('ALL')
    setSelectedCategory('ALL')
    setSearchQuery('')
  }

  const hasActiveFilters =
    selectedStatus !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    searchQuery.trim() !== ''

  const canModifyActiveRequest =
    activeRequest &&
    activeRequest.status !== 'APPROVED' &&
    activeRequest.status !== 'REJECTED'

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Manage Service Requests
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Review employee requests, filter by status or category, and approve or
          reject submissions.
        </p>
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

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title or employee email..."
              aria-label="Search requests by title or employee"
              className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="sm:w-52">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">All Categories</option>
              {REQUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter requests by status"
        >
          {STATUS_FILTERS.map((option) => {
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
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading service requests..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadRequests} />
      ) : filteredRequests.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No matching requests"
            description="No service requests match your current filters or search query."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <EmptyState
            title="No service requests found"
            description="No employees have submitted service requests yet."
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
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRequests.map((req) => (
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
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openRequestDetails(req)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {filteredRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {req.title}
                  </h3>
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
                <button
                  type="button"
                  onClick={() => openRequestDetails(req)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Review Request
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {activeRequest && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          onClick={closeReviewModal}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={activeRequest.status} />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Tag className="h-3.5 w-3.5" />
                    {activeRequest.category}
                  </span>
                </div>
                <h3
                  id="review-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {activeRequest.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeReviewModal}
                disabled={isUpdating}
                aria-label="Close request details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {isLoadingDetails ? (
                <LoadingSpinner
                  size="sm"
                  message="Loading latest request details..."
                />
              ) : (
                <>
                  {detailsError && <ErrorAlert message={detailsError} />}
                  {updateError && <ErrorAlert message={updateError} />}

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" />
                      Requested by{' '}
                      <strong className="font-medium text-slate-700">
                        {activeRequest.requestedBy}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Submitted {formatDate(activeRequest.createdAt)}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Description
                    </h4>
                    <p className="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {activeRequest.description}
                    </p>
                  </div>

                  {canModifyActiveRequest ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4">
                      <div>
                        <label
                          htmlFor="adminRemarks"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Admin Remarks (Optional)
                        </label>
                        <textarea
                          id="adminRemarks"
                          rows={3}
                          value={adminRemarks}
                          onChange={(e) => setAdminRemarks(e.target.value)}
                          placeholder="Add notes or resolution details for the employee..."
                          disabled={isUpdating}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2.5">
                        {activeRequest.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => setPendingAction('IN_PROGRESS')}
                            disabled={isUpdating}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 transition-colors"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Mark In Progress
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingAction('REJECTED')}
                          disabled={isUpdating}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction('APPROVED')}
                          disabled={isUpdating}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                      <div className="flex items-start gap-2.5 text-sm">
                        <MessageSquare className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-slate-700">
                            Admin Remarks
                          </p>
                          <p className="mt-0.5 text-slate-600">
                            {activeRequest.adminRemarks &&
                            activeRequest.adminRemarks.trim()
                              ? activeRequest.adminRemarks
                              : 'No admin remarks recorded.'}
                          </p>
                        </div>
                      </div>

                      {(activeRequest.reviewedBy || activeRequest.updatedAt) && (
                        <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-4 text-xs text-slate-500">
                          {activeRequest.reviewedBy && (
                            <span className="inline-flex items-center gap-1.5">
                              <UserCheck className="h-3.5 w-3.5" />
                              Reviewed by{' '}
                              <strong className="font-medium text-slate-700">
                                {activeRequest.reviewedBy}
                              </strong>
                            </span>
                          )}
                          {activeRequest.updatedAt && (
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5" />
                              Updated {formatDate(activeRequest.updatedAt)}
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-slate-500">
                        This request is finalized ({activeRequest.status}) and
                        cannot be modified.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title="Confirm Status Update"
        message={
          pendingAction
            ? `Are you sure you want to ${STATUS_ACTION_LABELS[pendingAction].toLowerCase()} "${activeRequest?.title}"?${
                pendingAction === 'APPROVED' || pendingAction === 'REJECTED'
                  ? ' Finalized decisions cannot be changed later.'
                  : ''
              }`
            : ''
        }
        confirmLabel={
          pendingAction ? STATUS_ACTION_LABELS[pendingAction] : 'Confirm'
        }
        cancelLabel="Cancel"
        variant={pendingAction === 'REJECTED' ? 'danger' : 'primary'}
        isLoading={isUpdating}
        onConfirm={handleConfirmStatusUpdate}
        onCancel={() => {
          if (!isUpdating) setPendingAction(null)
        }}
      />
    </div>
  )
}

export default AdminRequestsPage
