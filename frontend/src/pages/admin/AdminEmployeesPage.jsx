import { useCallback, useMemo, useState } from 'react'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Info,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import { extractApiError } from '../../services/api'
import { isValidEmail } from '../../services/authService'
import {
  createEmployee,
  deleteEmployee,
  getAllEmployees,
  updateEmployee,
} from '../../services/employeeService'
import FormInput from '../../components/FormInput'
import LoadingSpinner from '../../components/LoadingSpinner'
import EmptyState from '../../components/EmptyState'
import ErrorAlert from '../../components/ErrorAlert'
import ConfirmDialog from '../../components/ConfirmDialog'

const EMPTY_EMPLOYEE_FORM = {
  name: '',
  email: '',
  department: '',
  jobTitle: '',
}

const EMPTY_REGISTER_FORM = {
  email: '',
  password: '',
  confirmPassword: '',
}

function AdminEmployeesPage() {
  const { registerEmployee } = useAuth()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('ALL')
  const [successMessage, setSuccessMessage] = useState('')
  const [actionError, setActionError] = useState('')

  // Register User Account modal state (POST /api/auth/register)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [registerForm, setRegisterForm] = useState(EMPTY_REGISTER_FORM)
  const [registerErrors, setRegisterErrors] = useState({})
  const [registerSubmitError, setRegisterSubmitError] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  // Employee Directory CRUD modal state (POST/PUT /api/employees)
  const [employeeModalMode, setEmployeeModalMode] = useState(null) // 'create' | 'edit' | null
  const [editingEmployeeId, setEditingEmployeeId] = useState(null)
  const [employeeForm, setEmployeeForm] = useState(EMPTY_EMPLOYEE_FORM)
  const [employeeErrors, setEmployeeErrors] = useState({})
  const [employeeSubmitError, setEmployeeSubmitError] = useState('')
  const [isSavingEmployee, setIsSavingEmployee] = useState(false)

  // Delete confirmation state (DELETE /api/employees/{id})
  const [employeeToDelete, setEmployeeToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchEmployees = useCallback(async () => {
    const data = await getAllEmployees()
    return Array.isArray(data) ? data : []
  }, [])

  const {
    data: employees,
    isLoading,
    error,
    reload: loadEmployees,
  } = useAsyncData(fetchEmployees, {
    initialData: [],
    fallbackError: 'Failed to load employees',
  })

  const departments = useMemo(() => {
    const unique = new Set()
    for (const emp of employees) {
      if (emp.department && emp.department.trim()) {
        unique.add(emp.department.trim())
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b))
  }, [employees])

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return employees.filter((emp) => {
      const matchesDept =
        selectedDepartment === 'ALL' ||
        (emp.department || '').trim() === selectedDepartment

      if (!matchesDept) return false
      if (!query) return true

      const name = (emp.name || '').toLowerCase()
      const email = (emp.email || '').toLowerCase()
      return name.includes(query) || email.includes(query)
    })
  }, [employees, searchQuery, selectedDepartment])

  const hasActiveFilters =
    selectedDepartment !== 'ALL' || searchQuery.trim() !== ''

  const resetFilters = () => {
    setSelectedDepartment('ALL')
    setSearchQuery('')
  }

  // --- Registration handlers (reusing useAuth().registerEmployee) ---
  const openRegisterModal = () => {
    setRegisterForm(EMPTY_REGISTER_FORM)
    setRegisterErrors({})
    setRegisterSubmitError('')
    setIsRegisterOpen(true)
  }

  const closeRegisterModal = () => {
    if (isRegistering) return
    setIsRegisterOpen(false)
  }

  const validateRegisterForm = () => {
    const errors = {}
    const trimmedEmail = registerForm.email.trim()

    if (!trimmedEmail) {
      errors.email = 'Email is required'
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = 'Enter a valid email address'
    }

    if (!registerForm.password) {
      errors.password = 'Password is required'
    } else if (registerForm.password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }

    if (registerForm.confirmPassword !== registerForm.password) {
      errors.confirmPassword = 'Passwords do not match'
    }

    return errors
  }

  const handleRegisterSubmit = async (event) => {
    event.preventDefault()
    if (isRegistering) return
    setRegisterSubmitError('')

    const errors = validateRegisterForm()
    if (Object.keys(errors).length > 0) {
      setRegisterErrors(errors)
      return
    }

    setRegisterErrors({})
    setIsRegistering(true)

    try {
      const created = await registerEmployee({
        email: registerForm.email.trim(),
        password: registerForm.password,
      })
      setIsRegisterOpen(false)
      setSuccessMessage(
        `Login account registered for ${created.email} (${created.role}). Directory records are managed separately and were not modified.`,
      )
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to register employee')
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setRegisterErrors(parsed.fieldErrors)
      }
      setRegisterSubmitError(parsed.message)
    } finally {
      setIsRegistering(false)
    }
  }

  // --- Employee directory CRUD handlers (/api/employees) ---
  const openCreateEmployeeModal = () => {
    setEmployeeModalMode('create')
    setEditingEmployeeId(null)
    setEmployeeForm(EMPTY_EMPLOYEE_FORM)
    setEmployeeErrors({})
    setEmployeeSubmitError('')
  }

  const openEditEmployeeModal = (emp) => {
    setEmployeeModalMode('edit')
    setEditingEmployeeId(emp.id)
    setEmployeeForm({
      name: emp.name || '',
      email: emp.email || '',
      department: emp.department || '',
      jobTitle: emp.jobTitle || '',
    })
    setEmployeeErrors({})
    setEmployeeSubmitError('')
  }

  const closeEmployeeModal = () => {
    if (isSavingEmployee) return
    setEmployeeModalMode(null)
    setEditingEmployeeId(null)
  }

  const validateEmployeeForm = () => {
    const errors = {}
    if (!employeeForm.name.trim()) {
      errors.name = 'Name is required'
    }
    const trimmedEmail = employeeForm.email.trim()
    if (!trimmedEmail) {
      errors.email = 'Email is required'
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = 'Enter a valid email'
    }
    return errors
  }

  const handleEmployeeSubmit = async (event) => {
    event.preventDefault()
    if (isSavingEmployee) return
    setEmployeeSubmitError('')

    const errors = validateEmployeeForm()
    if (Object.keys(errors).length > 0) {
      setEmployeeErrors(errors)
      return
    }

    setEmployeeErrors({})
    setIsSavingEmployee(true)

    const payload = {
      name: employeeForm.name.trim(),
      email: employeeForm.email.trim(),
      department: employeeForm.department.trim(),
      jobTitle: employeeForm.jobTitle.trim(),
    }

    try {
      if (employeeModalMode === 'edit' && editingEmployeeId) {
        const updated = await updateEmployee(editingEmployeeId, payload)
        setSuccessMessage(`Employee "${updated.name}" updated successfully.`)
      } else {
        const created = await createEmployee(payload)
        setSuccessMessage(
          `Directory record added for "${created.name}". Note: This does not create portal login credentials.`,
        )
      }
      setEmployeeModalMode(null)
      setEditingEmployeeId(null)
      loadEmployees()
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to save employee')
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setEmployeeErrors(parsed.fieldErrors)
      }
      setEmployeeSubmitError(parsed.message)
    } finally {
      setIsSavingEmployee(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!employeeToDelete) return
    setActionError('')
    setIsDeleting(true)

    try {
      await deleteEmployee(employeeToDelete.id)
      setSuccessMessage(
        `Employee "${employeeToDelete.name}" removed from directory.`,
      )
      setEmployeeToDelete(null)
      loadEmployees()
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to delete employee').message)
      setEmployeeToDelete(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Employee Management
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage the employee directory and portal login accounts independently.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Employee Directory Records
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Stores employee profile details (name, email, department, and
                job title) in the directory. Adding an employee record does not
                automatically create login credentials.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={openCreateEmployeeModal}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Add Employee Record
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Employee Login Accounts
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Creates sign-in credentials (email and password with the
                EMPLOYEE role) for portal access. Registering a login account
                does not automatically create an employee directory record.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Register Login Account
            </button>
          </div>
        </div>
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

      {actionError && <ErrorAlert message={actionError} />}

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Employee Directory
            </h3>
            <p className="text-xs text-slate-500">
              Showing profile records stored in the employee directory.
            </p>
          </div>
          {!isLoading && !error && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {employees.length} {employees.length === 1 ? 'record' : 'records'}
            </span>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search employees by name or email..."
            aria-label="Search employees by name or email"
            className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="sm:w-56">
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            aria-label="Filter by department"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="ALL">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading employees..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={loadEmployees} />
      ) : filteredEmployees.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No matching employees"
            description="No employees match your current search or department filter."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <EmptyState
            title="No directory records found"
            description="No employee directory records exist yet. Add a directory record to display profiles here (login accounts are managed separately)."
            actionLabel="Add Employee Record"
            onAction={openCreateEmployeeModal}
          />
        )
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Name
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Email
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Department
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Job Title
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-slate-900">
                      {emp.name}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {emp.email}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {emp.department || '—'}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {emp.jobTitle || '—'}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditEmployeeModal(emp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmployeeToDelete(emp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {filteredEmployees.map((emp) => (
              <div
                key={emp.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {emp.name}
                    </h3>
                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-600 mt-0.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {emp.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    {emp.department || '—'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    {emp.jobTitle || '—'}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditEmployeeModal(emp)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmployeeToDelete(emp)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      </div>

      {/* Register Employee Account Modal (POST /api/auth/register) */}
      {isRegisterOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-modal-title"
          onClick={closeRegisterModal}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3
                  id="register-modal-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Register Employee Login Account
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Creates login credentials with the EMPLOYEE role
                </p>
              </div>
              <button
                type="button"
                onClick={closeRegisterModal}
                disabled={isRegistering}
                aria-label="Close registration modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleRegisterSubmit}
              noValidate
              className="p-6 space-y-4"
            >
              <ErrorAlert message={registerSubmitError} />

              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  This creates authentication credentials only and does not
                  automatically create an employee directory record.
                </span>
              </div>

              <FormInput
                id="reg-email"
                label="Employee Email"
                type="email"
                value={registerForm.email}
                onChange={(e) => {
                  setRegisterForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                  setRegisterErrors((prev) => ({ ...prev, email: '' }))
                }}
                placeholder="employee@company.com"
                autoComplete="off"
                error={registerErrors.email}
                disabled={isRegistering}
              />

              <FormInput
                id="reg-password"
                label="Password"
                type="password"
                value={registerForm.password}
                onChange={(e) => {
                  setRegisterForm((prev) => ({
                    ...prev,
                    password: e.target.value,
                  }))
                  setRegisterErrors((prev) => ({ ...prev, password: '' }))
                }}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                error={registerErrors.password}
                disabled={isRegistering}
              />

              <FormInput
                id="reg-confirm-password"
                label="Confirm Password"
                type="password"
                value={registerForm.confirmPassword}
                onChange={(e) => {
                  setRegisterForm((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                  setRegisterErrors((prev) => ({
                    ...prev,
                    confirmPassword: '',
                  }))
                }}
                placeholder="Re-enter password"
                autoComplete="new-password"
                error={registerErrors.confirmPassword}
                disabled={isRegistering}
              />

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeRegisterModal}
                  disabled={isRegistering}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isRegistering ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Register
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Employee Record Modal (POST/PUT /api/employees) */}
      {employeeModalMode && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-modal-title"
          onClick={closeEmployeeModal}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3
                id="employee-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {employeeModalMode === 'edit'
                  ? 'Edit Employee Directory Record'
                  : 'Add Employee Directory Record'}
              </h3>
              <button
                type="button"
                onClick={closeEmployeeModal}
                disabled={isSavingEmployee}
                aria-label="Close employee modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleEmployeeSubmit}
              noValidate
              className="p-6 space-y-4"
            >
              <ErrorAlert message={employeeSubmitError} />

              {employeeModalMode === 'create' && (
                <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
                  <span>
                    This saves a directory profile only and does not
                    automatically create portal login credentials.
                  </span>
                </div>
              )}

              <FormInput
                id="emp-name"
                label="Full Name"
                type="text"
                value={employeeForm.name}
                onChange={(e) => {
                  setEmployeeForm((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                  setEmployeeErrors((prev) => ({ ...prev, name: '' }))
                }}
                placeholder="e.g. Rahul Sharma"
                error={employeeErrors.name}
                disabled={isSavingEmployee}
              />

              <FormInput
                id="emp-email"
                label="Company Email"
                type="email"
                value={employeeForm.email}
                onChange={(e) => {
                  setEmployeeForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                  setEmployeeErrors((prev) => ({ ...prev, email: '' }))
                }}
                placeholder="rahul@company.com"
                error={employeeErrors.email}
                disabled={isSavingEmployee}
              />

              <FormInput
                id="emp-department"
                label="Department"
                type="text"
                value={employeeForm.department}
                onChange={(e) =>
                  setEmployeeForm((prev) => ({
                    ...prev,
                    department: e.target.value,
                  }))
                }
                placeholder="e.g. IT"
                error={employeeErrors.department}
                disabled={isSavingEmployee}
              />

              <FormInput
                id="emp-job-title"
                label="Job Title"
                type="text"
                value={employeeForm.jobTitle}
                onChange={(e) =>
                  setEmployeeForm((prev) => ({
                    ...prev,
                    jobTitle: e.target.value,
                  }))
                }
                placeholder="e.g. Software Developer"
                error={employeeErrors.jobTitle}
                disabled={isSavingEmployee}
              />

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEmployeeModal}
                  disabled={isSavingEmployee}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEmployee}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSavingEmployee ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : employeeModalMode === 'edit' ? (
                    'Save Changes'
                  ) : (
                    'Add Employee'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(employeeToDelete)}
        title="Delete Employee Record"
        message={
          employeeToDelete
            ? `Are you sure you want to delete "${employeeToDelete.name}" (${employeeToDelete.email}) from the employee directory?`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setEmployeeToDelete(null)
        }}
      />
    </div>
  )
}

export default AdminEmployeesPage
