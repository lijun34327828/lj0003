<template>
  <Transition name="slide">
    <div
      v-if="isOpen"
      class="fixed right-0 top-0 z-50 h-full w-80 border-l border-gray-200 bg-white shadow-xl"
    >
      <div class="flex h-16 items-center justify-between border-b border-gray-200 px-4">
        <h2 class="text-lg font-semibold text-gray-900">消息中心</h2>
        <button
          @click="isOpen = false"
          class="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="flex items-center justify-between border-b border-gray-100 px-4 py-2">
        <span class="text-sm text-gray-500">
          {{ store.unreadMessageCount }} 条未读
        </span>
        <button
          v-if="store.unreadMessageCount > 0"
          @click="markAllRead"
          class="text-sm text-blue-600 hover:text-blue-700"
        >
          全部已读
        </button>
      </div>

      <div class="h-[calc(100%-8rem)] overflow-y-auto">
        <div v-if="messages.length === 0" class="flex flex-col items-center justify-center py-12">
          <Inbox class="mb-3 h-12 w-12 text-gray-300" />
          <p class="text-sm text-gray-500">暂无消息</p>
        </div>

        <div v-else class="divide-y divide-gray-100">
          <div
            v-for="msg in messages"
            :key="msg.id"
            class="cursor-pointer px-4 py-3 transition-colors hover:bg-gray-50"
            :class="{ 'bg-blue-50/50': msg.status === 'unread' }"
            @click="handleMessageClick(msg)"
          >
            <div class="flex items-start">
              <div
                class="mt-0.5 flex h-2 w-2 flex-shrink-0 rounded-full"
                :class="getStatusColor(msg.type)"
              ></div>
              <div class="ml-2 flex-1">
                <div class="flex items-center justify-between">
                  <h4 class="text-sm font-medium text-gray-900">{{ msg.title }}</h4>
                  <span v-if="msg.status === 'unread'" class="ml-2 h-2 w-2 rounded-full bg-blue-500"></span>
                </div>
                <p class="mt-1 line-clamp-2 text-xs text-gray-600">{{ msg.content }}</p>
                <p class="mt-1 text-xs text-gray-400">{{ formatTime(msg.createdAt) }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { X, Inbox } from 'lucide-vue-next'
import { useStore } from '@/store'
import { api } from '@/api'
import type { Message } from '@/types'
import { getRelativeTime } from '@/utils/date'

const store = useStore()
const isOpen = ref(false)
const messages = ref<Message[]>([])

const open = () => {
  isOpen.value = true
  loadMessages()
}

const close = () => {
  isOpen.value = false
}

const loadMessages = async () => {
  const res = await api.messages.list({ pageSize: 50 })
  if (res.success && res.data) {
    messages.value = (res.data as any).items || []
  }
}

const getStatusColor = (type: string) => {
  const colorMap: Record<string, string> = {
    schedule_invite: 'bg-green-500',
    schedule_update: 'bg-blue-500',
    schedule_cancel: 'bg-red-500',
    schedule_reminder: 'bg-yellow-500',
    conflict_warning: 'bg-orange-500',
    system: 'bg-gray-500',
  }
  return colorMap[type] || 'bg-gray-500'
}

const formatTime = (date: string) => {
  return getRelativeTime(date)
}

const handleMessageClick = async (msg: Message) => {
  if (msg.status === 'unread') {
    await api.messages.markAsRead(msg.id)
    msg.status = 'read'
    store.loadUnreadCount()
  }
}

const markAllRead = async () => {
  await api.messages.markAllAsRead()
  messages.value.forEach(m => m.status = 'read')
  store.loadUnreadCount()
}

defineExpose({
  open,
  close,
  isOpen,
})
</script>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease;
}
.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}
</style>
