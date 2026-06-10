import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware, requirePermission } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { successResponse, errorResponse } from '../utils/index.js'
import { archiveOldSchedules } from '../services/messageService.js'

const router = Router()

router.get('/schedules', authMiddleware, requirePermission('archive:view'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const { startDate, endDate, page = '1', pageSize = '20' } = req.query

  let schedules = Array.from(store.schedules.values())
    .filter(s => s.archivedAt)

  if (startDate) {
    schedules = schedules.filter(s => new Date(s.endTime) >= new Date(startDate as string))
  }
  if (endDate) {
    schedules = schedules.filter(s => new Date(s.startTime) <= new Date(endDate as string))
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

  const pageNum = parseInt(page as string)
  const pageSizeNum = parseInt(pageSize as string)
  const total = schedules.length
  const totalPages = Math.ceil(total / pageSizeNum)
  const start = (pageNum - 1) * pageSizeNum

  const paginatedSchedules = schedules
    .sort((a, b) => new Date(b.archivedAt!).getTime() - new Date(a.archivedAt!).getTime())
    .slice(start, start + pageSizeNum)

  res.json(successResponse({
    items: paginatedSchedules,
    total,
    page: pageNum,
    pageSize: pageSizeNum,
    totalPages,
  }))
})

router.get('/schedules/:id', authMiddleware, requirePermission('archive:view'), (req: AuthRequest, res: Response) => {
  const schedule = store.schedules.get(req.params.id)

  if (!schedule || !schedule.archivedAt) {
    res.status(404).json(errorResponse('归档日程不存在'))
    return
  }

  const currentUser = req.user!
  if (currentUser.role !== 'admin') {
    const creator = store.users.get(schedule.creatorId)
    const isParticipant = schedule.participants.includes(currentUser.id)
    const isCreator = schedule.creatorId === currentUser.id
    const isSameTeam = creator && creator.teamId === currentUser.teamId

    if (!isParticipant && !isCreator && !isSameTeam) {
      res.status(403).json(errorResponse('无权查看该归档日程'))
      return
    }
  }

  res.json(successResponse(schedule))
})

router.post('/run-archive', authMiddleware, requirePermission('archive:view'), (_req: AuthRequest, res: Response) => {
  const count = archiveOldSchedules(30)
  res.json(successResponse({ archivedCount: count }, `已归档 ${count} 条日程`))
})

router.post('/schedules/:id/restore', authMiddleware, requirePermission('schedule:edit'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const schedule = store.schedules.get(req.params.id)

  if (!schedule || !schedule.archivedAt) {
    res.status(404).json(errorResponse('归档日程不存在'))
    return
  }

  if (schedule.creatorId !== currentUser.id && currentUser.role !== 'admin') {
    res.status(403).json(errorResponse('无权恢复该日程'))
    return
  }

  schedule.archivedAt = undefined
  schedule.updatedAt = new Date().toISOString()
  store.schedules.set(schedule.id, schedule)

  res.json(successResponse(schedule, '日程已恢复'))
})

export default router
