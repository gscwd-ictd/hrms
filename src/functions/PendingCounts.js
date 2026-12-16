import { useCallback, useEffect, useState } from 'react'
import {
  getAcceptedApplicantsForPermanent,
  getPublicationsWithoutDbmCscCount,
} from 'helpers/backend_helper'

// RSP notification counts (sidebar / buttons):
//  - dbmCsc: publications in Results of Hiring whose hired applicant has no DBM-CSC details yet
//  - permanentOnboarding: accepted applicants waiting for Register Permanent Employee
export const PENDING_COUNTS_REFRESH = 'rsp-pending-counts-refresh'

/** ask every badge to reload (after saving DBM-CSC details or registering an employee) */
export const refreshPendingCounts = () =>
  window.dispatchEvent(new Event(PENDING_COUNTS_REFRESH))

export const usePendingCounts = (reloadKey = '') => {
  const [counts, setCounts] = useState({ dbmCsc: 0, permanentOnboarding: 0 })

  const load = useCallback(() => {
    getPublicationsWithoutDbmCscCount()
      .then(res => setCounts(c => ({ ...c, dbmCsc: Number(res?.count) || 0 })))
      .catch(() => null)
    getAcceptedApplicantsForPermanent()
      .then(res =>
        setCounts(c => ({
          ...c,
          permanentOnboarding: Array.isArray(res) ? res.length : 0,
        }))
      )
      .catch(() => null)
  }, [])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  useEffect(() => {
    window.addEventListener(PENDING_COUNTS_REFRESH, load)
    return () => window.removeEventListener(PENDING_COUNTS_REFRESH, load)
  }, [load])

  return counts
}

/** small red pill, hidden when 0 */
export const countBadgeText = n => (n > 99 ? '99+' : String(n))
