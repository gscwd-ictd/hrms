import axios from 'axios'

const API_URL = process.env.REACT_APP_HRMS_DOMAIN

const axiosApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
})

axiosApi.interceptors.response.use(
  response => response,
  error => Promise.reject(error)
)

export async function getHris(url, config = {}) {
  return await axiosApi.get(url, { ...config }).then(response => response.data)
}

export async function postHris(url, data, config = {}) {
  return axiosApi
    .post(url, { ...data }, { ...config })
    .then(response => response.data)
}

export async function putHris(url, data, config = {}) {
  return axiosApi
    .put(url, { ...data }, { ...config })
    .then(response => response.data)
}

export async function patchHris(url, data, config = {}) {
  return axiosApi
    .patch(url, { ...data }, { ...config })
    .then(response => response.data)
}

export async function delHris(url, config = {}) {
  return await axiosApi
    .delete(url, { ...config })
    .then(response => response.data)
}

// delete request with body (used in deleting occupational duty and responsibility)
export async function delWithBodyHris(url, data, config = {}) {
  return await axiosApi
    .delete(url, { data: { ...data }, ...config })
    .then(response => response.data)
}

/** multipart upload of one file (field "file"), e.g. an employee photo / signature */
export async function putHrisFile(url, file, config = {}) {
  const formData = new FormData()
  formData.append('file', file)
  return await axiosApi
    .put(url, formData, {
      ...config,
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then(response => response.data)
}
