import type { Message, MessageType, Schedule, User } from '../types/index.js'
import { store } from '../store/index.js'
import { generateId } from '../utils/index.js'

export function createMessage(
  userId: string,
  type: MessageType,
  title: string,
  content: string,
  relatedScheduleId?: string,
): Message {
  const message: Message = {
    id: generateId('msg'),
    userId,
    type,
    title,
    content,
    relatedScheduleId,
    status: 'unread',
    createdAt: new Date().toISOString(),
  }

  store.messages.set(message.id, message)
  return message
}

export function sendScheduleNotification(schedule: Schedule, type: 'create' | 'update' | 'cancel') {
  const participants = schedule.participants.filter(p => p !== schedule.creatorId)

  const typeMap: Record<string, MessageType> = {
    create: 'schedule_invite',
    update: 'schedule_update',
    cancel: 'schedule_cancel',
  }

  const titleMap: Record<string, string> = {
    create: '新日程邀请',
    update: '日程已更新',
    cancel: '日程已取消',
  }

  const creator = store.users.get(schedule.creatorId)

  for (const userId of participants) {
    const user = store.users.get(userId)
    if (!user) continue

    const actionText = type === 'create' ? '邀请您参加' : type === 'update' ? '更新了' : '取消了'
    const content = creator ? `${creator.name} ${actionText}日程` : `日程${actionText.slice(0, -1)}通知`
    const timeText = `时间: ${new Date(schedule.startTime).toLocaleString()} - ${new Date(schedule.endTime).toLocaleString()}`
    const locationText = schedule.location ? `\n地点: ${schedule.location}` : ''

    createMessage(
      userId,
      typeMap[type],
      `${titleMap[type]}: ${schedule.title}`,
      `${content}\n${timeText}${locationText}`,
      schedule.id,
    )
  }
}

export function sendConflictWarning(
  userId: string,
  schedule: Schedule,
  conflictCount: number,
) {
  createMessage(
    userId,
    'conflict_warning',
    '日程冲突警告',
    `您的日程「${schedule.title}」检测到 ${conflictCount} 个时间冲突，请及时处理。`,
    schedule.id,
  )
}

export function getUnreadMessageCount(userId: string): number {
  return Array.from(store.messages.values()).filter(
    m => m.userId === userId && m.status === 'unread',
  ).length
}

export function getUserMessages(
  userId: string,
  status?: string,
  page = 1,
  pageSize = 20,
) {
  let messages = Array.from(store.messages.values())
    .filter(m => m.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  if (status) {
    messages = messages.filter(m => m.status === status)
  }

  const total = messages.length
  const totalPages = Math.ceil(total / pageSize)
  const start = (page - 1) * pageSize

  return {
    items: messages.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  }
}

export function markMessageAsRead(messageId: string): Message | null {
  const message = store.messages.get(messageId)
  if (!message) return null

  message.status = 'read'
  message.readAt = new Date().toISOString()
  store.messages.set(messageId, message)

  return message
}

export function markAllMessagesAsRead(userId: string): number {
  const messages = Array.from(store.messages.values()).filter(
    m => m.userId === userId && m.status === 'unread',
  )

  const now = new Date().toISOString()
  for (const msg of messages) {
    msg.status = 'read'
    msg.readAt = now
    store.messages.set(msg.id, msg)
  }

  return messages.length
}

export function processOverdueSchedules() {
  const now = new Date()
  let updatedCount = 0

  for (const schedule of store.schedules.values()) {
    if (schedule.status === 'confirmed' && new Date(schedule.endTime) < now && !schedule.archivedAt) {
      schedule.status = 'overdue'
      schedule.updatedAt = now.toISOString()
      store.schedules.set(schedule.id, schedule)
      updatedCount++

      createMessage(
        schedule.creatorId,
        'system',
        '日程已逾期',
        `您的日程「${schedule.title}」已逾期，请及时处理。`,
        schedule.id,
      )
    }
  }

  return updatedCount
}

export function processCompletedSchedules() {
  const now = new Date()
  let updatedCount = 0

  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)

  for (const schedule of store.schedules.values()) {
    if (schedule.status === 'confirmed' && new Date(schedule.endTime) < oneHourAgo && !schedule.archivedAt) {
      schedule.status = 'completed'
      schedule.updatedAt = now.toISOString()
      store.schedules.set(schedule.id, schedule)
      updatedCount++
    }
  }

  return updatedCount
}

export function archiveOldSchedules(daysOld = 30) {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - daysOld)
  let archivedCount = 0

  for (const schedule of store.schedules.values()) {
    if (
      !schedule.archivedAt &&
      (schedule.status === 'completed' || schedule.status === 'cancelled' || schedule.status === 'overdue') &&
      new Date(schedule.endTime) < cutoffDate
    ) {
      schedule.archivedAt = new Date().toISOString()
      schedule.updatedAt = schedule.archivedAt
      store.schedules.set(schedule.id, schedule)
      archivedCount++
    }
  }

  return archivedCount
}

export function startStatusScheduler() {
  setInterval(() => {
    try {
      processOverdueSchedules()
      processCompletedSchedules()
    } catch (e) {
      console.error('Status scheduler error:', e)
    }
  }, 60 * 1000)

  setInterval(() => {
    try {
      archiveOldSchedules(30)
    } catch (e) {
      console.error('Archive scheduler error:', e)
    }
  }, 60 * 60 * 1000)

  console.log('Status scheduler started')
}
