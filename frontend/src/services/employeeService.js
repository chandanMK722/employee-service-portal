import api from './api'

export async function getAllEmployees() {
  const response = await api.get('/api/employees')
  return response.data
}

export async function createEmployee({ name, email, department, jobTitle }) {
  const response = await api.post('/api/employees', {
    name,
    email,
    department,
    jobTitle,
  })
  return response.data
}

export async function updateEmployee(
  id,
  { name, email, department, jobTitle },
) {
  const response = await api.put(`/api/employees/${id}`, {
    name,
    email,
    department,
    jobTitle,
  })
  return response.data
}

export async function deleteEmployee(id) {
  const response = await api.delete(`/api/employees/${id}`)
  return response.data
}
