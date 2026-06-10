import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware } from '../middleware/auth.js'
import {
  getUserMessages,
  markMessageAsRead,
  markAllMessagesAsRead,
  getUnreadMessageCount,
} from '../services/messageService.js'
import { successResponse, errorResponse } from '../utils/index.js'

const router = Router()

router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const { status, page = '1', pageSize = '20' } = req.query

  const result = getUserMessages(
    currentUser.id,
    status as string,
    parseInt(page as string),
    parseInt(pageSize as string),
  )

  res.json(successResponse(result))
})

router.get('/unread-count', authMiddleware, (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const count = getUnreadMessageCount(currentUser.id)
  res.json(successResponse({ count }))
})

router.put('/:id/read', authMiddleware, (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const message = markMessageAsRead(req.params.id)

  if (!message) {
    res.status(404).json(errorResponse('消息不存在'))
    return
  }

  if (message.userId !== currentUser.id) {
    res.status(403).json(errorResponse('无权操作此消息'))
    return
  }

  res.json(successResponse(message, '消息已标记为已读'))
})

router.put('/read-all', authMiddleware, (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const count = markAllMessagesAsRead(currentUser.id)
  res.json(successResponse({ count }, `已将 ${count} 条消息标记为已读`))
})

export default router
