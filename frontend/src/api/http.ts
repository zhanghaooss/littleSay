import axios from 'axios'
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import type { ApiResponse } from '@shared/api'

const http: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    return config
  },
  (error: unknown) => {
    return Promise.reject(error)
  },
)

// Response interceptor — unwrap ApiResponse envelope
http.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<unknown>>) => {
    const res = response.data
    if (res.code !== 0) {
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    // Return the inner data directly so callers get typed data
    return res.data as unknown as AxiosResponse
  },
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const msg = error.response?.data?.message ?? error.message ?? '网络异常'
      return Promise.reject(new Error(msg))
    }
    return Promise.reject(error)
  },
)

export { http }
