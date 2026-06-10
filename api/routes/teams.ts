import { Router, type Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { authMiddleware, requirePermission } from '../middleware/auth.js'
import { store } from '../store/index.js'
import { generateId, successResponse, errorResponse } from '../utils/index.js'
import type { Team } from '../types/index.js'

const router = Router()

router.get('/', authMiddleware, requirePermission('team:view'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  let teams = Array.from(store.teams.values())

  if (currentUser.role !== 'admin') {
    teams = teams.filter(t => t.id === currentUser.teamId)
  }

  res.json(successResponse(teams))
})

router.get('/:id', authMiddleware, requirePermission('team:view'), (req: AuthRequest, res: Response) => {
  const team = store.teams.get(req.params.id)
  if (!team) {
    res.status(404).json(errorResponse('团队不存在'))
    return
  }

  const currentUser = req.user!
  if (currentUser.role !== 'admin' && team.id !== currentUser.teamId) {
    res.status(403).json(errorResponse('无权查看该团队信息'))
    return
  }

  res.json(successResponse(team))
})

router.get('/:id/members', authMiddleware, requirePermission('team:view'), (req: AuthRequest, res: Response) => {
  const team = store.teams.get(req.params.id)
  if (!team) {
    res.status(404).json(errorResponse('团队不存在'))
    return
  }

  const currentUser = req.user!
  if (currentUser.role !== 'admin' && team.id !== currentUser.teamId) {
    res.status(403).json(errorResponse('无权查看该团队成员'))
    return
  }

  const members = Array.from(store.users.values())
    .filter(u => u.teamId === team.id)
    .map(({ id, name, username, email, role, avatar }) => ({
      id,
      name,
      username,
      email,
      role,
      avatar,
    }))

  res.json(successResponse(members))
})

router.post('/', authMiddleware, requirePermission('team:manage'), (req: AuthRequest, res: Response) => {
  const currentUser = req.user!
  const { name, description } = req.body

  if (!name) {
    res.status(400).json(errorResponse('团队名称为必填项'))
    return
  }

  const now = new Date().toISOString()
  const team: Team = {
    id: generateId('team'),
    name,
    description: description || '',
    createdBy: currentUser.id,
    createdAt: now,
    updatedAt: now,
  }

  store.teams.set(team.id, team)
  res.json(successResponse(team, '团队创建成功'))
})

router.put('/:id', authMiddleware, requirePermission('team:manage'), (req: AuthRequest, res: Response) => {
  const team = store.teams.get(req.params.id)
  if (!team) {
    res.status(404).json(errorResponse('团队不存在'))
    return
  }

  const { name, description } = req.body

  const updatedTeam: Team = {
    ...team,
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
    updatedAt: new Date().toISOString(),
  }

  store.teams.set(team.id, updatedTeam)
  res.json(successResponse(updatedTeam, '团队更新成功'))
})

export default router
