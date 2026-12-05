import { useCallback, useEffect, useState } from 'react'
import { extractApiError } from '../services/api'

export function useAsyncData(
  fetchFn,
  { initialData = null, fallbackError = 'Failed to load data' } = {},
) {
  const [data, setData] = useState(initialData)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const reload = useCallback(() => {
    setReloadToken((count) => count + 1)
  }, [])

  useEffect(() => {
    let active = true

    Promise.resolve()
      .then(() => {
        if (!active) return null
        setIsLoading(true)
        setError('')
        return fetchFn()
      })
      .then((result) => {
        if (!active) return
        setData(result)
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err, fallbackError).message)
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchFn, fallbackError, reloadToken])

  return { data, isLoading, error, reload }
}
