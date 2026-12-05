import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Send } from 'lucide-react'
import FormInput from '../../components/FormInput'
import ErrorAlert from '../../components/ErrorAlert'
import { extractApiError } from '../../services/api'
import {
  createRequest,
  REQUEST_CATEGORIES,
} from '../../services/requestService'

function CreateRequestPage() {
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validate = () => {
    const errors = {}
    if (!title.trim()) {
      errors.title = 'Title is required'
    }
    if (!category.trim()) {
      errors.category = 'Category is required'
    }
    if (!description.trim()) {
      errors.description = 'Description is required'
    }
    return errors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) {
      return
    }
    setSubmitError('')

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await createRequest({
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
      })

      navigate('/employee/requests', {
        replace: true,
        state: { successMessage: 'Service request submitted successfully.' },
      })
    } catch (error) {
      const parsed = extractApiError(error, 'Failed to submit service request')
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors)
      }
      setSubmitError(parsed.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/employee/requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Requests
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">
            Create Service Request
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Submit a new IT, HR, or facility request for review.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <ErrorAlert message={submitError} />

          <FormInput
            id="title"
            label="Request Title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setFieldErrors((prev) => ({ ...prev, title: '' }))
            }}
            placeholder="e.g. Laptop charger replacement"
            error={fieldErrors.title}
            disabled={isSubmitting}
          />

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setFieldErrors((prev) => ({ ...prev, category: '' }))
              }}
              disabled={isSubmitting}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-colors disabled:bg-slate-50 disabled:text-slate-500 ${
                fieldErrors.category
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
            >
              <option value="">Select a category</option>
              {REQUEST_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p className="mt-1.5 text-xs text-red-600">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                setFieldErrors((prev) => ({ ...prev, description: '' }))
              }}
              placeholder="Describe the issue or request in detail..."
              disabled={isSubmitting}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors disabled:bg-slate-50 disabled:text-slate-500 ${
                fieldErrors.description
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
            {fieldErrors.description && (
              <p className="mt-1.5 text-xs text-red-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              to="/employee/requests"
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateRequestPage
