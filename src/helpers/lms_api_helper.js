import axios from 'axios'

// LMS api (gscwd-ictd/api, apps/lms), e.g. http://172.20.110.60:4105/api/lms/
const API_URL = process.env.REACT_APP_LMS_DOMAIN

const axiosApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
})

export async function getLms(url, config = {}) {
  return await axiosApi.get(url, { ...config }).then(response => response.data)
}

/** completed LMS trainings and other trainings of one employee */
export const getLmsTrainingsOfEmployee = employeeId =>
  getLms(`v1/employee/${employeeId}/trainings`)
