<template>
  <header class="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
    <div class="flex items-center">
      <h1 class="text-lg font-semibold text-gray-900">{{ pageTitle }}</h1>
    </div>

    <div class="flex items-center space-x-4">
      <button
        @click="showMessagePanel = !showMessagePanel"
        class="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
      >
        <Bell class="h-5 w-5" />
        <span
          v-if="store.unreadMessageCount > 0"
          class="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white"
        >
          {{ store.unreadMessageCount > 9 ? '9+' : store.unreadMessageCount }}
        </span>
      </button>

      <button
        @click="handleRefresh"
        class="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
        :class="{ 'animate-spin': isRefreshing }"
      >
        <RefreshCw class="h-5 w-5" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { Bell, RefreshCw } from 'lucide-vue-next'
import { useStore } from '@/store'

const route = useRoute()
const store = useStore()
const isRefreshing = ref(false)
const showMessagePanel = ref(false)

const pageTitle = computed(() => {
  const titleMap: Record<string, string> = {
    '/': '日历视图',
    '/schedules': '日程管理',
    '/rooms': '会议室管理',
    '/devices': '设备管理',
    '/team': '团队成员',
    '/archive': '历史归档',
  }
  return titleMap[route.path] || '日程协作平台'
})

const handleRefresh = async () => {
  isRefreshing.value = true
  try {
    await store.refreshAll()
  } finally {
    setTimeout(() => {
      isRefreshing.value = false
    }, 300)
  }
}
</script>
