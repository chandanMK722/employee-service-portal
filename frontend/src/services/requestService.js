import api from './api'

export const REQUEST_STATUSES = ['PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED']

export const REQUEST_CATEGORIES = ['IT', 'HR', 'Facility', 'Finance', 'Other']

export function formatDate(dateString) {
  if (!dateString) {
    return '—'
  }
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function computeRequestStats(requests = []) {
  const stats = {
    total: requests.length,
    pending: 0,
    inProgress: 0,
    approved: 0,
    rejected: 0,
  }

  for (const request of requests) {
    switch (request.status) {
      case 'PENDING':
        stats.pending += 1
        break
      case 'IN_PROGRESS':
        stats.inProgress += 1
        break
      case 'APPROVED':
        stats.approved += 1
        break
      case 'REJECTED':
        stats.rejected += 1
        break
      default:
        break
    }
  }

  return stats
}

export async function getMyRequests({ status, category } = {}) {
  const params = {}
  if (status && status !== 'ALL') {
    params.status = status
  }
  if (category && category.trim()) {
    params.category = category.trim()
  }

  const response = await api.get('/api/requests/my', { params })
  return response.data
}

export async function getRequestById(id) {
  const response = await api.get(`/api/requests/${id}`)
  return response.data
}

export async function createRequest({ title, description, category }) {
  const response = await api.post('/api/requests', {
    title,
    description,
    category,
  })
  return response.data
}

export async function cancelRequest(id) {
  const response = await api.delete(`/api/requests/${id}`)
  return response.data
}

export async function getAllRequests({ status, category } = {}) {
  const params = {}
  if (status && status !== 'ALL') {
    params.status = status
  }
  if (category && category.trim()) {
    params.category = category.trim()
  }

  const response = await api.get('/api/requests/admin', { params })
  return response.data
}

export async function getAdminRequestStats() {
  const response = await api.get('/api/requests/admin/stats')
  return response.data
}

export async function updateRequestStatus(id, { status, adminRemarks }) {
  const response = await api.patch(`/api/requests/admin/${id}/status`, {
    status,
    adminRemarks: adminRemarks?.trim() ? adminRemarks.trim() : null,
  })
  return response.data
}
