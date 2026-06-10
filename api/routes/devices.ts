import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware, requirePermission } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { generateId, successResponse, errorResponse } from '../utils/index.js'
import type { Device } from '../types/index.js'

const router = Router()

router.get('/', authMiddleware, requirePermission('device:view'), (_req: AuthRequest, res: Response) => {
  const devices = Array.from(store.devices.values()).filter(d => d.isActive)
  res.json(successResponse(devices))
})

router.get('/all', authMiddleware, requirePermission('device:view'), (_req: AuthRequest, res: Response) => {
  const devices = Array.from(store.devices.values())
  res.json(successResponse(devices))
})

router.get('/:id', authMiddleware, requirePermission('device:view'), (req: AuthRequest, res: Response) => {
  const device = store.devices.get(req.params.id)
  if (!device) {
    res.status(404).json(errorResponse('设备不存在'))
    return
  }
  res.json(successResponse(device))
})

router.post('/', authMiddleware, requirePermission('device:create'), (req: AuthRequest, res: Response) => {
  const { name, type, description, location } = req.body

  if (!name || !type) {
    res.status(400).json(errorResponse('设备名称和类型为必填项'))
    return
  }

  const now = new Date().toISOString()
  const device: Device = {
    id: generateId('device'),
    name,
    type,
    description,
    location: location || '',
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }

  store.devices.set(device.id, device)
  res.json(successResponse(device, '设备创建成功'))
})

router.put('/:id', authMiddleware, requirePermission('device:edit'), (req: AuthRequest, res: Response) => {
  const device = store.devices.get(req.params.id)

  if (!device) {
    res.status(404).json(errorResponse('设备不存在'))
    return
  }

  const { name, type, description, location, isActive } = req.body

  const updatedDevice: Device = {
    ...device,
    ...(name !== undefined && { name }),
    ...(type !== undefined && { type }),
    ...(description !== undefined && { description }),
    ...(location !== undefined && { location }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date().toISOString(),
  }

  store.devices.set(device.id, updatedDevice)
  res.json(successResponse(updatedDevice, '设备更新成功'))
})

router.delete('/:id', authMiddleware, requirePermission('device:delete'), (req: AuthRequest, res: Response) => {
  const device = store.devices.get(req.params.id)

  if (!device) {
    res.status(404).json(errorResponse('设备不存在'))
    return
  }

  const hasActiveSchedules = Array.from(store.schedules.values()).some(
    s => s.deviceIds.includes(device.id) && s.status === 'confirmed' && !s.archivedAt && new Date(s.endTime) > new Date(),
  )

  if (hasActiveSchedules) {
    res.status(400).json(errorResponse('该设备有关联的活跃日程，无法删除'))
    return
  }

  store.devices.delete(device.id)
  res.json(successResponse(null, '设备删除成功'))
})

router.get('/:id/schedules', authMiddleware, requirePermission('device:view'), (req: AuthRequest, res: Response) => {
  const { startDate, endDate } = req.query

  let schedules = Array.from(store.schedules.values())
    .filter(s => s.deviceIds.includes(req.params.id) && !s.archivedAt && s.status !== 'cancelled')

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
