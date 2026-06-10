export type UserRole = 'admin' | 'team_lead' | 'member' | 'guest'

export type PermissionKey =
  | 'schedule:view'
  | 'schedule:create'
  | 'schedule:edit'
  | 'schedule:delete'
  | 'schedule:edit_all'
  | 'schedule:delete_all'
  | 'room:view'
  | 'room:create'
  | 'room:edit'
  | 'room:delete'
  | 'device:view'
  | 'device:create'
  | 'device:edit'
  | 'device:delete'
  | 'team:view'
  | 'team:manage'
  | 'user:view'
  | 'user:manage'
  | 'archive:view'
  | 'message:manage'

export interface User {
  id: string
  username: string
  name: string
  email: string
  avatar?: string
  role: UserRole
  teamId: string
  permissions: PermissionKey[]
  createdAt: string
  updatedAt: string
}

export interface Team {
  id: string
  name: string
  description: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface RecurrenceRule {
  type: RecurrenceType
  interval: number
  endDate?: string
  count?: number
  weekdays?: number[]
  monthDay?: number
  yearDay?: { month: number; day: number }
  exceptions?: string[]
}

export type ScheduleStatus = 'draft' | 'confirmed' | 'cancelled' | 'completed' | 'overdue'

export interface Schedule {
  id: string
  title: string
  description?: string
  startTime: string
  endTime: string
  isAllDay: boolean
  creatorId: string
  participants: string[]
  roomId?: string
  deviceIds: string[]
  status: ScheduleStatus
  recurrenceRule?: RecurrenceRule
  recurrenceGroupId?: string
  recurrenceIndex?: number
  isRecurrenceException?: boolean
  location?: string
  color?: string
  createdAt: string
  updatedAt: string
  archivedAt?: string
}

export interface Room {
  id: string
  name: string
  description?: string
  capacity: number
  location: string
  facilities: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Device {
  id: string
  name: string
  type: string
  description?: string
  location: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type MessageType = 'schedule_invite' | 'schedule_update' | 'schedule_cancel' | 'schedule_reminder' | 'conflict_warning' | 'system'

export type MessageStatus = 'unread' | 'read' | 'archived'

export interface Message {
  id: string
  userId: string
  type: MessageType
  title: string
  content: string
  relatedScheduleId?: string
  status: MessageStatus
  createdAt: string
  readAt?: string
}

export interface ConflictInfo {
  type: 'person' | 'room' | 'device'
  conflictWith: string
  conflictWithName: string
  scheduleId: string
  scheduleTitle: string
  startTime: string
  endTime: string
}

export interface ConflictResult {
  hasConflict: boolean
  conflicts: ConflictInfo[]
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type CalendarView = 'month' | 'week' | 'day'
