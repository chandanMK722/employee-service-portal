import { Loader2 } from 'lucide-react'

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-7 w-7',
  lg: 'h-10 w-10',
}

function LoadingSpinner({ message = 'Loading...', size = 'md' }) {
  const spinnerSize = SIZE_CLASSES[size] || SIZE_CLASSES.md

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
    >
      <Loader2 className={`${spinnerSize} animate-spin text-blue-600`} />
      {message && (
        <p className="mt-3 text-sm font-medium text-slate-500">{message}</p>
      )}
    </div>
  )
}

export default LoadingSpinner
