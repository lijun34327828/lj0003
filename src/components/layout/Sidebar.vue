<template>
  <aside class="flex w-64 flex-col border-r border-gray-200 bg-white">
    <div class="flex h-16 items-center border-b border-gray-200 px-6">
      <Calendar class="h-8 w-8 text-blue-600" />
      <span class="ml-3 text-xl font-bold text-gray-900">日程协作平台</span>
    </div>

    <nav class="flex-1 space-y-1 px-3 py-4">
      <router-link
        v-for="item in menuItems"
        :key="item.path"
        :to="item.path"
        class="flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
        :class="{
          'bg-blue-50 text-blue-600': isActive(item.path),
          'text-gray-600 hover:bg-gray-100': !isActive(item.path),
        }"
      >
        <component :is="item.icon" class="mr-3 h-5 w-5" />
        {{ item.label }}
      </router-link>
    </nav>

    <div class="border-t border-gray-200 p-4">
      <div class="flex items-center">
        <div class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
          <User class="h-5 w-5 text-blue-600" />
        </div>
        <div class="ml-3 flex-1 overflow-hidden">
          <p class="truncate text-sm font-medium text-gray-900">
            {{ currentUser?.name || '未登录' }}
          </p>
          <p class="truncate text-xs text-gray-500">
            {{ roleLabel }}
          </p>
        </div>
      </div>

      <div class="mt-3">
        <label class="text-xs text-gray-500">切换用户：</label>
        <select
          :value="currentUser?.id"
          @change="handleUserChange"
          class="mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
        >
          <option v-for="user in users" :key="user.id" :value="user.id">
            {{ user.name }} ({{ user.role }})
          </option>
        </select>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Calendar,
  CalendarDays,
  Users,
  Building2,
  Package,
  Archive,
  MessageSquare,
  Settings,
  User,
} from 'lucide-vue-next'
import { useStore } from '@/store'
import { api } from '@/api'

const route = useRoute()
const router = useRouter()
const store = useStore()

const users = store.users
const currentUser = store.currentUser

const menuItems = [
  { path: '/', label: '日历视图', icon: Calendar },
  { path: '/schedules', label: '日程管理', icon: CalendarDays },
  { path: '/rooms', label: '会议室', icon: Building2 },
  { path: '/devices', label: '设备管理', icon: Package },
  { path: '/team', label: '团队成员', icon: Users },
  { path: '/archive', label: '历史归档', icon: Archive },
]

const roleLabel = computed(() => {
  const roleMap: Record<string, string> = {
    admin: '系统管理员',
    team_lead: '团队主管',
    member: '普通成员',
    guest: '访客',
  }
  return roleMap[currentUser.value?.role || ''] || ''
})

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const handleUserChange = async (e: Event) => {
  const target = e.target as HTMLSelectElement
  const userId = target.value
  
  api.setUserId(userId)
  localStorage.setItem('userId', userId)
  
  await store.loadCurrentUser()
  await store.loadSchedules()
  await store.loadUnreadCount()
  
  router.go(0)
}
</script>
