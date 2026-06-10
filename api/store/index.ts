import type { User, Team, Schedule, Room, Device, Message } from '../types/index.js'

class DataStore {
  users: Map<string, User> = new Map()
  teams: Map<string, Team> = new Map()
  schedules: Map<string, Schedule> = new Map()
  rooms: Map<string, Room> = new Map()
  devices: Map<string, Device> = new Map()
  messages: Map<string, Message> = new Map()

  private static instance: DataStore

  static getInstance(): DataStore {
    if (!DataStore.instance) {
      DataStore.instance = new DataStore()
    }
    return DataStore.instance
  }

  private constructor() {
    this.initMockData()
  }

  private initMockData() {
    const now = new Date().toISOString()

    const team1: Team = {
      id: 'team-001',
      name: '产品研发团队',
      description: '负责产品研发与技术迭代',
      createdBy: 'user-001',
      createdAt: now,
      updatedAt: now,
    }

    const team2: Team = {
      id: 'team-002',
      name: '市场营销团队',
      description: '负责市场推广与运营',
      createdBy: 'user-001',
      createdAt: now,
      updatedAt: now,
    }

    this.teams.set(team1.id, team1)
    this.teams.set(team2.id, team2)

    const adminUser: User = {
      id: 'user-001',
      username: 'admin',
      name: '系统管理员',
      email: 'admin@example.com',
      avatar: '',
      role: 'admin',
      teamId: 'team-001',
      permissions: [
        'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
        'schedule:edit_all', 'schedule:delete_all',
        'room:view', 'room:create', 'room:edit', 'room:delete',
        'device:view', 'device:create', 'device:edit', 'device:delete',
        'team:view', 'team:manage',
        'user:view', 'user:manage',
        'archive:view',
        'message:manage',
      ],
      createdAt: now,
      updatedAt: now,
    }

    const teamLead: User = {
      id: 'user-002',
      username: 'leader',
      name: '张主管',
      email: 'leader@example.com',
      avatar: '',
      role: 'team_lead',
      teamId: 'team-001',
      permissions: [
        'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
        'schedule:edit_all', 'schedule:delete_all',
        'room:view',
        'device:view',
        'team:view',
        'user:view',
        'archive:view',
      ],
      createdAt: now,
      updatedAt: now,
    }

    const member1: User = {
      id: 'user-003',
      username: 'zhangsan',
      name: '张三',
      email: 'zhangsan@example.com',
      avatar: '',
      role: 'member',
      teamId: 'team-001',
      permissions: [
        'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
        'room:view',
        'device:view',
        'team:view',
      ],
      createdAt: now,
      updatedAt: now,
    }

    const member2: User = {
      id: 'user-004',
      username: 'lisi',
      name: '李四',
      email: 'lisi@example.com',
      avatar: '',
      role: 'member',
      teamId: 'team-001',
      permissions: [
        'schedule:view', 'schedule:create', 'schedule:edit', 'schedule:delete',
        'room:view',
        'device:view',
        'team:view',
      ],
      createdAt: now,
      updatedAt: now,
    }

    const guestUser: User = {
      id: 'user-005',
      username: 'guest',
      name: '访客用户',
      email: 'guest@example.com',
      avatar: '',
      role: 'guest',
      teamId: 'team-002',
      permissions: [
        'schedule:view',
        'room:view',
        'device:view',
      ],
      createdAt: now,
      updatedAt: now,
    }

    this.users.set(adminUser.id, adminUser)
    this.users.set(teamLead.id, teamLead)
    this.users.set(member1.id, member1)
    this.users.set(member2.id, member2)
    this.users.set(guestUser.id, guestUser)

    const room1: Room = {
      id: 'room-001',
      name: '大会议室A',
      description: '可容纳20人，配备投影仪和视频会议系统',
      capacity: 20,
      location: '3楼东侧',
      facilities: ['投影仪', '白板', '视频会议系统', '音响'],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    const room2: Room = {
      id: 'room-002',
      name: '小会议室B',
      description: '可容纳8人，适合小组讨论',
      capacity: 8,
      location: '2楼西侧',
      facilities: ['电视', '白板'],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    const room3: Room = {
      id: 'room-003',
      name: '培训室',
      description: '可容纳30人，用于培训和分享',
      capacity: 30,
      location: '4楼',
      facilities: ['投影仪', '音响', '麦克风'],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    this.rooms.set(room1.id, room1)
    this.rooms.set(room2.id, room2)
    this.rooms.set(room3.id, room3)

    const device1: Device = {
      id: 'device-001',
      name: '便携投影仪A',
      type: 'projector',
      description: '高清便携投影仪，1080P',
      location: '设备室1号柜',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    const device2: Device = {
      id: 'device-002',
      name: '笔记本电脑1',
      type: 'laptop',
      description: '商务笔记本，会议专用',
      location: '设备室2号柜',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    const device3: Device = {
      id: 'device-003',
      name: '无线麦克风套装',
      type: 'microphone',
      description: '一拖四无线麦克风',
      location: '设备室3号柜',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }

    this.devices.set(device1.id, device1)
    this.devices.set(device2.id, device2)
    this.devices.set(device3.id, device3)

    this.initMockSchedules()
  }

  private initMockSchedules() {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const fmt = (d: Date) => d.toISOString()

    for (let i = -2; i <= 5; i++) {
      const day = new Date(today)
      day.setDate(day.getDate() + i)

      if (i === 0) {
        const s1: Schedule = {
          id: `sched-morning-${i}`,
          title: '晨间站会',
          description: '每日团队站会，同步工作进度',
          startTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0, 0)),
          endTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 30, 0)),
          isAllDay: false,
          creatorId: 'user-002',
          participants: ['user-002', 'user-003', 'user-004'],
          roomId: 'room-002',
          deviceIds: [],
          status: 'confirmed',
          location: '小会议室B',
          color: '#3b82f6',
          createdAt: fmt(now),
          updatedAt: fmt(now),
        }
        this.schedules.set(s1.id, s1)
      }

      if (i === 1) {
        const s2: Schedule = {
          id: `sched-afternoon-${i}`,
          title: '产品评审会议',
          description: '评审新功能设计方案',
          startTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 14, 0, 0)),
          endTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 16, 0, 0)),
          isAllDay: false,
          creatorId: 'user-001',
          participants: ['user-001', 'user-002', 'user-003'],
          roomId: 'room-001',
          deviceIds: ['device-001'],
          status: 'confirmed',
          location: '大会议室A',
          color: '#10b981',
          createdAt: fmt(now),
          updatedAt: fmt(now),
        }
        this.schedules.set(s2.id, s2)
      }

      if (i === 3) {
        const s3: Schedule = {
          id: `sched-training-${i}`,
          title: '技术培训分享',
          description: '前端新技术分享会',
          startTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 10, 0, 0)),
          endTime: fmt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12, 0, 0)),
          isAllDay: false,
          creatorId: 'user-003',
          participants: ['user-003', 'user-004'],
          roomId: 'room-003',
          deviceIds: ['device-001', 'device-003'],
          status: 'confirmed',
          location: '培训室',
          color: '#f59e0b',
          createdAt: fmt(now),
          updatedAt: fmt(now),
        }
        this.schedules.set(s3.id, s3)
      }
    }

    const weeklyRecurrence: Schedule = {
      id: 'sched-weekly-1',
      title: '周例会',
      description: '每周一团队例会',
      startTime: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() + (1 - today.getDay() + 7) % 7 || 7, 10, 0, 0)),
      endTime: fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() + (1 - today.getDay() + 7) % 7 || 7, 11, 30, 0)),
      isAllDay: false,
      creatorId: 'user-002',
      participants: ['user-002', 'user-003', 'user-004'],
      roomId: 'room-001',
      deviceIds: ['device-001'],
      status: 'confirmed',
      recurrenceRule: {
        type: 'weekly',
        interval: 1,
        weekdays: [1],
        count: 10,
      },
      recurrenceGroupId: 'group-weekly-1',
      recurrenceIndex: 0,
      location: '大会议室A',
      color: '#8b5cf6',
      createdAt: fmt(now),
      updatedAt: fmt(now),
    }
    this.schedules.set(weeklyRecurrence.id, weeklyRecurrence)

    for (let i = 1; i < 5; i++) {
      const nextWeek = new Date(weeklyRecurrence.startTime)
      nextWeek.setDate(nextWeek.getDate() + i * 7)
      const endNext = new Date(weeklyRecurrence.endTime)
      endNext.setDate(endNext.getDate() + i * 7)

      const s: Schedule = {
        ...weeklyRecurrence,
        id: `sched-weekly-${i + 1}`,
        startTime: fmt(nextWeek),
        endTime: fmt(endNext),
        recurrenceIndex: i,
        createdAt: fmt(now),
        updatedAt: fmt(now),
      }
      this.schedules.set(s.id, s)
    }
  }

  clearAll() {
    this.users.clear()
    this.teams.clear()
    this.schedules.clear()
    this.rooms.clear()
    this.devices.clear()
    this.messages.clear()
  }
}

export const store = DataStore.getInstance()
