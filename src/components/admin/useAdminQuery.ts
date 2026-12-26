'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

type QueryResult<T> = { data: T[] | null; error: { message: string } | null }

/** Latest-only read; a slow previous filter must never overwrite the active queue. */
export function useAdminQuery<T>(query: () => PromiseLike<QueryResult<T>>) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(0)
  const load = useCallback(async () => {
    const current = ++request.current
    setLoading(true)
    setError(null)
    try {
      const result = await query()
      if (current !== request.current) return
      if (result.error) throw new Error(result.error.message)
      setRows(result.data ?? [])
    } catch (err) {
      if (current === request.current) setError(err instanceof Error ? err.message : 'Imeshindikana kupakia.')
    } finally {
      if (current === request.current) setLoading(false)
    }
  }, [query])
  useEffect(() => {
    void load()
    return () => { request.current++ }
  }, [load])
  return { rows, loading, error, load }
}

/** Avoid silently truncating aggregates or queues at the API's maximum page size. */
export async function readAdminPages<T>(
  read: (from: number, to: number) => PromiseLike<QueryResult<T>>,
  pageSize = 500
): Promise<QueryResult<T>> {
  const rows: T[] = []
  for (let from = 0; ; from += pageSize) {
    const result = await read(from, from + pageSize - 1)
    if (result.error) return { data: null, error: result.error }
    const page = result.data ?? []
    rows.push(...page)
    if (page.length < pageSize) return { data: rows, error: null }
  }
}
