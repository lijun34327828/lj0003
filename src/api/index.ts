import type { ApiResponse } from '@/types'

const API_BASE = '/api'

class ApiClient {
  private userId: string = 'user-001'

  setUserId(id: string) {
    this.userId = id
  }

  getUserId(): string {
    return this.userId
  }

  private getHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      'x-user-id': this.userId,
    }
  }

  private async request<T = any>(
    url: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
        },
      })

      const data = await response.json()
      return data as ApiResponse<T>
    } catch (error) {
      console.error('API request error:', error)
      return {
        success: false,
        error: '网络请求失败',
      }
    }
  }

  get<T = any>(url: string): Promise<ApiResponse<T>> {
    return this.request<T>(url, { method: 'GET' })
  }

  post<T = any>(url: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  put<T = any>(url: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  delete<T = any>(url: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'DELETE',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  auth = {
    login: (username?: string, userId?: string) =>
      this.post('/auth/login', { username, userId }),
    me: () => this.get('/auth/me'),
    listUsers: () => this.get('/auth/users/list'),
    getUser: (id: string) => this.get(`/auth/users/${id}`),
  }

  schedules = {
    list: (params?: Record<string, any>) => {
      const query = params
        ? '?' + new URLSearchParams(params as any).toString()
        : ''
      return this.get(`/schedules${query}`)
    },
    get: (id: string) => this.get(`/schedules/${id}`),
    create: (data: any) => this.post('/schedules', data),
    update: (id: string, data: any) => this.put(`/schedules/${id}`, data),
    remove: (id: string, data?: any) => this.delete(`/schedules/${id}`, data),
    checkConflicts: (schedule: any, excludeScheduleId?: string) =>
      this.post('/schedules/check-conflicts', { schedule, excludeScheduleId }),
    getRecurrenceGroup: (groupId: string) =>
      this.get(`/schedules/recurrence/${groupId}`),
  }

  rooms = {
    list: () => this.get('/rooms'),
    listAll: () => this.get('/rooms/all'),
    get: (id: string) => this.get(`/rooms/${id}`),
    create: (data: any) => this.post('/rooms', data),
    update: (id: string, data: any) => this.put(`/rooms/${id}`, data),
    remove: (id: string) => this.delete(`/rooms/${id}`),
    getSchedules: (id: string, params?: Record<string, any>) => {
      const query = params
        ? '?' + new URLSearchParams(params as any).toString()
        : ''
      return this.get(`/rooms/${id}/schedules${query}`)
    },
  }

  devices = {
    list: () => this.get('/devices'),
    listAll: () => this.get('/devices/all'),
    get: (id: string) => this.get(`/devices/${id}`),
    create: (data: any) => this.post('/devices', data),
    update: (id: string, data: any) => this.put(`/devices/${id}`, data),
    remove: (id: string) => this.delete(`/devices/${id}`),
    getSchedules: (id: string, params?: Record<string, any>) => {
      const query = params
        ? '?' + new URLSearchParams(params as any).toString()
        : ''
      return this.get(`/devices/${id}/schedules${query}`)
    },
  }

  messages = {
    list: (params?: Record<string, any>) => {
      const query = params
        ? '?' + new URLSearchParams(params as any).toString()
        : ''
      return this.get(`/messages${query}`)
    },
    unreadCount: () => this.get('/messages/unread-count'),
    markAsRead: (id: string) => this.put(`/messages/${id}/read`),
    markAllAsRead: () => this.put('/messages/read-all'),
  }

  teams = {
    list: () => this.get('/teams'),
    get: (id: string) => this.get(`/teams/${id}`),
    getMembers: (id: string) => this.get(`/teams/${id}/members`),
    create: (data: any) => this.post('/teams', data),
    update: (id: string, data: any) => this.put(`/teams/${id}`, data),
  }

  archive = {
    listSchedules: (params?: Record<string, any>) => {
      const query = params
        ? '?' + new URLSearchParams(params as any).toString()
        : ''
      return this.get(`/archive/schedules${query}`)
    },
    getSchedule: (id: string) => this.get(`/archive/schedules/${id}`),
    runArchive: () => this.post('/archive/run-archive'),
    restoreSchedule: (id: string) =>
      this.post(`/archive/schedules/${id}/restore`),
  }
}

export const api = new ApiClient()
