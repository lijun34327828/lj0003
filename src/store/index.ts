import { reactive, computed } from 'vue'
import type { User, Schedule, Room, Device, Message, CalendarView } from '@/types'
import { api } from '@/api'

interface AppState {
  currentUser: User | null
  users: User[]
  rooms: Room[]
  devices: Device[]
  schedules: Schedule[]
  messages: Message[]
  unreadMessageCount: number
  calendarView: CalendarView
  selectedDate: Date
  isLoading: boolean
  userListLoaded: boolean
}

const state = reactive<AppState>({
  currentUser: null,
  users: [],
  rooms: [],
  devices: [],
  schedules: [],
  messages: [],
  unreadMessageCount: 0,
  calendarView: 'month',
  selectedDate: new Date(),
  isLoading: false,
  userListLoaded: false,
})

export const useStore = () => {
  const setCurrentUser = (user: User) => {
    state.currentUser = user
    api.setUserId(user.id)
  }

  const loadCurrentUser = async () => {
    const res = await api.auth.me()
    if (res.success && res.data) {
      state.currentUser = res.data as User
      api.setUserId(res.data.id)
    }
    return res
  }

  const loadUsers = async (force = false) => {
    if (state.userListLoaded && !force) return
    const res = await api.auth.listUsers()
    if (res.success && res.data) {
      state.users = res.data as User[]
      state.userListLoaded = true
    }
    return res
  }

  const loadRooms = async () => {
    const res = await api.rooms.listAll()
    if (res.success && res.data) {
      state.rooms = res.data as Room[]
    }
    return res
  }

  const loadDevices = async () => {
    const res = await api.devices.listAll()
    if (res.success && res.data) {
      state.devices = res.data as Device[]
    }
    return res
  }

  const loadSchedules = async (params?: Record<string, any>) => {
    state.isLoading = true
    const res = await api.schedules.list(params)
    if (res.success && res.data) {
      state.schedules = res.data as Schedule[]
    }
    state.isLoading = false
    return res
  }

  const loadMessages = async () => {
    const res = await api.messages.list()
    if (res.success && res.data) {
      state.messages = (res.data as any).items || []
    }
    return res
  }

  const loadUnreadCount = async () => {
    const res = await api.messages.unreadCount()
    if (res.success && res.data) {
      state.unreadMessageCount = (res.data as any).count || 0
    }
    return res
  }

  const setCalendarView = (view: CalendarView) => {
    state.calendarView = view
  }

  const setSelectedDate = (date: Date) => {
    state.selectedDate = date
  }

  const hasPermission = (permission: string): boolean => {
    if (!state.currentUser) return false
    return state.currentUser.permissions.includes(permission as any)
  }

  const getUserName = (userId: string): string => {
    const user = state.users.find(u => u.id === userId)
    return user ? user.name : userId
  }

  const getRoomName = (roomId?: string): string => {
    if (!roomId) return ''
    const room = state.rooms.find(r => r.id === roomId)
    return room ? room.name : ''
  }

  const getDeviceName = (deviceId: string): string => {
    const device = state.devices.find(d => d.id === deviceId)
    return device ? device.name : ''
  }

  const addSchedule = (schedule: Schedule) => {
    state.schedules.push(schedule)
  }

  const updateSchedule = (schedule: Schedule) => {
    const index = state.schedules.findIndex(s => s.id === schedule.id)
    if (index !== -1) {
      state.schedules[index] = schedule
    }
  }

  const removeSchedule = (id: string) => {
    const index = state.schedules.findIndex(s => s.id === id)
    if (index !== -1) {
      state.schedules.splice(index, 1)
    }
  }

  const refreshAll = async () => {
    await Promise.all([
      loadSchedules(),
      loadUnreadCount(),
    ])
  }

  return {
    state,
    currentUser: computed(() => state.currentUser),
    users: computed(() => state.users),
    rooms: computed(() => state.rooms),
    devices: computed(() => state.devices),
    activeRooms: computed(() => state.rooms.filter(r => r.isActive)),
    activeDevices: computed(() => state.devices.filter(d => d.isActive)),
    schedules: computed(() => state.schedules),
    messages: computed(() => state.messages),
    unreadMessageCount: computed(() => state.unreadMessageCount),
    calendarView: computed(() => state.calendarView),
    selectedDate: computed(() => state.selectedDate),
    isLoading: computed(() => state.isLoading),

    setCurrentUser,
    loadCurrentUser,
    loadUsers,
    loadRooms,
    loadDevices,
    loadSchedules,
    loadMessages,
    loadUnreadCount,
    setCalendarView,
    setSelectedDate,
    hasPermission,
    getUserName,
    getRoomName,
    getDeviceName,
    addSchedule,
    updateSchedule,
    removeSchedule,
    refreshAll,
  }
}
