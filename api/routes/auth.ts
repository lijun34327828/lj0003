import { Router, type Request, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { successResponse, errorResponse } from '../utils/index.js'

const router = Router()

router.post('/login', (req: Request, res: Response) => {
  const { username, userId } = req.body

  let user = null

  if (userId) {
    user = store.users.get(userId)
  } else if (username) {
    for (const u of store.users.values()) {
      if (u.username === username) {
        user = u
        break
      }
    }
  }

  if (!user) {
    res.status(401).json(errorResponse('用户名或用户ID不存在'))
    return
  }

  res.json(successResponse({
    user,
    token: `token-${user.id}-${Date.now()}`,
  }))
})

router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  res.json(successResponse(req.user))
})

router.get('/users/list', authMiddleware, (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const allUsers = Array.from(store.users.values())

  let filteredUsers = allUsers
  if (currentUser.role !== 'admin') {
    filteredUsers = allUsers.filter(u => u.teamId === currentUser.teamId)
  }

  const users = filteredUsers.map(({ id, name, username, email, role, teamId, avatar }) => ({
    id,
    name,
    username,
    email,
    role,
    teamId,
    avatar,
  }))

  res.json(successResponse(users))
})

router.get('/users/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const user = store.users.get(req.params.id)

  if (!user) {
    res.status(404).json(errorResponse('用户不存在'))
    return
  }

  const currentUser = req.user!
  if (currentUser.role !== 'admin' && user.teamId !== currentUser.teamId) {
    res.status(403).json(errorResponse('无权查看该用户信息'))
    return
  }

  const { password, ...userWithoutPassword } = user
  res.json(successResponse(userWithoutPassword))
})

export default router
