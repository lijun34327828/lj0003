import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware, requirePermission } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { generateId, successResponse, errorResponse } from '../utils/index.js'
import type { Room } from '../types/index.js'

const router = Router()

router.get('/', authMiddleware, requirePermission('room:view'), (_req: AuthRequest, res: Response) => {
  const rooms = Array.from(store.rooms.values()).filter(r => r.isActive)
  res.json(successResponse(rooms))
})

router.get('/all', authMiddleware, requirePermission('room:view'), (_req: AuthRequest, res: Response) => {
  const rooms = Array.from(store.rooms.values())
  res.json(successResponse(rooms))
})

router.get('/:id', authMiddleware, requirePermission('room:view'), (req: AuthRequest, res: Response) => {
  const room = store.rooms.get(req.params.id)
  if (!room) {
    res.status(404).json(errorResponse('会议室不存在'))
    return
  }
  res.json(successResponse(room))
})

router.post('/', authMiddleware, requirePermission('room:create'), (req: AuthRequest, res: Response) => {
  const { name, description, capacity, location, facilities = [] } = req.body

  if (!name) {
    res.status(400).json(errorResponse('会议室名称为必填项'))
    return
  }

  const existingNames = Array.from(store.rooms.values()).map(r => r.name)
  if (existingNames.includes(name)) {
    res.status(400).json(errorResponse('会议室名称已存在'))
    return
  }

  const now = new Date().toISOString()
  const room: Room = {
    id: generateId('room'),
    name,
    description,
    capacity: capacity || 0,
    location: location || '',
    facilities,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  store.rooms.set(room.id, room)
  res.json(successResponse(room, '会议室创建成功'))
})

router.put('/:id', authMiddleware, requirePermission('room:edit'), (req: AuthRequest, res: Response) => {
  const room = store.rooms.get(req.params.id)

  if (!room) {
    res.status(404).json(errorResponse('会议室不存在'))
    return
  }

  const { name, description, capacity, location, facilities, isActive } = req.body

  if (name) {
    const existingNames = Array.from(store.rooms.values())
      .filter(r => r.id !== room.id)
      .map(r => r.name)
    if (existingNames.includes(name)) {
      res.status(400).json(errorResponse('会议室名称已存在'))
      return
    }
  }

  const updatedRoom: Room = {
    ...room,
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
    ...(capacity !== undefined && { capacity }),
    ...(location !== undefined && { location }),
    ...(facilities !== undefined && { facilities }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date().toISOString(),
  }

  store.rooms.set(room.id, updatedRoom)
  res.json(successResponse(updatedRoom, '会议室更新成功'))
})

router.delete('/:id', authMiddleware, requirePermission('room:delete'), (req: AuthRequest, res: Response) => {
  const room = store.rooms.get(req.params.id)

  if (!room) {
    res.status(404).json(errorResponse('会议室不存在'))
    return
  }

  const hasActiveSchedules = Array.from(store.schedules.values()).some(
    s => s.roomId === room.id && s.status === 'confirmed' && !s.archivedAt && new Date(s.endTime) > new Date(),
  )

  if (hasActiveSchedules) {
    res.status(400).json(errorResponse('该会议室有关联的活跃日程，无法删除'))
    return
  }

  store.rooms.delete(room.id)
  res.json(successResponse(null, '会议室删除成功'))
})

router.get('/:id/schedules', authMiddleware, requirePermission('room:view'), (req: AuthRequest, res: Response) => {
  const { startDate, endDate } = req.query

  let schedules = Array.from(store.schedules.values())
    .filter(s => s.roomId === req.params.id && !s.archivedAt && s.status !== 'cancelled')

  if (startDate) {
    schedules = schedules.filter(s => new Date(s.endTime) >= new Date(startDate as string))
  }
  if (endDate) {
    schedules = schedules.filter(s => new Date(s.startTime) <= new Date(endDate as string))
  }

  schedules.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  res.json(successResponse(schedules))
})

export default router
