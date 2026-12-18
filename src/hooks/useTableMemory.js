import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Keeps a table's page, page size, search, filters and sorting while the app is open.
 * After a save in a modal the list is fetched again (and often re-mounted behind a loading spinner);
 * without this the table went back to page 1.
 * Kept per page address + table, in memory only (a browser refresh starts at page 1 again).
 */
const saved = new Map()

const KEEP = ['pageIndex', 'pageSize', 'globalFilter', 'filters', 'sortBy']

export const useTableMemory = name => {
  const { pathname } = useLocation()
  const key = `${pathname}|${name}`
  return {
    key,
    initialState: defaults => ({ ...defaults, ...(saved.get(key) || {}) }),
    options: {
      autoResetPage: false,
      autoResetFilters: false,
      autoResetGlobalFilter: false,
      autoResetSortBy: false,
    },
  }
}

/** call after useTable(...) */
export const useRememberTable = (memory, tableInstance) => {
  const { state, pageCount, gotoPage } = tableInstance
  const { pageIndex, pageSize, globalFilter, filters, sortBy } = state

  useEffect(() => {
    const keep = {}
    KEEP.forEach(k => {
      if (state[k] !== undefined) keep[k] = state[k]
    })
    saved.set(memory.key, keep)
  }, [memory.key, pageIndex, pageSize, globalFilter, filters, sortBy])

  // rows removed (or filtered out): stay on the last page that still exists
  useEffect(() => {
    if (pageCount > 0 && pageIndex > pageCount - 1) gotoPage(pageCount - 1)
  }, [pageCount, pageIndex])
}
