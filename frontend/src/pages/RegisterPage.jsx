import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  UserPlus,
} from 'lucide-react'
import AuthLayout from '../layouts/AuthLayout'
import FormInput from '../components/FormInput'
import { useAuth } from '../hooks/useAuth'
import { extractApiError } from '../services/api'
import { isValidEmail } from '../services/authService'

function RegisterPage() {
  const { registerEmployee } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [createdUser, setCreatedUser] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validate = () => {
    const errors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      errors.email = 'Email is required'
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = 'Enter a valid email address'
    }

    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match'
    }

    return errors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    setCreatedUser(null)

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const response = await registerEmployee({
        email: email.trim(),
        password,
      })
      setCreatedUser(response)
      setEmail('')
      setPassword('')
      setConfirmPassword('')
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to register employee')
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors)
      }
      setSubmitError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Register Employee Account"
      subtitle="Create login credentials for a new EMPLOYEE user"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {createdUser && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Employee account created</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                {createdUser.email} ({createdUser.role})
              </p>
            </div>
          </div>
        )}

        <FormInput
          id="email"
          label="Employee Email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setFieldErrors((prev) => ({ ...prev, email: '' }))
          }}
          placeholder="employee@company.com"
          autoComplete="off"
          error={fieldErrors.email}
          disabled={isSubmitting}
        />

        <FormInput
          id="password"
          label="Temporary Password"
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setFieldErrors((prev) => ({ ...prev, password: '' }))
          }}
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          error={fieldErrors.password}
          disabled={isSubmitting}
        />

        <FormInput
          id="confirmPassword"
          label="Confirm Password"
          type="password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
          }}
          placeholder="Re-enter password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          disabled={isSubmitting}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Registering...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Register Employee
            </>
          )}
        </button>

        <div className="pt-2 border-t border-slate-100 text-center">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Admin Dashboard
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}

export default RegisterPage
