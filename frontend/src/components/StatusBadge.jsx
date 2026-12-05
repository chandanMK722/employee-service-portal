import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react'

const STATUS_STYLES = {
  PENDING: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: Clock,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    Icon: RefreshCw,
  },
  APPROVED: {
    label: 'Approved',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-700 border-red-200',
    Icon: XCircle,
  },
}

function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  }
  const { label, classes, Icon } = config

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  )
}

export default StatusBadge
