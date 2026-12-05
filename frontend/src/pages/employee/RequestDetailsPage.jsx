import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Tag,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useAsyncData } from '../../hooks/useAsyncData'
import { extractApiError } from '../../services/api'
import {
  cancelRequest,
  formatDate,
  getRequestById,
} from '../../services/requestService'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'
import ConfirmDialog from '../../components/ConfirmDialog'

function getStatusSteps(status) {
  const isFinalized = status === 'APPROVED' || status === 'REJECTED'

  const finalLabel =
    status === 'APPROVED'
      ? 'Approved'
      : status === 'REJECTED'
        ? 'Rejected'
        : 'Approved / Rejected'

  const finalState =
    status === 'APPROVED'
      ? 'approved'
      : status === 'REJECTED'
        ? 'rejected'
        : 'upcoming'

  return [
    {
      key: 'PENDING',
      label: 'Pending',
      sublabel: status === 'PENDING' ? 'Current stage' : 'Submitted',
      state: status === 'PENDING' ? 'current-pending' : 'completed',
      Icon: Clock,
    },
    {
      key: 'IN_PROGRESS',
      label: 'In Progress',
      sublabel:
        status === 'IN_PROGRESS'
          ? 'Current stage'
          : isFinalized
            ? 'Reviewed'
            : 'Under review',
      state:
        status === 'IN_PROGRESS'
          ? 'current-progress'
          : isFinalized
            ? 'completed'
            : 'upcoming',
      Icon: RefreshCw,
    },
    {
      key: 'DECISION',
      label: finalLabel,
      sublabel: isFinalized ? 'Final decision' : 'Awaiting decision',
      state: finalState,
      Icon:
        status === 'APPROVED'
          ? CheckCircle2
          : status === 'REJECTED'
            ? XCircle
            : CheckCircle2,
    },
  ]
}

const STEP_BADGE_CLASSES = {
  completed: 'bg-slate-800 text-white border-slate-800',
  'current-pending':
    'bg-amber-50 text-amber-700 border-amber-400 ring-4 ring-amber-100',
  'current-progress':
    'bg-blue-50 text-blue-700 border-blue-500 ring-4 ring-blue-100',
  approved:
    'bg-emerald-50 text-emerald-700 border-emerald-500 ring-4 ring-emerald-100',
  rejected: 'bg-red-50 text-red-700 border-red-500 ring-4 ring-red-100',
  upcoming: 'bg-white text-slate-400 border-slate-300',
}

function RequestDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const fetchRequestDetails = useCallback(() => getRequestById(id), [id])

  const {
    data: request,
    isLoading,
    error,
    reload: loadRequest,
  } = useAsyncData(fetchRequestDetails, {
    initialData: null,
    fallbackError: 'Failed to load service request details',
  })

  const handleConfirmCancel = async () => {
    setCancelError('')
    setIsCancelling(true)
    try {
      await cancelRequest(id)
      navigate('/employee/requests', {
        replace: true,
        state: { successMessage: 'Service request cancelled successfully.' },
      })
    } catch (err) {
      setCancelError(extractApiError(err, 'Failed to cancel request').message)
      setIsConfirmOpen(false)
    } finally {
      setIsCancelling(false)
    }
  }

  const steps = request ? getStatusSteps(request.status) : []

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/employee/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Requests
        </Link>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading request details..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadRequest} />
      ) : !request ? (
        <EmptyState
          title="Request not found"
          description="The requested service request could not be found."
          actionLabel="Back to My Requests"
          actionTo="/employee/requests"
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={request.status} />
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Tag className="h-3.5 w-3.5" />
                  {request.category}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900">
                {request.title}
              </h2>
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Submitted on {formatDate(request.createdAt)}
              </p>
            </div>

            {request.status === 'PENDING' && (
              <button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors shrink-0"
              >
                <Trash2 className="h-4 w-4" />
                Cancel Request
              </button>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {cancelError && <ErrorAlert message={cancelError} />}

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Status Progression
              </h3>
              <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {steps.map((step, index) => {
                  const Icon = step.state === 'completed' ? Check : step.Icon
                  const badgeClass =
                    STEP_BADGE_CLASSES[step.state] || STEP_BADGE_CLASSES.upcoming
                  const isHighlighted =
                    step.state !== 'upcoming' && step.state !== 'completed'

                  return (
                    <li
                      key={step.key}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                        isHighlighted
                          ? 'border-slate-300 bg-slate-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${badgeClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400 font-medium">
                          Step {index + 1}
                        </p>
                        <p
                          className={`text-sm font-semibold truncate ${
                            step.state === 'upcoming'
                              ? 'text-slate-500'
                              : 'text-slate-900'
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-xs text-slate-500">{step.sublabel}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h3>
              <p className="mt-2 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {request.description}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Admin Review & Updates
              </h3>

              <div className="flex items-start gap-2.5 text-sm">
                <MessageSquare className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-slate-700">Admin Remarks</p>
                  <p className="mt-0.5 text-slate-600">
                    {request.adminRemarks && request.adminRemarks.trim()
                      ? request.adminRemarks
                      : 'No admin remarks yet.'}
                  </p>
                </div>
              </div>

              {(request.reviewedBy || request.updatedAt) && (
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-xs text-slate-500">
                  {request.reviewedBy && (
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5" />
                      Reviewed by{' '}
                      <strong className="font-medium text-slate-700">
                        {request.reviewedBy}
                      </strong>
                    </span>
                  )}
                  {request.updatedAt && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Last updated {formatDate(request.updatedAt)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Cancel Service Request"
        message="Are you sure you want to cancel this pending request? This action cannot be undone."
        confirmLabel="Yes, Cancel Request"
        cancelLabel="Keep Request"
        variant="danger"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  )
}

export default RequestDetailsPage
