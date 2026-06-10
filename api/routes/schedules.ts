import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware, requirePermission, canEditSchedule, canDeleteSchedule } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { generateId, successResponse, errorResponse, startOfDay, endOfDay } from '../utils/index.js'
import {
  checkScheduleConflicts,
  generateRecurrenceInstances,
  getRecurrenceGroupSchedules,
  updateRecurrenceGroup,
  deleteRecurrenceGroup,
} from '../services/scheduleService.js'
import { sendScheduleNotification } from '../services/messageService.js'
import type { Schedule } from '../types/index.js'

const router = Router()

router.get('/', authMiddleware, requirePermission('schedule:view'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const { startDate, endDate, status, roomId, userId, includeArchived = 'false' } = req.query

  let schedules = Array.from(store.schedules.values())

  if (includeArchived !== 'true') {
    schedules = schedules.filter(s => !s.archivedAt)
  }

  if (startDate) {
    const start = new Date(startDate as string)
    schedules = schedules.filter(s => new Date(s.endTime) >= start)
  }

  if (endDate) {
    const end = new Date(endDate as string)
    schedules = schedules.filter(s => new Date(s.startTime) <= end)
  }

  if (status) {
    schedules = schedules.filter(s => s.status === status)
  }

  if (roomId) {
    schedules = schedules.filter(s => s.roomId === roomId)
  }

  if (userId) {
    schedules = schedules.filter(s => s.participants.includes(userId as string) || s.creatorId === userId)
  }

  if (currentUser.role !== 'admin') {
    const teamUserIds = Array.from(store.users.values())
      .filter(u => u.teamId === currentUser.teamId)
      .map(u => u.id)

    schedules = schedules.filter(s => {
      if (s.creatorId === currentUser.id) return true
      if (s.participants.includes(currentUser.id)) return true
      if (teamUserIds.includes(s.creatorId)) return true
      return s.participants.some(p => teamUserIds.includes(p))
    })
  }

  schedules.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  res.json(successResponse(schedules))
})

router.get('/:id', authMiddleware, requirePermission('schedule:view'), (req: AuthRequest, res: Response) => {
  const schedule = store.schedules.get(req.params.id)

  if (!schedule) {
    res.status(404).json(errorResponse('日程不存在'))
    return
  }

  const currentUser = req.user!
  if (currentUser.role !== 'admin') {
    const creator = store.users.get(schedule.creatorId)
    const isParticipant = schedule.participants.includes(currentUser.id)
    const isCreator = schedule.creatorId === currentUser.id
    const isSameTeam = creator && creator.teamId === currentUser.teamId

    if (!isParticipant && !isCreator && !isSameTeam) {
      res.status(403).json(errorResponse('无权查看该日程'))
      return
    }
  }

  res.json(successResponse(schedule))
})

router.post('/check-conflicts', authMiddleware, requirePermission('schedule:view'), (req: AuthRequest, res: Response) => {
  const { schedule, excludeScheduleId } = req.body

  if (!schedule.startTime || !schedule.endTime) {
    res.status(400).json(errorResponse('请提供开始时间和结束时间'))
    return
  }

  const result = checkScheduleConflicts(schedule, excludeScheduleId)

  res.json(successResponse(result))
})

router.post('/', authMiddleware, requirePermission('schedule:create'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const {
    title,
    description,
    startTime,
    endTime,
    isAllDay = false,
    participants = [],
    roomId,
    deviceIds = [],
    status = 'confirmed',
    recurrenceRule,
    location,
    color,
  } = req.body

  if (!title || !startTime || !endTime) {
    res.status(400).json(errorResponse('标题、开始时间和结束时间为必填项'))
    return
  }

  if (new Date(startTime) >= new Date(endTime)) {
    res.status(400).json(errorResponse('结束时间必须晚于开始时间'))
    return
  }

  const allParticipants = [...new Set([currentUser.id, ...participants])]

  const baseSchedule = {
    title,
    description,
    startTime,
    endTime,
    isAllDay,
    creatorId: currentUser.id,
    participants: allParticipants,
    roomId,
    deviceIds,
    status,
    location,
    color,
  }

  const conflictResult = checkScheduleConflicts(baseSchedule)
  if (conflictResult.hasConflict) {
    res.status(409).json({
      success: false,
      error: '检测到时间冲突',
      data: conflictResult,
    })
    return
  }

  const now = new Date().toISOString()
  const createdSchedules: Schedule[] = []

  if (recurrenceRule && recurrenceRule.type !== 'none') {
    const groupId = generateId('group')
    const instances = generateRecurrenceInstances(
      {
        ...baseSchedule,
        recurrenceRule,
        recurrenceGroupId: groupId,
        isRecurrenceException: false,
        createdAt: now,
        updatedAt: now,
      } as any,
      recurrenceRule,
    )

    for (const instance of instances) {
      const id = generateId('sched')
      const schedule: Schedule = {
        ...(instance as any),
        id,
      }
      store.schedules.set(id, schedule)
      createdSchedules.push(schedule)
    }
  } else {
    const id = generateId('sched')
    const schedule: Schedule = {
      ...baseSchedule,
      id,
      createdAt: now,
      updatedAt: now,
      deviceIds: deviceIds || [],
      participants: allParticipants,
    } as Schedule
    store.schedules.set(id, schedule)
    createdSchedules.push(schedule)
  }

  if (status === 'confirmed') {
    sendScheduleNotification(createdSchedules[0], 'create')
  }

  res.json(successResponse({
    schedules: createdSchedules,
    count: createdSchedules.length,
  }, '日程创建成功'))
})

router.put('/:id', authMiddleware, requirePermission('schedule:edit'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const schedule = store.schedules.get(req.params.id)

  if (!schedule) {
    res.status(404).json(errorResponse('日程不存在'))
    return
  }

  if (!canEditSchedule(currentUser, schedule.creatorId)) {
    res.status(403).json(errorResponse('无权编辑该日程'))
    return
  }

  const {
    updateMode = 'single',
    title,
    description,
    startTime,
    endTime,
    isAllDay,
    participants,
    roomId,
    deviceIds,
    status,
    location,
    color,
  } = req.body

  if (startTime && endTime && new Date(startTime) >= new Date(endTime)) {
    res.status(400).json(errorResponse('结束时间必须晚于开始时间'))
    return
  }

  const now = new Date().toISOString()

  if (schedule.recurrenceGroupId && updateMode !== 'single') {
    let startIndex = 0
    if (updateMode === 'future') {
      startIndex = schedule.recurrenceIndex || 0
    }

    const updates: Partial<Schedule> = {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(isAllDay !== undefined && { isAllDay }),
      ...(participants !== undefined && { participants: [...new Set([currentUser.id, ...participants])] }),
      ...(roomId !== undefined && { roomId }),
      ...(deviceIds !== undefined && { deviceIds }),
      ...(status !== undefined && { status }),
      ...(location !== undefined && { location }),
      ...(color !== undefined && { color }),
      updatedAt: now,
    }

    if (startTime || endTime) {
      const groupSchedules = getRecurrenceGroupSchedules(schedule.recurrenceGroupId)
      const baseSchedule = groupSchedules[0]

      if (baseSchedule && startTime && endTime) {
        const oldDuration = new Date(baseSchedule.endTime).getTime() - new Date(baseSchedule.startTime).getTime()
        const newDuration = new Date(endTime).getTime() - new Date(startTime).getTime()
        const timeDiff = new Date(startTime).getTime() - new Date(baseSchedule.startTime).getTime()

        for (const s of groupSchedules) {
          if ((s.recurrenceIndex || 0) >= startIndex) {
            const newStart = new Date(s.startTime).getTime() + timeDiff
            const newEnd = newStart + newDuration

            const updated: Partial<Schedule> = {
              startTime: new Date(newStart).toISOString(),
              endTime: new Date(newEnd).toISOString(),
            }

            const checkSchedule = { ...s, ...updated, ...updates }
            const conflictResult = checkScheduleConflicts(checkSchedule, s.id)
            if (conflictResult.hasConflict) {
              res.status(409).json({
                success: false,
                error: `检测到时间冲突（第 ${(s.recurrenceIndex || 0) + 1} 个重复日程）`,
                data: conflictResult,
              })
              return
            }
          }
        }
      }
    }

    const updatedSchedules = updateRecurrenceGroup(schedule.recurrenceGroupId, updates, startIndex)

    if (startTime || endTime) {
      const groupSchedules = getRecurrenceGroupSchedules(schedule.recurrenceGroupId)
      const baseSchedule = groupSchedules.find(s => (s.recurrenceIndex || 0) === startIndex)
      if (baseSchedule) {
        const timeDiff = new Date(startTime || baseSchedule.startTime).getTime() - new Date(baseSchedule.startTime).getTime()
        const duration = new Date(endTime || baseSchedule.endTime).getTime() - new Date(startTime || baseSchedule.startTime).getTime()

        for (const s of groupSchedules) {
          if ((s.recurrenceIndex || 0) >= startIndex) {
            const newStart = new Date(s.startTime).getTime() + timeDiff
            s.startTime = new Date(newStart).toISOString()
            s.endTime = new Date(newStart + duration).toISOString()
            s.updatedAt = now
            store.schedules.set(s.id, s)
          }
        }
      }
    }

    if (status === 'confirmed' || status === 'cancelled') {
      sendScheduleNotification(schedule, status === 'cancelled' ? 'cancel' : 'update')
    }

    res.json(successResponse({
      schedules: updatedSchedules,
      count: updatedSchedules.length,
    }, '日程更新成功'))
  } else {
    const updatedSchedule = {
      ...schedule,
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(startTime !== undefined && { startTime }),
      ...(endTime !== undefined && { endTime }),
      ...(isAllDay !== undefined && { isAllDay }),
      ...(participants !== undefined && { participants: [...new Set([currentUser.id, ...participants])] }),
      ...(roomId !== undefined && { roomId }),
      ...(deviceIds !== undefined && { deviceIds }),
      ...(status !== undefined && { status }),
      ...(location !== undefined && { location }),
      ...(color !== undefined && { color }),
      updatedAt: now,
    }

    const conflictResult = checkScheduleConflicts(updatedSchedule, schedule.id)
    if (conflictResult.hasConflict) {
      res.status(409).json({
        success: false,
        error: '检测到时间冲突',
        data: conflictResult,
      })
      return
    }

    store.schedules.set(schedule.id, updatedSchedule)

    if (status === 'confirmed' || status === 'cancelled') {
      sendScheduleNotification(updatedSchedule, status === 'cancelled' ? 'cancel' : 'update')
    }

    res.json(successResponse(updatedSchedule, '日程更新成功'))
  }
})

router.delete('/:id', authMiddleware, requirePermission('schedule:delete'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const schedule = store.schedules.get(req.params.id)

  if (!schedule) {
    res.status(404).json(errorResponse('日程不存在'))
    return
  }

  if (!canDeleteSchedule(currentUser, schedule.creatorId)) {
    res.status(403).json(errorResponse('无权删除该日程'))
    return
  }

  const { deleteMode = 'single' } = req.body

  let deletedCount = 0

  if (schedule.recurrenceGroupId && deleteMode !== 'single') {
    let startIndex = 0
    if (deleteMode === 'future') {
      startIndex = schedule.recurrenceIndex || 0
    }

    const deletedIds = deleteRecurrenceGroup(schedule.recurrenceGroupId, startIndex)
    deletedCount = deletedIds.length
  } else {
    store.schedules.delete(schedule.id)
    deletedCount = 1

    if (schedule.recurrenceGroupId) {
      const remaining = getRecurrenceGroupSchedules(schedule.recurrenceGroupId)
      if (remaining.length === 0) {
      } else {
        const remainingSchedules = remaining.filter(s => s.id !== schedule.id)
        if (remainingSchedules.length > 0) {
          const exceptionSchedule = {
            ...schedule,
            status: 'cancelled' as const,
            isRecurrenceException: true,
            updatedAt: new Date().toISOString(),
          }
          store.schedules.set(schedule.id, exceptionSchedule)
        }
      }
    }
  }

  if (schedule.status === 'confirmed') {
    sendScheduleNotification(schedule, 'cancel')
  }

  res.json(successResponse({ deletedCount }, '日程删除成功'))
})

router.get('/recurrence/:groupId', authMiddleware, requirePermission('schedule:view'), (req: AuthRequest, res: Response) => {
  const schedules = getRecurrenceGroupSchedules(req.params.groupId)
  res.json(successResponse(schedules))
})

export default router
