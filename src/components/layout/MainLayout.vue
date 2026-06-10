<template>
  <div class="flex h-screen bg-gray-50">
    <Sidebar />
    <div class="flex flex-1 flex-col overflow-hidden">
      <Header />
      <main class="flex-1 overflow-auto p-6">
        <router-view />
      </main>
    </div>
    <MessagePanel />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useStore } from '@/store'
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
import MessagePanel from './MessagePanel.vue'

const store = useStore()

onMounted(async () => {
  const savedUserId = localStorage.getItem('userId') || 'user-001'
  const loginRes = await store.loadCurrentUser()
  
  if (!loginRes.success) {
    await store.setCurrentUser && (await (window as any).store?.setCurrentUser?.({ id: savedUserId } as any))
  }
  
  await Promise.all([
    store.loadUsers(),
    store.loadRooms(),
    store.loadDevices(),
    store.loadSchedules(),
    store.loadUnreadCount(),
  ])

  setInterval(() => {
    store.loadUnreadCount()
  }, 30000)
})
</script>
