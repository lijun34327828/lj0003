import type { Schedule, ConflictResult, ConflictInfo, RecurrenceRule } from '../types/index.js'
import { store } from '../store/index.js'
import { isTimeOverlap, addDays, addWeeks, addMonths, addYears } from '../utils/index.js'

export function checkScheduleConflicts(
  schedule: Partial<Schedule>,
  excludeScheduleId?: string,
): ConflictResult {
  const conflicts: ConflictInfo[] = []
  const allSchedules = Array.from(store.schedules.values()).filter(
    s => s.id !== excludeScheduleId && s.status !== 'cancelled' && !s.archivedAt,
  )

  if (schedule.participants && schedule.participants.length > 0) {
    for (const participantId of schedule.participants) {
      const user = store.users.get(participantId)
      if (!user) continue

      const userSchedules = allSchedules.filter(s => s.participants.includes(participantId))

      for (const s of userSchedules) {
        if (isTimeOverlap(schedule.startTime!, schedule.endTime!, s.startTime, s.endTime)) {
          conflicts.push({
            type: 'person',
            conflictWith: participantId,
            conflictWithName: user.name,
            scheduleId: s.id,
            scheduleTitle: s.title,
            startTime: s.startTime,
            endTime: s.endTime,
          })
        }
      }
    }
  }

  if (schedule.roomId) {
    const room = store.rooms.get(schedule.roomId)
    if (room) {
      const roomSchedules = allSchedules.filter(s => s.roomId === schedule.roomId)

      for (const s of roomSchedules) {
        if (isTimeOverlap(schedule.startTime!, schedule.endTime!, s.startTime, s.endTime)) {
          conflicts.push({
            type: 'room',
            conflictWith: schedule.roomId,
            conflictWithName: room.name,
            scheduleId: s.id,
            scheduleTitle: s.title,
            startTime: s.startTime,
            endTime: s.endTime,
          })
        }
      }
    }
  }

  if (schedule.deviceIds && schedule.deviceIds.length > 0) {
    for (const deviceId of schedule.deviceIds) {
      const device = store.devices.get(deviceId)
      if (!device) continue

      const deviceSchedules = allSchedules.filter(s => s.deviceIds.includes(deviceId))

      for (const s of deviceSchedules) {
        if (isTimeOverlap(schedule.startTime!, schedule.endTime!, s.startTime, s.endTime)) {
          conflicts.push({
            type: 'device',
            conflictWith: deviceId,
            conflictWithName: device.name,
            scheduleId: s.id,
            scheduleTitle: s.title,
            startTime: s.startTime,
            endTime: s.endTime,
          })
        }
      }
    }
  }

  const uniqueConflicts = conflicts.filter((conflict, index, self) =>
    index === self.findIndex(
      c => c.type === conflict.type &&
        c.conflictWith === conflict.conflictWith &&
        c.scheduleId === conflict.scheduleId,
    ),
  )

  return {
    hasConflict: uniqueConflicts.length > 0,
    conflicts: uniqueConflicts,
  }
}

export function generateRecurrenceInstances(
  baseSchedule: Omit<Schedule, 'id'>,
  rule: RecurrenceRule,
): Array<Omit<Schedule, 'id'>> {
  const instances: Array<Omit<Schedule, 'id'>> = []

  if (rule.type === 'none') {
    return [baseSchedule]
  }

  const startDate = new Date(baseSchedule.startTime)
  const endDate = new Date(baseSchedule.endTime)
  const duration = endDate.getTime() - startDate.getTime()

  const exceptionsSet = new Set(
    (rule.exceptions || []).map(d => new Date(d).toDateString()),
  )

  let currentDate = new Date(startDate)
  let count = 0
  const maxCount = rule.count || 365
  const endDateLimit = rule.endDate ? new Date(rule.endDate) : null

  while (count < maxCount) {
    if (endDateLimit && currentDate > endDateLimit) {
      break
    }

    if (count > 1000) {
      break
    }

    const isValid = validateRecurrenceDate(currentDate, rule, startDate)

    if (isValid && !exceptionsSet.has(currentDate.toDateString())) {
      const instanceEnd = new Date(currentDate.getTime() + duration)
      instances.push({
        ...baseSchedule,
        startTime: currentDate.toISOString(),
        endTime: instanceEnd.toISOString(),
        recurrenceIndex: count,
      })
    }

    currentDate = getNextRecurrenceDate(currentDate, rule)
    count++
  }

  return instances
}

function validateRecurrenceDate(date: Date, rule: RecurrenceRule, baseDate: Date): boolean {
  switch (rule.type) {
    case 'daily':
      return true

    case 'weekly':
      if (rule.weekdays && rule.weekdays.length > 0) {
        const dayOfWeek = date.getDay()
        return rule.weekdays.includes(dayOfWeek === 0 ? 7 : dayOfWeek)
      }
      return date.getDay() === baseDate.getDay()

    case 'monthly':
      if (rule.monthDay !== undefined) {
        return date.getDate() === rule.monthDay
      }
      return date.getDate() === baseDate.getDate()

    case 'yearly':
      if (rule.yearDay) {
        return date.getMonth() === rule.yearDay.month - 1 && date.getDate() === rule.yearDay.day
      }
      return date.getMonth() === baseDate.getMonth() && date.getDate() === baseDate.getDate()

    default:
      return false
  }
}

function getNextRecurrenceDate(current: Date, rule: RecurrenceRule): Date {
  const interval = rule.interval || 1

  switch (rule.type) {
    case 'daily':
      return addDays(current, interval)

    case 'weekly':
      if (rule.weekdays && rule.weekdays.length > 0) {
        let next = addDays(current, 1)
        for (let i = 0; i < 14; i++) {
          const dayOfWeek = next.getDay()
          const normalizedDay = dayOfWeek === 0 ? 7 : dayOfWeek
          if (rule.weekdays.includes(normalizedDay)) {
            return next
          }
          next = addDays(next, 1)
        }
        return addWeeks(current, interval)
      }
      return addWeeks(current, interval)

    case 'monthly':
      return addMonths(current, interval)

    case 'yearly':
      return addYears(current, interval)

    default:
      return addDays(current, 1)
  }
}

export function getRecurrenceGroupSchedules(groupId: string): Schedule[] {
  return Array.from(store.schedules.values())
    .filter(s => s.recurrenceGroupId === groupId && !s.archivedAt)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
}

export function updateRecurrenceGroup(
  groupId: string,
  updates: Partial<Schedule>,
  startFromIndex?: number,
): Schedule[] {
  const groupSchedules = getRecurrenceGroupSchedules(groupId)
  const updated: Schedule[] = []

  for (const schedule of groupSchedules) {
    if (startFromIndex !== undefined && (schedule.recurrenceIndex || 0) < startFromIndex) {
      continue
    }

    const updatedSchedule = {
      ...schedule,
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    store.schedules.set(schedule.id, updatedSchedule)
    updated.push(updatedSchedule)
  }

  return updated
}

export function deleteRecurrenceGroup(
  groupId: string,
  startFromIndex?: number,
): string[] {
  const groupSchedules = getRecurrenceGroupSchedules(groupId)
  const deletedIds: string[] = []

  for (const schedule of groupSchedules) {
    if (startFromIndex !== undefined && (schedule.recurrenceIndex || 0) < startFromIndex) {
      continue
    }

    store.schedules.delete(schedule.id)
    deletedIds.push(schedule.id)
  }

  return deletedIds
}
