import type { Request, Response, NextFunction } from 'express'
import type { PermissionKey, User, UserRole } from '../types/index.js'
import { store } from '../store/index.js'

export interface AuthRequest extends Request {
  user?: User
}

const rolePermissionsMap: Record<UserRole, PermissionKey[]> = {
  admin: [
    'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
    'schedule:edit_all', 'schedule:delete_all',
    'room:view', 'room:create', 'room:edit', 'room:delete',
    'device:view', 'device:create', 'device:edit', 'device:delete',
    'team:view', 'team:manage',
    'user:view', 'user:manage',
    'archive:view',
    'message:manage',
  ],
  team_lead: [
    'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
    'schedule:edit_all', 'schedule:delete_all',
    'room:view',
    'device:view',
    'team:view',
    'user:view',
    'archive:view',
  ],
  member: [
    'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
    'room:view',
    'device:view',
    'team:view',
  ],
  guest: [
    'schedule:view',
    'room:view',
    'device:view',
  ],
}

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const userId = req.headers['x-user-id'] as string

  if (!userId) {
    res.status(401).json({
      success: false,
      error: '未授权访问，请提供用户ID',
    })
    return
  }

  const user = store.users.get(userId)
  if (!user) {
    res.status(401).json({
      success: false,
      error: '用户不存在',
    })
    return
  }

  req.user = user
  next()
}

export function requirePermission(permission: PermissionKey) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user

    if (!user) {
      res.status(401).json({
        success: false,
        error: '未授权访问',
      })
      return
    }

    if (!user.permissions.includes(permission)) {
      res.status(403).json({
        success: false,
        error: `权限不足，需要 ${permission} 权限`,
      })
      return
    }

    next()
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user

    if (!user) {
      res.status(401).json({
        success: false,
        error: '未授权访问',
      })
      return
    }

    if (!roles.includes(user.role)) {
      res.status(403).json({
        success: false,
        error: `权限不足，需要以下角色之一：${roles.join(', ')}`,
      })
      return
    }

    next()
  }
}

export function canEditSchedule(user: User, scheduleCreatorId: string): boolean {
  if (user.permissions.includes('schedule:edit_all')) {
    return true
  }
  return user.id === scheduleCreatorId && user.permissions.includes('schedule:edit')
}

export function canDeleteSchedule(user: User, scheduleCreatorId: string): boolean {
  if (user.permissions.includes('schedule:delete_all')) {
    return true
  }
  return user.id === scheduleCreatorId && user.permissions.includes('schedule:delete')
}

export function getRolePermissions(role: UserRole): PermissionKey[] {
  return rolePermissionsMap[role] || []
}

export function isSameTeam(user1: User, user2: User): boolean {
  return user1.teamId === user2.teamId
}

export function filterByTeamView<T extends { creatorId: string }>(
  items: T[],
  currentUser: User,
  getCreator: (item: T) => User | undefined,
): T[] {
  if (currentUser.role === 'admin') {
    return items
  }

  return items.filter(item => {
    const creator = getCreator(item)
    if (!creator) return false
    return creator.teamId === currentUser.teamId
  })
}
